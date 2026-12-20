// SQLite Database Engine using Node.js Built-in DatabaseSync (node:sqlite)
// Includes versioned idempotent migrations, transactional writes, and explicit serverless storage guard.

import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import {
  AIProcessingMetadata,
  AIProcessingStatus,
  Article,
  EditionInfo,
  GSPaperType,
  IngestionRun,
  PYQRecord,
  ReclassificationJob,
  Source,
  StaticReferenceRecord,
  StudyAnalysis,
  SubjectCorrelation,
  SubjectType
} from './types';
import { getCurrentIndiaDateString, formatEditionDate, formatToIstDateTime } from './date-utils';
import { containsNonEnglishScript } from './ingestion/adapters/source-adapter';

export class UnsupportedStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedStorageError';
  }
}

function isServerlessEphemeralEnv(): boolean {
  return Boolean(
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY
  );
}

function getDbPath(): string {
  const configuredPath = (process.env.DATABASE_PATH || '').trim();
  const isServerless = isServerlessEphemeralEnv();
  const allowEphemeral = process.env.ALLOW_EPHEMERAL_SQLITE === 'true';

  if (isServerless) {
    if (!allowEphemeral) {
      throw new UnsupportedStorageError(
        'Ephemeral serverless SQLite (/tmp) is disabled by default because data will not persist across invocations or instances. Configure a persistent database backend, or set ALLOW_EPHEMERAL_SQLITE=true ONLY for temporary demos/previews.'
      );
    }
    return configuredPath || path.join('/tmp', 'upsc_affairs.sqlite');
  }

  const targetPath = configuredPath
    ? path.resolve(process.cwd(), configuredPath)
    : path.resolve(process.cwd(), 'data', 'upsc_affairs.sqlite');

  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return targetPath;
}

let dbInstance: DatabaseSync | null = null;
let dbInstancePath: string | null = null;
let testOverridePath: string | null = null;

export function getDb(): DatabaseSync {
  const targetPath = testOverridePath || getDbPath();
  if (!dbInstance || dbInstancePath !== targetPath) {
    if (dbInstance) {
      try { dbInstance.close(); } catch {}
    }
    const isServerless = testOverridePath === ':memory:' || isServerlessEphemeralEnv();
    dbInstance = new DatabaseSync(targetPath);
    dbInstancePath = targetPath;
    initAndMigrate(dbInstance, isServerless);
  }
  return dbInstance;
}

/**
 * Allows isolated test runs against temporary SQLite files without touching the real database.
 */
export function openDatabaseAtPath(customPath: string): DatabaseSync {
  if (dbInstance) {
    try { dbInstance.close(); } catch {}
  }
  if (customPath !== ':memory:') {
    const dir = path.dirname(customPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
  testOverridePath = customPath;
  dbInstance = new DatabaseSync(customPath);
  dbInstancePath = customPath;
  initAndMigrate(dbInstance, customPath === ':memory:');
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    try { dbInstance.close(); } catch {}
    dbInstance = null;
    dbInstancePath = null;
  }
  testOverridePath = null;
}

function getTableColumns(db: DatabaseSync, tableName: string): Set<string> {
  const rows = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  return new Set(rows.map(r => r.name));
}

function addColumnIfMissing(
  db: DatabaseSync,
  tableName: string,
  columnName: string,
  definition: string
): void {
  const cols = getTableColumns(db, tableName);
  if (!cols.has(columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition};`);
  }
}

interface Migration {
  version: number;
  name: string;
  up: (db: DatabaseSync) => void;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'baseline_schema',
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS sources (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT UNIQUE NOT NULL,
          type TEXT NOT NULL,
          base_url TEXT NOT NULL,
          feed_url TEXT,
          reliability_notes TEXT,
          enabled INTEGER DEFAULT 1,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS articles (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          canonical_url TEXT UNIQUE NOT NULL,
          publisher TEXT NOT NULL,
          published_at_utc TEXT NOT NULL,
          ingested_at_utc TEXT NOT NULL,
          excerpt TEXT,
          language TEXT DEFAULT 'en',
          edition_date_india TEXT NOT NULL,
          is_sample INTEGER DEFAULT 0,
          importance_score INTEGER DEFAULT 3,
          importance_reason TEXT,
          sources_json TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_articles_edition_date ON articles(edition_date_india);
        CREATE INDEX IF NOT EXISTS idx_articles_published_utc ON articles(published_at_utc);

        CREATE TABLE IF NOT EXISTS classifications (
          id TEXT PRIMARY KEY,
          article_id TEXT UNIQUE NOT NULL,
          primary_subject TEXT NOT NULL,
          secondary_subjects_json TEXT NOT NULL,
          correlated_subjects_json TEXT,
          papers_json TEXT,
          topic_correlations_json TEXT,
          topic TEXT NOT NULL,
          subtopic TEXT,
          stage TEXT NOT NULL,
          paper TEXT NOT NULL,
          syllabus_codes_json TEXT NOT NULL,
          official_syllabus_phrase TEXT,
          syllabus_connection_explanation TEXT,
          importance_score INTEGER,
          importance_reason TEXT,
          tags_json TEXT NOT NULL,
          confidence REAL DEFAULT 0.5,
          rationale TEXT,
          FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_classifications_primary_subject ON classifications(primary_subject);
        CREATE INDEX IF NOT EXISTS idx_classifications_paper ON classifications(paper);
        CREATE INDEX IF NOT EXISTS idx_classifications_stage ON classifications(stage);

        CREATE TABLE IF NOT EXISTS study_analyses (
          id TEXT PRIMARY KEY,
          article_id TEXT UNIQUE NOT NULL,
          quick_brief_json TEXT NOT NULL,
          why_it_matters_json TEXT NOT NULL,
          prelims_ready_json TEXT NOT NULL,
          mains_ready_json TEXT NOT NULL,
          essay_connection_json TEXT,
          quick_revision_json TEXT NOT NULL,
          citations_json TEXT NOT NULL,
          model_version TEXT NOT NULL,
          prompt_version TEXT NOT NULL,
          review_status TEXT NOT NULL,
          FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS static_mappings (
          id TEXT PRIMARY KEY,
          article_id TEXT NOT NULL,
          resource_name TEXT NOT NULL,
          edition TEXT NOT NULL,
          chapter_number INTEGER,
          chapter_title TEXT,
          topic_title TEXT,
          verified INTEGER DEFAULT 0,
          verification_source TEXT,
          verification_status_text TEXT NOT NULL,
          confidence TEXT NOT NULL,
          notes TEXT,
          FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_static_mappings_article_id ON static_mappings(article_id);

        CREATE TABLE IF NOT EXISTS article_pyqs (
          id TEXT PRIMARY KEY,
          article_id TEXT NOT NULL,
          pyq_data_json TEXT NOT NULL,
          FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_article_pyqs_article_id ON article_pyqs(article_id);

        CREATE TABLE IF NOT EXISTS bookmarks (
          article_id TEXT PRIMARY KEY,
          saved_at TEXT NOT NULL,
          notes TEXT,
          FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS ingestion_runs (
          id TEXT PRIMARY KEY,
          started_at_utc TEXT NOT NULL,
          completed_at_utc TEXT NOT NULL,
          status TEXT NOT NULL,
          per_source_status_json TEXT NOT NULL,
          total_ingested INTEGER NOT NULL,
          error_message TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_ingestion_runs_started ON ingestion_runs(started_at_utc);

        CREATE TABLE IF NOT EXISTS article_reports (
          id TEXT PRIMARY KEY,
          article_id TEXT NOT NULL,
          issue_type TEXT NOT NULL,
          user_notes TEXT,
          reported_at TEXT NOT NULL,
          status TEXT DEFAULT 'pending'
        );
      `);
    }
  },
  {
    version: 2,
    name: 'ai_provenance_settings_and_jobs',
    up: (db) => {
      // Legacy columns guard
      addColumnIfMissing(db, 'classifications', 'correlated_subjects_json', 'TEXT');
      addColumnIfMissing(db, 'classifications', 'papers_json', 'TEXT');
      addColumnIfMissing(db, 'classifications', 'topic_correlations_json', 'TEXT');

      // New provenance & validation columns on articles
      addColumnIfMissing(db, 'articles', 'content_hash', 'TEXT');
      addColumnIfMissing(db, 'articles', 'ai_processing_status', "TEXT DEFAULT 'pending'");

      // New classification provenance columns
      addColumnIfMissing(db, 'classifications', 'relevance_decision', 'TEXT');
      addColumnIfMissing(db, 'classifications', 'relevance_reason', 'TEXT');
      addColumnIfMissing(db, 'classifications', 'confidence_level', 'TEXT');
      addColumnIfMissing(db, 'classifications', 'needs_review', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'classifications', 'unmapped_topic', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'classifications', 'evidence_refs_json', 'TEXT');

      // New AI provenance, versioning, telemetry columns on study_analyses
      addColumnIfMissing(db, 'study_analyses', 'schema_version', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'syllabus_version', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'taxonomy_version', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'reference_bank_version', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'content_hash', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'cache_key', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'classifier_used', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'validation_status', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'validation_errors_json', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'needs_review', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'study_analyses', 'evidence_claims_json', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'token_usage_json', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'latency_ms', 'INTEGER');
      addColumnIfMissing(db, 'study_analyses', 'generated_at', 'TEXT');
      addColumnIfMissing(db, 'study_analyses', 'ai_metadata_json', 'TEXT');

      // Extended ingestion run audit fields
      addColumnIfMissing(db, 'ingestion_runs', 'queued_count', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'ingestion_runs', 'deferred_count', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'ingestion_runs', 'excluded_count', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'ingestion_runs', 'needs_review_count', 'INTEGER DEFAULT 0');
      addColumnIfMissing(db, 'ingestion_runs', 'failed_count', 'INTEGER DEFAULT 0');

      // Persistent server-side settings table (NO plaintext secrets)
      db.exec(`
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reclassification_jobs (
          id TEXT PRIMARY KEY,
          started_at_utc TEXT NOT NULL,
          completed_at_utc TEXT,
          status TEXT NOT NULL,
          dry_run INTEGER DEFAULT 0,
          batch_size INTEGER NOT NULL,
          cursor_offset INTEGER DEFAULT 0,
          total_count INTEGER DEFAULT 0,
          processed_count INTEGER DEFAULT 0,
          updated_count INTEGER DEFAULT 0,
          skipped_count INTEGER DEFAULT 0,
          failed_count INTEGER DEFAULT 0,
          excluded_count INTEGER DEFAULT 0,
          needs_review_count INTEGER DEFAULT 0,
          last_error TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_articles_content_hash ON articles(content_hash);
        CREATE INDEX IF NOT EXISTS idx_study_cache_key ON study_analyses(cache_key);
        CREATE INDEX IF NOT EXISTS idx_study_validation_status ON study_analyses(validation_status);
        CREATE INDEX IF NOT EXISTS idx_articles_ai_status ON articles(ai_processing_status);
      `);
    }
  },
  {
    version: 3,
    name: 'enforce_english_only_pib_feed',
    up: (db) => {
      // Update PIB RSS URL to Delhi/National English press releases (Regid=3)
      db.prepare(`
        UPDATE sources
        SET feed_url = 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3'
        WHERE code = 'pib'
      `).run();

      // Remove existing non-English (Hindi/Devanagari/Indic) articles that are NOT bookmarked
      const rows = db.prepare(`
        SELECT a.id, a.title, a.excerpt,
          (SELECT COUNT(*) FROM bookmarks b WHERE b.article_id = a.id) as bm_count
        FROM articles a
      `).all() as Array<{ id: string; title: string; excerpt: string | null; bm_count: number }>;

      const delStmt = db.prepare(`DELETE FROM articles WHERE id = ?`);
      for (const r of rows) {
        if (r.bm_count > 0) continue;
        if (containsNonEnglishScript(r.title || '') || containsNonEnglishScript(r.excerpt || '')) {
          delStmt.run(r.id);
        }
      }
    }
  }
];

function initAndMigrate(db: DatabaseSync, isMemoryOrServerless: boolean) {
  try {
    db.exec(`PRAGMA foreign_keys = ON;`);
    db.exec(isMemoryOrServerless ? `PRAGMA journal_mode = MEMORY;` : `PRAGMA journal_mode = WAL;`);
    db.exec(`PRAGMA synchronous = NORMAL;`);
  } catch (err) {
    console.warn('SQLite PRAGMA setup warning:', err instanceof Error ? err.message : err);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db.prepare(`SELECT version FROM schema_migrations`).all() as Array<{ version: number }>;
  const applied = new Set(appliedRows.map(r => r.version));

  for (const mig of MIGRATIONS) {
    if (applied.has(mig.version)) continue;
    db.exec('BEGIN IMMEDIATE;');
    try {
      mig.up(db);
      db.prepare(
        `INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)`
      ).run(mig.version, mig.name, new Date().toISOString());
      db.exec('COMMIT;');
    } catch (err) {
      try { db.exec('ROLLBACK;'); } catch {}
      throw err;
    }
  }

  const countSources = db.prepare('SELECT COUNT(*) as count FROM sources').get() as { count: number };
  if (countSources.count === 0) {
    seedDefaultSources(db);
  }
}

function seedDefaultSources(db: DatabaseSync) {
  const defaultSources: Source[] = [
    {
      id: 'src-pib',
      name: 'Press Information Bureau (PIB)',
      code: 'pib',
      type: 'official_primary',
      baseUrl: 'https://pib.gov.in',
      feedUrl: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
      reliabilityNotes: 'Primary official release channel of the Government of India ministries and cabinet decisions.',
      enabled: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'src-prs',
      name: 'PRS Legislative Research',
      code: 'prs',
      type: 'official_primary',
      baseUrl: 'https://prsindia.org',
      feedUrl: 'https://prsindia.org/rss/bills-parliament',
      reliabilityNotes: 'Credible, independent legislative analysis of bills, acts, and parliamentary committee reports.',
      enabled: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'src-rbi',
      name: 'Reserve Bank of India (RBI)',
      code: 'rbi',
      type: 'official_primary',
      baseUrl: 'https://www.rbi.org.in',
      feedUrl: 'https://www.rbi.org.in/pressreleases_rss.xml',
      reliabilityNotes: 'Official press releases, monetary policy notifications, and financial stability reports.',
      enabled: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'src-hindu',
      name: 'The Hindu',
      code: 'thehindu',
      type: 'reputable_journalism',
      baseUrl: 'https://www.thehindu.com',
      feedUrl: 'https://www.thehindu.com/news/national/feeder/default.rss',
      reliabilityNotes: 'Reputable national daily with rigorous public policy, judicial, and governance coverage.',
      enabled: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'src-ie',
      name: 'The Indian Express (Explained)',
      code: 'indianexpress',
      type: 'reputable_journalism',
      baseUrl: 'https://indianexpress.com',
      feedUrl: 'https://indianexpress.com/section/explained/feed/',
      reliabilityNotes: 'In-depth contextual breakdowns of policy, science, environment, and constitutional issues.',
      enabled: true,
      createdAt: new Date().toISOString()
    }
  ];

  const stmt = db.prepare(`
    INSERT INTO sources (id, name, code, type, base_url, feed_url, reliability_notes, enabled, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of defaultSources) {
    stmt.run(s.id, s.name, s.code, s.type, s.baseUrl, s.feedUrl || null, s.reliabilityNotes, s.enabled ? 1 : 0, s.createdAt);
  }
}

export function getAppliedMigrations(): Array<{ version: number; name: string; appliedAt: string }> {
  const db = getDb();
  const rows = db.prepare(`SELECT version, name, applied_at FROM schema_migrations ORDER BY version ASC`).all() as Array<{
    version: number;
    name: string;
    applied_at: string;
  }>;
  return rows.map(r => ({ version: r.version, name: r.name, appliedAt: r.applied_at }));
}

// ----------------- QUERY & PERSISTENCE APIS -----------------

export function getEditions(): EditionInfo[] {
  const db = getDb();
  const todayIndia = getCurrentIndiaDateString();

  const rows = db.prepare(`
    SELECT
      edition_date_india,
      COUNT(*) as article_count,
      MAX(CASE WHEN is_sample = 1 THEN 1 ELSE 0 END) as has_sample,
      MAX(ingested_at_utc) as last_ingested
    FROM articles
    GROUP BY edition_date_india
    ORDER BY edition_date_india DESC
  `).all() as Array<{
    edition_date_india: string;
    article_count: number;
    has_sample: number;
    last_ingested: string;
  }>;

  const editions: EditionInfo[] = rows.map(r => ({
    dateIndia: r.edition_date_india,
    formattedDate: formatEditionDate(r.edition_date_india),
    articleCount: Number(r.article_count),
    isToday: r.edition_date_india === todayIndia,
    isSampleEdition: Boolean(r.has_sample),
    lastRefreshedUtc: r.last_ingested || new Date().toISOString(),
    hasErrors: false
  }));

  if (!editions.some(e => e.dateIndia === todayIndia)) {
    editions.unshift({
      dateIndia: todayIndia,
      formattedDate: formatEditionDate(todayIndia),
      articleCount: 0,
      isToday: true,
      isSampleEdition: false,
      lastRefreshedUtc: new Date().toISOString(),
      hasErrors: false
    });
  }

  return editions;
}

export interface ArticleFilterOptions {
  editionDateIndia?: string;
  subject?: string;
  stage?: string;
  paper?: string;
  sourceType?: string;
  searchQuery?: string;
  onlyBookmarked?: boolean;
  language?: string;
}

export function getArticles(filter: ArticleFilterOptions = {}): Article[] {
  const db = getDb();
  let sql = `
    SELECT
      a.id, a.title, a.canonical_url, a.publisher, a.published_at_utc,
      a.ingested_at_utc, a.excerpt, a.language, a.edition_date_india,
      a.is_sample, a.importance_score, a.importance_reason, a.sources_json,
      a.content_hash, a.ai_processing_status,
      c.id as c_id, c.primary_subject, c.secondary_subjects_json,
      c.correlated_subjects_json, c.papers_json, c.topic_correlations_json,
      c.topic, c.subtopic, c.stage, c.paper, c.syllabus_codes_json,
      c.official_syllabus_phrase, c.syllabus_connection_explanation,
      c.tags_json, c.confidence, c.rationale,
      c.relevance_decision, c.relevance_reason, c.confidence_level,
      c.needs_review as c_needs_review, c.unmapped_topic,
      s.review_status, s.validation_status, s.model_version, s.prompt_version,
      b.saved_at as bookmark_saved_at
    FROM articles a
    LEFT JOIN classifications c ON a.id = c.article_id
    LEFT JOIN study_analyses s ON a.id = s.article_id
    LEFT JOIN bookmarks b ON a.id = b.article_id
    WHERE 1=1
  `;

  const params: Array<string | number> = [];

  if (filter.editionDateIndia) {
    sql += ` AND a.edition_date_india = ?`;
    params.push(filter.editionDateIndia);
  }

  if (filter.subject && filter.subject !== 'All') {
    sql += ` AND (c.primary_subject = ? OR c.secondary_subjects_json LIKE ? OR c.correlated_subjects_json LIKE ?)`;
    params.push(filter.subject, `%"${filter.subject}"%`, `%"${filter.subject}"%`);
  }

  if (filter.stage && filter.stage !== 'All') {
    sql += ` AND (c.stage LIKE ? OR c.stage = 'All Stages')`;
    params.push(`%${filter.stage}%`);
  }

  if (filter.paper && filter.paper !== 'All') {
    sql += ` AND (c.paper = ? OR c.papers_json LIKE ?)`;
    params.push(filter.paper, `%"${filter.paper}"%`);
  }

  if (filter.onlyBookmarked) {
    sql += ` AND b.saved_at IS NOT NULL`;
  }

  if (filter.language) {
    sql += ` AND (a.language = ? OR a.language IS NULL)`;
    params.push(filter.language);
  }

  if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
    const q = `%${filter.searchQuery.trim().toLowerCase()}%`;
    sql += ` AND (
      LOWER(a.title) LIKE ?
      OR LOWER(a.excerpt) LIKE ?
      OR LOWER(c.topic) LIKE ?
      OR LOWER(c.tags_json) LIKE ?
      OR LOWER(c.official_syllabus_phrase) LIKE ?
      OR LOWER(c.syllabus_codes_json) LIKE ?
    )`;
    params.push(q, q, q, q, q, q);
  }

  sql += ` ORDER BY a.published_at_utc DESC`;

  const rows = db.prepare(sql).all(...params) as Array<Record<string, any>>;

  // Defense-in-depth: strictly exclude any non-English script rows when querying English feed
  const filteredRows =
    !filter.language || filter.language === 'en'
      ? rows.filter(r => !containsNonEnglishScript(r.title || '') && !containsNonEnglishScript(r.excerpt || ''))
      : rows;

  return filteredRows.map(r => {
    let sources = [];
    try { sources = JSON.parse(r.sources_json || '[]'); } catch {}

    let secondarySubjects: SubjectType[] = [];
    try { secondarySubjects = JSON.parse(r.secondary_subjects_json || '[]'); } catch {}

    let correlatedSubjects: SubjectType[] = [];
    try {
      correlatedSubjects = r.correlated_subjects_json
        ? JSON.parse(r.correlated_subjects_json)
        : [r.primary_subject, ...secondarySubjects].filter(Boolean);
    } catch {}

    let papers: GSPaperType[] = [];
    try {
      papers = r.papers_json ? JSON.parse(r.papers_json) : [r.paper].filter(Boolean);
    } catch {}

    let topicCorrelations: SubjectCorrelation[] = [];
    try {
      if (r.topic_correlations_json) topicCorrelations = JSON.parse(r.topic_correlations_json);
    } catch {}

    let syllabusCodes: string[] = [];
    try { syllabusCodes = JSON.parse(r.syllabus_codes_json || '[]'); } catch {}

    let tags: string[] = [];
    try { tags = JSON.parse(r.tags_json || '[]'); } catch {}

    return {
      id: r.id,
      title: r.title,
      canonicalUrl: r.canonical_url,
      publisher: r.publisher,
      publishedAtUtc: r.published_at_utc,
      publishedAtIstFormatted: formatToIstDateTime(r.published_at_utc),
      ingestedAtUtc: r.ingested_at_utc,
      excerpt: r.excerpt || '',
      language: r.language || 'en',
      editionDateIndia: r.edition_date_india,
      isSample: Boolean(r.is_sample),
      contentHash: r.content_hash || undefined,
      aiProcessingStatus: (r.validation_status || r.ai_processing_status || 'pending') as AIProcessingStatus,
      sources,
      isBookmarked: Boolean(r.bookmark_saved_at),
      classification: {
        id: r.c_id || `c-${r.id}`,
        articleId: r.id,
        primarySubject: r.primary_subject,
        secondarySubjects,
        correlatedSubjects,
        papers,
        topicCorrelations,
        topic: r.topic || '',
        subtopic: r.subtopic || '',
        stage: r.stage || 'Prelims & Mains',
        paper: r.paper,
        syllabusCodes,
        officialSyllabusPhrase: r.official_syllabus_phrase || '',
        syllabusConnectionExplanation: r.syllabus_connection_explanation || '',
        importanceScore: r.importance_score || 3,
        importanceReason: r.importance_reason || '',
        tags,
        confidence: typeof r.confidence === 'number' ? r.confidence : 0.5,
        confidenceLevel: r.confidence_level || undefined,
        rationale: r.rationale || '',
        relevanceDecision: r.relevance_decision || undefined,
        relevanceReason: r.relevance_reason || undefined,
        needsReview: Boolean(r.c_needs_review),
        unmappedTopic: Boolean(r.unmapped_topic)
      },
      studyAnalysis: {
        modelVersion: r.model_version || 'unknown',
        promptVersion: r.prompt_version || 'unknown',
        reviewStatus: r.review_status || (r.is_sample ? 'curated_sample' : 'needs_review'),
        validationStatus: r.validation_status || undefined
      } as StudyAnalysis,
      staticBookMappings: [],
      previousQuestions: []
    };
  });
}

export function getArticleById(id: string): Article | null {
  const db = getDb();
  const row = db.prepare(`
    SELECT
      a.id, a.title, a.canonical_url, a.publisher, a.published_at_utc,
      a.ingested_at_utc, a.excerpt, a.language, a.edition_date_india,
      a.is_sample, a.importance_score, a.importance_reason, a.sources_json,
      a.content_hash, a.ai_processing_status,
      c.id as c_id, c.primary_subject, c.secondary_subjects_json,
      c.correlated_subjects_json, c.papers_json, c.topic_correlations_json,
      c.topic, c.subtopic, c.stage, c.paper, c.syllabus_codes_json,
      c.official_syllabus_phrase, c.syllabus_connection_explanation,
      c.tags_json, c.confidence, c.rationale,
      c.relevance_decision, c.relevance_reason, c.confidence_level,
      c.needs_review as c_needs_review, c.unmapped_topic, c.evidence_refs_json,
      b.saved_at as bookmark_saved_at,
      s.quick_brief_json, s.why_it_matters_json, s.prelims_ready_json,
      s.mains_ready_json, s.essay_connection_json, s.quick_revision_json,
      s.citations_json, s.model_version, s.prompt_version, s.review_status,
      s.validation_status, s.validation_errors_json, s.evidence_claims_json,
      s.ai_metadata_json
    FROM articles a
    LEFT JOIN classifications c ON a.id = c.article_id
    LEFT JOIN bookmarks b ON a.id = b.article_id
    LEFT JOIN study_analyses s ON a.id = s.article_id
    WHERE a.id = ?
  `).get(id) as Record<string, any> | undefined;

  if (!row) return null;

  const staticRows = db.prepare(`SELECT * FROM static_mappings WHERE article_id = ?`).all(id) as Array<Record<string, any>>;
  const staticBookMappings: StaticReferenceRecord[] = staticRows.map(sr => ({
    id: sr.id,
    articleId: sr.article_id,
    resourceName: sr.resource_name,
    edition: sr.edition,
    chapterNumber: sr.chapter_number || undefined,
    chapterTitle: sr.chapter_title || undefined,
    topicTitle: sr.topic_title || undefined,
    verified: Boolean(sr.verified),
    verificationSource: sr.verification_source || undefined,
    verificationStatusText: sr.verification_status_text,
    confidence: sr.confidence,
    notes: sr.notes || undefined
  }));

  const pyqRows = db.prepare(`SELECT pyq_data_json FROM article_pyqs WHERE article_id = ?`).all(id) as Array<{ pyq_data_json: string }>;
  const previousQuestions: PYQRecord[] = pyqRows
    .map(pr => {
      try { return JSON.parse(pr.pyq_data_json); } catch { return null; }
    })
    .filter(Boolean);

  let sources = [];
  try { sources = JSON.parse(row.sources_json || '[]'); } catch {}

  let secondarySubjects: SubjectType[] = [];
  try { secondarySubjects = JSON.parse(row.secondary_subjects_json || '[]'); } catch {}

  let correlatedSubjects: SubjectType[] = [];
  try { correlatedSubjects = JSON.parse(row.correlated_subjects_json || '[]'); } catch {}
  if (correlatedSubjects.length === 0 && row.primary_subject) {
    correlatedSubjects = [row.primary_subject, ...secondarySubjects];
  }

  let papers: GSPaperType[] = [];
  try { papers = JSON.parse(row.papers_json || '[]'); } catch {}
  if (papers.length === 0 && row.paper) {
    papers = [row.paper];
  }

  let topicCorrelations: SubjectCorrelation[] = [];
  try { topicCorrelations = JSON.parse(row.topic_correlations_json || '[]'); } catch {}

  let syllabusCodes: string[] = [];
  try { syllabusCodes = JSON.parse(row.syllabus_codes_json || '[]'); } catch {}

  let tags: string[] = [];
  try { tags = JSON.parse(row.tags_json || '[]'); } catch {}

  let evidenceRefs = [];
  try { if (row.evidence_refs_json) evidenceRefs = JSON.parse(row.evidence_refs_json); } catch {}

  let quickBrief = { factualSummary: '', whatHappened: '', whoAffected: '', whereWhen: '', whyInEdition: '' };
  try { if (row.quick_brief_json) quickBrief = JSON.parse(row.quick_brief_json); } catch {}

  let whyItMatters = { underlyingIssue: '', currentSignificance: '', reportedFactVsAnalysis: '', uncertaintiesAndContext: '' };
  try { if (row.why_it_matters_json) whyItMatters = JSON.parse(row.why_it_matters_json); } catch {}

  let prelimsReady = { staticConcepts: [], keyFacts: [], institutionsOrLaws: [], commonConfusions: [] };
  try { if (row.prelims_ready_json) prelimsReady = JSON.parse(row.prelims_ready_json); } catch {}

  let mainsReady = {
    gsPaper: row.paper,
    syllabusHeading: '',
    dimensions: [],
    answerFramework: { introduction: '', bodyPoints: [], practicalWayForward: '', conclusion: '' },
    stakeholderImpacts: [],
    practicalWayForward: []
  };
  try { if (row.mains_ready_json) mainsReady = JSON.parse(row.mains_ready_json); } catch {}

  let essayConnection = null;
  try { if (row.essay_connection_json) essayConnection = JSON.parse(row.essay_connection_json); } catch {}

  let quickRevision = { coreIssue: '', staticLink: '', prelimsTakeaway: '', mainsAngle: '', keyCaveat: '' };
  try { if (row.quick_revision_json) quickRevision = JSON.parse(row.quick_revision_json); } catch {}

  let citations = [];
  try { if (row.citations_json) citations = JSON.parse(row.citations_json); } catch {}

  let validationErrors: string[] = [];
  try { if (row.validation_errors_json) validationErrors = JSON.parse(row.validation_errors_json); } catch {}

  let evidenceClaims = [];
  try { if (row.evidence_claims_json) evidenceClaims = JSON.parse(row.evidence_claims_json); } catch {}

  let aiMetadata: AIProcessingMetadata | undefined = undefined;
  try { if (row.ai_metadata_json) aiMetadata = JSON.parse(row.ai_metadata_json); } catch {}

  const studyAnalysis: StudyAnalysis = {
    id: `sa-${row.id}`,
    articleId: row.id,
    quickBrief,
    whyItMatters,
    prelimsReady,
    mainsReady,
    essayConnection,
    quickRevision,
    citations,
    evidenceClaims,
    modelVersion: row.model_version || 'unknown',
    promptVersion: row.prompt_version || 'unknown',
    reviewStatus: row.review_status || (row.is_sample ? 'curated_sample' : 'needs_review'),
    validationStatus: row.validation_status || undefined,
    validationErrors,
    aiMetadata
  };

  return {
    id: row.id,
    title: row.title,
    canonicalUrl: row.canonical_url,
    publisher: row.publisher,
    publishedAtUtc: row.published_at_utc,
    publishedAtIstFormatted: formatToIstDateTime(row.published_at_utc),
    ingestedAtUtc: row.ingested_at_utc,
    excerpt: row.excerpt || '',
    language: row.language || 'en',
    editionDateIndia: row.edition_date_india,
    isSample: Boolean(row.is_sample),
    contentHash: row.content_hash || undefined,
    aiProcessingStatus: (row.validation_status || row.ai_processing_status || 'pending') as AIProcessingStatus,
    sources,
    isBookmarked: Boolean(row.bookmark_saved_at),
    classification: {
      id: row.c_id || `c-${row.id}`,
      articleId: row.id,
      primarySubject: row.primary_subject,
      secondarySubjects,
      correlatedSubjects,
      papers,
      topicCorrelations,
      topic: row.topic || '',
      subtopic: row.subtopic || '',
      stage: row.stage || 'Prelims & Mains',
      paper: row.paper,
      syllabusCodes,
      officialSyllabusPhrase: row.official_syllabus_phrase || '',
      syllabusConnectionExplanation: row.syllabus_connection_explanation || '',
      importanceScore: row.importance_score || 3,
      importanceReason: row.importance_reason || '',
      tags,
      confidence: typeof row.confidence === 'number' ? row.confidence : 0.5,
      confidenceLevel: row.confidence_level || undefined,
      rationale: row.rationale || '',
      relevanceDecision: row.relevance_decision || undefined,
      relevanceReason: row.relevance_reason || undefined,
      needsReview: Boolean(row.c_needs_review),
      unmappedTopic: Boolean(row.unmapped_topic),
      evidenceRefs
    },
    studyAnalysis,
    staticBookMappings,
    previousQuestions
  };
}

export function getArticleByCanonicalUrl(canonicalUrl: string): Article | null {
  const db = getDb();
  const row = db.prepare(`SELECT id FROM articles WHERE canonical_url = ?`).get(canonicalUrl) as { id: string } | undefined;
  if (!row) return null;
  return getArticleById(row.id);
}

/**
 * Transactional save for an article and all related tables.
 * Preserves existing bookmarks, reports, and respects canonical_url uniqueness safely.
 */
export function saveArticle(article: Article): boolean {
  const db = getDb();
  const meta = article.studyAnalysis?.aiMetadata;

  db.exec('BEGIN IMMEDIATE;');
  try {
    // Check if an article already exists with this canonical URL so we preserve its stable ID
    const existingByUrl = db
      .prepare(`SELECT id FROM articles WHERE canonical_url = ?`)
      .get(article.canonicalUrl) as { id: string } | undefined;
    const effectiveId = existingByUrl?.id || article.id;

    db.prepare(`
      INSERT INTO articles (
        id, title, canonical_url, publisher, published_at_utc,
        ingested_at_utc, excerpt, language, edition_date_india,
        is_sample, importance_score, importance_reason, sources_json,
        content_hash, ai_processing_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(canonical_url) DO UPDATE SET
        title = excluded.title,
        publisher = excluded.publisher,
        published_at_utc = excluded.published_at_utc,
        ingested_at_utc = excluded.ingested_at_utc,
        excerpt = excluded.excerpt,
        sources_json = excluded.sources_json,
        importance_score = excluded.importance_score,
        importance_reason = excluded.importance_reason,
        content_hash = excluded.content_hash,
        ai_processing_status = excluded.ai_processing_status
    `).run(
      effectiveId,
      article.title,
      article.canonicalUrl,
      article.publisher,
      article.publishedAtUtc,
      article.ingestedAtUtc,
      article.excerpt,
      article.language || 'en',
      article.editionDateIndia,
      article.isSample ? 1 : 0,
      article.classification.importanceScore,
      article.classification.importanceReason,
      JSON.stringify(article.sources),
      article.contentHash || meta?.contentHash || null,
      article.aiProcessingStatus || meta?.validationStatus || 'pending'
    );

    db.prepare(`
      INSERT INTO classifications (
        id, article_id, primary_subject, secondary_subjects_json,
        correlated_subjects_json, papers_json, topic_correlations_json,
        topic, subtopic, stage, paper, syllabus_codes_json,
        official_syllabus_phrase, syllabus_connection_explanation,
        importance_score, importance_reason, tags_json, confidence, rationale,
        relevance_decision, relevance_reason, confidence_level,
        needs_review, unmapped_topic, evidence_refs_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(article_id) DO UPDATE SET
        primary_subject = excluded.primary_subject,
        secondary_subjects_json = excluded.secondary_subjects_json,
        correlated_subjects_json = excluded.correlated_subjects_json,
        papers_json = excluded.papers_json,
        topic_correlations_json = excluded.topic_correlations_json,
        topic = excluded.topic,
        subtopic = excluded.subtopic,
        stage = excluded.stage,
        paper = excluded.paper,
        syllabus_codes_json = excluded.syllabus_codes_json,
        official_syllabus_phrase = excluded.official_syllabus_phrase,
        syllabus_connection_explanation = excluded.syllabus_connection_explanation,
        importance_score = excluded.importance_score,
        importance_reason = excluded.importance_reason,
        tags_json = excluded.tags_json,
        confidence = excluded.confidence,
        rationale = excluded.rationale,
        relevance_decision = excluded.relevance_decision,
        relevance_reason = excluded.relevance_reason,
        confidence_level = excluded.confidence_level,
        needs_review = excluded.needs_review,
        unmapped_topic = excluded.unmapped_topic,
        evidence_refs_json = excluded.evidence_refs_json
    `).run(
      article.classification.id || `c-${effectiveId}`,
      effectiveId,
      article.classification.primarySubject,
      JSON.stringify(article.classification.secondarySubjects || []),
      JSON.stringify(article.classification.correlatedSubjects || [article.classification.primarySubject]),
      JSON.stringify(article.classification.papers || [article.classification.paper]),
      JSON.stringify(article.classification.topicCorrelations || []),
      article.classification.topic,
      article.classification.subtopic || '',
      article.classification.stage,
      article.classification.paper,
      JSON.stringify(article.classification.syllabusCodes || []),
      article.classification.officialSyllabusPhrase || '',
      article.classification.syllabusConnectionExplanation || '',
      article.classification.importanceScore,
      article.classification.importanceReason,
      JSON.stringify(article.classification.tags || []),
      article.classification.confidence,
      article.classification.rationale || '',
      article.classification.relevanceDecision || null,
      article.classification.relevanceReason || null,
      article.classification.confidenceLevel || null,
      article.classification.needsReview ? 1 : 0,
      article.classification.unmappedTopic ? 1 : 0,
      JSON.stringify(article.classification.evidenceRefs || [])
    );

    if (article.studyAnalysis) {
      const sa = article.studyAnalysis;
      db.prepare(`
        INSERT INTO study_analyses (
          id, article_id, quick_brief_json, why_it_matters_json,
          prelims_ready_json, mains_ready_json, essay_connection_json,
          quick_revision_json, citations_json, model_version,
          prompt_version, review_status,
          schema_version, syllabus_version, taxonomy_version, reference_bank_version,
          content_hash, cache_key, classifier_used, validation_status,
          validation_errors_json, needs_review, evidence_claims_json,
          token_usage_json, latency_ms, generated_at, ai_metadata_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(article_id) DO UPDATE SET
          quick_brief_json = excluded.quick_brief_json,
          why_it_matters_json = excluded.why_it_matters_json,
          prelims_ready_json = excluded.prelims_ready_json,
          mains_ready_json = excluded.mains_ready_json,
          essay_connection_json = excluded.essay_connection_json,
          quick_revision_json = excluded.quick_revision_json,
          citations_json = excluded.citations_json,
          model_version = excluded.model_version,
          prompt_version = excluded.prompt_version,
          review_status = excluded.review_status,
          schema_version = excluded.schema_version,
          syllabus_version = excluded.syllabus_version,
          taxonomy_version = excluded.taxonomy_version,
          reference_bank_version = excluded.reference_bank_version,
          content_hash = excluded.content_hash,
          cache_key = excluded.cache_key,
          classifier_used = excluded.classifier_used,
          validation_status = excluded.validation_status,
          validation_errors_json = excluded.validation_errors_json,
          needs_review = excluded.needs_review,
          evidence_claims_json = excluded.evidence_claims_json,
          token_usage_json = excluded.token_usage_json,
          latency_ms = excluded.latency_ms,
          generated_at = excluded.generated_at,
          ai_metadata_json = excluded.ai_metadata_json
      `).run(
        sa.id || `sa-${effectiveId}`,
        effectiveId,
        JSON.stringify(sa.quickBrief),
        JSON.stringify(sa.whyItMatters),
        JSON.stringify(sa.prelimsReady),
        JSON.stringify(sa.mainsReady),
        sa.essayConnection ? JSON.stringify(sa.essayConnection) : null,
        JSON.stringify(sa.quickRevision),
        JSON.stringify(sa.citations || []),
        sa.modelVersion || 'unknown',
        sa.promptVersion || 'unknown',
        sa.reviewStatus || (article.isSample ? 'curated_sample' : 'needs_review'),
        meta?.schemaVersion || null,
        meta?.syllabusVersion || null,
        meta?.taxonomyVersion || null,
        meta?.referenceBankVersion || null,
        meta?.contentHash || article.contentHash || null,
        meta?.cacheKey || null,
        meta?.classifierUsed || sa.modelVersion || null,
        meta?.validationStatus || sa.validationStatus || null,
        JSON.stringify(sa.validationErrors || meta?.validationErrors || []),
        meta?.needsReview ? 1 : 0,
        JSON.stringify(sa.evidenceClaims || []),
        meta?.tokenUsage ? JSON.stringify(meta.tokenUsage) : null,
        meta?.latencyMs ?? null,
        meta?.generatedAt || null,
        meta ? JSON.stringify(meta) : null
      );
    }

    db.prepare(`DELETE FROM static_mappings WHERE article_id = ?`).run(effectiveId);
    if (article.staticBookMappings && article.staticBookMappings.length > 0) {
      const insertStaticStmt = db.prepare(`
        INSERT INTO static_mappings (
          id, article_id, resource_name, edition, chapter_number,
          chapter_title, topic_title, verified, verification_source,
          verification_status_text, confidence, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      let mapIdx = 0;
      for (const sm of article.staticBookMappings) {
        mapIdx++;
        const stableId = sm.id || `map-${effectiveId}-${mapIdx}`;
        insertStaticStmt.run(
          stableId,
          effectiveId,
          sm.resourceName,
          sm.edition,
          sm.chapterNumber || null,
          sm.chapterTitle || null,
          sm.topicTitle || null,
          sm.verified ? 1 : 0,
          sm.verificationSource || null,
          sm.verificationStatusText,
          sm.confidence,
          sm.notes || null
        );
      }
    }

    db.prepare(`DELETE FROM article_pyqs WHERE article_id = ?`).run(effectiveId);
    if (article.previousQuestions && article.previousQuestions.length > 0) {
      const insertPyqStmt = db.prepare(`
        INSERT INTO article_pyqs (id, article_id, pyq_data_json)
        VALUES (?, ?, ?)
      `);

      for (const pq of article.previousQuestions) {
        insertPyqStmt.run(`apq-${effectiveId}-${pq.id}`, effectiveId, JSON.stringify(pq));
      }
    }

    db.exec('COMMIT;');
    return true;
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch {}
    throw err;
  }
}

export function toggleBookmark(articleId: string, notes?: string): boolean {
  const db = getDb();
  const existing = db.prepare(`SELECT saved_at FROM bookmarks WHERE article_id = ?`).get(articleId);

  if (existing) {
    db.prepare(`DELETE FROM bookmarks WHERE article_id = ?`).run(articleId);
    return false;
  }
  db.prepare(`INSERT INTO bookmarks (article_id, saved_at, notes) VALUES (?, ?, ?)`).run(
    articleId,
    new Date().toISOString(),
    notes || null
  );
  return true;
}

export function recordIngestionRun(run: IngestionRun) {
  const db = getDb();
  db.prepare(`
    INSERT INTO ingestion_runs (
      id, started_at_utc, completed_at_utc, status, per_source_status_json,
      total_ingested, error_message, queued_count, deferred_count,
      excluded_count, needs_review_count, failed_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    run.id,
    run.startedAtUtc,
    run.completedAtUtc,
    run.status,
    JSON.stringify(run.perSourceStatus),
    run.totalIngested,
    run.errorMessage || null,
    run.queuedCount ?? 0,
    run.deferredCount ?? 0,
    run.excludedCount ?? 0,
    run.needsReviewCount ?? 0,
    run.failedCount ?? 0
  );
}

export function getLastIngestionRun(): IngestionRun | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM ingestion_runs ORDER BY started_at_utc DESC LIMIT 1`).get() as Record<string, any> | undefined;
  if (!row) return null;

  return {
    id: row.id,
    startedAtUtc: row.started_at_utc,
    completedAtUtc: row.completed_at_utc,
    status: row.status,
    perSourceStatus: JSON.parse(row.per_source_status_json || '{}'),
    totalIngested: row.total_ingested,
    queuedCount: row.queued_count ?? 0,
    deferredCount: row.deferred_count ?? 0,
    excludedCount: row.excluded_count ?? 0,
    needsReviewCount: row.needs_review_count ?? 0,
    failedCount: row.failed_count ?? 0,
    errorMessage: row.error_message || undefined
  };
}

export function saveArticleReport(articleId: string, issueType: string, userNotes: string): boolean {
  const db = getDb();
  db.prepare(`
    INSERT INTO article_reports (id, article_id, issue_type, user_notes, reported_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    `rep-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    articleId,
    issueType,
    userNotes,
    new Date().toISOString()
  );
  return true;
}

export function getSources(): Source[] {
  const db = getDb();
  const rows = db.prepare(`SELECT * FROM sources ORDER BY type ASC, name ASC`).all() as Array<Record<string, any>>;
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    code: r.code,
    type: r.type,
    baseUrl: r.base_url,
    feedUrl: r.feed_url || undefined,
    reliabilityNotes: r.reliability_notes || '',
    enabled: Boolean(r.enabled),
    createdAt: r.created_at
  }));
}

// ----------------- RECLASSIFICATION JOB PERSISTENCE -----------------

export function saveReclassificationJob(job: ReclassificationJob): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO reclassification_jobs (
      id, started_at_utc, completed_at_utc, status, dry_run,
      batch_size, cursor_offset, total_count, processed_count,
      updated_count, skipped_count, failed_count, excluded_count,
      needs_review_count, last_error
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      completed_at_utc = excluded.completed_at_utc,
      status = excluded.status,
      cursor_offset = excluded.cursor_offset,
      total_count = excluded.total_count,
      processed_count = excluded.processed_count,
      updated_count = excluded.updated_count,
      skipped_count = excluded.skipped_count,
      failed_count = excluded.failed_count,
      excluded_count = excluded.excluded_count,
      needs_review_count = excluded.needs_review_count,
      last_error = excluded.last_error
  `).run(
    job.id,
    job.startedAtUtc,
    job.completedAtUtc || null,
    job.status,
    job.dryRun ? 1 : 0,
    job.batchSize,
    job.cursorOffset,
    job.totalCount,
    job.processedCount,
    job.updatedCount,
    job.skippedCount,
    job.failedCount,
    job.excludedCount,
    job.needsReviewCount,
    job.lastError || null
  );
}

export function getReclassificationJob(id: string): ReclassificationJob | null {
  const db = getDb();
  const r = db.prepare(`SELECT * FROM reclassification_jobs WHERE id = ?`).get(id) as Record<string, any> | undefined;
  if (!r) return null;
  return {
    id: r.id,
    startedAtUtc: r.started_at_utc,
    completedAtUtc: r.completed_at_utc || undefined,
    status: r.status,
    dryRun: Boolean(r.dry_run),
    batchSize: r.batch_size,
    cursorOffset: r.cursor_offset,
    totalCount: r.total_count,
    processedCount: r.processed_count,
    updatedCount: r.updated_count,
    skippedCount: r.skipped_count,
    failedCount: r.failed_count,
    excludedCount: r.excluded_count,
    needsReviewCount: r.needs_review_count,
    lastError: r.last_error || undefined
  };
}

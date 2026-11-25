// SQLite Database Engine using Node.js Built-in DatabaseSync (node:sqlite)
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import {
  Article,
  EditionInfo,
  IngestionRun,
  Source,
  StaticBookMapping,
  PreviousQuestion,
  StudyAnalysis,
  ArticleClassification,
  SubjectType,
  GSPaperType,
  SubjectCorrelation
} from './types';
import { getCurrentIndiaDateString, formatEditionDate, formatToIstDateTime } from './date-utils';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'upsc_affairs.sqlite');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    initSchema(dbInstance);
  }
  return dbInstance;
}

function initSchema(db: DatabaseSync) {
  // Enable WAL mode for high concurrency and performance
  db.exec(`PRAGMA journal_mode = WAL;`);
  db.exec(`PRAGMA synchronous = NORMAL;`);

  // Sources table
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
  `);

  // Articles table
  db.exec(`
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
  `);

  // Classifications table
  db.exec(`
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
      confidence REAL DEFAULT 0.9,
      rationale TEXT,
      FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_classifications_primary_subject ON classifications(primary_subject);
    CREATE INDEX IF NOT EXISTS idx_classifications_paper ON classifications(paper);
    CREATE INDEX IF NOT EXISTS idx_classifications_stage ON classifications(stage);
  `);

  try { db.exec(`ALTER TABLE classifications ADD COLUMN correlated_subjects_json TEXT;`); } catch {}
  try { db.exec(`ALTER TABLE classifications ADD COLUMN papers_json TEXT;`); } catch {}
  try { db.exec(`ALTER TABLE classifications ADD COLUMN topic_correlations_json TEXT;`); } catch {}

  // Study Analysis table
  db.exec(`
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
  `);

  // Static Book / Conceptual Pointers
  db.exec(`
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
  `);

  // Article Previous Questions link
  db.exec(`
    CREATE TABLE IF NOT EXISTS article_pyqs (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL,
      pyq_data_json TEXT NOT NULL,
      FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_article_pyqs_article_id ON article_pyqs(article_id);
  `);

  // User Bookmarks
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      article_id TEXT PRIMARY KEY,
      saved_at TEXT NOT NULL,
      notes TEXT,
      FOREIGN KEY(article_id) REFERENCES articles(id) ON DELETE CASCADE
    );
  `);

  // Ingestion Runs
  db.exec(`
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
  `);

  // Student Issue Reports
  db.exec(`
    CREATE TABLE IF NOT EXISTS article_reports (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL,
      issue_type TEXT NOT NULL,
      user_notes TEXT,
      reported_at TEXT NOT NULL,
      status TEXT DEFAULT 'pending'
    );
  `);

  // Seed default sources if empty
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
      feedUrl: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1',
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

  // If today has no articles recorded yet, include today's edition entry marked with 0 articles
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
      c.id as c_id, c.primary_subject, c.secondary_subjects_json,
      c.correlated_subjects_json, c.papers_json, c.topic_correlations_json,
      c.topic, c.subtopic, c.stage, c.paper, c.syllabus_codes_json,
      c.official_syllabus_phrase, c.syllabus_connection_explanation,
      c.tags_json, c.confidence, c.rationale,
      b.saved_at as bookmark_saved_at
    FROM articles a
    LEFT JOIN classifications c ON a.id = c.article_id
    LEFT JOIN bookmarks b ON a.id = b.article_id
    WHERE 1=1
  `;

  const params: any[] = [];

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

  if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
    const q = `%${filter.searchQuery.trim().toLowerCase()}%`;
    sql += ` AND (
      LOWER(a.title) LIKE ?
      OR LOWER(a.excerpt) LIKE ?
      OR LOWER(c.topic) LIKE ?
      OR LOWER(c.tags_json) LIKE ?
      OR LOWER(c.official_syllabus_phrase) LIKE ?
    )`;
    params.push(q, q, q, q, q);
  }

  sql += ` ORDER BY a.published_at_utc DESC`;

  const rows = db.prepare(sql).all(...params) as any[];

  return rows.map(r => {
    let sources = [];
    try { sources = JSON.parse(r.sources_json || '[]'); } catch { sources = []; }

    let secondarySubjects = [];
    try { secondarySubjects = JSON.parse(r.secondary_subjects_json || '[]'); } catch { secondarySubjects = []; }

    let correlatedSubjects = [r.primary_subject];
    try {
      if (r.correlated_subjects_json) {
        correlatedSubjects = JSON.parse(r.correlated_subjects_json);
      } else if (r.secondary_subjects_json) {
        correlatedSubjects = [r.primary_subject, ...JSON.parse(r.secondary_subjects_json)];
      }
    } catch {}

    let papers = [r.paper || 'GS II'];
    try {
      if (r.papers_json) {
        papers = JSON.parse(r.papers_json);
      }
    } catch {}

    let topicCorrelations = [];
    try {
      if (r.topic_correlations_json) {
        topicCorrelations = JSON.parse(r.topic_correlations_json);
      }
    } catch {}

    let syllabusCodes = [];
    try { syllabusCodes = JSON.parse(r.syllabus_codes_json || '[]'); } catch { syllabusCodes = []; }

    let tags = [];
    try { tags = JSON.parse(r.tags_json || '[]'); } catch { tags = []; }

    const article: Article = {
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
        paper: r.paper || 'GS II',
        syllabusCodes,
        officialSyllabusPhrase: r.official_syllabus_phrase || '',
        syllabusConnectionExplanation: r.syllabus_connection_explanation || '',
        importanceScore: r.importance_score || 3,
        importanceReason: r.importance_reason || '',
        tags,
        confidence: r.confidence || 0.9,
        rationale: r.rationale || ''
      },
      // Minimal placeholders for list view; full details loaded in getArticleById
      studyAnalysis: {} as any,
      staticBookMappings: [],
      previousQuestions: []
    };

    return article;
  });
}

export function getArticleById(id: string): Article | null {
  const db = getDb();
  const row = db.prepare(`
    SELECT
      a.id, a.title, a.canonical_url, a.publisher, a.published_at_utc,
      a.ingested_at_utc, a.excerpt, a.language, a.edition_date_india,
      a.is_sample, a.importance_score, a.importance_reason, a.sources_json,
      c.id as c_id, c.primary_subject, c.secondary_subjects_json,
      c.correlated_subjects_json, c.papers_json, c.topic_correlations_json,
      c.topic, c.subtopic, c.stage, c.paper, c.syllabus_codes_json,
      c.official_syllabus_phrase, c.syllabus_connection_explanation,
      c.tags_json, c.confidence, c.rationale,
      b.saved_at as bookmark_saved_at,
      s.quick_brief_json, s.why_it_matters_json, s.prelims_ready_json,
      s.mains_ready_json, s.essay_connection_json, s.quick_revision_json,
      s.citations_json, s.model_version, s.prompt_version, s.review_status
    FROM articles a
    LEFT JOIN classifications c ON a.id = c.article_id
    LEFT JOIN bookmarks b ON a.id = b.article_id
    LEFT JOIN study_analyses s ON a.id = s.article_id
    WHERE a.id = ?
  `).get(id) as any;

  if (!row) return null;

  // Static mappings
  const staticRows = db.prepare(`
    SELECT * FROM static_mappings WHERE article_id = ?
  `).all(id) as any[];

  const staticBookMappings: StaticBookMapping[] = staticRows.map(sr => ({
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

  // PYQs
  const pyqRows = db.prepare(`
    SELECT pyq_data_json FROM article_pyqs WHERE article_id = ?
  `).all(id) as any[];

  const previousQuestions: PreviousQuestion[] = pyqRows.map(pr => {
    try {
      return JSON.parse(pr.pyq_data_json);
    } catch {
      return null;
    }
  }).filter(Boolean);

  let sources = [];
  try { sources = JSON.parse(row.sources_json || '[]'); } catch { sources = []; }

  let secondarySubjects = [];
  try { secondarySubjects = JSON.parse(row.secondary_subjects_json || '[]'); } catch { secondarySubjects = []; }

  let correlatedSubjects: SubjectType[] = [];
  try { correlatedSubjects = JSON.parse(row.correlated_subjects_json || '[]'); } catch { correlatedSubjects = []; }
  if (correlatedSubjects.length === 0 && row.primary_subject) {
    correlatedSubjects = [row.primary_subject, ...(secondarySubjects || [])];
  }

  let papers: GSPaperType[] = [];
  try { papers = JSON.parse(row.papers_json || '[]'); } catch { papers = []; }
  if (papers.length === 0 && row.paper) {
    papers = [row.paper];
  }

  let topicCorrelations: SubjectCorrelation[] = [];
  try { topicCorrelations = JSON.parse(row.topic_correlations_json || '[]'); } catch { topicCorrelations = []; }

  let syllabusCodes = [];
  try { syllabusCodes = JSON.parse(row.syllabus_codes_json || '[]'); } catch { syllabusCodes = []; }

  let tags = [];
  try { tags = JSON.parse(row.tags_json || '[]'); } catch { tags = []; }

  // Parse study analysis
  let quickBrief = { factualSummary: '', whatHappened: '', whoAffected: '', whereWhen: '', whyInEdition: '' };
  try { if (row.quick_brief_json) quickBrief = JSON.parse(row.quick_brief_json); } catch {}

  let whyItMatters = { underlyingIssue: '', currentSignificance: '', reportedFactVsAnalysis: '', uncertaintiesAndContext: '' };
  try { if (row.why_it_matters_json) whyItMatters = JSON.parse(row.why_it_matters_json); } catch {}

  let prelimsReady = { staticConcepts: [], keyFacts: [], institutionsOrLaws: [], commonConfusions: [] };
  try { if (row.prelims_ready_json) prelimsReady = JSON.parse(row.prelims_ready_json); } catch {}

  let mainsReady = {
    gsPaper: row.paper || 'GS II',
    syllabusHeading: '',
    dimensions: [],
    answerFramework: { introduction: '', bodyPoints: [], practicalWayForward: '', conclusion: '', suggestedWordLimit: '250 words', suggestedTime: '15 mins' },
    stakeholderImpacts: [],
    practicalWayForward: []
  };
  try { if (row.mains_ready_json) mainsReady = JSON.parse(row.mains_ready_json); } catch {}

  let essayConnection: any = undefined;
  try { if (row.essay_connection_json) essayConnection = JSON.parse(row.essay_connection_json); } catch {}

  let quickRevision = { coreIssue: '', staticLink: '', prelimsTakeaway: '', mainsAngle: '', keyCaveat: '' };
  try { if (row.quick_revision_json) quickRevision = JSON.parse(row.quick_revision_json); } catch {}

  let citations = [];
  try { if (row.citations_json) citations = JSON.parse(row.citations_json); } catch {}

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
    modelVersion: row.model_version || 'curated-editorial-v1',
    promptVersion: row.prompt_version || 'syllabus-rubric-v2',
    reviewStatus: row.review_status || 'verified'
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
      paper: row.paper || 'GS II',
      syllabusCodes,
      officialSyllabusPhrase: row.official_syllabus_phrase || '',
      syllabusConnectionExplanation: row.syllabus_connection_explanation || '',
      importanceScore: row.importance_score || 3,
      importanceReason: row.importance_reason || '',
      tags,
      confidence: row.confidence || 0.9,
      rationale: row.rationale || ''
    },
    studyAnalysis,
    staticBookMappings,
    previousQuestions
  };
}

export function saveArticle(article: Article): boolean {
  const db = getDb();

  const insertArticleStmt = db.prepare(`
    INSERT INTO articles (
      id, title, canonical_url, publisher, published_at_utc,
      ingested_at_utc, excerpt, language, edition_date_india,
      is_sample, importance_score, importance_reason, sources_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(canonical_url) DO UPDATE SET
      title = excluded.title,
      publisher = excluded.publisher,
      published_at_utc = excluded.published_at_utc,
      ingested_at_utc = excluded.ingested_at_utc,
      excerpt = excluded.excerpt,
      sources_json = excluded.sources_json
  `);

  insertArticleStmt.run(
    article.id,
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
    JSON.stringify(article.sources)
  );

  // Classification
  const insertClassificationStmt = db.prepare(`
    INSERT INTO classifications (
      id, article_id, primary_subject, secondary_subjects_json,
      correlated_subjects_json, papers_json, topic_correlations_json,
      topic, subtopic, stage, paper, syllabus_codes_json,
      official_syllabus_phrase, syllabus_connection_explanation,
      importance_score, importance_reason, tags_json, confidence, rationale
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      rationale = excluded.rationale
  `);

  insertClassificationStmt.run(
    article.classification.id,
    article.id,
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
    article.classification.rationale || ''
  );

  // Study Analysis
  if (article.studyAnalysis) {
    const insertStudyStmt = db.prepare(`
      INSERT INTO study_analyses (
        id, article_id, quick_brief_json, why_it_matters_json,
        prelims_ready_json, mains_ready_json, essay_connection_json,
        quick_revision_json, citations_json, model_version,
        prompt_version, review_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        review_status = excluded.review_status
    `);

    insertStudyStmt.run(
      article.studyAnalysis.id || `sa-${article.id}`,
      article.id,
      JSON.stringify(article.studyAnalysis.quickBrief),
      JSON.stringify(article.studyAnalysis.whyItMatters),
      JSON.stringify(article.studyAnalysis.prelimsReady),
      JSON.stringify(article.studyAnalysis.mainsReady),
      article.studyAnalysis.essayConnection ? JSON.stringify(article.studyAnalysis.essayConnection) : null,
      JSON.stringify(article.studyAnalysis.quickRevision),
      JSON.stringify(article.studyAnalysis.citations || []),
      article.studyAnalysis.modelVersion || 'v1',
      article.studyAnalysis.promptVersion || 'v1',
      article.studyAnalysis.reviewStatus || 'verified'
    );
  }

  // Static Book Mappings
  db.prepare(`DELETE FROM static_mappings WHERE article_id = ?`).run(article.id);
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
      const uniqueMappingId = `map-${article.id}-${mapIdx}-${sm.resourceName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;
      insertStaticStmt.run(
        uniqueMappingId,
        article.id,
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

  // PYQs
  db.prepare(`DELETE FROM article_pyqs WHERE article_id = ?`).run(article.id);
  if (article.previousQuestions && article.previousQuestions.length > 0) {
    const insertPyqStmt = db.prepare(`
      INSERT INTO article_pyqs (id, article_id, pyq_data_json)
      VALUES (?, ?, ?)
    `);

    for (const pq of article.previousQuestions) {
      insertPyqStmt.run(`apq-${article.id}-${pq.id}`, article.id, JSON.stringify(pq));
    }
  }

  return true;
}

export function toggleBookmark(articleId: string, notes?: string): boolean {
  const db = getDb();
  const existing = db.prepare(`SELECT saved_at FROM bookmarks WHERE article_id = ?`).get(articleId);

  if (existing) {
    db.prepare(`DELETE FROM bookmarks WHERE article_id = ?`).run(articleId);
    return false; // Removed
  } else {
    db.prepare(`INSERT INTO bookmarks (article_id, saved_at, notes) VALUES (?, ?, ?)`).run(
      articleId,
      new Date().toISOString(),
      notes || null
    );
    return true; // Added
  }
}

export function recordIngestionRun(run: IngestionRun) {
  const db = getDb();
  db.prepare(`
    INSERT INTO ingestion_runs (id, started_at_utc, completed_at_utc, status, per_source_status_json, total_ingested, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    run.id,
    run.startedAtUtc,
    run.completedAtUtc,
    run.status,
    JSON.stringify(run.perSourceStatus),
    run.totalIngested,
    run.errorMessage || null
  );
}

export function getLastIngestionRun(): IngestionRun | null {
  const db = getDb();
  const row = db.prepare(`
    SELECT * FROM ingestion_runs ORDER BY started_at_utc DESC LIMIT 1
  `).get() as any;

  if (!row) return null;

  return {
    id: row.id,
    startedAtUtc: row.started_at_utc,
    completedAtUtc: row.completed_at_utc,
    status: row.status,
    perSourceStatus: JSON.parse(row.per_source_status_json || '{}'),
    totalIngested: row.total_ingested,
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
  const rows = db.prepare(`SELECT * FROM sources ORDER BY type ASC, name ASC`).all() as any[];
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

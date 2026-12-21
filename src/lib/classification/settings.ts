// Server-Only Classifier Settings Management
// API keys are loaded STRICTLY from server-side environment variables (.env.local / host env).
// Users never enter or persist API keys through the UI or API.

import { getDb } from '../db';
import { normalizeModelName } from '../ai/gemini-client';

export interface ClassifierConfig {
  provider: 'gemini' | 'deterministic-rules';
  geminiApiKey?: string;
  keyConfigured: boolean;
  modelName: string;
  fastModel: string;
  synthesisModel: string;
  chatModel: string;
  autoClassifyNew: boolean;
  updatedAt?: string;
}

export interface PublicClassifierConfig {
  provider: 'gemini' | 'deterministic-rules';
  hasGeminiKey: boolean;
  adminAuthRequired: boolean;
  modelName: string;
  fastModel: string;
  synthesisModel: string;
  chatModel: string;
  autoClassifyNew: boolean;
  updatedAt?: string;
}

const DEFAULT_MODEL = 'gemini-flash-lite-latest';

function readSettingsMap(): Map<string, { value: string; updatedAt: string }> {
  const map = new Map<string, { value: string; updatedAt: string }>();
  try {
    const db = getDb();
    const rows = db.prepare(`SELECT key, value, updated_at FROM app_settings`).all() as Array<{
      key: string;
      value: string;
      updated_at: string;
    }>;
    for (const r of rows) {
      map.set(r.key, { value: r.value, updatedAt: r.updated_at });
    }
  } catch {
    // Table may not exist before initial migration
  }
  return map;
}

function upsertSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `).run(key, value, new Date().toISOString());
}

export function getClassifierConfig(): ClassifierConfig {
  const stored = readSettingsMap();

  // API key comes exclusively from server environment variables (.env.local / hosting env)
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.AI_API_KEY ||
    ''
  ).trim();

  const storedModel = stored.get('model_name')?.value;
  const storedFast = stored.get('fast_model')?.value;
  const storedSynthesis = stored.get('synthesis_model')?.value;
  const storedChat = stored.get('chat_model')?.value;
  const storedAuto = stored.get('auto_classify_new')?.value;
  const storedProvider = stored.get('provider')?.value;

  const modelName = normalizeModelName(
    storedModel || process.env.AI_MODEL_NAME || process.env.AI_MODEL_FAST || DEFAULT_MODEL
  );
  const fastModel = normalizeModelName(
    storedFast || process.env.AI_MODEL_FAST || modelName
  );
  const synthesisModel = normalizeModelName(
    storedSynthesis || process.env.AI_MODEL_SYNTHESIS || modelName
  );
  const chatModel = normalizeModelName(
    storedChat || process.env.AI_MODEL_CHAT || fastModel
  );

  const autoClassifyNew = storedAuto !== undefined ? storedAuto === 'true' : true;

  const desiredProvider =
    storedProvider === 'deterministic-rules' || storedProvider === 'gemini'
      ? storedProvider
      : apiKey
      ? 'gemini'
      : 'deterministic-rules';

  const effectiveProvider: 'gemini' | 'deterministic-rules' =
    desiredProvider === 'gemini' && apiKey ? 'gemini' : 'deterministic-rules';

  return {
    provider: effectiveProvider,
    geminiApiKey: apiKey || undefined,
    keyConfigured: Boolean(apiKey),
    modelName,
    fastModel,
    synthesisModel,
    chatModel,
    autoClassifyNew,
    updatedAt: stored.get('model_name')?.updatedAt || stored.get('provider')?.updatedAt
  };
}

export function getPublicClassifierConfig(): PublicClassifierConfig {
  const cfg = getClassifierConfig();
  return {
    provider: cfg.provider,
    hasGeminiKey: cfg.keyConfigured,
    adminAuthRequired: Boolean((process.env.ADMIN_API_SECRET || '').trim()),
    modelName: cfg.modelName,
    fastModel: cfg.fastModel,
    synthesisModel: cfg.synthesisModel,
    chatModel: cfg.chatModel,
    autoClassifyNew: cfg.autoClassifyNew,
    updatedAt: cfg.updatedAt
  };
}

export interface SaveConfigInput {
  provider?: 'gemini' | 'deterministic-rules';
  modelName?: string;
  fastModel?: string;
  synthesisModel?: string;
  chatModel?: string;
  autoClassifyNew?: boolean;
}

export interface SaveConfigResult {
  saved: boolean;
  message: string;
  config: PublicClassifierConfig;
}

export function saveClassifierConfig(input: SaveConfigInput): SaveConfigResult {
  if (input.provider === 'gemini' || input.provider === 'deterministic-rules') {
    upsertSetting('provider', input.provider);
  }
  if (typeof input.modelName === 'string' && input.modelName.trim()) {
    upsertSetting('model_name', normalizeModelName(input.modelName));
  }
  if (typeof input.fastModel === 'string' && input.fastModel.trim()) {
    upsertSetting('fast_model', normalizeModelName(input.fastModel));
  }
  if (typeof input.synthesisModel === 'string' && input.synthesisModel.trim()) {
    upsertSetting('synthesis_model', normalizeModelName(input.synthesisModel));
  }
  if (typeof input.chatModel === 'string' && input.chatModel.trim()) {
    upsertSetting('chat_model', normalizeModelName(input.chatModel));
  }
  if (typeof input.autoClassifyNew === 'boolean') {
    upsertSetting('auto_classify_new', String(input.autoClassifyNew));
  }

  return {
    saved: true,
    message: 'AI preferences saved on server.',
    config: getPublicClassifierConfig()
  };
}

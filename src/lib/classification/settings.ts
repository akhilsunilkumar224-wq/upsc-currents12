// Classifier Settings and Key Management
import { getDb } from '../db';

export interface ClassifierConfig {
  provider: 'gemini' | 'academic-rubric';
  geminiApiKey?: string;
  modelName: string;
  autoClassifyNew: boolean;
}

export function getClassifierConfig(): ClassifierConfig {
  const db = getDb();

  // Create settings table if not exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const getSetting = (k: string) => {
    const row = db.prepare('SELECT value FROM system_settings WHERE key = ?').get(k) as { value: string } | undefined;
    return row?.value;
  };

  const storedKey = getSetting('gemini_api_key');
  const envKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.AI_API_KEY;
  const apiKey = storedKey || envKey || '';

  const modelName = getSetting('gemini_model_name') || process.env.AI_MODEL_NAME || 'gemini-flash-lite-latest';
  const provider = (getSetting('ai_provider') as any) || (apiKey ? 'gemini' : 'academic-rubric');
  const autoClassifyNew = getSetting('auto_classify_new') !== 'false';

  return {
    provider,
    geminiApiKey: apiKey,
    modelName,
    autoClassifyNew
  };
}

export function saveClassifierConfig(config: Partial<ClassifierConfig>) {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const setSetting = (k: string, v: string) => {
    db.prepare(`
      INSERT INTO system_settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(k, v);
  };

  if (config.geminiApiKey !== undefined) {
    setSetting('gemini_api_key', config.geminiApiKey.trim());
  }
  if (config.modelName !== undefined) {
    setSetting('gemini_model_name', config.modelName);
  }
  if (config.provider !== undefined) {
    setSetting('ai_provider', config.provider);
  }
  if (config.autoClassifyNew !== undefined) {
    setSetting('auto_classify_new', String(config.autoClassifyNew));
  }
}

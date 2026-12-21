// Browser-only helper for each visitor's personal Gemini model preference (localStorage).
// Never stores secrets or API keys, and never overwrites server-wide defaults for other users.

import { isAllowedUserGeminiModel } from './ai/gemini-models';

const MODEL_STORAGE_KEY = 'gyan_khosh_user_gemini_model';

export function getUserPreferredModel(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = (window.localStorage.getItem(MODEL_STORAGE_KEY) || '').trim();
    return isAllowedUserGeminiModel(raw) ? raw : '';
  } catch {
    return '';
  }
}

export function setUserPreferredModel(model: string): boolean {
  if (typeof window === 'undefined') return false;
  const normalized = model.trim().replace(/^models\//, '');
  if (!isAllowedUserGeminiModel(normalized)) return false;
  try {
    window.localStorage.setItem(MODEL_STORAGE_KEY, normalized);
    return true;
  } catch {
    return false;
  }
}

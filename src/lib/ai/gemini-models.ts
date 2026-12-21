// Public allowlist of user-selectable Google Gemini text models.
// Shared between client UI and server chat route so users can choose their own model safely
// without modifying global server configuration or passing arbitrary model strings.

export const ALLOWED_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-flash-latest',
  'gemini-flash-lite-latest'
] as const;

export type AllowedGeminiModel = (typeof ALLOWED_GEMINI_MODELS)[number];

export function isAllowedUserGeminiModel(model: unknown): model is AllowedGeminiModel {
  if (typeof model !== 'string') return false;
  const normalized = model.trim().replace(/^models\//, '');
  return (ALLOWED_GEMINI_MODELS as readonly string[]).includes(normalized);
}

/**
 * Returns the user's requested model ONLY if it is in the strict allowlist;
 * otherwise falls back to the server-configured default model.
 */
export function resolveUserChatModel(requested: unknown, serverFallback: string): string {
  if (isAllowedUserGeminiModel(requested)) {
    return requested.trim().replace(/^models\//, '');
  }
  return serverFallback;
}

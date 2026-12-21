// Browser-only helper for optional admin credential header (sessionStorage only).
// Never logs, hardcodes, or sends credentials in URL query parameters.

const STORAGE_KEY = 'gyan_khosh_admin_key';

export function getStoredAdminKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.sessionStorage.getItem(STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setStoredAdminKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = key.trim();
    if (trimmed) {
      window.sessionStorage.setItem(STORAGE_KEY, trimmed);
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearStoredAdminKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getAdminAuthHeaders(
  extra?: Record<string, string>,
  overrideKey?: string
): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const key = (overrideKey !== undefined ? overrideKey : getStoredAdminKey()).trim();
  if (key) {
    headers['x-admin-key'] = key;
  }
  return headers;
}

// Security Utilities: Prompt-Injection Isolation, Admin Auth Guard, Rate Limiting, Secret Sanitization
import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';

const MAX_ARTICLE_TEXT_CHARS = 6000;
const MAX_CHAT_MESSAGE_CHARS = 1500;
const MAX_HISTORY_TURNS = 6;
const MAX_HISTORY_TURN_CHARS = 1200;

/**
 * Strips control characters, neutralizes closing delimiter collisions, and caps length.
 */
export function sanitizeUntrustedText(input: string, maxChars: number = MAX_ARTICLE_TEXT_CHARS): string {
  if (!input) return '';
  const cleaned = input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?untrusted_article_data[^>]*>/gi, '[stripped-tag]')
    .replace(/<\/?untrusted_user_input[^>]*>/gi, '[stripped-tag]')
    .replace(/\r\n/g, '\n')
    .trim();

  if (cleaned.length <= maxChars) return cleaned;
  return cleaned.slice(0, maxChars);
}

export function wrapUntrustedArticleData(label: string, content: string, maxChars: number = MAX_ARTICLE_TEXT_CHARS): string {
  const safe = sanitizeUntrustedText(content, maxChars);
  return `<untrusted_article_data field="${label}">\n${safe}\n</untrusted_article_data>`;
}

export function sanitizeChatMessage(text: string): string {
  return sanitizeUntrustedText(text, MAX_CHAT_MESSAGE_CHARS);
}

export function boundChatHistory(
  history: unknown
): Array<{ role: 'user' | 'model'; text: string }> {
  if (!Array.isArray(history)) return [];
  const valid: Array<{ role: 'user' | 'model'; text: string }> = [];

  for (const item of history) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role === 'user' || role === 'model') && typeof text === 'string' && text.trim()) {
      valid.push({
        role,
        text: sanitizeUntrustedText(text, MAX_HISTORY_TURN_CHARS)
      });
    }
  }

  return valid.slice(-MAX_HISTORY_TURNS);
}

/**
 * Redacts potential API keys / secrets from error messages and log output.
 */
export function sanitizeErrorMessage(err: unknown, fallback: string = 'Internal processing error'): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
      ? err
      : fallback;

  return raw
    .replace(/key=[A-Za-z0-9._-]+/gi, 'key=[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
    .replace(/AQ\.[0-9A-Za-z._-]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .slice(0, 300);
}

/**
 * Timing-safe string equality check.
 */
function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface AuthCheckResult {
  allowed: boolean;
  status?: number;
  error?: string;
}

/**
 * Protects expensive/admin endpoints (reclassify, settings writes, production ingest).
 * - If ADMIN_API_SECRET is configured: always requires matching Bearer token or x-admin-key header.
 * - If ADMIN_API_SECRET is NOT configured:
 *   - In production (NODE_ENV === 'production'): FAILS CLOSED (503).
 *   - In local development: allows local calls unless strict=true.
 */
export function requireAdminAuth(
  request: Request | NextRequest,
  options?: { allowDevWithoutSecret?: boolean }
): AuthCheckResult {
  const secret = (process.env.ADMIN_API_SECRET || '').trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (!secret) {
    if (!isProduction && (options?.allowDevWithoutSecret ?? true)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      status: 503,
      error: 'Admin endpoint is disabled because ADMIN_API_SECRET is not configured on the server.'
    };
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerKey = (request.headers.get('x-admin-key') || '').trim();
  const supplied = bearerToken || headerKey;

  if (!supplied || !timingSafeEqualStr(supplied, secret)) {
    return {
      allowed: false,
      status: 401,
      error: 'Unauthorized: valid admin credential required.'
    };
  }

  return { allowed: true };
}

/**
 * Extracts best-effort client identifier for rate limiting.
 */
export function getClientKey(request: Request | NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || 'unknown';
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'local';
}

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Lightweight in-memory sliding-window rate limiter.
 * Note: For multi-instance production deployments, back this with Redis/Upstash.
 */
export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number = 60_000
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  const existing = rateBuckets.get(bucketKey) || { timestamps: [] };
  existing.timestamps = existing.timestamps.filter(ts => ts > cutoff);

  if (existing.timestamps.length >= maxRequests) {
    const oldest = existing.timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(bucketKey, existing);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  existing.timestamps.push(now);
  rateBuckets.set(bucketKey, existing);

  // Periodic light cleanup so map doesn't grow unboundedly
  if (rateBuckets.size > 2000) {
    for (const [k, b] of rateBuckets.entries()) {
      if (b.timestamps.every(ts => ts <= cutoff)) {
        rateBuckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.timestamps.length),
    retryAfterSec: 0
  };
}

export function resetRateLimitsForTest() {
  rateBuckets.clear();
}

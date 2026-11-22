// Date and Timezone Utilities for UPSC CSE Daily Edition
// Canonical Timezone is strictly 'Asia/Kolkata' (IST, UTC+05:30)

export const TIMEZONE_IST = 'Asia/Kolkata';

/**
 * Returns the current date in Asia/Kolkata in YYYY-MM-DD format.
 */
export function getCurrentIndiaDateString(): string {
  const now = new Date();
  return getIndiaDateString(now);
}

/**
 * Converts any Date object or ISO string to the Asia/Kolkata edition date (YYYY-MM-DD).
 * Daily edition window: 00:00:00 inclusive to 00:00:00 exclusive the next day in Asia/Kolkata.
 * E.g., UTC 2026-11-21T18:45:00Z is 2026-11-22T00:15:00+05:30 -> edition date 2026-11-22.
 */
export function getIndiaDateString(dateInput: Date | string | number): string {
  const date = typeof dateInput === 'string' || typeof dateInput === 'number'
    ? new Date(dateInput)
    : dateInput;

  if (isNaN(date.getTime())) {
    // Fallback if invalid
    const fallback = new Date();
    return formatToYYYYMMDD(fallback, TIMEZONE_IST);
  }

  return formatToYYYYMMDD(date, TIMEZONE_IST);
}

/**
 * Formats a Date object using Intl.DateTimeFormat in Asia/Kolkata
 */
function formatToYYYYMMDD(date: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date); // en-CA gives YYYY-MM-DD directly
}

/**
 * Formats an ISO UTC date string into human-readable Indian Standard Time (IST).
 * E.g., "22 Nov 2026, 08:30 PM IST"
 */
export function formatToIstDateTime(dateInput: Date | string | number | null | undefined): string {
  if (!dateInput) return 'Time not available';
  const date = typeof dateInput === 'string' || typeof dateInput === 'number'
    ? new Date(dateInput)
    : dateInput;

  if (isNaN(date.getTime())) return 'Invalid date';

  const options: Intl.DateTimeFormatOptions = {
    timeZone: TIMEZONE_IST,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };

  const formatted = new Intl.DateTimeFormat('en-IN', options).format(date);
  return `${formatted} IST`;
}

/**
 * Formats an edition date (YYYY-MM-DD) into display string like "Sunday, 22 November 2026"
 */
export function formatEditionDate(yyyyMmDd: string): string {
  if (!yyyyMmDd || !/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) {
    return yyyyMmDd || 'Current Edition';
  }

  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  // Construct noon UTC for this day to avoid boundary drift
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'UTC', // Using noon UTC directly maps to the intended Y-M-D
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  };

  return new Intl.DateTimeFormat('en-IN', options).format(date);
}

/**
 * Checks if a given YYYY-MM-DD matches today's date in Asia/Kolkata
 */
export function isTodayInIndia(yyyyMmDd: string): boolean {
  return yyyyMmDd === getCurrentIndiaDateString();
}

/**
 * Calculates human relative time (e.g. "2 hours ago", "Yesterday")
 */
export function getRelativeTimeIST(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return `${Math.floor(diffSec / 86400)}d ago`;
}

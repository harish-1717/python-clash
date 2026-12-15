export const COMPETITION_DURATION_MS = (1 * 3600 + 0 * 60 + 30) * 1000; // 01:00:30
export const COMPETITION_DURATION_LABEL = '01:00:30';

/**
 * Converts Firestore Timestamp, Date, or epoch milliseconds to Date.
 */
export function toDateSafe(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === 'function') {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

export function toMillisSafe(value) {
  const d = toDateSafe(value);
  return d ? d.getTime() : null;
}

/**
 * Formats remaining milliseconds as HH:MM:SS.
 */
export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

/**
 * Formats any timestamp in Indian Standard Time (Asia/Kolkata):
 * e.g. "14 Dec 2026, 07:30:45 PM IST"
 */
export function formatIST(value) {
  const date = toDateSafe(value);
  if (!date) return '—';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).formatToParts(date);

  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  const dayPeriod = get('dayPeriod').toUpperCase();
  return `${get('day')} ${get('month')} ${get('year')}, ${get('hour')}:${get('minute')}:${get('second')} ${dayPeriod} IST`;
}

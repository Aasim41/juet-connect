const IST_TIMEZONE = 'Asia/Kolkata';

export function formatIstDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Date TBD';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatIstDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Date TBD';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatIstTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Returns a full, exact IST timestamp (never relative "ago" strings) so
 * notices, replies, notifications and logs always show unambiguous times.
 */
export function formatIstTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Time TBD';
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)} IST`;
}

export function formatRelativeTime(iso: string): string {
  return formatIstTimestamp(iso);
}

/**
 * Parses an HTML datetime-local string explicitly as Asia/Kolkata (+05:30),
 * never using the browser's local timezone.
 */
export function parseIstDateTimeLocal(localValue: string): string {
  const trimmed = localValue.trim();
  if (!trimmed) return '';
  const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  return new Date(`${withSeconds}+05:30`).toISOString();
}

export function formatPaise(paise: number): string {
  if (paise <= 0) return 'Free';
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees : rupees.toFixed(2)}`;
}

/**
 * Pure countdown helper synced against an explicit reference timestamp (nowMs)
 * so upcoming annual events display accurate expected timing.
 */
export function formatCountdownLabel(dateIsoOrYmd: string, nowMs: number): string {
  const normalized = dateIsoOrYmd.length === 10 ? `${dateIsoOrYmd}T00:00:00+05:30` : dateIsoOrYmd;
  const targetMs = new Date(normalized).getTime();
  if (Number.isNaN(targetMs)) return '';
  const diffDays = Math.ceil((targetMs - nowMs) / 86_400_000);
  if (diffDays < 0) return 'Ended';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 45) return `In ~${diffDays}d`;
  const months = Math.round(diffDays / 30);
  return `In ~${months} mo`;
}

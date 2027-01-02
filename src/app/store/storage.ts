import type { QuietHours } from '../../lib/types';

export const THEME_MODE_KEY = 'juet-connect-v2-theme-mode';
export const USER_STORAGE_KEY = 'juet-connect-v2-user';
export const MEMBERSHIPS_STORAGE_KEY = 'juet-connect-v2-memberships';
export const REPLIES_STORAGE_KEY = 'juet-connect-v2-replies';
export const READS_STORAGE_KEY = 'juet-connect-v2-reads';
export const POSTS_STORAGE_KEY = 'juet-connect-v2-posts';
export const EVENTS_STORAGE_KEY = 'juet-connect-v2-events';
export const REGISTRATIONS_STORAGE_KEY = 'juet-connect-v2-registrations';
export const TEAMS_STORAGE_KEY = 'juet-connect-v2-teams';
export const NOTIFICATIONS_STORAGE_KEY = 'juet-connect-v2-notifications';
export const REPORTS_STORAGE_KEY = 'juet-connect-v2-reports';
export const AUDIT_STORAGE_KEY = 'juet-connect-v2-audit';
export const CLUBS_STORAGE_KEY = 'juet-connect-v2-clubs';
export const EDITIONS_STORAGE_KEY = 'juet-connect-v2-editions';
export const ROLE_REQUESTS_STORAGE_KEY = 'juet-connect-v2-role-requests';
export const QUIET_HOURS_STORAGE_KEY = 'juet-connect-v2-quiet-hours';
export const BOOKMARKS_STORAGE_KEY = 'juet-connect-v2-bookmarks';
export const EVENT_FEEDBACK_STORAGE_KEY = 'juet-connect-v2-event-feedback';

export const DEFAULT_QUIET_HOURS: QuietHours = {
  enabled: false,
  start: '23:00',
  end: '07:00',
};

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function isWithinQuietHours(qh: QuietHours): boolean {
  if (!qh.enabled) return false;
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const hh = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const mm = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const nowMin = hh * 60 + mm;
    const [sh, sm] = qh.start.split(':').map((n) => Number(n) || 0);
    const [eh, em] = qh.end.split(':').map((n) => Number(n) || 0);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (startMin === endMin) return false;
    return startMin < endMin
      ? nowMin >= startMin && nowMin < endMin
      : nowMin >= startMin || nowMin < endMin;
  } catch {
    return false;
  }
}

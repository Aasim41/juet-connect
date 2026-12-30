/**
 * Lightweight, zero-PII runtime crash telemetry for JUET Connect.
 * - Scrubs emails, Indian phone numbers, enrolment IDs, and query strings.
 * - Keeps a bounded 25-entry local ring buffer for Admin diagnostics.
 * - Optionally forwards anonymized events to Sentry if VITE_SENTRY_DSN is set.
 */

export interface TelemetryEvent {
  id: string;
  kind: 'react_error' | 'window_error' | 'unhandled_rejection';
  message: string;
  route: string;
  platform: string;
  timestamp: string;
}

const STORAGE_KEY = 'juet-connect-telemetry-v1';
const MAX_EVENTS = 25;

let initialized = false;

export function scrubPii(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b(?:\+?91[-\s]?)?[6-9]\d{9}\b/g, '[phone]')
    .replace(/\b\d{2}[0-9A-Z]{1,2}\d{3,5}\b/gi, (m) => (m.length >= 7 ? '[id]' : m))
    .replace(/https?:\/\/[^\s?#]+(\?[^\s#]*)?(#[^\s]*)?/gi, (m) => m.split(/[?#]/)[0] ?? m)
    .slice(0, 300);
}

function readBuffer(): TelemetryEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as TelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

function writeBuffer(events: TelemetryEvent[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(0, MAX_EVENTS)));
  } catch {
    // Ignore quota or private-mode errors
  }
}

function parseSentryDsn(dsn: string): { endpoint: string; key: string } | null {
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\/+/, '');
    if (!projectId || !u.username) return null;
    return {
      endpoint: `${u.protocol}//${u.host}/api/${projectId}/envelope/`,
      key: u.username,
    };
  } catch {
    return null;
  }
}

function forwardToSentry(event: TelemetryEvent): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;
  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const header = JSON.stringify({
    sent_at: event.timestamp,
    dsn,
  });
  const itemHeader = JSON.stringify({ type: 'event' });
  const payload = JSON.stringify({
    event_id: event.id.replace(/[^a-f0-9]/gi, '').padEnd(32, '0').slice(0, 32),
    timestamp: event.timestamp,
    level: 'error',
    platform: 'javascript',
    message: event.message,
    tags: {
      kind: event.kind,
      route: event.route,
      client: event.platform,
    },
  });

  const body = `${header}\n${itemHeader}\n${payload}`;
  void fetch(`${parsed.endpoint}?sentry_key=${encodeURIComponent(parsed.key)}&sentry_version=7`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-sentry-envelope' },
    body,
    keepalive: true,
  }).catch(() => {
    // Never cascade telemetry failures
  });
}

export function reportError(
  kind: TelemetryEvent['kind'],
  error: unknown,
): void {
  const rawMessage =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : 'Unknown runtime error';

  const event: TelemetryEvent = {
    id: `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`,
    kind,
    message: scrubPii(rawMessage),
    route: typeof window !== 'undefined' ? window.location.pathname : '/',
    platform:
      typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
        ? 'android'
        : 'web',
    timestamp: new Date().toISOString(),
  };

  const next = [event, ...readBuffer()].slice(0, MAX_EVENTS);
  writeBuffer(next);
  forwardToSentry(event);
}

export function getTelemetryEvents(): TelemetryEvent[] {
  return readBuffer();
}

export function clearTelemetryEvents(): void {
  writeBuffer([]);
}

export function isSentryConfigured(): boolean {
  return Boolean(import.meta.env.VITE_SENTRY_DSN);
}

export function initTelemetry(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('error', (ev) => {
    reportError('window_error', ev.error ?? ev.message);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    reportError('unhandled_rejection', ev.reason);
  });
}

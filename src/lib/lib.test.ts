import { describe, expect, it } from 'vitest';
import { backendApi } from './api';
import { buildEventIcs } from './calendar';
import { escapeCsvCell } from './csv';
import { formatIstTimestamp, formatPaise, formatRelativeTime, parseIstDateTimeLocal } from './dates';
import { normalizeEnrolmentNo, normalizeUtr, suggestEnrolmentFromEmail } from './enrolment';
import { fitImageDimensions } from './image';
import { extractNoticeLinks, parseRichText } from './linkify';
import { scrubPii } from './telemetry';
import { evaluateFestTheme } from './theme';

describe('theme contrast checks', () => {
  it('passes accessible fest themes and picks high-contrast text', () => {
    const res = evaluateFestTheme({ primary: '#9f1239', accent: '#f59e0b' });
    expect(res.valid).toBe(true);
    expect(res.primaryText).toBe('#ffffff');
    expect(res.accentText).toBe('#181715');
  });

  it('rejects invalid hex strings', () => {
    const res = evaluateFestTheme({ primary: 'red', accent: '#f59e0b' });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });
});

describe('csv escaping', () => {
  it('neutralizes formula injection characters', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeCsvCell('+919876543210')).toBe('"\'+919876543210"');
    expect(escapeCsvCell('@handle')).toBe('"\'@handle"');
  });

  it('escapes quotes safely', () => {
    expect(escapeCsvCell('He said "hi"')).toBe('"He said ""hi"""');
  });
});

describe('enrolment and UTR helpers', () => {
  it('prefills enrolment numbers from @juetguna.in emails only', () => {
    expect(suggestEnrolmentFromEmail('251b715@juetguna.in')).toBe('251B715');
    expect(suggestEnrolmentFromEmail('guest@gmail.com')).toBe('');
  });

  it('normalizes empty enrolment numbers to null', () => {
    expect(normalizeEnrolmentNo('   ')).toBeNull();
    expect(normalizeEnrolmentNo(' 251b715 ')).toBe('251B715');
  });

  it('normalizes UTR by stripping spaces and uppercasing', () => {
    expect(normalizeUtr(' 4361 2098 utr7 ')).toBe('43612098UTR7');
  });
});

describe('IST date helpers', () => {
  it('parses datetime-local explicitly as +05:30 IST', () => {
    expect(parseIstDateTimeLocal('2027-01-20T17:00')).toBe('2027-01-20T11:30:00.000Z');
  });

  it('formats paise nicely', () => {
    expect(formatPaise(0)).toBe('Free');
    expect(formatPaise(15000)).toBe('₹150');
    expect(formatPaise(15050)).toBe('₹150.50');
  });

  it('formats timestamps explicitly in IST without relative "ago" strings', () => {
    const out = formatIstTimestamp('2026-12-26T14:30:00.000Z');
    expect(out).toMatch(/26 Dec 2026/i);
    expect(out).toMatch(/8:00 pm IST/i);
    expect(out.toLowerCase()).not.toContain('ago');
    expect(formatRelativeTime('2026-12-26T14:30:00.000Z')).toBe(out);
  });
});

describe('image compression and API helpers', () => {
  it('scales oversized images proportionally within 1600px', () => {
    expect(fitImageDimensions(3200, 1600, 1600)).toEqual({ width: 1600, height: 800 });
    expect(fitImageDimensions(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('always builds public activity payloads (members_only: false)', () => {
    const payload = backendApi.buildEventPayload({
      clubId: 'club-csi-dev',
      editionId: null,
      kind: 'workshop',
      title: 'Intro to Rust',
      description: 'Hands-on session',
      venue: 'LT-3',
      startsAt: '2027-01-20T11:30:00.000Z',
      endsAt: '2027-01-20T13:30:00.000Z',
      regClosesAt: '2027-01-20T11:00:00.000Z',
      capacity: 50,
      feePaise: 0,
      feeBasis: 'person',
      upiId: null,
    });
    expect(payload.members_only).toBe(false);
  });

  it('builds a valid RFC 5545 .ics calendar invite for events', () => {
    const ics = buildEventIcs({
      id: 'evt-test',
      clubId: 'club-csi-dev',
      editionId: null,
      hostName: 'CSI Development',
      hostSlug: 'csi-development',
      kind: 'workshop',
      title: 'Web Dev Session, Part 1',
      description: 'Bring laptops\nRoom LT-3',
      posterColor: '#1b4d3e',
      posterIcon: 'code',
      venue: 'LT-3, Academic Block',
      startsAt: '2027-01-20T11:30:00.000Z',
      endsAt: '2027-01-20T13:30:00.000Z',
      regOpensAt: '2027-01-01T00:00:00.000Z',
      regClosesAt: '2027-01-20T11:00:00.000Z',
      capacity: 60,
      registeredCount: 10,
      teamMin: 1,
      teamMax: 1,
      feePaise: 0,
      feeBasis: 'person',
      upiId: null,
      upiPayeeName: null,
      questions: [],
      membersOnly: false,
      status: 'published',
      cancelReason: null,
    });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20270120T113000Z');
    expect(ics).toContain('SUMMARY:Web Dev Session\\, Part 1');
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('notice rich text linkifier', () => {
  it('detects URLs, emails, and Indian phone numbers safely', () => {
    const segs = parseRichText('Register at https://forms.gle/abc123 or call 9876543210 or mail help@juetguna.in.');
    expect(segs.some((s) => s.type === 'url' && s.href === 'https://forms.gle/abc123')).toBe(true);
    expect(segs.some((s) => s.type === 'phone' && s.href === 'tel:+919876543210')).toBe(true);
    expect(segs.some((s) => s.type === 'email' && s.href === 'mailto:help@juetguna.in')).toBe(true);
  });

  it('extracts friendly quick-tap link chips', () => {
    const chips = extractNoticeLinks('Form: https://forms.gle/xyz and docs: https://github.com/Aasim41/juet-connect');
    expect(chips.map((c) => c.label)).toEqual(['Google Form', 'GitHub']);
  });
});

describe('telemetry PII scrubbing', () => {
  it('strips emails, phone numbers, enrolment IDs, and URL query tokens', () => {
    const raw = 'User aarav@juetguna.in (+91 9876543210) id 251B123 failed at https://juet-connect.pages.dev/cb?token=secret#hash';
    const cleaned = scrubPii(raw);
    expect(cleaned).not.toContain('aarav@juetguna.in');
    expect(cleaned).not.toContain('9876543210');
    expect(cleaned).not.toContain('token=secret');
    expect(cleaned).not.toContain('#hash');
    expect(cleaned).toContain('[email]');
    expect(cleaned).toContain('[phone]');
    expect(cleaned).toContain('[id]');
  });
});

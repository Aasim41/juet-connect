export type RichSegment =
  | { type: 'text'; value: string }
  | { type: 'url'; value: string; href: string; host: string }
  | { type: 'email'; value: string; href: string }
  | { type: 'phone'; value: string; href: string };

const TOKEN_REGEX =
  /(https?:\/\/[^\s<>"')]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+91[\s-]?)?[6-9]\d{9}\b)/g;

/**
 * Safely splits plain text into renderable text/link/email/phone segments
 * without using dangerouslySetInnerHTML.
 */
export function parseRichText(input: string): RichSegment[] {
  const segments: RichSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(TOKEN_REGEX)) {
    const raw = match[0];
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ type: 'text', value: input.slice(lastIndex, start) });
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const cleaned = raw.replace(/[.,;:!?)]+$/, '');
      const trailing = raw.slice(cleaned.length);
      let host = cleaned;
      try {
        host = new URL(cleaned).hostname.replace(/^www\./, '');
      } catch {
        // Keep raw URL text if malformed
      }
      segments.push({ type: 'url', value: cleaned, href: cleaned, host });
      if (trailing) segments.push({ type: 'text', value: trailing });
    } else if (raw.includes('@')) {
      segments.push({ type: 'email', value: raw, href: `mailto:${raw}` });
    } else {
      const digits = raw.replace(/\D/g, '');
      segments.push({ type: 'phone', value: raw, href: `tel:${digits.length === 10 ? `+91${digits}` : `+${digits}`}` });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: 'text', value: input }];
}

/**
 * Extracts unique external links from a notice body to display as quick-tap chips.
 */
export function extractNoticeLinks(input: string): Array<{ href: string; host: string; label: string }> {
  const seen = new Set<string>();
  const links: Array<{ href: string; host: string; label: string }> = [];
  for (const seg of parseRichText(input)) {
    if (seg.type !== 'url' || seen.has(seg.href)) continue;
    seen.add(seg.href);
    const lowerHost = seg.host.toLowerCase();
    let label = seg.host;
    if (lowerHost.includes('forms.gle') || (lowerHost.includes('google.com') && seg.href.includes('/forms/'))) {
      label = 'Google Form';
    } else if (lowerHost.includes('drive.google.com')) {
      label = 'Drive File';
    } else if (lowerHost.includes('docs.google.com')) {
      label = 'Google Doc';
    } else if (lowerHost.includes('github.com')) {
      label = 'GitHub';
    } else if (lowerHost.includes('instagram.com')) {
      label = 'Instagram';
    } else if (lowerHost.includes('youtube.com') || lowerHost.includes('youtu.be')) {
      label = 'YouTube';
    } else if (lowerHost.includes('meet.google.com')) {
      label = 'Google Meet';
    }
    links.push({ href: seg.href, host: seg.host, label });
    if (links.length >= 3) break;
  }
  return links;
}

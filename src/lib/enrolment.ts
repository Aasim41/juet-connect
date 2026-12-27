const JUET_DOMAIN = '@juetguna.in';

export function normalizeEnrolmentNo(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim().toUpperCase();
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeUtr(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

/**
 * Suggests an enrolment number from a @juetguna.in email prefix
 * (e.g. 251b715@juetguna.in -> 251B715). Returns empty string for other domains.
 */
export function suggestEnrolmentFromEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!normalized.endsWith(JUET_DOMAIN)) return '';
  const prefix = normalized.slice(0, -JUET_DOMAIN.length);
  return /^[a-z0-9]{4,16}$/i.test(prefix) ? prefix.toUpperCase() : '';
}

export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  note: string;
}): string {
  const amount = (params.amountPaise / 100).toFixed(2);
  const search = new URLSearchParams({
    pa: params.upiId,
    pn: params.payeeName,
    am: amount,
    cu: 'INR',
    tn: params.note.slice(0, 40),
  });
  return `upi://pay?${search.toString()}`;
}

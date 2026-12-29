/**
 * Cohesive collegiate flat multi-color palette.
 * Zero gradients, zero orbs, zero neon, zero dark blue.
 */

export type AccentTone =
  | 'forest'
  | 'terracotta'
  | 'ochre'
  | 'burgundy'
  | 'teal'
  | 'plum'
  | 'olive'
  | 'coral';

export interface AccentStyle {
  tone: AccentTone;
  hex: string;
  stripClass: string;
  softBgClass: string;
  badgeClass: string;
  dotClass: string;
  solidPillClass: string;
}

export const ACCENT_STYLES: Record<AccentTone, AccentStyle> = {
  forest: {
    tone: 'forest',
    hex: '#1b4d3e',
    stripClass: 'bg-[#1b4d3e] dark:bg-[#52997c]',
    softBgClass: 'bg-[#1b4d3e]/[0.08] dark:bg-[#52997c]/[0.16]',
    badgeClass: 'bg-[#dfece5] text-[#143d30] dark:bg-[#19332a] dark:text-[#b4decb]',
    dotClass: 'bg-[#1b4d3e] dark:bg-[#6cb598]',
    solidPillClass: 'bg-[#1b4d3e] text-white border-[#1b4d3e] dark:bg-[#3f8468] dark:border-[#3f8468]',
  },
  terracotta: {
    tone: 'terracotta',
    hex: '#b84a27',
    stripClass: 'bg-[#b84a27] dark:bg-[#e07b55]',
    softBgClass: 'bg-[#b84a27]/[0.09] dark:bg-[#e07b55]/[0.16]',
    badgeClass: 'bg-[#f6e1d9] text-[#842f15] dark:bg-[#3d2118] dark:text-[#f2b59d]',
    dotClass: 'bg-[#b84a27] dark:bg-[#e07b55]',
    solidPillClass: 'bg-[#b84a27] text-white border-[#b84a27] dark:bg-[#c85d38] dark:border-[#c85d38]',
  },
  ochre: {
    tone: 'ochre',
    hex: '#b07414',
    stripClass: 'bg-[#c2841f] dark:bg-[#e2b04b]',
    softBgClass: 'bg-[#c2841f]/[0.1] dark:bg-[#e2b04b]/[0.15]',
    badgeClass: 'bg-[#f5e8cc] text-[#6d4506] dark:bg-[#3b2c12] dark:text-[#f2cf84]',
    dotClass: 'bg-[#c2841f] dark:bg-[#e2b04b]',
    solidPillClass: 'bg-[#a86d10] text-white border-[#a86d10] dark:bg-[#c9912d] dark:text-[#181208] dark:border-[#c9912d]',
  },
  burgundy: {
    tone: 'burgundy',
    hex: '#7a2238',
    stripClass: 'bg-[#7a2238] dark:bg-[#c9617a]',
    softBgClass: 'bg-[#7a2238]/[0.09] dark:bg-[#c9617a]/[0.16]',
    badgeClass: 'bg-[#f1dce2] text-[#5e1528] dark:bg-[#3b1923] dark:text-[#ebb2c0]',
    dotClass: 'bg-[#7a2238] dark:bg-[#c9617a]',
    solidPillClass: 'bg-[#7a2238] text-white border-[#7a2238] dark:bg-[#a63d58] dark:border-[#a63d58]',
  },
  teal: {
    tone: 'teal',
    hex: '#215e5d',
    stripClass: 'bg-[#215e5d] dark:bg-[#5ea8a5]',
    softBgClass: 'bg-[#215e5d]/[0.09] dark:bg-[#5ea8a5]/[0.16]',
    badgeClass: 'bg-[#d9ebe9] text-[#154241] dark:bg-[#173332] dark:text-[#a8dcd9]',
    dotClass: 'bg-[#215e5d] dark:bg-[#5ea8a5]',
    solidPillClass: 'bg-[#215e5d] text-white border-[#215e5d] dark:bg-[#3b8482] dark:border-[#3b8482]',
  },
  plum: {
    tone: 'plum',
    hex: '#643159',
    stripClass: 'bg-[#643159] dark:bg-[#bd79ae]',
    softBgClass: 'bg-[#643159]/[0.09] dark:bg-[#bd79ae]/[0.16]',
    badgeClass: 'bg-[#eedee9] text-[#4d2043] dark:bg-[#341c2f] dark:text-[#e5b7db]',
    dotClass: 'bg-[#643159] dark:bg-[#bd79ae]',
    solidPillClass: 'bg-[#643159] text-white border-[#643159] dark:bg-[#8d497f] dark:border-[#8d497f]',
  },
  olive: {
    tone: 'olive',
    hex: '#4c6429',
    stripClass: 'bg-[#4c6429] dark:bg-[#8fb05c]',
    softBgClass: 'bg-[#4c6429]/[0.09] dark:bg-[#8fb05c]/[0.16]',
    badgeClass: 'bg-[#e3ebda] text-[#354918] dark:bg-[#232f13] dark:text-[#c7df9e]',
    dotClass: 'bg-[#4c6429] dark:bg-[#8fb05c]',
    solidPillClass: 'bg-[#4c6429] text-white border-[#4c6429] dark:bg-[#6d8c3e] dark:border-[#6d8c3e]',
  },
  coral: {
    tone: 'coral',
    hex: '#b53d34',
    stripClass: 'bg-[#b53d34] dark:bg-[#e37c72]',
    softBgClass: 'bg-[#b53d34]/[0.09] dark:bg-[#e37c72]/[0.16]',
    badgeClass: 'bg-[#f8dfdc] text-[#7e221b] dark:bg-[#3b1b18] dark:text-[#f3bbb5]',
    dotClass: 'bg-[#b53d34] dark:bg-[#e37c72]',
    solidPillClass: 'bg-[#b53d34] text-white border-[#b53d34] dark:bg-[#c8564d] dark:border-[#c8564d]',
  },
};

export function getUmbrellaAccent(parentBody?: string | null): AccentStyle {
  switch (parentBody) {
    case 'JUET Youth Club (JYC)':
      return ACCENT_STYLES.burgundy;
    case 'CSI Student Branch':
      return ACCENT_STYLES.teal;
    case 'Tech Societies & Chapters':
      return ACCENT_STYLES.forest;
    case 'Departmental Forums':
      return ACCENT_STYLES.terracotta;
    case 'Innovation & Entrepreneurship':
      return ACCENT_STYLES.plum;
    default:
      return ACCENT_STYLES.olive;
  }
}

export function getCategoryAccent(category: string): AccentStyle {
  switch (category) {
    case 'Tech':
      return ACCENT_STYLES.teal;
    case 'Cultural':
      return ACCENT_STYLES.burgundy;
    case 'Literary':
      return ACCENT_STYLES.plum;
    case 'Media':
      return ACCENT_STYLES.coral;
    case 'Sports':
      return ACCENT_STYLES.olive;
    case 'Entrepreneurship':
      return ACCENT_STYLES.ochre;
    default:
      return ACCENT_STYLES.forest;
  }
}

export function getEventKindAccent(kind: 'event' | 'workshop' | 'activity'): AccentStyle {
  switch (kind) {
    case 'event':
      return ACCENT_STYLES.coral;
    case 'workshop':
      return ACCENT_STYLES.teal;
    case 'activity':
      return ACCENT_STYLES.olive;
  }
}

const HASH_TONES: AccentTone[] = [
  'forest',
  'terracotta',
  'teal',
  'burgundy',
  'ochre',
  'plum',
  'olive',
  'coral',
];

export function getHostAccent(seed: string): AccentStyle {
  const lower = seed.toLowerCase();
  if (lower.includes('jyc') || lower.includes('cultural') || lower.includes('equinox')) {
    return ACCENT_STYLES.burgundy;
  }
  if (lower.includes('media') || lower.includes('sanskriti')) {
    return ACCENT_STYLES.coral;
  }
  if (lower.includes('csi') || lower.includes('bitwise') || lower.includes('botnet')) {
    return ACCENT_STYLES.teal;
  }
  if (lower.includes('literary')) {
    return ACCENT_STYLES.plum;
  }
  if (lower.includes('sports')) {
    return ACCENT_STYLES.olive;
  }
  if (lower.includes('edc') || lower.includes('iic')) {
    return ACCENT_STYLES.ochre;
  }
  if (lower.includes('mes') || lower.includes('cef') || lower.includes('chef')) {
    return ACCENT_STYLES.terracotta;
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return ACCENT_STYLES[HASH_TONES[Math.abs(hash) % HASH_TONES.length]];
}

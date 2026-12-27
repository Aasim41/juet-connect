/**
 * Full-page immersive world theme mapping so entering any themed fest or
 * flagship event transforms the ENTIRE screen: body, background texture,
 * sticky header, main canvas, footer, and bottom navigation bar.
 */
export interface PageWorldTheme {
  id: 'tachyon-2026' | 'tachyon-2027' | 'dequinox-2026' | 'dequinox-2027' | 'cine-sanskriti';
  pageBg: string;
  pageClass: string;
  chromeBg: string;
  chromeBorder: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  characterArt: string;
}

export const PAGE_WORLD_THEMES: Record<PageWorldTheme['id'], PageWorldTheme> = {
  'tachyon-2026': {
    id: 'tachyon-2026',
    pageBg: '#0f0b0d',
    pageClass: 'page-world-halloween',
    chromeBg: 'rgba(18, 12, 15, 0.94)',
    chromeBorder: '#3d2c28',
    textPrimary: '#f6efe4',
    textMuted: '#c5b4a2',
    accent: '#e0842c',
    accentText: '#14100d',
    characterArt: '/themes/tachyon-2026-halloween.webp',
  },
  'tachyon-2027': {
    id: 'tachyon-2027',
    pageBg: '#0e0d0c',
    pageClass: 'page-world-blueprint',
    chromeBg: 'rgba(16, 15, 13, 0.94)',
    chromeBorder: '#473c2f',
    textPrimary: '#f5efe5',
    textMuted: '#c8bfb2',
    accent: '#d99338',
    accentText: '#140f0a',
    characterArt: '/themes/tachyon-2027-blueprint.webp',
  },
  'dequinox-2026': {
    id: 'dequinox-2026',
    pageBg: '#190708',
    pageClass: 'page-world-comic',
    chromeBg: 'rgba(38, 11, 14, 0.95)',
    chromeBorder: '#f4c41c',
    textPrimary: '#f7f1e6',
    textMuted: '#e2cbc4',
    accent: '#f4c41c',
    accentText: '#170b08',
    characterArt: '/themes/dequinox-2026-comic.svg',
  },
  'dequinox-2027': {
    id: 'dequinox-2027',
    pageBg: '#19060b',
    pageClass: 'page-world-velvet',
    chromeBg: 'rgba(34, 9, 15, 0.94)',
    chromeBorder: '#692a37',
    textPrimary: '#f9f2e7',
    textMuted: '#dfc8bf',
    accent: '#e0b14b',
    accentText: '#1c0c0a',
    characterArt: '/themes/dequinox-2027-velvet.webp',
  },
  'cine-sanskriti': {
    id: 'cine-sanskriti',
    pageBg: '#180c04',
    pageClass: 'page-world-cinema',
    chromeBg: 'rgba(32, 16, 6, 0.95)',
    chromeBorder: '#8c5a18',
    textPrimary: '#f8f0df',
    textMuted: '#e8d5b3',
    accent: '#e8bd66',
    accentText: '#241608',
    characterArt: '/themes/cine-sanskriti-cinema.webp',
  },
};

export function resolveActivePageWorld(pathname: string): PageWorldTheme | null {
  if (pathname.startsWith('/fests/tachyon/2026')) return PAGE_WORLD_THEMES['tachyon-2026'];
  if (pathname.startsWith('/fests/tachyon/2027')) return PAGE_WORLD_THEMES['tachyon-2027'];
  if (pathname.startsWith('/fests/dequinox/2026')) return PAGE_WORLD_THEMES['dequinox-2026'];
  if (pathname.startsWith('/fests/dequinox/2027')) return PAGE_WORLD_THEMES['dequinox-2027'];
  if (pathname.startsWith('/events/evt-cine-sanskriti')) return PAGE_WORLD_THEMES['cine-sanskriti'];
  return null;
}

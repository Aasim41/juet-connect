import { evaluateFestTheme } from './theme';

export interface FestWorldPalette {
  surfaceBg: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  pillIdleBg: string;
  pillIdleText: string;
  pillIdleBorder: string;
  accent: string;
  accentText: string;
  heroImage?: string;
  heroOverlay: string;
  heroKicker: string;
  heroFrameColor: string;
  serifTitle: boolean;
  isComicTheme?: boolean;
}

export function getFestWorldPalette(
  festSlug: string,
  year: number,
  primary: string,
  accent: string,
): FestWorldPalette {
  const check = evaluateFestTheme({ primary, accent });
  if (festSlug === 'tachyon' && year === 2027) {
    return {
      surfaceBg: 'transparent',
      cardBg: '#22201d',
      cardBorder: '#3d3932',
      textPrimary: '#f5f2eb',
      textMuted: '#bfb8aa',
      pillIdleBg: '#26231f',
      pillIdleText: '#efeae0',
      pillIdleBorder: '#433e36',
      accent: '#c9a25e',
      accentText: '#14120f',
      heroOverlay: '#25221e',
      heroKicker: 'REF: OCT 29–31, 2026 • THEME & SCHEDULE TBD',
      heroFrameColor: '#c9a25e',
      serifTitle: true,
    };
  }
  if (festSlug === 'tachyon') {
    return {
      surfaceBg: 'transparent',
      cardBg: '#20171a',
      cardBorder: '#573c31',
      textPrimary: '#f6efe4',
      textMuted: '#c5b4a2',
      pillIdleBg: '#281d20',
      pillIdleText: '#efe5d6',
      pillIdleBorder: '#573c31',
      accent: '#e0842c',
      accentText: '#14100d',
      heroImage: '/themes/tachyon-2026-halloween.webp',
      heroOverlay: 'rgba(18, 12, 15, 0.72)',
      heroKicker: 'THE HAUNTED MANOR • HALLOWEEN EDITION',
      heroFrameColor: '#e0842c',
      serifTitle: true,
    };
  }
  if (festSlug === 'dequinox' && year === 2027) {
    return {
      surfaceBg: 'transparent',
      cardBg: '#2c1e22',
      cardBorder: '#5d3941',
      textPrimary: '#f6f2ed',
      textMuted: '#cbbab7',
      pillIdleBg: '#332227',
      pillIdleText: '#f2ece7',
      pillIdleBorder: '#5d3941',
      accent: '#cfa65a',
      accentText: '#18110e',
      heroOverlay: '#3d1f26',
      heroKicker: 'REF: FEB 26–28, 2026 • THEME & SCHEDULE TBD',
      heroFrameColor: '#cfa65a',
      serifTitle: true,
    };
  }
  if (festSlug === 'dequinox' && year === 2026) {
    return {
      surfaceBg: 'transparent',
      cardBg: '#341115',
      cardBorder: '#8c2a32',
      textPrimary: '#f7f1e6',
      textMuted: '#e2cbc4',
      pillIdleBg: '#401419',
      pillIdleText: '#f7efe3',
      pillIdleBorder: '#8c2a32',
      accent: '#f4c41c',
      accentText: '#170b08',
      heroImage: '/themes/dequinox-2026-comic.svg',
      heroOverlay: 'rgba(62, 12, 16, 0.76)',
      heroKicker: 'JYC PRESENTS • MARVEL EDITION',
      heroFrameColor: '#f3eadb',
      serifTitle: false,
      isComicTheme: true,
    };
  }
  return {
    surfaceBg: '#1c1816',
    cardBg: '#28221f',
    cardBorder: '#453b35',
    textPrimary: '#f5f1ea',
    textMuted: '#c8bfb5',
    pillIdleBg: '#2d2623',
    pillIdleText: '#f0ebe3',
    pillIdleBorder: '#4d413b',
    accent,
    accentText: check.accentText,
    heroOverlay: primary,
    heroKicker: `${festSlug.toUpperCase()} • ${year}`,
    heroFrameColor: '#f5f1ea',
    serifTitle: false,
  };
}

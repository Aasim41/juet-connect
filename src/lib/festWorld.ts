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
      heroOverlay: 'linear-gradient(160deg, #2d2924 0%, #1c1a17 100%)',
      heroKicker: 'REF: OCT 29–31, 2026 • THEME & SCHEDULE TBD',
      heroFrameColor: 'rgba(201, 162, 94, 0.35)',
      serifTitle: true,
    };
  }
  if (festSlug === 'tachyon') {
    return {
      surfaceBg: 'transparent',
      cardBg: 'rgba(30, 23, 25, 0.9)',
      cardBorder: '#473630',
      textPrimary: '#f6efe4',
      textMuted: '#c5b4a2',
      pillIdleBg: 'rgba(36, 28, 29, 0.92)',
      pillIdleText: '#efe5d6',
      pillIdleBorder: '#473630',
      accent: '#e0842c',
      accentText: '#14100d',
      heroImage: '/themes/tachyon-2026-halloween.webp',
      heroOverlay:
        'linear-gradient(180deg, rgba(21,15,18,0.22) 0%, rgba(21,15,18,0.58) 52%, rgba(15,11,13,0.94) 100%)',
      heroKicker: 'THE HAUNTED MANOR • HALLOWEEN EDITION',
      heroFrameColor: 'rgba(224, 132, 44, 0.58)',
      serifTitle: true,
    };
  }
  if (festSlug === 'dequinox' && year === 2027) {
    return {
      surfaceBg: 'transparent',
      cardBg: '#271e20',
      cardBorder: '#4a3539',
      textPrimary: '#f6f2ed',
      textMuted: '#cbbab7',
      pillIdleBg: '#2e2225',
      pillIdleText: '#f2ece7',
      pillIdleBorder: '#523b3f',
      accent: '#cfa65a',
      accentText: '#18110e',
      heroOverlay: 'linear-gradient(160deg, #3c2327 0%, #201618 100%)',
      heroKicker: 'REF: FEB 26–28, 2026 • THEME & SCHEDULE TBD',
      heroFrameColor: 'rgba(207, 166, 90, 0.35)',
      serifTitle: true,
    };
  }
  if (festSlug === 'dequinox' && year === 2026) {
    return {
      surfaceBg: 'transparent',
      cardBg: 'rgba(42, 16, 19, 0.92)',
      cardBorder: '#75272d',
      textPrimary: '#f7f1e6',
      textMuted: '#e2cbc4',
      pillIdleBg: 'rgba(50, 18, 22, 0.94)',
      pillIdleText: '#f7efe3',
      pillIdleBorder: '#75272d',
      accent: '#f4c41c',
      accentText: '#170b08',
      heroImage: '/themes/dequinox-2026-comic.svg',
      heroOverlay:
        'radial-gradient(circle, rgba(244,196,28,0.1) 1.15px, transparent 1.3px) 0 0 / 12px 12px, linear-gradient(180deg, rgba(84,14,18,0.24) 0%, rgba(56,10,14,0.66) 54%, rgba(25,7,8,0.94) 100%)',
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
    heroOverlay: `linear-gradient(160deg, ${primary} 0%, #1c1816 100%)`,
    heroKicker: `${festSlug.toUpperCase()} • ${year}`,
    heroFrameColor: 'rgba(255,255,255,0.28)',
    serifTitle: false,
  };
}

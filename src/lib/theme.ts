import { z } from 'zod';
import type { FestTheme } from './types';

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color like #1b4d3e');

export const festThemeSchema = z.object({
  primary: hexColorSchema,
  accent: hexColorSchema,
});

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): Rgb | null {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function relativeLuminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function bestTextColor(background: string): '#181715' | '#ffffff' {
  const whiteRatio = contrastRatio('#ffffff', background);
  const darkRatio = contrastRatio('#181715', background);
  return whiteRatio >= darkRatio ? '#ffffff' : '#181715';
}

export interface ThemeCheckResult {
  valid: boolean;
  primaryText: '#181715' | '#ffffff';
  accentText: '#181715' | '#ffffff';
  primaryContrast: number;
  accentContrast: number;
  errors: string[];
}

/**
 * Checks a fest theme's primary and accent fills against auto-selected
 * foreground text for WCAG AA (>= 4.5:1 for normal text).
 */
export function evaluateFestTheme(theme: FestTheme): ThemeCheckResult {
  const errors: string[] = [];
  const parsed = festThemeSchema.safeParse(theme);
  if (!parsed.success) {
    return {
      valid: false,
      primaryText: '#ffffff',
      accentText: '#181715',
      primaryContrast: 0,
      accentContrast: 0,
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }

  const primaryText = bestTextColor(theme.primary);
  const accentText = bestTextColor(theme.accent);
  const primaryContrast = contrastRatio(primaryText, theme.primary);
  const accentContrast = contrastRatio(accentText, theme.accent);

  if (primaryContrast < 4.5) {
    errors.push(`Primary color contrast (${primaryContrast.toFixed(1)}:1) is below AA (4.5:1).`);
  }
  if (accentContrast < 4.5) {
    errors.push(`Accent color contrast (${accentContrast.toFixed(1)}:1) is below AA (4.5:1).`);
  }

  return {
    valid: errors.length === 0,
    primaryText,
    accentText,
    primaryContrast,
    accentContrast,
    errors,
  };
}

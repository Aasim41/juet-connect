const LIGHT_SURFACE_LOGOS = new Set([
  '/logos/arvrmr.png',
  '/logos/gfg.png',
  '/logos/isf.png',
  '/logos/ce.png',
  '/logos/gdsc.png',
  '/logos/jyc.jpg',
  '/logos/jyc-media.jpg',
  '/logos/dequinox-logo.jpg',
]);

const DARK_SURFACE_LOGOS = new Set([
  '/logos/development.png',
  '/logos/bitwise.png',
  '/logos/botnet.png',
  '/logos/multimedia.png',
  '/logos/rospinot.png',
  '/logos/mes.png',
  '/logos/jyc-literary.jpg',
  '/logos/edc.jpg',
  '/logos/jyc-cultural.jpg',
  '/logos/jyc-arts-events.jpg',
  '/logos/jyc-sports.jpg',
]);

/**
 * Returns the pixel-verified background color for a real logo PNG so both
 * white-on-transparent and dark-on-transparent marks stay razor sharp.
 */
export function logoSurfaceColor(logoUrl?: string | null): string {
  if (!logoUrl) return '#1a1816';
  if (logoUrl === '/logos/mozilla.png') return '#29a3de';
  if (LIGHT_SURFACE_LOGOS.has(logoUrl)) return '#f7f5f0';
  if (DARK_SURFACE_LOGOS.has(logoUrl)) return '#181615';
  return '#181615';
}

export function logoBorderColor(logoUrl?: string | null): string {
  if (logoUrl && LIGHT_SURFACE_LOGOS.has(logoUrl)) return 'rgba(24, 23, 21, 0.14)';
  return 'rgba(255, 255, 255, 0.14)';
}

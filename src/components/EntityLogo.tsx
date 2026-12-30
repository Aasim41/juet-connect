import { logoBorderColor, logoSurfaceColor } from '../lib/logoSurface';

export function AppLogo({ size = 36 }: { size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#d4a24c] bg-[#1b4d3e] shadow-xs"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <path
          d="M14.5 47.8V28.2c0-9.7 7.8-17.5 17.5-17.5s17.5 7.8 17.5 17.5v19.6"
          stroke="#f5f2eb"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <polygon points="32,7.2 35.4,10.8 32,14.4 28.6,10.8" fill="#d4a24c" />
        <path
          d="M27.8 24.8v12.2c0 3-2 5-4.8 5-1.8 0-3.3-.8-4.2-2.1"
          stroke="#d4a24c"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M44.5 28.2c-1.2-2.2-3.2-3.5-5.7-3.5-3.7 0-6.5 3-6.5 7.2v2.8c0 4.2 2.8 7.2 6.5 7.2 2.5 0 4.5-1.3 5.7-3.5"
          stroke="#f5f2eb"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="12" y1="49.2" x2="52" y2="49.2" stroke="#f5f2eb" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="22" y="52.6" width="20" height="2.4" rx="1.2" fill="#b84a27" />
      </svg>
    </span>
  );
}

export function ClubLogo({
  slug,
  name,
  logoText,
  logoColor,
  logoUrl,
  size = 56,
}: {
  slug: string;
  name: string;
  logoText: string;
  logoColor: string;
  logoUrl?: string | null;
  size?: number;
}) {
  if (logoUrl) {
    const bg = logoSurfaceColor(logoUrl);
    const border = logoBorderColor(logoUrl);
    const isMozilla = logoUrl === '/logos/mozilla.png';
    return (
      <span
        style={{ width: size, height: size, backgroundColor: bg, borderColor: border }}
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border shadow-sm ${
          isMozilla ? 'p-0' : 'p-1'
        }`}
      >
        <img
          src={logoUrl}
          alt={`${name} logo`}
          className={`h-full w-full ${isMozilla ? 'object-cover' : 'object-contain'}`}
        />
      </span>
    );
  }

  const iconSize = Math.round(size * 0.54);

  const renderMark = () => {
    switch (slug) {
      case 'jyc-cultural':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 13V11" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M8 17V7" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M12 20V4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M16 16V8" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M20 13V11" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
          </svg>
        );
      case 'jyc-literary':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 6.5C5 5.67 5.67 5 6.5 5H12V19H6.5C5.67 19 5 18.33 5 17.5V6.5Z" stroke="currentColor" strokeWidth="2" />
            <path d="M19 6.5C19 5.67 18.33 5 17.5 5H12V19H17.5C18.33 19 19 18.33 19 17.5V6.5Z" stroke="currentColor" strokeWidth="2" />
          </svg>
        );
      case 'jyc-media':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="2" />
            <path d="M12 3.5L14.5 9.8M20.5 12L14.2 14.5M12 20.5L9.5 14.2M3.5 12L9.8 9.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        );
      case 'jyc-sports':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
            <path d="M4.2 9.5C8 10.5 11.5 10.5 19.8 9.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 3.5V20.5" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        );
      case 'jyc-arts-events':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 18C6.5 12 9 8.5 12 8.5C15 8.5 17.5 12 20 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M3 18H21" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="12" cy="5.5" r="1.6" fill="currentColor" />
            <path d="M8.5 18C9.8 14.8 10.9 13 12 13C13.1 13 14.2 14.8 15.5 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        );
      case 'chef-juet':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9.5 4.5H14.5M10.5 4.5V9.5L6.2 17.2C5.6 18.2 6.3 19.5 7.5 19.5H16.5C17.7 19.5 18.4 18.2 17.8 17.2L13.5 9.5V4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8 15H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );
      case 'edc-juet':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4.5 16.5L9.5 11.5L13 15L19.5 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M15 8H19.5V12.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4.5 19.5H19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );
      case 'iic-juet':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 4C8.96 4 6.5 6.46 6.5 9.5C6.5 11.6 7.67 13.43 9.4 14.35L9.75 16.5H14.25L14.6 14.35C16.33 13.43 17.5 11.6 17.5 9.5C17.5 6.46 15.04 4 12 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M9.5 19.5H14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      case 'gdsc-juet':
        return (
          <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 7.5L4.5 12L9 16.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M15 7.5L19.5 12L15 16.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13.2 6L10.8 18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <span className="font-extrabold tracking-tight" style={{ fontSize: Math.round(size * 0.34) }}>
            {logoText}
          </span>
        );
    }
  };

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl text-white"
      style={{ width: size, height: size, backgroundColor: logoColor }}
      role="img"
      aria-label={`${name} logo`}
    >
      {renderMark()}
    </span>
  );
}

export function FestLogo({
  festSlug,
  festName,
  bgColor,
  fgColor,
  logoUrl,
  size = 52,
}: {
  festSlug: string;
  festName: string;
  bgColor: string;
  fgColor: string;
  logoUrl?: string | null;
  size?: number;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${festName} logo`}
        style={{ height: size, width: 'auto', maxWidth: size * 3.8 }}
        className="shrink-0 object-contain"
      />
    );
  }

  const iconSize = Math.round(size * 0.6);

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl"
      style={{ width: size, height: size, backgroundColor: bgColor, color: fgColor }}
      role="img"
      aria-label={`${festName} logo`}
    >
      {festSlug === 'dequinox' ? (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.5C14.5 7 15.5 10.2 15.5 13C15.5 15.8 13.9 18 12 19.5C10.1 18 8.5 15.8 8.5 13C8.5 10.2 9.5 7 12 3.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12 19.5C7.5 18.8 4.5 15.8 4 11.5C6.8 11.8 9.1 13.5 10.5 16"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 19.5C16.5 18.8 19.5 15.8 20 11.5C17.2 11.8 14.9 13.5 13.5 16"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : festSlug === 'tachyon' ? (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 6.5H19" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M12 6.5V18.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M7.5 11.5L12 14L16.5 11.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="18.5" r="1.6" fill="currentColor" />
        </svg>
      ) : (
        <span className="text-lg font-extrabold">{festName.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
}

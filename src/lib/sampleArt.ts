function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_TACHYON_NOTICE_IMAGE = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="800" height="420">
  <rect width="800" height="420" fill="#231917"/>
  <rect x="26" y="26" width="748" height="368" fill="none" stroke="#c96a21" stroke-width="2" opacity="0.65"/>
  <rect x="42" y="42" width="716" height="336" fill="none" stroke="#e8decb" stroke-width="1" opacity="0.22"/>
  <text x="400" y="128" text-anchor="middle" fill="#d9853b" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="5">JUET ANNUAL TECH FEST • HALLOWEEN EDITION</text>
  <text x="400" y="218" text-anchor="middle" fill="#f5efe6" font-family="Georgia, serif" font-size="78" font-weight="700" letter-spacing="4">TACHYON</text>
  <line x1="250" y1="254" x2="550" y2="254" stroke="#c96a21" stroke-width="2"/>
  <text x="400" y="302" text-anchor="middle" fill="#e8decb" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="500">CODING  •  ROBOTICS  •  ESPORTS  •  WORKSHOPS</text>
</svg>
`);

export const SAMPLE_DEQUINOX_NOTICE_IMAGE = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="800" height="420">
  <rect width="800" height="420" fill="#6e1f2e"/>
  <rect x="28" y="28" width="744" height="364" fill="none" stroke="#d4a234" stroke-width="2" opacity="0.6"/>
  <rect x="44" y="44" width="712" height="332" fill="none" stroke="#f5efe6" stroke-width="1" opacity="0.24"/>
  <text x="400" y="132" text-anchor="middle" fill="#ecc465" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="5">JUET ANNUAL CULTURAL FEST</text>
  <text x="400" y="220" text-anchor="middle" fill="#f7f2ea" font-family="Georgia, serif" font-size="72" font-weight="700" letter-spacing="2">D&apos;EQUINOX</text>
  <line x1="250" y1="256" x2="550" y2="256" stroke="#d4a234" stroke-width="2"/>
  <text x="400" y="302" text-anchor="middle" fill="#f0e4d2" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="500">MUSIC  •  DRAMA  •  DANCE  •  LITERARY  •  FASHION</text>
</svg>
`);

export const SAMPLE_CODEFORGE_SHEET_IMAGE = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 380" width="800" height="380">
  <rect width="800" height="380" fill="#f3efe6"/>
  <rect x="0" y="0" width="800" height="58" fill="#1b4d3e"/>
  <text x="36" y="37" fill="#f6f4ee" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="700" letter-spacing="1">CSI JUET  •  MEMBERS PRACTICE SHEET #04</text>
  <rect x="36" y="88" width="728" height="62" rx="8" fill="#ffffff" stroke="#d9d2c3"/>
  <text x="58" y="126" fill="#181715" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="600">1. Longest Substring Without Repeating Characters</text>
  <rect x="36" y="166" width="728" height="62" rx="8" fill="#ffffff" stroke="#d9d2c3"/>
  <text x="58" y="204" fill="#181715" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="600">2. Search in Rotated Sorted Array</text>
  <rect x="36" y="244" width="728" height="62" rx="8" fill="#ffffff" stroke="#d9d2c3"/>
  <text x="58" y="282" fill="#181715" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="600">3. Minimum Window Substring</text>
  <text x="36" y="348" fill="#57534a" font-family="Inter, Arial, sans-serif" font-size="17">Discussion session: Sunday 11:00 AM, Lab 204</text>
</svg>
`);

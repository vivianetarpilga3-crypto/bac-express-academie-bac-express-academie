// BAC EXPRESS — COGNITIVE LUXURY design tokens. Single source of truth for colour,
// type, space, radius and motion. Screens must not hard-code colours.

export const BRAND = {
  obsidian: '#080B14',
  night: '#141B2D',
  electric: '#C5FA42',
  intelligence: '#9575FF',
  clarity: '#F5F7FA',
};

// Keys bg/card/sub/ink/muted/line/accent/violet/onAccent are the historical palette
// contract used by every screen; the others extend it.
export const THEMES = {
  dark: {
    bg: BRAND.obsidian,
    card: BRAND.night,
    sub: '#1C2540',
    line: '#2B3654',
    ink: BRAND.clarity,
    muted: '#A6B1C7',
    accent: BRAND.electric,
    onAccent: BRAND.obsidian,
    violet: '#A48BFF', // BRAND.intelligence lifted for AA text on night surfaces
    violetFill: BRAND.intelligence,
    onViolet: BRAND.obsidian,
    danger: '#FF8A80',
    dangerSurface: '#2C1620',
    success: BRAND.electric,
    successSurface: '#1B2712',
    focus: BRAND.electric,
    indicator: BRAND.electric, // non-text progress/selection marks
    overlay: 'rgba(8,11,20,0.72)',
  },
  light: {
    bg: BRAND.clarity,
    card: '#FFFFFF',
    sub: '#ECEFF5',
    line: '#D3DAE6',
    ink: BRAND.obsidian,
    muted: '#4A5468',
    accent: BRAND.electric,
    onAccent: BRAND.obsidian,
    violet: '#5A3BD6',
    violetFill: BRAND.intelligence,
    onViolet: BRAND.obsidian,
    danger: '#B3261E',
    dangerSurface: '#FCEBEA',
    success: '#3B6500',
    successSurface: '#EEF8D8',
    focus: '#5A3BD6',
    indicator: '#5A3BD6', // electric green is too pale on white for a 3:1 mark
    overlay: 'rgba(8,11,20,0.45)',
  },
};

export const TYPE = {
  display: { fontSize: 34, lineHeight: 38, fontWeight: '900', letterSpacing: -1.2 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.6 },
  headline: { fontSize: 18, lineHeight: 24, fontWeight: '800', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  small: { fontSize: 13, lineHeight: 19, fontWeight: '400' },
  eyebrow: { fontSize: 11, lineHeight: 14, fontWeight: '800', letterSpacing: 1.6 },
  mono: { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0.4 },
};

export const SPACE = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32 };
export const RADIUS = { s: 10, m: 14, l: 22, xl: 28, pill: 999 };
export const MOTION = { fast: 120, base: 200, slow: 320, pressScale: 0.97 };
export const TOUCH = { min: 44, comfortable: 48 };

/** Foreground/background pairs actually used for text, checked against WCAG AA. */
export const TEXT_PAIRS = [
  ['ink', 'bg'], ['ink', 'card'], ['ink', 'sub'],
  ['muted', 'bg'], ['muted', 'card'], ['muted', 'sub'],
  ['violet', 'bg'], ['violet', 'card'], ['violet', 'sub'],
  ['onAccent', 'accent'], ['onViolet', 'violetFill'],
  ['danger', 'card'], ['danger', 'dangerSurface'],
  ['success', 'successSurface'],
];
/** Non-text UI pairs (borders, focus) checked against the 3:1 threshold. */
export const UI_PAIRS = [['focus', 'card'], ['focus', 'bg'], ['indicator', 'card'], ['indicator', 'sub'], ['indicator', 'bg'], ['violet', 'line']];

// ---------- WCAG 2.x contrast ----------
const channel = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function luminance(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error('Couleur hexadécimale attendue : ' + hex);
  const n = parseInt(m[1], 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Palette compatible with the historical screens (keys bg, card, sub, ...). */
export const palette = mode => THEMES[mode === 'light' ? 'light' : 'dark'];

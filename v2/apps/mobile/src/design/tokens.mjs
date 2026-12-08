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
    lineStrong: '#5C6B94', // raised surface edge
    grid: '#2B3654', // proof-grid dots (decorative)
    shadow: BRAND.obsidian,
    toast: BRAND.clarity,
    onToast: BRAND.obsidian,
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
    lineStrong: '#7A859B',
    grid: '#C4CCDA',
    shadow: BRAND.obsidian,
    toast: BRAND.night,
    onToast: BRAND.clarity,
  },
};

// ---------- typography ----------
// Three families, each declared per loaded weight (one file per weight, see fonts.js):
// Unbounded = display (short titles, key figures), Inter = text, JetBrains Mono = formulas,
// data and technical labels. Only the weights below are bundled.
export const FONTS = {
  display: { family: 'Unbounded', package: '@expo-google-fonts/unbounded', weights: { 700: 'Unbounded_700Bold' } },
  text: { family: 'Inter', package: '@expo-google-fonts/inter', weights: { 400: 'Inter_400Regular', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' } },
  mono: { family: 'JetBrains Mono', package: '@expo-google-fonts/jetbrains-mono', weights: { 500: 'JetBrainsMono_500Medium' } },
};
/** System fallback when the brand fonts fail or are still loading (null = platform default). */
export const SYSTEM_FONTS = { display: null, text: null, mono: { ios: 'Menlo', default: 'monospace' } };

/** Loaded family closest to the requested weight (ties resolve to the heavier one). */
export function fontFamilyFor(role, weight = 400) {
  const f = FONTS[role]; if (!f) throw new Error('Rôle typographique inconnu : ' + role);
  const w = Number(weight) || 400;
  const best = Object.keys(f.weights).map(Number).sort((a, b) => Math.abs(a - w) - Math.abs(b - w) || b - a)[0];
  return f.weights[best];
}

// role + weight are resolved to a family by typeStyle(); maxScale caps Dynamic Type only for
// the largest styles (never below 1.3, body text is never capped).
export const TYPE = {
  display: { role: 'display', weight: 700, fontSize: 38, lineHeight: 44, letterSpacing: -0.8, maxScale: 1.6 },
  title: { role: 'display', weight: 700, fontSize: 23, lineHeight: 30, letterSpacing: -0.3, maxScale: 1.8 },
  headline: { role: 'text', weight: 700, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  body: { role: 'text', weight: 400, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  label: { role: 'text', weight: 600, fontSize: 15, lineHeight: 20, letterSpacing: 0 },
  small: { role: 'text', weight: 400, fontSize: 13, lineHeight: 19, letterSpacing: 0 },
  eyebrow: { role: 'mono', weight: 500, fontSize: 11, lineHeight: 15, letterSpacing: 1.4, maxScale: 2 },
  mono: { role: 'mono', weight: 500, fontSize: 13, lineHeight: 19, letterSpacing: 0.2 },
};

/**
 * Concrete text style. With brand fonts the weight is carried by the family (no synthetic
 * bold); without, the system font receives the numeric weight.
 * @param {keyof TYPE} name @param {boolean} brand @param {number} [weight] override
 */
export function typeStyle(name, brand = true, weight) {
  const s = TYPE[name]; if (!s) throw new Error('Style typographique inconnu : ' + name);
  const w = weight || s.weight;
  const base = { fontSize: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing };
  if (brand) return { ...base, fontFamily: fontFamilyFor(s.role, w) };
  const sys = SYSTEM_FONTS[s.role];
  return { ...base, fontWeight: String(w), ...(sys ? { fontFamily: sys } : {}) };
}

export const SPACE = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32, xxxxl: 44 };
export const RADIUS = { s: 10, m: 14, l: 22, xl: 28, pill: 999 };
// Screen/step transitions stay within 180–240 ms; everything is skipped with reduced motion.
export const MOTION = { fast: 120, base: 200, screen: 220, step: 200, slow: 320, toast: 3200, distance: 10, pressScale: 0.97, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
export const TOUCH = { min: 44, comfortable: 48 };
/** Elevation levels for pressable surfaces (shadow on light, lifted border on dark). */
export const ELEVATION = {
  0: { shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  1: { shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  2: { shadowOpacity: 0.14, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
};

/** Foreground/background pairs actually used for text, checked against WCAG AA. */
export const TEXT_PAIRS = [
  ['ink', 'bg'], ['ink', 'card'], ['ink', 'sub'],
  ['muted', 'bg'], ['muted', 'card'], ['muted', 'sub'],
  ['violet', 'bg'], ['violet', 'card'], ['violet', 'sub'],
  ['onAccent', 'accent'], ['onViolet', 'violetFill'],
  ['danger', 'card'], ['danger', 'dangerSurface'],
  ['success', 'successSurface'],
  // added with the P2 components (toast, segmented control, tab bar, hero)
  ['onToast', 'toast'], ['success', 'card'], ['ink', 'dangerSurface'], ['ink', 'successSurface'],
];
/** Non-text UI pairs (borders, focus) checked against the 3:1 threshold. */
export const UI_PAIRS = [['focus', 'card'], ['focus', 'bg'], ['indicator', 'card'], ['indicator', 'sub'], ['indicator', 'bg'], ['violet', 'line'],
  ['indicator', 'grid'], ['lineStrong', 'bg'], ['lineStrong', 'card']];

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

/** Canvas fill used when compressing course photos to JPEG (not a UI colour). */
export const PAPER = '#FFFFFF';

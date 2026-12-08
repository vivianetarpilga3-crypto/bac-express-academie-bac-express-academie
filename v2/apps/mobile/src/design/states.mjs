// Pure resolution of component appearance for every interaction state.
// Kept free of React Native so it can be unit-tested under Node.

export const STATES = ['normal', 'active', 'disabled', 'loading', 'error', 'success'];
export const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'];

/**
 * Appearance of a button.
 * @returns {{bg:string, border:string, fg:string, opacity:number, icon:string|null, interactive:boolean, a11yBusy:boolean}}
 */
export function buttonAppearance(t, variant = 'secondary', state = 'normal', pressed = false) {
  if (!VARIANTS.includes(variant)) throw new Error('Variante inconnue : ' + variant);
  if (!STATES.includes(state)) throw new Error('État inconnu : ' + state);
  const base = {
    primary: { bg: t.accent, border: t.accent, fg: t.onAccent },
    secondary: { bg: t.sub, border: t.line, fg: t.ink },
    ghost: { bg: t.card, border: t.line, fg: t.ink },
    danger: { bg: t.dangerSurface, border: t.danger, fg: t.danger },
  }[variant];
  const byState = {
    normal: { ...base, icon: null },
    active: { bg: t.violetFill, border: t.violetFill, fg: t.onViolet, icon: '●' },
    disabled: { ...base, icon: null },
    loading: { ...base, icon: null },
    error: { bg: t.dangerSurface, border: t.danger, fg: t.danger, icon: '!' },
    success: { bg: t.successSurface, border: t.success, fg: t.success, icon: '✓' },
  }[state];
  return {
    ...byState,
    opacity: state === 'disabled' ? 0.45 : pressed ? 0.82 : 1,
    interactive: state !== 'disabled' && state !== 'loading',
    a11yBusy: state === 'loading',
  };
}

/** Appearance of a card variant (minimal, bento, editorial, brutal, accent). */
export function cardAppearance(t, variant = 'default') {
  const v = {
    default: { bg: t.card, border: t.line, borderWidth: 1, radius: 24, fg: t.ink },
    bento: { bg: t.card, border: t.line, borderWidth: 1, radius: 28, fg: t.ink },
    editorial: { bg: 'transparent', border: t.line, borderWidth: 0, radius: 0, fg: t.ink },
    brutal: { bg: t.card, border: t.ink, borderWidth: 2, radius: 6, fg: t.ink },
    accent: { bg: t.accent, border: t.accent, borderWidth: 1, radius: 28, fg: t.onAccent },
    hero: { bg: t.card, border: t.lineStrong, borderWidth: 1, radius: 30, fg: t.ink },
  }[variant];
  if (!v) throw new Error('Variante de carte inconnue : ' + variant);
  return v;
}

/** Notice tone appearance. */
export function noticeAppearance(t, tone = 'info') {
  const v = {
    info: { bg: t.card, border: t.line, fg: t.ink, icon: 'i' },
    success: { bg: t.successSurface, border: t.success, fg: t.success, icon: '✓' },
    error: { bg: t.dangerSurface, border: t.danger, fg: t.danger, icon: '!' },
  }[tone];
  if (!v) throw new Error('Ton inconnu : ' + tone);
  return v;
}

/** Segmented control segment. */
export function segmentAppearance(t, selected = false, disabled = false) {
  return { bg: selected ? t.card : t.sub, border: selected ? t.lineStrong : t.sub, fg: selected ? t.ink : t.muted, opacity: disabled ? 0.45 : 1, interactive: !disabled };
}

/** Pressable surface with elevation; state ∈ rest | pressed | selected | disabled. */
export const SURFACE_STATES = ['rest', 'pressed', 'selected', 'disabled'];
export function surfaceAppearance(t, state = 'rest', tone = 'default') {
  if (!SURFACE_STATES.includes(state)) throw new Error('État de surface inconnu : ' + state);
  const accent = tone === 'accent';
  return {
    bg: accent ? t.accent : t.card,
    fg: accent ? t.onAccent : t.ink,
    border: accent ? t.accent : state === 'selected' ? t.violet : state === 'pressed' ? t.lineStrong : t.line,
    borderWidth: state === 'selected' ? 2 : 1,
    elevation: state === 'pressed' || state === 'disabled' ? 0 : state === 'selected' ? 2 : 1,
    scale: state === 'pressed' ? 0.98 : 1,
    opacity: state === 'disabled' ? 0.45 : 1,
    interactive: state !== 'disabled',
  };
}

/** Transient toast. */
export function toastAppearance(t, tone = 'info') {
  const v = {
    info: { bg: t.toast, fg: t.onToast, mark: t.onToast, glyph: 'info' },
    success: { bg: t.toast, fg: t.onToast, mark: t.onToast, glyph: 'check' },
    error: { bg: t.dangerSurface, fg: t.danger, mark: t.danger, glyph: 'alert' },
  }[tone];
  if (!v) throw new Error('Ton inconnu : ' + tone);
  return v;
}

/** Tab bar item. */
export function tabAppearance(t, on = false) {
  return { pill: on ? t.accent : 'transparent', icon: on ? t.onAccent : t.muted, label: on ? t.ink : t.muted, labelWeight: on ? 700 : 400 };
}

/** Skeleton block colours (base + highlight). */
export function skeletonAppearance(t) { return { base: t.sub, highlight: t.line }; }

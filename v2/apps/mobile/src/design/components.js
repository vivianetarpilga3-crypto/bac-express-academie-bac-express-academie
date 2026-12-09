// BAC EXPRESS — Cognitive Luxury components. Every interactive component supports the
// states normal / active / disabled / loading / error / success (see states.mjs).
// Public API is stable: other modules import these names and props; only additions here.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { palette, TYPE, SPACE, RADIUS, MOTION, TOUCH, ELEVATION, typeStyle } from './tokens.mjs';
import { buttonAppearance, cardAppearance, noticeAppearance, segmentAppearance, surfaceAppearance, toastAppearance, tabAppearance, skeletonAppearance } from './states.mjs';
import { GLYPHS, proofPattern, points, ringGeometry } from './motif.mjs';
import { Svg, G, Path, Circle, Line, Rect, Polyline } from './svg';
import { ScreenTransition as Transition, Reveal as RevealBase, Pulse, pressMotion } from './motion';

const ThemeContext = createContext({ t: palette('dark'), reduceMotion: false, mode: 'dark', brand: false, type: (n, w) => typeStyle(n, false, w) });
export const useTheme = () => useContext(ThemeContext);

/**
 * @param {{mode:'dark'|'light', brand?:boolean, children:any}} props
 * brand = brand fonts loaded (see fonts.js); otherwise system fonts with numeric weights.
 */
export function ThemeProvider({ mode, brand = false, children }) {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then(v => alive && setReduceMotion(!!v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', v => setReduceMotion(!!v));
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  const type = (name, weight) => platformType(typeStyle(name, brand, weight));
  return <ThemeContext.Provider value={{ t: palette(mode), reduceMotion, mode, brand, type }}>{children}</ThemeContext.Provider>;
}
const platformType = s => (s.fontFamily && typeof s.fontFamily === 'object' ? { ...s, fontFamily: Platform.select(s.fontFamily) } : s);

/** Spoken announcement for screen readers (iOS has no live regions). */
export function announce(message) { if (message) AccessibilityInfo.announceForAccessibility?.(message); }

/** Light haptic feedback; silently ignored where unsupported (web, simulators). */
export function haptic(kind = 'light') {
  if (Platform.OS === 'web') return;
  const run = kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : kind === 'error' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    : kind === 'select' ? Haptics.selectionAsync()
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  run?.catch?.(() => {});
}

// ---------- typography ----------
// A fontWeight passed in `style` selects the matching family of the same role.
const make = (name, colorKey, extraBase) => function T({ children, style: extra, color, ...rest }) {
  const { t, brand } = useTheme();
  const flat = StyleSheet.flatten(extra) || {};
  const s = platformType(typeStyle(name, brand, flat.fontWeight ? Number(flat.fontWeight) : undefined));
  const over = brand && flat.fontWeight ? { ...flat, fontWeight: undefined } : flat;
  const max = TYPE[name].maxScale;
  return <Text maxFontSizeMultiplier={max} {...rest} style={[s, extraBase, { color: color || t[colorKey] }, over]}>{children}</Text>;
};
const DisplayBase = make('display', 'ink'), TitleBase = make('title', 'ink');
export const Display = props => <DisplayBase accessibilityRole="header" {...props} />;
export const Title = props => <TitleBase accessibilityRole="header" {...props} />;
export const Headline = make('headline', 'ink');
export const Body = make('body', 'ink');
export const Label = make('label', 'ink');
export const Muted = make('small', 'muted');
export const Mono = make('mono', 'muted');
// A label, not a heading (review a5: 13 headings per screen made navigation by heading useless).
export function Eyebrow({ children, color, style, header = false }) {
  const { t, type } = useTheme();
  return <Text accessibilityRole={header ? 'header' : undefined} maxFontSizeMultiplier={TYPE.eyebrow.maxScale} style={[type('eyebrow'), { color: color || t.violet, textTransform: 'uppercase' }, style]}>{children}</Text>;
}

// ---------- signature (SVG) ----------
/** Stroke glyph from motif.GLYPHS (tab icons, notices). */
export function Glyph({ name, size = 22, color, strokeWidth = 1.9 }) {
  const { t } = useTheme();
  const parts = GLYPHS[name]; if (!parts) return null;
  const c = color || t.ink;
  const El = { circle: Circle, line: Line, rect: Rect, path: Path, polyline: Polyline };
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <G fill="none" stroke={c} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {parts.map(([el, { fill, ...a }], i) => { const C = El[el]; return <C key={i} {...a} {...(fill ? { fill: c, stroke: 'none' } : null)} />; })}
    </G>
  </Svg>;
}

/** « L'éclair de preuve »: dot grid crossed by the bolt. Used sparingly (header, empty, success). */
export function ProofGrid({ cols = 5, rows = 5, width = 24, height = 24, pad = 3, dot = 1.1, stroke = 2.2, draw = false, color, gridColor, accessibilityLabel }) {
  const { t } = useTheme();
  const p = proofPattern(cols, rows, width, height, pad);
  const lit = color || t.indicator;
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} accessibilityLabel={accessibilityLabel}>
    {p.dots.map((d, i) => <Circle key={i} cx={d.x} cy={d.y} r={d.on ? dot * 1.35 : dot} fill={d.on ? lit : gridColor || t.grid} />)}
    <Polyline points={points(p.bolt)} fill="none" stroke={lit} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" draw={draw} length={Math.ceil(p.length)} />
  </Svg>;
}

/** App mark: proof grid on an obsidian tile (same drawing as the app icon). */
export function Mark({ size = 40 }) {
  const { t, mode } = useTheme();
  return <View accessible accessibilityRole="image" accessibilityLabel="BAC EXPRESS"
    style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: mode === 'dark' ? t.card : t.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: mode === 'dark' ? t.lineStrong : t.ink }}>
    <ProofGrid width={size * 0.72} height={size * 0.72} pad={size * 0.08} dot={size * 0.028} stroke={size * 0.07} color={t.accent} gridColor={mode === 'dark' ? t.line : t.muted} />
  </View>;
}

/** Mastery ring for REAL counts (value / max). max = 0 draws an empty ring. */
export function ProgressRing({ value, max, size = 96, stroke = 8, label, caption, children }) {
  const { t, type } = useTheme();
  const g = ringGeometry(size, stroke, value, max);
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: Math.max(max, 0), now: value }}
    style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={StyleSheet.absoluteFill}><Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {g.marks.map((m, i) => <Line key={i} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke={m.lit ? t.indicator : t.grid} strokeWidth={1.4} strokeLinecap="round" />)}
      <Circle cx={g.cx} cy={g.cx} r={g.r} fill="none" stroke={t.sub} strokeWidth={stroke} />
      {g.ratio > 0 && <Circle cx={g.cx} cy={g.cx} r={g.r} fill="none" stroke={t.indicator} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={g.dash.join(' ')} transform={`rotate(-90 ${g.cx} ${g.cx})`} />}
    </Svg></View>
    {children || <Text maxFontSizeMultiplier={1.3} style={[type(size >= 88 ? 'title' : 'headline'), { color: t.ink }]}>{String(value)}</Text>}
    {!!caption && <Text maxFontSizeMultiplier={1.3} style={[type('eyebrow'), { color: t.muted }]}>{caption}</Text>}
  </View>;
}

// ---------- motion ----------
/** Fade + short slide when `id` changes; disabled with reduced motion. kind: screen | step. */
export function ScreenTransition({ id, kind = 'screen', style, children }) {
  const { reduceMotion } = useTheme();
  return <Transition id={id} kind={kind} reduceMotion={reduceMotion} style={[{ gap: 16 }, style]}>{children}</Transition>;
}
export function Reveal({ kind = 'reveal', style, children }) {
  const { reduceMotion } = useTheme();
  return <RevealBase kind={kind} reduceMotion={reduceMotion} style={style}>{children}</RevealBase>;
}

// ---------- surfaces ----------
export function Card({ variant = 'default', children, style, ...rest }) {
  const { t } = useTheme();
  const a = cardAppearance(t, variant);
  return <View {...rest} style={[{ backgroundColor: a.bg, borderColor: a.border, borderWidth: a.borderWidth, borderRadius: a.radius, padding: variant === 'editorial' ? 0 : variant === 'hero' ? 22 : 18, gap: 12 }, style]}>{children}</View>;
}

/** Two-column bento layout that collapses to one column on narrow screens. */
export function Bento({ children, style }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.m }, style]}>{children}</View>;
}
export function BentoCell({ span = 1, children, variant = 'bento', style, ...rest }) {
  return <Card variant={variant} {...rest} style={[{ flexBasis: span === 2 ? '100%' : '46%', flexGrow: 1, minHeight: 120 }, style]}>{children}</Card>;
}

const elevationStyle = (t, mode, level) => (mode === 'light' ? { ...ELEVATION[level], shadowColor: t.shadow } : ELEVATION[0]);

/** Pressable surface with elevation and press feedback (tiles, list rows). */
export function Surface({ onPress, title, accessibilityLabel, accessibilityHint, selected = false, disabled = false, tone = 'default', style, children, hapticKind = 'light' }) {
  const { t, mode, reduceMotion } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel || title} accessibilityHint={accessibilityHint}
    accessibilityState={{ selected, disabled }} disabled={disabled} onPress={e => { haptic(hapticKind); onPress?.(e); }} style={{ flexGrow: 1 }}>
    {({ pressed }) => { const a = surfaceAppearance(t, disabled ? 'disabled' : pressed ? 'pressed' : selected ? 'selected' : 'rest', tone); return (
      <View style={[pressMotion(reduceMotion), elevationStyle(t, mode, a.elevation), { minHeight: TOUCH.comfortable, backgroundColor: a.bg, borderColor: a.border, borderWidth: a.borderWidth, borderRadius: RADIUS.l, padding: 16, gap: 8, opacity: a.opacity, transform: [{ scale: reduceMotion ? 1 : a.scale }] }, style]}>
        {children}{!!title && !children && <Label color={a.fg}>{title}</Label>}
      </View>); }}
  </Pressable>;
}

export function Notice({ tone = 'info', children, live = true }) {
  const { t, type } = useTheme();
  const a = noticeAppearance(t, tone);
  const glyph = <Glyph name={tone === 'success' ? 'check' : tone === 'error' ? 'alert' : 'info'} size={20} color={a.fg} strokeWidth={2.2} />;
  return <View accessibilityLiveRegion={live ? 'polite' : 'none'} accessibilityRole={tone === 'error' ? 'alert' : undefined}
    style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: a.bg, borderColor: a.border, borderWidth: 1, borderRadius: RADIUS.m, padding: 14 }}>
    <View style={{ paddingTop: 2 }}>{tone === 'success' ? <Reveal kind="success">{glyph}</Reveal> : glyph}</View>
    <Text style={[type('body'), { color: tone === 'info' ? t.ink : a.fg, flex: 1 }]}>{children}</Text>
  </View>;
}

/** Transient message above the tab bar; announced, then hidden after MOTION.toast ms. */
export function Toast({ message, tone = 'info', duration = MOTION.toast, onHide }) {
  const { t, type } = useTheme();
  const [visible, setVisible] = useState(!!message);
  useEffect(() => {
    if (!message) return; setVisible(true); announce(message);
    const id = setTimeout(() => { setVisible(false); onHide?.(); }, duration);
    return () => clearTimeout(id);
  }, [message]);
  if (!message || !visible) return null;
  const a = toastAppearance(t, tone);
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 12, alignItems: 'center' }}>
    <Reveal kind="toast"><View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: a.bg, borderRadius: RADIUS.pill, paddingVertical: 12, paddingHorizontal: 18, maxWidth: 560, ...elevationStyle(t, 'light', 2) }}>
      <Glyph name={a.glyph} size={18} color={a.mark} strokeWidth={2.4} />
      <Text style={[type('label'), { color: a.fg, flexShrink: 1 }]}>{message}</Text>
    </View></Reveal>
  </View>;
}

/** Loading placeholder; pulses unless reduced motion. */
export function Skeleton({ width = '100%', height = 16, radius = RADIUS.s, style }) {
  const { t, reduceMotion } = useTheme();
  const a = skeletonAppearance(t);
  return <Pulse reduceMotion={reduceMotion} style={[{ width, height, borderRadius: radius, backgroundColor: a.base }, style]} />;
}
/** Skeleton of a screen (eyebrow, title, hero, two bento cells). */
export function SkeletonScreen() {
  return <View accessibilityLabel="Chargement" accessibilityRole="progressbar" style={{ gap: 14 }}>
    <Skeleton width={120} height={12} /><Skeleton width="78%" height={28} /><Skeleton height={150} radius={RADIUS.xl} />
    <View style={{ flexDirection: 'row', gap: 12 }}><Skeleton width="48%" height={110} radius={RADIUS.xl} /><Skeleton width="48%" height={110} radius={RADIUS.xl} /></View>
  </View>;
}

/** Empty state carrying the proof motif. */
export function EmptyState({ title, body, children, compact = false }) {
  const { t } = useTheme();
  return <View style={{ alignItems: 'flex-start', gap: 12, paddingVertical: compact ? 4 : 12 }}>
    <ProofGrid width={compact ? 60 : 76} height={compact ? 60 : 76} pad={6} dot={1.7} stroke={3.2} color={t.indicator} />
    {!!title && <Headline accessibilityRole="header">{title}</Headline>}
    {!!body && <Muted>{body}</Muted>}
    {children}
  </View>;
}

/** Boot screen shown while fonts load (matches the native splash: obsidian + mark). */
export function BootScreen() {
  const { t } = useTheme();
  return <View accessibilityLabel="Chargement de BAC EXPRESS" style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 28 }}>
    <Mark size={88} />
    <View style={{ width: 140 }}><Skeleton height={3} radius={2} /></View>
  </View>;
}

// ---------- controls ----------
export function Button({ title, onPress, variant = 'secondary', state = 'normal', disabled = false, accessibilityLabel, accessibilityHint, hapticKind = 'light', style }) {
  const { t, reduceMotion, type } = useTheme();
  const effective = disabled ? 'disabled' : state;
  return <Pressable
    accessibilityRole="button" accessibilityHint={accessibilityHint}
    accessibilityLabel={(accessibilityLabel || title) + (effective === 'success' ? ', réponse juste' : effective === 'error' ? ', réponse erronée' : '')}
    accessibilityState={{ disabled: effective === 'disabled', busy: effective === 'loading', selected: effective === 'active' }}
    disabled={!buttonAppearance(t, variant, effective).interactive}
    onPress={e => { haptic(hapticKind); onPress?.(e); }}
    style={style}>
    {({ pressed }) => { const a = buttonAppearance(t, variant, effective, pressed); return (
      <View style={[pressMotion(reduceMotion), { transform: [{ scale: pressed && !reduceMotion ? MOTION.pressScale : 1 }], minHeight: TOUCH.comfortable, paddingHorizontal: 18, paddingVertical: 13, borderRadius: RADIUS.m, borderWidth: 1, backgroundColor: a.bg, borderColor: a.border, opacity: a.opacity, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }]}>
        {effective === 'loading' ? <ActivityIndicator size="small" color={a.fg} />
          : a.icon === '✓' ? <Reveal kind="success"><Glyph name="check" size={18} color={a.fg} strokeWidth={2.6} /></Reveal>
          : a.icon === '!' ? <Glyph name="alert" size={18} color={a.fg} strokeWidth={2.6} />
          : a.icon ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: a.fg }} /> : null}
        <Text style={[type('label', variant === 'primary' ? 700 : 600), { color: a.fg, textAlign: 'center', flexShrink: 1 }]}>{title}</Text>
      </View>); }}
  </Pressable>;
}

export function Chip({ title, selected = false, onPress, disabled = false }) {
  const { t, type, reduceMotion } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
    onPress={() => { haptic('select'); onPress?.(); }}
    style={[pressMotion(reduceMotion), { minHeight: TOUCH.min, borderRadius: RADIUS.m, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 9, justifyContent: 'center', borderColor: selected ? t.violet : t.line, backgroundColor: selected ? t.sub : t.card, opacity: disabled ? 0.45 : 1 }]}>
    <Text style={[type('small', selected ? 700 : 400), { color: t.ink }]}>{title}</Text>
  </Pressable>;
}

/** Segmented control: options [[value, title]], one selected. */
export function SegmentedControl({ options, value, onChange, disabled = false, accessibilityLabel }) {
  const { t, type, reduceMotion } = useTheme();
  return <View accessibilityLabel={accessibilityLabel} style={{ flexDirection: 'row', backgroundColor: t.sub, borderRadius: RADIUS.m, padding: 4, gap: 4 }}>
    {options.map(([v, title]) => { const on = v === value, a = segmentAppearance(t, on, disabled); return (
      <Pressable key={String(v)} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ selected: on, disabled }} disabled={!a.interactive}
        onPress={() => { if (!on) { haptic('select'); onChange?.(v); } }}
        style={[pressMotion(reduceMotion), { flex: 1, minHeight: TOUCH.min, borderRadius: RADIUS.s, borderWidth: 1, borderColor: a.border, backgroundColor: a.bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, opacity: a.opacity }]}>
        <Text style={[type('small', on ? 700 : 400), { color: a.fg, textAlign: 'center' }]}>{title}</Text>
      </Pressable>); })}
  </View>;
}

/** Text input styled by the design system. */
export function Field({ value, onChangeText, placeholder, accessibilityLabel, multiline = true, maxLength = 2000, minHeight = 96, mono = false }) {
  const { t, type } = useTheme();
  const [focus, setFocus] = useState(false);
  return <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={t.muted}
    accessibilityLabel={accessibilityLabel || placeholder} multiline={multiline} maxLength={maxLength}
    onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
    style={[type(mono ? 'mono' : 'body'), { color: t.ink, backgroundColor: t.bg, borderWidth: focus ? 2 : 1, borderColor: focus ? t.focus : t.line, borderRadius: RADIUS.m, padding: 14, minHeight, textAlignVertical: 'top' }]} />;
}

/** Session stepper: one segment per step, current step highlighted. */
export function Stepper({ steps, current, label }) {
  const { t, type, reduceMotion } = useTheme();
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: steps.length, now: current + 1 }} style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {steps.map((s, i) => <View key={s} style={[pressMotion(reduceMotion), { flex: i === current ? 2 : 1, height: 4, borderRadius: 2, backgroundColor: i < current ? t.indicator : i === current ? t.violet : t.line }]} />)}
    </View>
    <Text style={[type('mono'), { color: t.muted }]}>{String(current + 1).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0') + ' · ' + steps[current]}</Text>
  </View>;
}

/** Horizontal meter for counts that are real (never invented). */
export function Meter({ value, max, label }) {
  const { t, type } = useTheme();
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }} style={{ gap: 6 }}>
    <View style={{ height: 8, borderRadius: 8, backgroundColor: t.sub, overflow: 'hidden' }}><View style={{ width: (ratio * 100) + '%', height: 8, backgroundColor: t.indicator }} /></View>
    <Text style={[type('mono'), { color: t.muted }]}>{label + ' · ' + value + ' / ' + max}</Text>
  </View>;
}

/** Tab bar. `icon` is a GLYPHS name (SVG) or, for compatibility, a text character. */
export function TabBar({ tabs, current, onChange }) {
  const { t, type, reduceMotion } = useTheme();
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: t.line, backgroundColor: t.card, paddingTop: 6, paddingBottom: 4 }}>
    {tabs.map(([id, title, icon]) => { const on = current === id, a = tabAppearance(t, on); return (
      <Pressable key={id} accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: on }} onPress={() => { if (!on) haptic('select'); onChange(id); }}
        style={{ alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: TOUCH.comfortable, flex: 1 }}>
        <View style={[pressMotion(reduceMotion), { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: a.pill }]}>
          {GLYPHS[icon] ? <Glyph name={icon} size={20} color={a.icon} strokeWidth={on ? 2.2 : 1.8} /> : <Text style={{ color: a.icon, fontSize: 15 }}>{icon}</Text>}
        </View>
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type('small', a.labelWeight), { color: a.label, fontSize: 11, lineHeight: 14 }]}>{title}</Text>
      </Pressable>); })}
  </View>;
}

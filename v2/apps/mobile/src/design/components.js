// BAC EXPRESS — Cognitive Luxury components. Every interactive component supports the
// states normal / active / disabled / loading / error / success (see states.mjs).
import React, { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { palette, TYPE, SPACE, RADIUS, MOTION, TOUCH } from './tokens.mjs';
import { buttonAppearance, cardAppearance, noticeAppearance } from './states.mjs';

const ThemeContext = createContext({ t: palette('dark'), reduceMotion: false, mode: 'dark' });
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ mode, children }) {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then(v => alive && setReduceMotion(!!v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', v => setReduceMotion(!!v));
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  return <ThemeContext.Provider value={{ t: palette(mode), reduceMotion, mode }}>{children}</ThemeContext.Provider>;
}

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
const make = (style, colorKey) => function T({ children, style: extra, color, ...rest }) {
  const { t } = useTheme();
  return <Text {...rest} style={[style, { color: color || t[colorKey] }, extra]}>{children}</Text>;
};
const DisplayBase = make(TYPE.display, 'ink'), TitleBase = make(TYPE.title, 'ink');
export const Display = props => <DisplayBase accessibilityRole="header" {...props} />;
export const Title = props => <TitleBase accessibilityRole="header" {...props} />;
export const Headline = make(TYPE.headline, 'ink');
export const Body = make(TYPE.body, 'ink');
export const Muted = make(TYPE.small, 'muted');
export const Mono = make(TYPE.mono, 'muted');
export function Eyebrow({ children, color, style }) {
  const { t } = useTheme();
  return <Text accessibilityRole="header" style={[TYPE.eyebrow, { color: color || t.violet, textTransform: 'uppercase' }, style]}>{children}</Text>;
}

// ---------- surfaces ----------
export function Card({ variant = 'default', children, style, ...rest }) {
  const { t } = useTheme();
  const a = cardAppearance(t, variant);
  return <View {...rest} style={[{ backgroundColor: a.bg, borderColor: a.border, borderWidth: a.borderWidth, borderRadius: a.radius, padding: variant === 'editorial' ? 0 : 18, gap: 11 }, style]}>{children}</View>;
}

/** Two-column bento layout that collapses to one column on narrow screens. */
export function Bento({ children, style }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.m }, style]}>{children}</View>;
}
export function BentoCell({ span = 1, children, variant = 'bento', style, ...rest }) {
  return <Card variant={variant} {...rest} style={[{ flexBasis: span === 2 ? '100%' : '46%', flexGrow: 1, minHeight: 120 }, style]}>{children}</Card>;
}

export function Notice({ tone = 'info', children, live = true }) {
  const { t } = useTheme();
  const a = noticeAppearance(t, tone);
  return <View accessibilityLiveRegion={live ? 'polite' : 'none'} accessibilityRole={tone === 'error' ? 'alert' : undefined}
    style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: a.bg, borderColor: a.border, borderWidth: 1, borderRadius: RADIUS.m, padding: 14 }}>
    <Text style={[TYPE.mono, { color: a.fg }]}>{a.icon}</Text>
    <Text style={[TYPE.body, { color: tone === 'info' ? t.ink : a.fg, flex: 1 }]}>{children}</Text>
  </View>;
}

// ---------- controls ----------
export function Button({ title, onPress, variant = 'secondary', state = 'normal', disabled = false, accessibilityLabel, accessibilityHint, hapticKind = 'light', style }) {
  const { t, reduceMotion } = useTheme();
  const effective = disabled ? 'disabled' : state;
  return <Pressable
    accessibilityRole="button" accessibilityHint={accessibilityHint}
    accessibilityLabel={(accessibilityLabel || title) + (effective === 'success' ? ', réponse juste' : effective === 'error' ? ', réponse erronée' : '')}
    accessibilityState={{ disabled: effective === 'disabled', busy: effective === 'loading', selected: effective === 'active' }}
    disabled={!buttonAppearance(t, variant, effective).interactive}
    onPress={e => { haptic(hapticKind); onPress?.(e); }}
    style={style}>
    {({ pressed }) => { const a = buttonAppearance(t, variant, effective, pressed); return (
      <View style={{ transform: [{ scale: pressed && !reduceMotion ? MOTION.pressScale : 1 }], minHeight: TOUCH.comfortable, paddingHorizontal: 16, paddingVertical: 13, borderRadius: RADIUS.m, borderWidth: 1, backgroundColor: a.bg, borderColor: a.border, opacity: a.opacity, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {effective === 'loading' ? <ActivityIndicator size="small" color={a.fg} /> : a.icon ? <Text style={{ color: a.fg, fontWeight: '900' }}>{a.icon}</Text> : null}
        <Text style={{ color: a.fg, fontWeight: '800', fontSize: 14, textAlign: 'center', flexShrink: 1 }}>{title}</Text>
      </View>); }}
  </Pressable>;
}

export function Chip({ title, selected = false, onPress, disabled = false }) {
  const { t } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled}
    onPress={() => { haptic('select'); onPress?.(); }}
    style={{ minHeight: TOUCH.min, borderRadius: RADIUS.m, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 9, justifyContent: 'center', borderColor: selected ? t.violet : t.line, backgroundColor: selected ? t.sub : t.card, opacity: disabled ? 0.45 : 1 }}>
    <Text style={{ color: t.ink, fontSize: 13, fontWeight: selected ? '800' : '500' }}>{title}</Text>
  </Pressable>;
}

/** Session stepper: one segment per step, current step highlighted. */
export function Stepper({ steps, current, label }) {
  const { t } = useTheme();
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: steps.length, now: current + 1 }} style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {steps.map((s, i) => <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < current ? t.indicator : i === current ? t.violet : t.line }} />)}
    </View>
    <Text style={[TYPE.mono, { color: t.muted }]}>{(current + 1) + ' / ' + steps.length + ' · ' + steps[current]}</Text>
  </View>;
}

/** Horizontal meter for counts that are real (never invented). */
export function Meter({ value, max, label }) {
  const { t } = useTheme();
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }} style={{ gap: 6 }}>
    <View style={{ height: 8, borderRadius: 8, backgroundColor: t.sub, overflow: 'hidden' }}><View style={{ width: (ratio * 100) + '%', height: 8, backgroundColor: t.indicator }} /></View>
    <Text style={[TYPE.mono, { color: t.muted }]}>{label + ' · ' + value + ' / ' + max}</Text>
  </View>;
}

export function TabBar({ tabs, current, onChange }) {
  const { t } = useTheme();
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: t.line, backgroundColor: t.card, paddingVertical: 6 }}>
    {tabs.map(([id, title, icon]) => { const on = current === id; return (
      <Pressable key={id} accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: on }} onPress={() => { haptic('select'); onChange(id); }}
        style={{ alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: TOUCH.comfortable, flex: 1 }}>
        <View style={{ minWidth: 36, paddingHorizontal: 8, minHeight: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.accent : 'transparent' }}>
          <Text style={{ color: on ? t.onAccent : t.muted, fontSize: 15, fontWeight: '900' }}>{icon}</Text>
        </View>
        <Text style={{ color: on ? t.ink : t.muted, fontSize: 11, fontWeight: on ? '800' : '500' }}>{title}</Text>
      </Pressable>); })}
  </View>;
}

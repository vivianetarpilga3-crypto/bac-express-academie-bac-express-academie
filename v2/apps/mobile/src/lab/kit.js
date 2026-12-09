// BAC EXPRESS — Laboratoire: shared building blocks for interactive objects.
// Drag (PanResponder, window coordinates), responsive width, +/− steppers that are also
// screen-reader "adjustable" controls, and the card frame with a live textual readout.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Text, View } from 'react-native';
import { Line, Text as SvgTextBase } from 'react-native-svg';
import { Card, Eyebrow, Headline, Muted, Button, useTheme, announce } from '../design/components';
import { TYPE, TOUCH, SPACE, RADIUS } from '../design/tokens.mjs';

/** Width of the container, measured on layout (defaults to a 360 pt phone minus margins). */
export function useWidth(initial = 312) {
  const [width, setWidth] = useState(initial);
  const onLayout = useCallback(e => { const w = Math.round(e.nativeEvent.layout.width); if (w > 0) setWidth(w); }, []);
  return [width, onLayout];
}

/**
 * Drag handler: calls onMove({x, y}) with coordinates local to the wrapped view, on press
 * and while moving. onStart(local) may return false to ignore the gesture.
 */
export function useDrag({ onStart, onMove, onEnd }) {
  const ref = useRef(null), origin = useRef({ x: 0, y: 0 }), active = useRef(false);
  const cb = useRef({}); cb.current = { onStart, onMove, onEnd };
  const local = (px, py) => ({ x: px - origin.current.x, y: py - origin.current.y });
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    // Only a gesture that grabbed the handle keeps the touch; anything else lets the page scroll.
    onPanResponderTerminationRequest: () => !active.current,
    onPanResponderGrant: e => {
      const { pageX, pageY } = e.nativeEvent;
      const start = () => { const p = local(pageX, pageY); active.current = cb.current.onStart ? cb.current.onStart(p) !== false : true; if (active.current) cb.current.onMove?.(p); };
      if (ref.current?.measureInWindow) ref.current.measureInWindow((x, y) => { origin.current = { x, y }; start(); });
      else start();
    },
    onPanResponderMove: e => { if (active.current) cb.current.onMove?.(local(e.nativeEvent.pageX, e.nativeEvent.pageY)); },
    onPanResponderRelease: () => { active.current = false; cb.current.onEnd?.(); },
    onPanResponderTerminate: () => { active.current = false; cb.current.onEnd?.(); },
  }), []);
  // On the web, stop the page from scrolling while a finger drags inside the figure.
  const style = Platform.OS === 'web' ? { touchAction: 'none', cursor: 'crosshair' } : null;
  return { ref, panHandlers: responder.panHandlers, style };
}

/** Value with − / + buttons; the value itself is an "adjustable" control for screen readers. */
export function StepControl({ label, valueText, onDec, onInc, decDisabled, incDisabled, unit = '' }) {
  const { t } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.s, flexWrap: 'wrap' }}>
    <Button title="−" accessibilityLabel={`Diminuer ${label}`} onPress={onDec} disabled={decDisabled} hapticKind="select" style={{ minWidth: TOUCH.comfortable }} />
    <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: valueText + unit }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => (e.nativeEvent.actionName === 'increment' ? !incDisabled && onInc() : !decDisabled && onDec())}
      style={{ flex: 1, minWidth: 110, minHeight: TOUCH.min, justifyContent: 'center', alignItems: 'center', borderRadius: RADIUS.s, backgroundColor: t.sub, paddingHorizontal: SPACE.s }}>
      <Text style={[TYPE.small, { color: t.muted }]}>{label}</Text>
      <Text style={[TYPE.mono, { color: t.ink }]}>{valueText + unit}</Text>
    </View>
    <Button title="+" accessibilityLabel={`Augmenter ${label}`} onPress={onInc} disabled={incDisabled} hapticKind="select" style={{ minWidth: TOUCH.comfortable }} />
  </View>;
}

/** Card frame shared by every object: eyebrow, title, figure, live readout, controls. */
export function LabFrame({ eyebrow, title, hint, readout, children, free }) {
  const { t } = useTheme();
  // The reading is announced once the value settles (no burst of announcements while dragging).
  const spoken = [].concat(readout || []).join('. ');
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } const h = setTimeout(() => announce(spoken), 600); return () => clearTimeout(h); }, [spoken]);
  return <Card style={{ gap: SPACE.m }}>
    <View style={{ gap: 2 }}>
      <Eyebrow color={free ? t.muted : t.violet}>{eyebrow}</Eyebrow>
      <Headline accessibilityRole="header">{title}</Headline>
      {hint ? <Muted>{hint}</Muted> : null}
    </View>
    {children}
    {readout ? <View style={{ backgroundColor: t.sub, borderRadius: RADIUS.s, padding: SPACE.m, gap: 2 }}>
      {[].concat(readout).map((line, i) => <Text key={i} style={[i === 0 ? TYPE.mono : TYPE.small, { color: i === 0 ? t.ink : t.muted }]}>{line}</Text>)}
    </View> : null}
  </Card>;
}

/** Figure wrapper: an accessible image with a full textual description of the state. */
export function Figure({ label, width, height, drag, children }) {
  const { t } = useTheme();
  return <View ref={drag?.ref} {...(drag?.panHandlers || {})} accessible accessibilityRole="image" accessibilityLabel={label}
    style={[{ width, height, borderRadius: RADIUS.s, overflow: 'hidden', backgroundColor: t.bg }, drag?.style]}>
    {children}
  </View>;
}

/** Segmented choice built from buttons (each ≥ 44 pt). */
export function Choice({ options, value, onChange, label }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: SPACE.s, flexWrap: 'wrap' }}>
    {options.map(([id, title]) => <Button key={id} title={title} variant={value === id ? 'primary' : 'secondary'}
      state={value === id ? 'active' : 'normal'} hapticKind="select" onPress={() => onChange(id)} style={{ flexGrow: 1 }} />)}
  </View>;
}

/** SVG arrow from (x1, y1) to (x2, y2), head of size h. */
export function Arrow({ x1, y1, x2, y2, color, width = 2.5, h = 9 }) {
  const ang = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 0.5) return null;
  return <>
    <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} />
    <Line x1={x2} y1={y2} x2={x2 - h * Math.cos(ang - 0.45)} y2={y2 - h * Math.sin(ang - 0.45)} stroke={color} strokeWidth={width} />
    <Line x1={x2} y1={y2} x2={x2 - h * Math.cos(ang + 0.45)} y2={y2 - h * Math.sin(ang + 0.45)} stroke={color} strokeWidth={width} />
  </>;
}

// SVG text defaults to a serif face on the web; use the platform UI font everywhere.
const SVG_FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : undefined;
export const SvgText = props => <SvgTextBase fontFamily={SVG_FONT} {...props} />;

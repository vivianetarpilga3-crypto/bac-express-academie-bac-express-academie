// Web SVG primitives: plain DOM <svg> elements rendered by react-dom (react-native-web is
// react-dom underneath), so react-native-svg never enters the web bundle.
import React from 'react';

let injected = false;
/** One-time CSS keyframes used to draw the proof bolt (stroke-dashoffset). */
function injectKeyframes() {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  const el = document.createElement('style');
  el.textContent = '@keyframes bxDraw{from{stroke-dashoffset:var(--bx-len)}to{stroke-dashoffset:0}}';
  document.head.appendChild(el);
}

export function Svg({ width, height, viewBox, children, accessibilityLabel }) {
  return <svg width={width} height={height} viewBox={viewBox} style={{ display: 'block', overflow: 'visible' }}
    role={accessibilityLabel ? 'img' : undefined} aria-label={accessibilityLabel} aria-hidden={accessibilityLabel ? undefined : true} focusable="false">{children}</svg>;
}
export const G = props => <g {...props} />;
export const Path = props => <path {...props} />;
export const Circle = props => <circle {...props} />;
export const Line = props => <line {...props} />;
export const Rect = props => <rect {...props} />;

/** Polyline that can draw itself once (success). `length` is the polyline length. */
export function Polyline({ draw = false, length = 0, duration = 420, ...rest }) {
  if (draw) injectKeyframes();
  const style = draw ? { '--bx-len': length, strokeDasharray: length, animation: `bxDraw ${duration}ms cubic-bezier(0.2,0.8,0.2,1) both` } : undefined;
  return <polyline {...rest} style={style} />;
}

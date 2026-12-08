// Native SVG primitives (react-native-svg). Same API as svg.web.js.
import React from 'react';
import RNSvg, { G, Path, Circle, Line, Rect, Polyline as RNPolyline } from 'react-native-svg';

export function Svg({ width, height, viewBox, children, accessibilityLabel }) {
  return <RNSvg width={width} height={height} viewBox={viewBox} accessible={!!accessibilityLabel}
    accessibilityLabel={accessibilityLabel} importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}>{children}</RNSvg>;
}
export { G, Path, Circle, Line, Rect };
// The bolt draw is a web-only flourish; on native the surrounding Reveal animates instead.
export function Polyline({ draw, length, duration, ...rest }) { return <RNPolyline {...rest} />; }

// Web motion: CSS keyframes/transitions through react-native-web (no Animated on web:
// it would add ~130 kB to the bundle). Specs come from motion.mjs.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TRANSITIONS } from './motion-spec.mjs';
import { MOTION } from './tokens.mjs';

const enter = ({ distance, axis, duration, scaleFrom = 1 }) => ({
  animationKeyframes: [{
    '0%': { opacity: 0, transform: [axis === 'x' ? { translateX: distance } : { translateY: distance }, { scale: scaleFrom }] },
    '100%': { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
  }],
  animationDuration: duration + 'ms',
  animationTimingFunction: MOTION.easing,
  animationFillMode: 'both',
});
const S = StyleSheet.create({
  screen: enter(TRANSITIONS.screen),
  step: enter(TRANSITIONS.step),
  reveal: enter(TRANSITIONS.reveal),
  toast: enter(TRANSITIONS.toast),
  success: enter(TRANSITIONS.success),
  pulse: {
    animationKeyframes: [{ '0%': { opacity: 1 }, '50%': { opacity: 0.45 }, '100%': { opacity: 1 } }],
    animationDuration: '1400ms', animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out',
  },
  press: { transitionProperty: 'transform, opacity, background-color, border-color, box-shadow', transitionDuration: MOTION.fast + 'ms', transitionTimingFunction: MOTION.easing },
});

/** Fade + short slide each time `id` changes (tabs, session steps). */
export function ScreenTransition({ id, kind = 'screen', reduceMotion, style, children }) {
  return <View key={id} style={[reduceMotion ? null : S[kind] || S.screen, style]}>{children}</View>;
}
export const Reveal = ({ kind = 'reveal', ...p }) => <ScreenTransition kind={kind} {...p} />;
/** Looping opacity pulse for skeletons. */
export function Pulse({ reduceMotion, style, children }) { return <View style={[reduceMotion ? null : S.pulse, style]}>{children}</View>; }
/** Style giving pressables a smooth state change. */
export const pressMotion = reduceMotion => (reduceMotion ? null : S.press);

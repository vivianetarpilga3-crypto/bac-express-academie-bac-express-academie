// Native motion with Animated (native driver). Same API as motion.web.js.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { transition } from './motion-spec.mjs';

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
function Enter({ kind, reduceMotion, style, children }) {
  const spec = transition(kind, reduceMotion);
  const v = useRef(new Animated.Value(spec.animated ? 0 : 1)).current;
  useEffect(() => {
    if (!spec.animated) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: spec.duration, easing: ease, useNativeDriver: true });
    a.start(); return () => a.stop();
  }, []);
  const offset = v.interpolate({ inputRange: [0, 1], outputRange: [spec.distance, 0] });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [spec.scaleFrom, 1] });
  return <Animated.View style={[{ opacity: v, transform: [spec.axis === 'x' ? { translateX: offset } : { translateY: offset }, { scale }] }, style]}>{children}</Animated.View>;
}
/** Fade + short slide each time `id` changes (tabs, session steps). */
export function ScreenTransition({ id, kind = 'screen', ...p }) { return <Enter key={id} kind={kind} {...p} />; }
export const Reveal = ({ kind = 'reveal', ...p }) => <Enter kind={kind} {...p} />;
/** Looping opacity pulse for skeletons. */
export function Pulse({ reduceMotion, style, children }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start(); return () => loop.stop();
  }, [reduceMotion]);
  return <Animated.View style={[{ opacity: reduceMotion ? 1 : v }, style]}>{children}</Animated.View>;
}
export const pressMotion = () => null;

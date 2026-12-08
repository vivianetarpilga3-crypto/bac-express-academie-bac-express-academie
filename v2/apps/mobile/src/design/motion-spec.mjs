// Motion specifications shared by the web (CSS) and native (Animated) implementations.
import { MOTION } from './tokens.mjs';

export const TRANSITIONS = {
  screen: { duration: MOTION.screen, distance: MOTION.distance, axis: 'y' },
  step: { duration: MOTION.step, distance: MOTION.distance * 1.6, axis: 'x' },
  reveal: { duration: MOTION.base, distance: 6, axis: 'y' },
  toast: { duration: MOTION.screen, distance: 16, axis: 'y' },
  success: { duration: MOTION.slow, distance: 0, axis: 'y', scaleFrom: 0.86 },
  press: { duration: MOTION.fast, distance: 0, axis: 'y', scaleTo: MOTION.pressScale },
};

/** Resolved transition; reduced motion removes movement and duration entirely. */
export function transition(kind, reduceMotion = false) {
  const spec = TRANSITIONS[kind];
  if (!spec) throw new Error('Transition inconnue : ' + kind);
  if (reduceMotion) return { ...spec, duration: 0, distance: 0, scaleFrom: 1, scaleTo: 1, animated: false };
  return { scaleFrom: 1, scaleTo: 1, ...spec, easing: MOTION.easing, animated: true };
}

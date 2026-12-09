// BAC EXPRESS — one local review reminder (expo-notifications). Native only; no-op on web.
// Permission is asked ONLY through requestReminderPermission (explicit learner action).
// The notification text carries no personal data beyond the number of cards to review.
// Every error is caught: a reminder failure must never break the learning flow.
import { Platform } from 'react-native';
// memory.mjs is imported on demand: App loads it dynamically too, so a static import here
// would move it into Metro's __common chunk (web first render).

export const REMINDER_ID = 'bac-express-memory-review';
const QUIET_START = 21, QUIET_END = 8, EVENING = 17; // no reminders at night for minors
const MIN_DELAY = 60000;
const supported = () => Platform.OS === 'ios' || Platform.OS === 'android';
const load = async () => (supported() ? await import('expo-notifications') : null);

/** Ask the OS permission. Resolves {granted, reason?}; never throws. */
export async function requestReminderPermission() {
  try {
    const N = await load();
    if (!N) return { granted: false, reason: 'unsupported' };
    const current = await N.getPermissionsAsync();
    if (current?.granted) return { granted: true };
    if (current?.canAskAgain === false) return { granted: false, reason: 'denied' };
    const asked = await N.requestPermissionsAsync();
    return asked?.granted ? { granted: true } : { granted: false, reason: 'denied' };
  } catch (e) { return { granted: false, reason: 'error' }; }
}

/** Move a reminder out of quiet hours (local time) to the next 17:00. Pure, exported for tests. */
export function outsideQuietHours(at) {
  const d = new Date(at), h = d.getHours();
  if (h >= QUIET_END && h < QUIET_START) return at;
  const next = new Date(d);
  if (h >= QUIET_START) next.setDate(next.getDate() + 1);
  next.setHours(EVENING, 0, 0, 0);
  return next.getTime();
}

/** Cancel the pending reminder, if any. Resolves true on success; never throws. */
export async function cancelReminder() {
  try { const N = await load(); if (!N) return false; await N.cancelScheduledNotificationAsync(REMINDER_ID); return true; }
  catch { return false; }
}

/**
 * Replace the pending reminder with one at nextReminderAt(state). Does not ask for
 * permission: schedules only if it was already granted. Resolves {scheduled, at?, count?, reason?}.
 */
export async function scheduleReviewReminder(state, now = Date.now()) {
  try {
    const { nextReminderAt, dueCountAt } = await import('./memory.mjs');
    const N = await load();
    if (!N) return { scheduled: false, reason: 'unsupported' };
    await N.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
    const perm = await N.getPermissionsAsync();
    if (!perm?.granted) return { scheduled: false, reason: 'permission' };
    const next = nextReminderAt(state, now);
    if (next === null) return { scheduled: false, reason: 'nothing_due' };
    const at = outsideQuietHours(Math.max(next, now + MIN_DELAY));
    const count = dueCountAt(state, at);
    if (count < 1) return { scheduled: false, reason: 'nothing_due' };
    if (Platform.OS === 'android') await N.setNotificationChannelAsync?.('reviews', { name: 'Révisions', importance: N.AndroidImportance?.DEFAULT ?? 3 }).catch(() => {});
    await N.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: 'BAC EXPRESS', body: 'Tu as ' + count + (count > 1 ? ' cartes' : ' carte') + ' à revoir' },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: 'reviews' },
    });
    return { scheduled: true, at, count };
  } catch (e) { return { scheduled: false, reason: 'error' }; }
}

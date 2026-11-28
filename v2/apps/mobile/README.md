# Bac Express V5 — Mobile Lab 0.1
Mobile-first vertical slice (Expo SDK 54, React Native). Isolated feature branch; not production.

## Run
From repository root:
```sh
node v2/packages/learning-engine/mobile-slice.test.mjs
cd v2/apps/mobile
npm install
npx expo install --check
npx expo start
# web: npx expo export --platform web
```
SDK 54 selected for compatibility with the documented iOS Expo Go distribution; update before store submission as necessary. Dependency ranges are not a reproducible lockfile: generate and review package-lock.json after a successful install. No native binary built yet.

## Implemented
- Responsive React Native screens: Today, Rescue, Agent activity, Progress; system/manual light-dark themes.
- Photo picker and camera preview, no upload, no OCR, no LLM, no persistent photo URI in app state. OS image-picker temporary files may remain under OS cache management. Use fictitious documents only.
- Rescue scenario independent from selected image. Synthetic example opens a suspected skill.
- Deterministic recommendation for 5/15/30 min budgets, energy preference, nine original draft MCQs across Maths, SVT, Philosophy. One graded question per session; durations are target budgets not delivered course lengths. Hints counted as assisted attempts. 24h cap of two attempts per skill in the lab. Delayed review due dates and two distinct-from-last delayed checks; not validated FSRS nor evidence of full curriculum mastery.
- Local attempt deduplication, conflict rejection, revision ledger and journal. SQLite on native; browser localStorage for web preview. No auth, durable server or cross-device sync; do not enter real student data. In-progress session is not restored after closing; persisted completed attempts are.
- No billing, no remote AI, no background worker, no external notification, no score prediction.

## Test evidence
21 pure JS assertions were executed in an isolated JS runtime before commits. Covers selection, budget, grading, delayed repair, idempotency, invalid input and anti-loop. Native device tests, Metro build and camera permission checks must be verified separately. 
Manual acceptance: open app, switch theme, choose sample Rescue, start AutoPilot, answer with/without hint, see journal and progress, close/reopen, check saved results, reset locally. Test camera denied and image cancellation. Run offline; no network upload. Verify large text and screen readers. 
## Next
Connect to typed /v2 API contracts; implement identity/consent, PostgreSQL and outbox, policy/undo, real FSRS and reviewed item corpus. Connect multimodal API only after explicit budget and privacy approvals. Public preview is synthetic and must not be used by real learners. Existing main/Render services remain untouched.

// Points with a verified physics transfer generator. Kept apart from generator.mjs so that
// lightweight callers (AutoPilot) do not pull the generator into the first-render bundle.
// generator.test.mjs checks this list equals the generator's builders.
export const PHYSICS_TOPICS = ['velocity', 'acceleration', 'position', 'uniform', 'uniform_accel'];

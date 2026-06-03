/* Runtime data shapes consumed by EnvironmentLayer's animate loop and
   set elsewhere (use-engine.ts + lib/experience/transitions.ts). Pure
   data — no React, no Three.js, no DOM — so any layer can import them
   safely. */

/* Default-transition breathe curve. Heart slowly shrinks across most
   of the wait window, then "blows back up" to full size right before
   the audio downbeat — at which point phaseIndex changes and the
   spin kick takes over.
     · startMs       → click time
     · endMs         → audio downbeat (heart should be back at full)
     · shrinkAmount  → how much smaller the heart gets at its trough
                       (0.25 = shrinks to 75% of base) */
export type HeartPulse = {
  startMs: number
  endMs: number
  shrinkAmount: number
}

/* Drives the "lights swing around the heart" effect during a phase
   transition. Envelope ramps in fast, holds at full while the
   pre-downbeat wait plays out, then decays back to baseline after
   the audio downbeat lands. */
export type LightSwirl = {
  startMs: number
  sustainMs: number
  decayStartMs: number
  decayEndMs: number
}

/* Every custom heart-choreography transition shares the same timing
   window: click → audio downbeat → tail. Each ref is just this
   shape; the kind that's active determines which scene objects
   move and how. */
export type TransitionWindow = {
  startMs: number
  downbeatMs: number
  endMs: number
}

export type ShatterTransition = TransitionWindow
export type TrampolineTransition = TransitionWindow
export type RingTransition = TransitionWindow
export type MultiplyTransition = TransitionWindow
export type OrbitTransition = TransitionWindow

/* Shared per-frame context passed to every transition's update(). */
export type TransitionCtx = {
  /* Global wave time (advances every frame, used by idle motion). */
  t: number
  /* Idle Y bob for the center heart — transitions read this so their
     side hearts ride the bob too. */
  idleHeartY: number
  /* Center heart's current rotation (Euler XYZ). Side hearts and
     instanced slot dummies inherit these so they read as siblings. */
  heartRotX: number
  heartRotY: number
  heartRotZ: number
}

/* What a transition's per-frame update() returns. The animate loop
   merges these into the center heart's final scale + position.
   All fields optional; unspecified means "no override". */
export type TransitionOverrides = {
  /* Multiplied into the final heart scale. */
  centerScaleMul?: number
  /* Absolute Y for the center heart (replaces idleHeartY when set). */
  centerYAbs?: number
  /* Absolute X for the center heart (replaces 0 when set). */
  centerXAbs?: number
}

import type { AudioEngine } from './engine'

/* A Cue is "what happens to the audio when we ENTER this phase".

   Each cue can describe a multi-step transition that spans multiple
   bars. The engine snaps each event to the 4-bar grid; the `barsOffset`
   on each method picks WHICH grid slot (0 = next boundary, 4 = next
   boundary + 4 bars, etc).

   Return { extraBars } so the visual layer knows how long to wait
   before committing the phase change. The shell adds extraBars to the
   base "time until next boundary" delay, so the heart spin / content
   fade / env state all land WITH the actual sample swap rather than
   ahead of it.

   These are engine-level types only. The actual per-journey cue
   arrays live next to the journey content under lib/journeys/<slug>/. */
export type CueResult = { extraBars?: number } | void
export type Cue = (eng: AudioEngine) => CueResult

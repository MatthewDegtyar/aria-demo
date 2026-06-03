/* Types only. Data lives in /data/journeys/*.json and is read by lib/db.ts.
   Client components import types from here; data flows in via props from
   server components. */

import type { RGB } from '../palette'

export type Accent = 'rose' | 'lilac' | 'sky' | 'amber'

/* Movement taxonomy applies per QUESTION: open-up (Act I, speak of yourself)
   vs reflection (Act II, speak of each other). */
export type Movement = 'open-up' | 'reflection'

export type PhaseKind = 'threshold' | 'question' | 'turn' | 'comedown'

/* Author-facing notes shared by every phase — soundtrack/build cues and
   pacing notes. Not rendered to end users; consumed by sound design and
   the experience engine. */
type PhaseAuthorNotes = {
  buildNote?: string
  pacingNote?: string
}

export type ThresholdPhase = PhaseAuthorNotes & {
  kind: 'threshold'
  body: string[]
  advanceLabel: string
}

export type QuestionPhase = PhaseAuthorNotes & {
  kind: 'question'
  movement: Movement
  /* Tier 1 (warm-up) → 2 (getting to know) → 3 (toward values).
     Reflection-movement questions don't always carry a numeric tier;
     the editorial label is the more useful signal. */
  tier?: 1 | 2 | 3
  /* Short label shown in the eyebrow: "warm-up", "witnessing", etc. */
  tierLabel?: string
  /* Position within its act, e.g., "1 of 3" — display only. */
  position?: string
  question: string
  helper: string
  /* "Whoever had the longer day starts." — rendered as a brief italic
     line below the helper. Optional. */
  whoStarts?: string
  /* Coaching for the partner receiving the answer. Optional in v3+;
     some stops drop the secondary nudge in favor of cleaner reads. */
  listenerNudge?: string
  advanceLabel: string
}

export type TurnPhase = PhaseAuthorNotes & {
  kind: 'turn'
  body: string[]
  advanceLabel: string
}

export type ComedownPhase = PhaseAuthorNotes & {
  kind: 'comedown'
  body: string[]
  advanceLabel: string
}

export type EpisodePhase = ThresholdPhase | QuestionPhase | TurnPhase | ComedownPhase

export type Journey = {
  slug: string
  number: string
  title: string
  subtitle: string
  description: string
  accent: Accent
  /* anchor colour — used for the base/lower glow in the mood gradient */
  base: RGB
  /* two drifting colours that bloom across the mood gradient */
  drift: [RGB, RGB]
  duration: string
  /* Editorial constraints — author-facing notes that keep tone
     consistent across stops. Not rendered, but useful when authoring
     new journeys or generating content. */
  scope?: string
  voiceCheck?: string
  /* Ordered phases of the journey's episode. The journey IS the
     experience — threshold → Act I → turn → Act II → comedown.
     A multi-episode journey (multiple sittings) is out of scope for
     v0; can be reintroduced later by adding an Episode level if needed. */
  phases: EpisodePhase[]
}

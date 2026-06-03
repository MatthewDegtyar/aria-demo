import type { EpisodePhase, QuestionPhase } from '../journeys'
import { lerp } from './palette'

/* Environment snapshot per phase — the four axes the engine interprets
   (intensity, warmth, heartDistance, heartGlow). The author writes
   episode CONTENT in the journey JSON; the engine derives ENV values
   from the phase kind and where the question sits in its act. This way
   the tuning stays in one place and new stops automatically inherit a
   sensible env arc. */

export type EnvSnapshot = {
  intensity: number /* 0..1 — how "full" the environment is */
  warmth: number /* 0..1 — cool/dark vs warm/close */
  heartDistance: number /* 0..1 — far vs near */
  heartGlow: number /* 0..1 — dim vs luminous */
}

/* Phase-kind defaults. Question values are act-positional and computed
   per-stop in deriveSnapshots below. */
const THRESHOLD: EnvSnapshot = {
  intensity: 0.15,
  warmth: 0.22,
  heartDistance: 0.8,
  heartGlow: 0.3,
}

const TURN: EnvSnapshot = {
  intensity: 0.72,
  warmth: 0.78,
  heartDistance: 0.45,
  heartGlow: 0.62,
}

const COMEDOWN: EnvSnapshot = {
  intensity: 0.3,
  warmth: 0.6,
  heartDistance: 0.7,
  heartGlow: 0.4,
}

/* Act I (opening-up) climbs gently from warm-up to "toward values" */
const ACT_I_START: EnvSnapshot = {
  intensity: 0.32,
  warmth: 0.32,
  heartDistance: 0.9,
  heartGlow: 0.28,
}
const ACT_I_END: EnvSnapshot = {
  intensity: 0.48,
  warmth: 0.5,
  heartDistance: 0.75,
  heartGlow: 0.4,
}

/* Act II (reflection) — warmth peaks, heart near; intensity slightly
   recedes toward the climactic Q so the room feels held, not full. */
const ACT_II_START: EnvSnapshot = {
  intensity: 0.6,
  warmth: 0.82,
  heartDistance: 0.35,
  heartGlow: 0.7,
}
const ACT_II_END: EnvSnapshot = {
  intensity: 0.55,
  warmth: 0.86,
  heartDistance: 0.28,
  heartGlow: 0.78,
}

function lerpSnap(a: EnvSnapshot, b: EnvSnapshot, t: number): EnvSnapshot {
  return {
    intensity: lerp(a.intensity, b.intensity, t),
    warmth: lerp(a.warmth, b.warmth, t),
    heartDistance: lerp(a.heartDistance, b.heartDistance, t),
    heartGlow: lerp(a.heartGlow, b.heartGlow, t),
  }
}

export function deriveSnapshots(phases: EpisodePhase[]): EnvSnapshot[] {
  const turnIdx = phases.findIndex(p => p.kind === 'turn')
  /* index ranges for the two acts. If there's no turn the whole
     episode is Act I-equivalent (questions all "open-up"). */
  const actIQs = phases
    .slice(0, turnIdx >= 0 ? turnIdx : phases.length)
    .filter((p): p is QuestionPhase => p.kind === 'question')
  const actIIQs = phases
    .slice(turnIdx >= 0 ? turnIdx + 1 : phases.length)
    .filter((p): p is QuestionPhase => p.kind === 'question')

  return phases.map(p => {
    if (p.kind === 'threshold') return { ...THRESHOLD }
    if (p.kind === 'turn') return { ...TURN }
    if (p.kind === 'comedown') return { ...COMEDOWN }
    /* question — interpolate within its act */
    const inActI = actIQs.includes(p)
    const list = inActI ? actIQs : actIIQs
    const start = inActI ? ACT_I_START : ACT_II_START
    const end = inActI ? ACT_I_END : ACT_II_END
    const idx = list.indexOf(p)
    const t = list.length <= 1 ? 0.5 : idx / (list.length - 1)
    return lerpSnap(start, end, t)
  })
}

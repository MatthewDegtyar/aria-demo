import { easeOutCubic } from './easing'
import type { LightSwirl } from './transitions/types'

/* Envelope: 0 → 1 ramp during attack, hold at 1 through sustain,
   ease-out decay back to 0 after the downbeat. Used both by the
   point-light swirl in heart-scene and by the bg gradient sweep. */
export function swirlEnergy(now: number, s: LightSwirl): number {
  if (now < s.sustainMs) {
    return Math.min(
      1,
      (now - s.startMs) / Math.max(1, s.sustainMs - s.startMs),
    )
  }
  if (now < s.decayStartMs) return 1
  if (now < s.decayEndMs) {
    const t = (now - s.decayStartMs) / (s.decayEndMs - s.decayStartMs)
    return 1 - easeOutCubic(t)
  }
  return 0
}

import { easeOutCubic, smoothstep } from '../easing'
import type { HeartPulse } from './types'

/* Default-spin breathe curve. Heart slowly shrinks over the first 80%
   of the wait window then "blows back up" to full size in the final
   20% — ease-out cubic on the blow-up for a "released spring" feel.

   Caller passes the wall-clock `nowMs`; returns the scale multiplier
   (1 if the pulse hasn't started or has finished). The pulse's lifecycle
   ref is cleared by the animate loop once past endMs. */
export function breatheScale(pulse: HeartPulse, nowMs: number): number {
  if (nowMs >= pulse.endMs) return 1
  const duration = Math.max(1, pulse.endMs - pulse.startMs)
  const p = Math.min(1, Math.max(0, (nowMs - pulse.startMs) / duration))
  if (p < 0.80) {
    return 1 - pulse.shrinkAmount * smoothstep(0, 0.80, p)
  }
  return (
    1 - pulse.shrinkAmount +
    pulse.shrinkAmount * easeOutCubic((p - 0.80) / 0.20)
  )
}

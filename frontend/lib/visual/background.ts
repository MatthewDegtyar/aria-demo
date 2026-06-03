import { COOL_NEUTRAL, lerpPalette, rgbCss, type Palette } from '@/lib/experience/palette'
import type { LiveState } from '@/lib/experience/use-experience'
import type { LightSwirl } from './transitions/types'
import { swirlEnergy } from './swirl'

/* Background gradient frame. Pure(-ish) — mutates the 2D context and
   returns the new wave time. Phase advance + bloom amplitude both
   scale up during a swirl so the bg sweeps along with the lights
   instead of looking frozen. */

export type BackgroundFrameInput = {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  palette: Palette
  state: LiveState
  /* Previous frame's wave time — pass back what was returned last frame. */
  t: number
  /* Active swirl envelope (read each frame); null if inactive. */
  swirl: LightSwirl | null
}

export function renderBackgroundFrame({
  ctx,
  width: W,
  height: H,
  palette,
  state: s,
  t,
  swirl,
}: BackgroundFrameInput): number {
  const energy = swirl ? swirlEnergy(performance.now(), swirl) : 0
  /* ~30× phase speed at peak swirl. */
  const nextT = t + 0.0015 + energy * 0.045
  /* Blobs sweep most of the screen at peak. */
  const ampMul = 1 + energy * 1.6

  const pal = lerpPalette(COOL_NEUTRAL, palette, s.warmth)
  /* Lift bloom alpha during swirl so it reads as a wave of color
     rather than a faint shift. */
  const glow = s.intensity * (1 + energy * 0.6)

  /* Dark base — near-black with a hint of warmth lift. */
  ctx.fillStyle = `rgb(${(8 + s.warmth * 6) | 0},${(6 + s.warmth * 3) | 0},${(8 + s.warmth * 5) | 0})`
  ctx.fillRect(0, 0, W, H)

  /* Anchored base glow from bottom-centre. */
  const g0 = ctx.createRadialGradient(W * 0.5, H * 1.1, 0, W * 0.5, H * 1.1, H * 1.2)
  g0.addColorStop(0, rgbCss(pal.base, 0.85 * glow))
  g0.addColorStop(0.5, rgbCss(pal.base, 0.3 * glow))
  g0.addColorStop(1, rgbCss([0, 0, 0], 0))
  ctx.fillStyle = g0
  ctx.fillRect(0, 0, W, H)

  /* Two drift blooms — slow orbits, accelerated + widened during swirl. */
  const p1x = W * (0.3 + 0.28 * ampMul * Math.sin(nextT * 1.1))
  const p1y = H * (0.32 + 0.2 * ampMul * Math.cos(nextT * 0.9))
  const g1 = ctx.createRadialGradient(p1x, p1y, 0, p1x, p1y, H * 0.75)
  g1.addColorStop(0, rgbCss(pal.drift1, 0.6 * glow))
  g1.addColorStop(1, rgbCss([0, 0, 0], 0))
  ctx.fillStyle = g1
  ctx.fillRect(0, 0, W, H)

  const p2x = W * (0.72 - 0.26 * ampMul * Math.cos(nextT * 1.25 + 1.3))
  const p2y = H * (0.4 + 0.22 * ampMul * Math.sin(nextT * 1.05 + 0.6))
  const g2 = ctx.createRadialGradient(p2x, p2y, 0, p2x, p2y, H * 0.7)
  g2.addColorStop(0, rgbCss(pal.drift2, 0.55 * glow))
  g2.addColorStop(1, rgbCss([0, 0, 0], 0))
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, W, H)

  return nextT
}

/* Shared palette primitives for the experience engine. The journey's
   accent colours live in lib/journeys.ts (as RGB) — this file owns the
   cool-neutral that warmth lerps from, plus the interpolation helpers. */

import type { Accent } from '../journeys'
import type { RGB } from '../palette'

export type Palette = {
  base: RGB
  drift1: RGB
  drift2: RGB
}

/* The dark grey-violet the env decays toward when warmth = 0. Lerping
   between this and the journey's palette gives the warmth axis its
   meaning without any per-journey logic in the renderer. */
export const COOL_NEUTRAL: Palette = {
  base: [18, 16, 22],
  drift1: [60, 55, 80],
  drift2: [50, 45, 70],
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

export function lerpPalette(cool: Palette, warm: Palette, t: number): Palette {
  return {
    base: lerpRGB(cool.base, warm.base, t),
    drift1: lerpRGB(cool.drift1, warm.drift1, t),
    drift2: lerpRGB(cool.drift2, warm.drift2, t),
  }
}

export function rgbCss(c: RGB, a: number): string {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
}

/* Re-export Accent so consumers don't have to import from two places */
export type { Accent }

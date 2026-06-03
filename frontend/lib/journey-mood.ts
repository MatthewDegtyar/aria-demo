import type { RGB } from './palette'

/* Mood singleton for the /journeys page. The carousel sets target colours
   when the active card changes; the gradient component lerps current
   toward target each frame so the backdrop morphs smoothly. */

export const journeyMood: {
  base: RGB
  drift1: RGB
  drift2: RGB
  targetBase: RGB
  targetDrift1: RGB
  targetDrift2: RGB
} = {
  base: [140, 90, 110],
  drift1: [210, 170, 190],
  drift2: [170, 130, 160],
  targetBase: [140, 90, 110],
  targetDrift1: [210, 170, 190],
  targetDrift2: [170, 130, 160],
}

export function setMood(base: RGB, d1: RGB, d2: RGB) {
  journeyMood.targetBase = [...base] as RGB
  journeyMood.targetDrift1 = [...d1] as RGB
  journeyMood.targetDrift2 = [...d2] as RGB
}

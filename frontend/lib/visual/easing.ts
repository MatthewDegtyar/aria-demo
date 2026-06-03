/* Easing + interpolation helpers used by the transition modules. Pure
   functions, no side effects; safe to import from anywhere. */

export function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function easeOutCubic(t: number): number {
  const u = 1 - t
  return 1 - u * u * u
}

import * as THREE from 'three'
import { smoothstep } from '../easing'
import type { TransitionCtx, TransitionOverrides } from './types'

/* Trampoline — center heart shrinks in place. Two side hearts emerge,
   get pulled DOWN like a slingshot tensioning, then RELEASE and arc
   UP + INWARD in a kinematic projectile path, merging into center
   which then regrows. */

const SPAN = 2.0
const SHRUNK = 0.5
const TENSION_DEPTH = 1.2
/* Gravity for the launch arc in normalized launch-time units
   (launch phase maps t∈[0,1]). vy is derived so the heart lands at
   y=0 when t=1. Peak height ≈ TENSION_DEPTH·1.2 above center. */
const LAUNCH_G = 16
const HEART_BASE_SCALE = 0.5

export type TrampolineState = {
  left: THREE.Mesh
  right: THREE.Mesh
}

export function createTrampoline(
  scene: THREE.Scene,
  bigGeo: THREE.BufferGeometry,
  mat: THREE.Material,
): TrampolineState {
  const left = new THREE.Mesh(bigGeo, mat)
  const right = new THREE.Mesh(bigGeo, mat)
  left.visible = false
  right.visible = false
  scene.add(left, right)
  return { left, right }
}

export function updateTrampoline(
  state: TrampolineState,
  p: number,
  ctx: TransitionCtx,
): TransitionOverrides {
  /* Center scale: 1 → SHRUNK → SHRUNK → 1 */
  const centerScaleMul =
    p < 0.85
      ? 1 - (1 - SHRUNK) * smoothstep(0, 0.15, p)
      : SHRUNK + (1 - SHRUNK) * smoothstep(0.85, 1.0, p)

  /* Side scale: grows in, holds, shrinks out at merge. */
  const grow = smoothstep(0.10, 0.30, p)
  const sink = smoothstep(0.85, 1.0, p)
  const sideScale = SHRUNK * grow * (1 - sink)

  /* Position by sub-phase. */
  let sideX = 0
  let sideY = 0
  if (p < 0.30) {
    /* Emerge — slide outward 0 → ±SPAN, y stays 0. */
    sideX = SPAN * smoothstep(0.10, 0.30, p)
  } else if (p < 0.55) {
    /* Tension — held at ±SPAN, pulled down with ease-out cubic
       (fast at the top, decelerating into the trough). */
    const tt = (p - 0.30) / 0.25
    const ease = 1 - (1 - tt) * (1 - tt) * (1 - tt)
    sideX = SPAN
    sideY = -TENSION_DEPTH * ease
  } else if (p < 0.85) {
    /* Launch — projectile motion. From (±SPAN, -DEPTH) we solve so
       the heart lands at (0, 0) at t=1:
           vx = -SPAN
           vy = DEPTH + g/2   (so 0 = -DEPTH + vy − g/2)
       Position is standard kinematic formula. */
    const t = (p - 0.55) / 0.30
    const vx = -SPAN
    const vy = TENSION_DEPTH + 0.5 * LAUNCH_G
    sideX = SPAN + vx * t
    sideY = -TENSION_DEPTH + vy * t - 0.5 * LAUNCH_G * t * t
  }
  /* else p ≥ 0.85: merged at (0, 0), already zero-init */

  state.left.position.set(-sideX, ctx.idleHeartY + sideY, 0)
  state.right.position.set(sideX, ctx.idleHeartY + sideY, 0)
  state.left.rotation.set(ctx.heartRotX, ctx.heartRotY, ctx.heartRotZ)
  state.right.rotation.set(ctx.heartRotX, ctx.heartRotY, ctx.heartRotZ)
  state.left.scale.setScalar(HEART_BASE_SCALE * sideScale)
  state.right.scale.setScalar(HEART_BASE_SCALE * sideScale)
  state.left.visible = sideScale > 0
  state.right.visible = sideScale > 0

  return { centerScaleMul }
}

export function hideTrampoline(state: TrampolineState): void {
  state.left.visible = false
  state.right.visible = false
}

export function disposeTrampoline(_state: TrampolineState): void {
  /* Meshes share the parent scene's geo + material; no per-instance
     resources to free. They get removed when the parent scene is. */
}

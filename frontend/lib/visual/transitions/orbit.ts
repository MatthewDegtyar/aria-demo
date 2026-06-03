import * as THREE from 'three'
import { smoothstep } from '../easing'
import type { TransitionCtx, TransitionOverrides } from './types'

/* Orbit — second heart emerges to the right of original. Both shift
   left so their midpoint lands at world origin (sphere's left/right
   edges). They orbit each other around the Z axis for one full
   revolution, then collapse back into one. */

const R = 1.3
const SHRUNK = 0.45
const REVOLUTIONS = 1.0
const HEART_BASE_SCALE = 0.5

export type OrbitState = {
  right: THREE.Mesh
}

export function createOrbit(
  scene: THREE.Scene,
  bigGeo: THREE.BufferGeometry,
  mat: THREE.Material,
): OrbitState {
  const right = new THREE.Mesh(bigGeo, mat)
  right.visible = false
  scene.add(right)
  return { right }
}

export function updateOrbit(
  state: OrbitState,
  p: number,
  ctx: TransitionCtx,
): TransitionOverrides {
  const centerScaleMul =
    p < 0.90
      ? 1 - (1 - SHRUNK) * smoothstep(0, 0.10, p)
      : SHRUNK + (1 - SHRUNK) * smoothstep(0.90, 1.0, p)

  let origX = 0
  let origY = 0
  let newX = 0
  let newY = 0
  let newScale = 0

  if (p < 0.10) {
    /* Just shrinking. Both at center; new not yet visible. */
  } else if (p < 0.20) {
    /* Emerge to the right of original at +2R. */
    const t = smoothstep(0.10, 0.20, p)
    newX = 2 * R * t
    newScale = SHRUNK * t
  } else if (p < 0.30) {
    /* Shift left by R — original (0 → -R), new (2R → R). */
    const t = smoothstep(0.20, 0.30, p)
    origX = -R * t
    newX = 2 * R - R * t
    newScale = SHRUNK
  } else if (p < 0.75) {
    /* Orbit around Z axis. New at angle 0, original at π. */
    const t = (p - 0.30) / 0.45
    const θ = t * REVOLUTIONS * 2 * Math.PI
    newX = R * Math.cos(θ)
    newY = R * Math.sin(θ)
    origX = -newX
    origY = -newY
    newScale = SHRUNK
  } else if (p < 0.87) {
    /* Collapse from orbit-end positions (±R, 0) back to (0, 0). */
    const t = smoothstep(0.75, 0.87, p)
    origX = -R * (1 - t)
    newX = R * (1 - t)
    newScale = SHRUNK
  } else {
    /* Merged at center; new fades out. */
    newScale = SHRUNK * (1 - smoothstep(0.87, 0.95, p))
  }

  state.right.position.set(newX, ctx.idleHeartY + newY, 0)
  state.right.rotation.set(ctx.heartRotX, ctx.heartRotY, ctx.heartRotZ)
  state.right.scale.setScalar(HEART_BASE_SCALE * newScale)
  state.right.visible = newScale > 0

  return {
    centerScaleMul,
    centerXAbs: origX,
    centerYAbs: ctx.idleHeartY + origY,
  }
}

export function hideOrbit(state: OrbitState): void {
  state.right.visible = false
}

export function disposeOrbit(_state: OrbitState): void {
  /* Mesh shares scene's geo + material. */
}

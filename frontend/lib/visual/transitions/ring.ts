import * as THREE from 'three'
import { smoothstep } from '../easing'
import type { TransitionCtx, TransitionOverrides } from './types'

/* Ring — heart shrinks in place, moves up to the top (12 o'clock) of
   an invisible circle centered at screen origin, 11 small hearts fade
   in clockwise around the rest of the ring then fade out in the same
   order, then the original returns to center and regrows. */

const COUNT = 12
const R = 2.0
const SHRUNK = 0.3
const FADE = 0.05 /* per-slot fade in/out in p-space */
const HEART_BASE_SCALE = 0.5

export type RingState = {
  mesh: THREE.InstancedMesh
  dummy: THREE.Object3D
}

export function createRing(
  scene: THREE.Scene,
  smallGeo: THREE.BufferGeometry,
  mat: THREE.Material,
): RingState {
  const mesh = new THREE.InstancedMesh(smallGeo, mat, COUNT)
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)
  return { mesh, dummy: new THREE.Object3D() }
}

export function updateRing(
  state: RingState,
  p: number,
  ctx: TransitionCtx,
): TransitionOverrides {
  /* Center scale: 1 → SHRUNK (0–10%), hold, SHRUNK → 1 (90–100%). */
  const centerScaleMul =
    p < 0.90
      ? 1 - (1 - SHRUNK) * smoothstep(0, 0.10, p)
      : SHRUNK + (1 - SHRUNK) * smoothstep(0.90, 1.0, p)

  /* Center Y: rises to top of ring over [0.10, 0.20], holds,
     returns over [0.80, 0.90]. */
  const upT = smoothstep(0.10, 0.20, p)
  const downT = smoothstep(0.80, 0.90, p)
  const centerYAbs = ctx.idleHeartY + R * (upT - downT)

  /* Ring slots — for i in 1..11, stagger appearance clockwise across
     [0.20, 0.50] and disappearance across [0.50, 0.80] in same order. */
  const stagger = 0.30 / (COUNT - 1)
  let anyVisible = false
  for (let i = 0; i < COUNT; i++) {
    let slotScale = 0
    if (i > 0) {
      const tAppear = 0.20 + (i - 1) * stagger
      const tDisappear = 0.50 + (i - 1) * stagger
      const appear = smoothstep(tAppear, tAppear + FADE, p)
      const disappear = smoothstep(tDisappear, tDisappear + FADE, p)
      slotScale = SHRUNK * appear * (1 - disappear)
    }

    if (slotScale > 0) {
      anyVisible = true
      /* Clockwise from top: x = R·sinθ, y = R·cosθ, so i=0 = (0, R). */
      const θ = (i * 2 * Math.PI) / COUNT
      state.dummy.position.set(R * Math.sin(θ), R * Math.cos(θ), 0)
      state.dummy.rotation.set(ctx.heartRotX, ctx.heartRotY, ctx.heartRotZ)
      state.dummy.scale.setScalar(HEART_BASE_SCALE * slotScale)
      state.dummy.updateMatrix()
      state.mesh.setMatrixAt(i, state.dummy.matrix)
    } else {
      /* Zero invisible slots so they don't render stale. */
      state.dummy.position.set(0, 0, 0)
      state.dummy.scale.setScalar(0)
      state.dummy.rotation.set(0, 0, 0)
      state.dummy.updateMatrix()
      state.mesh.setMatrixAt(i, state.dummy.matrix)
    }
  }
  state.mesh.instanceMatrix.needsUpdate = true
  state.mesh.visible = anyVisible

  return { centerScaleMul, centerYAbs }
}

export function hideRing(state: RingState): void {
  state.mesh.visible = false
}

export function disposeRing(state: RingState): void {
  state.mesh.dispose()
}

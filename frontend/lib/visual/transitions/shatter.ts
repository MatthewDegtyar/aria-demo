import * as THREE from 'three'
import { easeOutCubic, smoothstep } from '../easing'
import type { TransitionCtx, TransitionOverrides } from './types'

/* Shatter — big heart shrinks, an instanced sphere of small hearts
   expands then contracts, big heart reforms. 32 hearts on a
   Fibonacci sphere gives even coverage without obvious rings or
   clumps. */

const COUNT = 32
const R_MAX = 3.2
const HEART_SCALE = 0.13

export type ShatterState = {
  mesh: THREE.InstancedMesh
  dirs: THREE.Vector3[]
  dummy: THREE.Object3D
}

export function createShatter(
  scene: THREE.Scene,
  smallGeo: THREE.BufferGeometry,
  mat: THREE.Material,
): ShatterState {
  const mesh = new THREE.InstancedMesh(smallGeo, mat, COUNT)
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)

  const dirs: THREE.Vector3[] = []
  for (let i = 0; i < COUNT; i++) {
    const yN = 1 - (i / (COUNT - 1)) * 2
    const rN = Math.sqrt(1 - yN * yN)
    const φ = i * Math.PI * (3 - Math.sqrt(5))
    dirs.push(new THREE.Vector3(Math.cos(φ) * rN, yN, Math.sin(φ) * rN))
  }

  return { mesh, dirs, dummy: new THREE.Object3D() }
}

export function updateShatter(
  state: ShatterState,
  p: number,
  ctx: TransitionCtx,
): TransitionOverrides {
  /* big heart scales 1 → 0 (0–20%), stays 0 (20–80%), 0 → 1 (80–100%) */
  const shrink = 1 - smoothstep(0, 0.20, p)
  const grow = smoothstep(0.80, 1.0, p)
  const centerScaleMul = Math.max(shrink, grow)

  if (p >= 0.10 && p <= 0.90) {
    /* Radius — ease-out on BOTH halves. Explosion launches FAST,
       decelerates into max; contraction snaps inward FAST,
       decelerates into center. Discontinuity at apex is intentional —
       reads as "fling out, recoil, snap home". */
    const radius =
      p < 0.5
        ? R_MAX * easeOutCubic((p - 0.10) / 0.40)
        : R_MAX * (1 - easeOutCubic((p - 0.50) / 0.40))

    state.mesh.visible = true
    state.mesh.position.y = ctx.idleHeartY
    for (let i = 0; i < COUNT; i++) {
      state.dummy.position.copy(state.dirs[i]).multiplyScalar(radius)
      /* lookAt center → +Z (heart's front face) points outward. */
      state.dummy.lookAt(0, 0, 0)
      state.dummy.scale.setScalar(HEART_SCALE)
      state.dummy.updateMatrix()
      state.mesh.setMatrixAt(i, state.dummy.matrix)
    }
    state.mesh.instanceMatrix.needsUpdate = true
  } else {
    state.mesh.visible = false
  }

  return { centerScaleMul }
}

export function hideShatter(state: ShatterState): void {
  state.mesh.visible = false
}

export function disposeShatter(state: ShatterState): void {
  state.mesh.dispose()
}

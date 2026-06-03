import * as THREE from 'three'
import { smoothstep } from '../easing'
import type { TransitionCtx, TransitionOverrides } from './types'

/* Multiply — center shrinks, then copies appear sequentially at equal
   X spacing going right and wrap around the screen until the chain
   closes back at the original. All copies fade out together; original
   regrows. */

const COUNT = 12
const WIDTH = 10
const SHRUNK = 0.3
const FADE = 0.05
const HEART_BASE_SCALE = 0.5

export type MultiplyState = {
  mesh: THREE.InstancedMesh
  dummy: THREE.Object3D
}

export function createMultiply(
  scene: THREE.Scene,
  smallGeo: THREE.BufferGeometry,
  mat: THREE.Material,
): MultiplyState {
  const mesh = new THREE.InstancedMesh(smallGeo, mat, COUNT)
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)
  return { mesh, dummy: new THREE.Object3D() }
}

export function updateMultiply(
  state: MultiplyState,
  p: number,
  ctx: TransitionCtx,
): TransitionOverrides {
  const centerScaleMul =
    p < 0.90
      ? 1 - (1 - SHRUNK) * smoothstep(0, 0.10, p)
      : SHRUNK + (1 - SHRUNK) * smoothstep(0.90, 1.0, p)

  const spacing = WIDTH / COUNT
  const halfW = WIDTH / 2
  const stagger = 0.50 / (COUNT - 1)
  const disappearProg = smoothstep(0.70, 0.90, p)
  let anyVisible = false
  for (let i = 0; i < COUNT; i++) {
    let slotScale = 0
    if (i > 0) {
      const tAppear = 0.10 + (i - 1) * stagger
      const appear = smoothstep(tAppear, tAppear + FADE, p)
      slotScale = SHRUNK * appear * (1 - disappearProg)
    }

    if (slotScale > 0) {
      anyVisible = true
      /* Raw X marches right by `spacing` per slot; wrap into
         [-halfW, halfW] so the chain spills off the right and
         reappears on the left. */
      const rawX = i * spacing
      const x = ((rawX + halfW) % WIDTH) - halfW
      state.dummy.position.set(x, ctx.idleHeartY, 0)
      state.dummy.rotation.set(ctx.heartRotX, ctx.heartRotY, ctx.heartRotZ)
      state.dummy.scale.setScalar(HEART_BASE_SCALE * slotScale)
      state.dummy.updateMatrix()
      state.mesh.setMatrixAt(i, state.dummy.matrix)
    } else {
      state.dummy.position.set(0, 0, 0)
      state.dummy.scale.setScalar(0)
      state.dummy.rotation.set(0, 0, 0)
      state.dummy.updateMatrix()
      state.mesh.setMatrixAt(i, state.dummy.matrix)
    }
  }
  state.mesh.instanceMatrix.needsUpdate = true
  state.mesh.visible = anyVisible

  return { centerScaleMul }
}

export function hideMultiply(state: MultiplyState): void {
  state.mesh.visible = false
}

export function disposeMultiply(state: MultiplyState): void {
  state.mesh.dispose()
}

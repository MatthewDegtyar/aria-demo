import * as THREE from 'three'
import { rgbCss, type Palette } from '@/lib/experience/palette'

export const HEART_BASE_SCALE = 0.5

/* Returned by createHeartGeometry. The big heart is the center
   sculpt (full bevel detail); the small heart is a lower-poly
   version used by the instanced-mesh transitions where each instance
   would otherwise carry a needlessly heavy geometry. */
export type HeartGeometry = {
  big: THREE.BufferGeometry
  small: THREE.BufferGeometry
  shape: THREE.Shape
}

export function createHeartGeometry(): HeartGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, -1.7)
  shape.bezierCurveTo(0.95, -0.95, 1.75, -0.35, 1.95, 0.55)
  shape.bezierCurveTo(2.1, 1.25, 1.8, 1.95, 1.15, 2.05)
  shape.bezierCurveTo(0.55, 2.13, 0.18, 1.75, 0, 1.35)
  shape.bezierCurveTo(-0.18, 1.75, -0.55, 2.13, -1.15, 2.05)
  shape.bezierCurveTo(-1.8, 1.95, -2.1, 1.25, -1.95, 0.55)
  shape.bezierCurveTo(-1.75, -0.35, -0.95, -0.95, 0, -1.7)

  const big = new THREE.ExtrudeGeometry(shape, {
    depth: 0.7,
    bevelEnabled: true,
    bevelSegments: 40,
    steps: 2,
    bevelSize: 0.6,
    bevelThickness: 0.55,
    curveSegments: 128,
  })
  big.center()

  const small = new THREE.ExtrudeGeometry(shape, {
    depth: 0.7,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.6,
    bevelThickness: 0.55,
    curveSegments: 32,
  })
  small.center()

  return { big, small, shape }
}

/* Env map: a small offscreen canvas redrawn each frame with the
   palette-tinted "studio" gradient, then blurred and used as
   EquirectangularReflectionMapping on the chrome heart. */

export type EnvMap = {
  texture: THREE.CanvasTexture
  /* Call each frame to redraw the inner canvas with the current
     palette + intensity. Caller is responsible for setting
     texture.needsUpdate after this. */
  draw: (pal: Palette, intensity: number) => void
}

export function createEnvMap(): EnvMap {
  const W = 512
  const H = 256
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const blur = document.createElement('canvas')
  blur.width = W
  blur.height = H
  const blurCtx = blur.getContext('2d')!

  function draw(pal: Palette, intensity: number) {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#0c0c10')
    g.addColorStop(0.3, '#34333f')
    g.addColorStop(0.46, '#4c4a58')
    g.addColorStop(0.6, '#18181f')
    g.addColorStop(1, '#040405')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)

    ctx.globalCompositeOperation = 'lighter'
    const a = 0.55 * intensity + 0.15
    ;(
      [
        [pal.drift1, W * 0.3, H * 0.32, 200, a],
        [pal.drift2, W * 0.7, H * 0.3, 200, a * 0.9],
      ] as const
    ).forEach(([c, cx, cy, r, alpha]) => {
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      rg.addColorStop(0, rgbCss(c, alpha))
      rg.addColorStop(1, rgbCss(c, 0))
      ctx.fillStyle = rg
      ctx.fillRect(0, 0, W, H)
    })
    const br = ctx.createRadialGradient(W * 0.5, H * 1.1, 0, W * 0.5, H * 1.1, H * 0.95)
    br.addColorStop(0, rgbCss(pal.base, 0.8 * intensity + 0.2))
    br.addColorStop(1, rgbCss(pal.base, 0))
    ctx.fillStyle = br
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'source-over'

    blurCtx.filter = 'blur(14px)'
    blurCtx.drawImage(canvas, 0, 0)
  }

  const texture = new THREE.CanvasTexture(blur)
  texture.mapping = THREE.EquirectangularReflectionMapping

  return { texture, draw }
}

/* Three great-circle orbits used by the light-swirl transition.
   Each light blends from its idle path to its orbit at this radius
   around the heart center. */
export const LIGHT_ORBIT_RADIUS = 8
export const LIGHT_ORBITS = {
  rose:  { u: [1, 0, 0], v: [0, 1, 0], speed: 2.4, phase: 0.0 } /* XY plane */,
  lilac: { u: [1, 0, 0], v: [0, 0, 1], speed: 2.8, phase: 2.1 } /* XZ plane */,
  sky:   { u: [0, 1, 0], v: [0, 0, 1], speed: 2.1, phase: 4.3 } /* YZ plane */,
} as const

export type LightOrbit = (typeof LIGHT_ORBITS)[keyof typeof LIGHT_ORBITS]

/* Write the great-circle orbit position for a given orbit + wave time
   into `out`. Position = R · (u·cosθ + v·sinθ). */
export function lightOrbitPosition(
  orbit: LightOrbit,
  t: number,
  out: THREE.Vector3,
): void {
  const θ = t * orbit.speed + orbit.phase
  const c = Math.cos(θ)
  const s = Math.sin(θ)
  out.set(
    LIGHT_ORBIT_RADIUS * (orbit.u[0] * c + orbit.v[0] * s),
    LIGHT_ORBIT_RADIUS * (orbit.u[1] * c + orbit.v[1] * s),
    LIGHT_ORBIT_RADIUS * (orbit.u[2] * c + orbit.v[2] * s),
  )
}

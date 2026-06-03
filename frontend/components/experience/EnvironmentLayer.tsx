'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { COOL_NEUTRAL, lerpPalette, type Palette } from '@/lib/experience/palette'
import type { LiveState } from '@/lib/experience/use-experience'
import { renderBackgroundFrame } from '@/lib/visual/background'
import {
  createEnvMap,
  createHeartGeometry,
  HEART_BASE_SCALE,
  LIGHT_ORBITS,
  lightOrbitPosition,
} from '@/lib/visual/heart-scene'
import { swirlEnergy } from '@/lib/visual/swirl'
import { breatheScale } from '@/lib/visual/transitions/breathe'
import {
  createMultiply,
  disposeMultiply,
  hideMultiply,
  updateMultiply,
} from '@/lib/visual/transitions/multiply'
import {
  createOrbit,
  disposeOrbit,
  hideOrbit,
  updateOrbit,
} from '@/lib/visual/transitions/orbit'
import {
  createRing,
  disposeRing,
  hideRing,
  updateRing,
} from '@/lib/visual/transitions/ring'
import {
  createShatter,
  disposeShatter,
  hideShatter,
  updateShatter,
} from '@/lib/visual/transitions/shatter'
import {
  createTrampoline,
  disposeTrampoline,
  hideTrampoline,
  updateTrampoline,
} from '@/lib/visual/transitions/trampoline'
import type {
  HeartPulse,
  LightSwirl,
  MultiplyTransition,
  OrbitTransition,
  RingTransition,
  ShatterTransition,
  TrampolineTransition,
  TransitionCtx,
  TransitionOverrides,
} from '@/lib/visual/transitions/types'

/* Re-export the runtime types so existing consumers (use-engine,
   lib/experience/transitions, etc.) keep importing from here. The
   types themselves live in lib/visual/transitions/types.ts now. */
export type {
  HeartPulse,
  LightSwirl,
  ShatterTransition,
  TrampolineTransition,
  RingTransition,
  MultiplyTransition,
  OrbitTransition,
}

/* Two canvases share the viewport:
   - bgCanvas: 2D background gradient (rendered by lib/visual/background)
   - heartCanvas: WebGL chrome heart + custom transitions

   Both read liveRef each frame. The only shared input is the live
   state; transitions are owned by their respective modules under
   lib/visual/transitions/ and the loop here just orchestrates which
   one is active and merges its overrides into the center heart. */

export function EnvironmentLayer({
  liveRef,
  palette,
  pulseRef,
  swirlRef,
  shatterRef,
  trampolineRef,
  ringRef,
  multiplyRef,
  orbitRef,
}: {
  liveRef: MutableRefObject<LiveState>
  palette: Palette
  pulseRef?: MutableRefObject<HeartPulse | null>
  swirlRef?: MutableRefObject<LightSwirl | null>
  shatterRef?: MutableRefObject<ShatterTransition | null>
  trampolineRef?: MutableRefObject<TrampolineTransition | null>
  ringRef?: MutableRefObject<RingTransition | null>
  multiplyRef?: MutableRefObject<MultiplyTransition | null>
  orbitRef?: MutableRefObject<OrbitTransition | null>
}) {
  const bgRef = useRef<HTMLCanvasElement>(null)
  const heartRef = useRef<HTMLCanvasElement>(null)
  /* Spin state lives in a ref so it survives effect re-mounts (HMR,
     Strict Mode double-invoke). */
  const spinStateRef = useRef<{ vel: number; angle: number; lastIdx: number | null }>({
    vel: 0,
    angle: 0,
    lastIdx: null,
  })

  /* ----- background gradient ----- */
  useEffect(() => {
    const bg = bgRef.current
    if (!bg) return
    const ctx = bg.getContext('2d')
    if (!ctx) return

    function resize() {
      bg!.width = window.innerWidth
      bg!.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    let t = 0
    let raf = 0

    function frame() {
      t = renderBackgroundFrame({
        ctx: ctx!,
        width: bg!.width,
        height: bg!.height,
        palette,
        state: liveRef.current,
        t,
        swirl: swirlRef?.current ?? null,
      })
      raf = requestAnimationFrame(frame)
    }
    frame()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [liveRef, palette, swirlRef])

  /* ----- chrome heart (Three.js) ----- */
  useEffect(() => {
    const canvas = heartRef.current
    if (!canvas) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0, 9.5)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    function resize() {
      const w = canvas!.clientWidth || window.innerWidth
      const h = canvas!.clientHeight || window.innerHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }

    const envMap = createEnvMap()
    envMap.draw(palette, 0.5)
    scene.environment = envMap.texture

    const heartGeo = createHeartGeometry()

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.06,
      envMap: envMap.texture,
      envMapIntensity: 1.0,
    })

    const heart = new THREE.Mesh(heartGeo.big, mat)
    heart.scale.setScalar(HEART_BASE_SCALE)
    scene.add(heart)

    /* Each transition module owns its own meshes — created here once,
       hidden until active, mutated by update*() per frame. */
    const shatter = createShatter(scene, heartGeo.small, mat)
    const tramp = createTrampoline(scene, heartGeo.big, mat)
    const ring = createRing(scene, heartGeo.small, mat)
    const mult = createMultiply(scene, heartGeo.small, mat)
    const orbit = createOrbit(scene, heartGeo.big, mat)

    const ambient = new THREE.AmbientLight(0x3a3a44, 0.3)
    const rose = new THREE.PointLight(0xf7c9d8, 0.5, 40, 1.6)
    const lilac = new THREE.PointLight(0xd6cbf2, 0.5, 40, 1.6)
    const sky = new THREE.PointLight(0xc4ddee, 0.45, 40, 1.6)
    const key = new THREE.DirectionalLight(0xffffff, 0.4)
    key.position.set(2, 3, 5)
    scene.add(ambient, rose, lilac, sky, key)

    let t = 0
    let frameCount = 0
    let raf = 0

    const spinState = spinStateRef.current
    if (spinState.lastIdx === null) spinState.lastIdx = liveRef.current.phaseIndex

    /* Per-transition refs read each frame. Auto-clear past their endMs
       so the corresponding hide*() runs and stale meshes don't render. */
    function readTransitionRef<T extends { endMs: number }>(
      ref: MutableRefObject<T | null> | undefined,
      nowMs: number,
    ): { active: boolean; window: T | null } {
      const w = ref?.current ?? null
      if (!w) return { active: false, window: null }
      if (nowMs >= w.endMs) {
        ref!.current = null
        return { active: false, window: null }
      }
      return { active: true, window: w }
    }

    /* Map a transition window's progress through to 0..1 over the
       click→downbeat span. Past the downbeat the value clamps at 1. */
    function progress(w: { startMs: number; downbeatMs: number }, nowMs: number): number {
      const duration = Math.max(1, w.downbeatMs - w.startMs)
      return Math.min(1, Math.max(0, (nowMs - w.startMs) / duration))
    }

    const tmpV = new THREE.Vector3()

    function animate() {
      raf = requestAnimationFrame(animate)
      frameCount++
      const s = liveRef.current
      const nowMs = performance.now()

      /* time advances proportional to intensity */
      t += 0.005 + s.intensity * 0.012

      /* spin kick on phase change; damp every frame */
      if (s.phaseIndex !== spinState.lastIdx) {
        spinState.vel += 0.6
        spinState.lastIdx = s.phaseIndex
      }
      spinState.vel *= 0.93
      spinState.angle += spinState.vel

      /* Soft restoration toward nearest "facing-forward" (mult of 2π).
         Strength ramps inversely with current vel so the active spin
         runs free; the bias only engages during the settle. */
      const settleStrength = Math.max(0, 1 - Math.abs(spinState.vel) / 0.04)
      if (settleStrength > 0) {
        const forward = Math.round(spinState.angle / (2 * Math.PI)) * 2 * Math.PI
        spinState.angle += (forward - spinState.angle) * 0.06 * settleStrength
      }

      /* env map refresh every 6 frames — palette + glow track current state */
      if (frameCount % 6 === 0) {
        const pal = lerpPalette(COOL_NEUTRAL, palette, s.warmth)
        envMap.draw(pal, s.intensity * 0.7 + 0.3)
        envMap.texture.needsUpdate = true
      }

      /* Locked camera depth — heart apparent size stays constant
         across phases regardless of heartDistance. */
      camera.position.z = 7

      /* Lights pick up live palette + glow. */
      const pal = lerpPalette(COOL_NEUTRAL, palette, s.warmth)
      rose.color.setRGB(pal.base[0] / 255, pal.base[1] / 255, pal.base[2] / 255)
      lilac.color.setRGB(pal.drift1[0] / 255, pal.drift1[1] / 255, pal.drift1[2] / 255)
      sky.color.setRGB(pal.drift2[0] / 255, pal.drift2[1] / 255, pal.drift2[2] / 255)

      mat.envMapIntensity = 0.6 + s.heartGlow * 2.0
      ambient.intensity = 0.2 + s.heartGlow * 0.6
      key.intensity = 0.2 + s.heartGlow * 0.5

      /* Idle motion — subtle bob + secondary axis rotations. */
      const ampY = 0.08 * s.intensity + 0.02
      const ampX = 0.08 * s.intensity + 0.02
      const ampZ = 0.04 * s.intensity + 0.005
      const heartRotY = Math.sin(t * 0.5) * ampY + spinState.angle
      const heartRotX = Math.sin(t * 0.38) * ampX
      const heartRotZ = Math.sin(t * 0.28) * ampZ
      heart.rotation.set(heartRotX, heartRotY, heartRotZ)
      const idleHeartY = Math.sin(t * 0.65) * (0.08 * s.intensity)

      const ctx: TransitionCtx = {
        t,
        idleHeartY,
        heartRotX,
        heartRotY,
        heartRotZ,
      }

      /* Read every transition ref once. */
      const shatterR = readTransitionRef(shatterRef, nowMs)
      const trampR = readTransitionRef(trampolineRef, nowMs)
      const ringR = readTransitionRef(ringRef, nowMs)
      const multR = readTransitionRef(multiplyRef, nowMs)
      const orbitR = readTransitionRef(orbitRef, nowMs)

      /* Default breathe (heart shrink + blow-up). Cleared after endMs. */
      let pulseFactor = 1
      const pulse = pulseRef?.current
      if (pulse) {
        if (nowMs < pulse.endMs) pulseFactor = breatheScale(pulse, nowMs)
        else pulseRef!.current = null
      }

      /* Run each transition's update or hide it. The same TransitionOverrides
         shape merges into the center heart's final transform below. */
      const overrides: TransitionOverrides = {}
      const merge = (o: TransitionOverrides) => {
        if (o.centerScaleMul !== undefined) {
          overrides.centerScaleMul =
            (overrides.centerScaleMul ?? 1) * o.centerScaleMul
        }
        if (o.centerYAbs !== undefined) overrides.centerYAbs = o.centerYAbs
        if (o.centerXAbs !== undefined) overrides.centerXAbs = o.centerXAbs
      }

      if (shatterR.active) merge(updateShatter(shatter, progress(shatterR.window!, nowMs), ctx))
      else hideShatter(shatter)

      if (trampR.active) merge(updateTrampoline(tramp, progress(trampR.window!, nowMs), ctx))
      else hideTrampoline(tramp)

      if (ringR.active) merge(updateRing(ring, progress(ringR.window!, nowMs), ctx))
      else hideRing(ring)

      if (multR.active) merge(updateMultiply(mult, progress(multR.window!, nowMs), ctx))
      else hideMultiply(mult)

      if (orbitR.active) merge(updateOrbit(orbit, progress(orbitR.window!, nowMs), ctx))
      else hideOrbit(orbit)

      /* Apply final transform to the center heart. */
      const finalScale = HEART_BASE_SCALE * pulseFactor * (overrides.centerScaleMul ?? 1)
      heart.scale.setScalar(finalScale)
      heart.position.set(
        overrides.centerXAbs ?? 0,
        overrides.centerYAbs ?? idleHeartY,
        0,
      )

      /* Fill lights — idle paths, blended toward great-circle orbits
         during a swirl. Decay back to idle over ~1.5s after downbeat. */
      const lilacIdle = tmpV.set(Math.cos(t * 0.5) * 5, Math.sin(t * 0.5) * 3 + 5, 4).clone()
      const skyIdle = tmpV.set(Math.cos(t * 0.5 + 2.1) * 5, Math.sin(t * 0.5 + 2.1) * 3 + 5, 4).clone()
      const roseIdle = tmpV.set(Math.sin(t * 0.4) * 3, -3.5, 3.5).clone()

      let energy = 0
      const swirl = swirlRef?.current
      if (swirl) {
        energy = swirlEnergy(nowMs, swirl)
        if (energy === 0 && nowMs >= swirl.decayEndMs) swirlRef!.current = null
      }

      if (energy > 0) {
        lightOrbitPosition(LIGHT_ORBITS.rose, t, tmpV)
        rose.position.lerpVectors(roseIdle, tmpV, energy)
        lightOrbitPosition(LIGHT_ORBITS.lilac, t, tmpV)
        lilac.position.lerpVectors(lilacIdle, tmpV, energy)
        lightOrbitPosition(LIGHT_ORBITS.sky, t, tmpV)
        sky.position.lerpVectors(skyIdle, tmpV, energy)
      } else {
        rose.position.copy(roseIdle)
        lilac.position.copy(lilacIdle)
        sky.position.copy(skyIdle)
      }

      renderer.render(scene, camera)
    }

    resize()
    animate()
    window.addEventListener('resize', resize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      heartGeo.big.dispose()
      heartGeo.small.dispose()
      disposeShatter(shatter)
      disposeTrampoline(tramp)
      disposeRing(ring)
      disposeMultiply(mult)
      disposeOrbit(orbit)
      mat.dispose()
      envMap.texture.dispose()
      renderer.dispose()
    }
  }, [
    liveRef,
    palette,
    pulseRef,
    swirlRef,
    shatterRef,
    trampolineRef,
    ringRef,
    multiplyRef,
    orbitRef,
  ])

  return (
    <>
      <canvas
        ref={bgRef}
        className="pointer-events-none fixed inset-0 z-0 h-screen w-screen"
      />
      <canvas
        ref={heartRef}
        className="pointer-events-none fixed inset-0 z-[1] h-screen w-screen"
      />
    </>
  )
}

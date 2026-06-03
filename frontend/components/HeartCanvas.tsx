'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { palette } from '@/lib/palette'

export function HeartCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0, 9.5)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    function resize() {
      const w = canvas!.clientWidth,
        h = canvas!.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }

    /* environment map — dark studio with pastel light sources driven by
       the shared palette, so the chrome reflects the same colours that
       are drifting across the background. */
    const envW = 512,
      envH = 256
    const envCanvas = document.createElement('canvas')
    envCanvas.width = envW
    envCanvas.height = envH
    const envCtx = envCanvas.getContext('2d')!
    const envBlur = document.createElement('canvas')
    envBlur.width = envW
    envBlur.height = envH
    const envBlurCtx = envBlur.getContext('2d')!

    const rgb = (c: number[], a: number) =>
      `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

    function drawEnvMap() {
      const x = envCtx
      const g = x.createLinearGradient(0, 0, 0, envH)
      g.addColorStop(0, '#0c0c10')
      g.addColorStop(0.3, '#34333f')
      g.addColorStop(0.46, '#4c4a58')
      g.addColorStop(0.6, '#18181f')
      g.addColorStop(1, '#040405')
      x.fillStyle = g
      x.fillRect(0, 0, envW, envH)

      x.globalCompositeOperation = 'lighter'
      ;(
        [
          [palette.drift1, envW * 0.3, envH * 0.32, 200, 0.55],
          [palette.drift2, envW * 0.7, envH * 0.3, 200, 0.5],
        ] as const
      ).forEach(([c, cx, cy, r, a]) => {
        const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r)
        rg.addColorStop(0, rgb(c, a))
        rg.addColorStop(1, rgb(c, 0))
        x.fillStyle = rg
        x.fillRect(0, 0, envW, envH)
      })
      const br = x.createRadialGradient(envW * 0.5, envH * 1.1, 0, envW * 0.5, envH * 1.1, envH * 0.95)
      br.addColorStop(0, rgb(palette.base, 0.8))
      br.addColorStop(1, rgb(palette.base, 0))
      x.fillStyle = br
      x.fillRect(0, 0, envW, envH)
      x.globalCompositeOperation = 'source-over'

      envBlurCtx.filter = 'blur(14px)'
      envBlurCtx.drawImage(envCanvas, 0, 0)
    }
    drawEnvMap()
    const envMap = new THREE.CanvasTexture(envBlur)
    envMap.mapping = THREE.EquirectangularReflectionMapping
    scene.environment = envMap

    /* plump heart with full lobes and a short soft point */
    const shape = new THREE.Shape()
    shape.moveTo(0, -1.7)
    shape.bezierCurveTo(0.95, -0.95, 1.75, -0.35, 1.95, 0.55)
    shape.bezierCurveTo(2.1, 1.25, 1.8, 1.95, 1.15, 2.05)
    shape.bezierCurveTo(0.55, 2.13, 0.18, 1.75, 0, 1.35)
    shape.bezierCurveTo(-0.18, 1.75, -0.55, 2.13, -1.15, 2.05)
    shape.bezierCurveTo(-1.8, 1.95, -2.1, 1.25, -1.95, 0.55)
    shape.bezierCurveTo(-1.75, -0.35, -0.95, -0.95, 0, -1.7)

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.7,
      bevelEnabled: true,
      bevelSegments: 40,
      steps: 2,
      bevelSize: 0.6,
      bevelThickness: 0.55,
      curveSegments: 128,
    })
    geo.center()

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.06,
      envMap,
      envMapIntensity: 1.6,
    })
    const heart = new THREE.Mesh(geo, mat)
    heart.scale.set(0.42, 0.42, 0.42)
    scene.add(heart)

    /* gentle pastel fill; env map carries most of the colour */
    const ambient = new THREE.AmbientLight(0x3a3a44, 0.55)
    const rose = new THREE.PointLight(0xf7c9d8, 0.5, 40, 1.6)
    const lilac = new THREE.PointLight(0xd6cbf2, 0.5, 40, 1.6)
    const sky = new THREE.PointLight(0xc4ddee, 0.45, 40, 1.6)
    const key = new THREE.DirectionalLight(0xffffff, 0.4)
    key.position.set(2, 3, 5)
    scene.add(ambient, rose, lilac, sky, key)

    // float the heart up so it sits above the headline, not behind it
    const baseY = 1.85
    const cDrift1 = new THREE.Color(),
      cDrift2 = new THREE.Color(),
      cBase = new THREE.Color()

    let t = 0,
      frameCount = 0,
      raf = 0

    /* scroll-driven spin: each scroll delta adds angular velocity on Y;
       velocity decays each frame so momentum dampens within ~0.5s.
       Accumulated angle is added on top of the calm sine rotation so
       the heart keeps bobbing while it spins. */
    let spinVel = 0
    let spinAngle = 0
    let scrollPrev = window.scrollY

    function onScroll() {
      const dy = window.scrollY - scrollPrev
      scrollPrev = window.scrollY
      spinVel += dy * 0.003
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    function animate() {
      raf = requestAnimationFrame(animate)
      t += 0.01
      frameCount++

      // refresh the chrome's reflections every few frames — tracks the
      // moving background without redrawing the env map each frame
      if (frameCount % 6 === 0) {
        drawEnvMap()
        envMap.needsUpdate = true
      }
      // tint the fill lights to the live drifting colours
      cDrift1.setRGB(palette.drift1[0] / 255, palette.drift1[1] / 255, palette.drift1[2] / 255)
      cDrift2.setRGB(palette.drift2[0] / 255, palette.drift2[1] / 255, palette.drift2[2] / 255)
      cBase.setRGB(palette.base[0] / 255, palette.base[1] / 255, palette.base[2] / 255)
      lilac.color.copy(cDrift1)
      sky.color.copy(cDrift2)
      rose.color.copy(cBase)

      // damp scroll-driven angular velocity, integrate into accumulated angle
      spinVel *= 0.92
      spinAngle += spinVel

      // slow, calm rotation with a gentle bob + accumulated scroll spin on Y
      heart.rotation.y = Math.sin(t * 0.5) * 0.7 + spinAngle
      heart.rotation.x = Math.sin(t * 0.38) * 0.1
      heart.rotation.z = Math.sin(t * 0.28) * 0.045
      heart.position.y = baseY + Math.sin(t * 0.65) * 0.1
      // drifting top lights above, warm rose light from below
      lilac.position.set(Math.cos(t * 0.5) * 5, Math.sin(t * 0.5) * 3 + 5, 4)
      sky.position.set(Math.cos(t * 0.5 + 2.1) * 5, Math.sin(t * 0.5 + 2.1) * 3 + 5, 4)
      rose.position.set(Math.sin(t * 0.4) * 3, baseY - 3.5, 3.5)
      renderer.render(scene, camera)
    }

    resize()
    animate()
    window.addEventListener('resize', resize)

    // pointer parallax — heart leans slightly toward the cursor
    function onPointer(e: PointerEvent) {
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      camera.position.x += (nx * 0.7 - camera.position.x) * 0.05
      camera.position.y += (baseY - ny * 0.5 - camera.position.y) * 0.05
      camera.lookAt(0, baseY, 0)
    }
    window.addEventListener('pointermove', onPointer)

    camera.position.y = baseY
    camera.lookAt(0, baseY, 0)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      geo.dispose()
      mat.dispose()
      envMap.dispose()
      renderer.dispose()
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 z-[1] h-full w-full" />
}

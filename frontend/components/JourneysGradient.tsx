'use client'

import { useEffect, useRef } from 'react'
import { journeyMood } from '@/lib/journey-mood'

/* Full-viewport animated gradient for the /journeys page.
   Colours come from the journey-mood singleton; each frame we lerp the
   live colours toward their targets so the backdrop morphs whenever the
   carousel sets a new active journey. Three drifting blooms keep it
   feeling alive rather than static. */
export function JourneysGradient() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const x = c.getContext('2d')
    if (!x) return

    function resize() {
      c!.width = window.innerWidth
      c!.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t

    let t = 0
    let raf = 0

    function frame() {
      t += 0.0018
      const W = c!.width,
        H = c!.height

      // ease live colours toward whatever the carousel last requested
      for (let i = 0; i < 3; i++) {
        journeyMood.base[i] = lerp(journeyMood.base[i], journeyMood.targetBase[i], 0.04)
        journeyMood.drift1[i] = lerp(journeyMood.drift1[i], journeyMood.targetDrift1[i], 0.04)
        journeyMood.drift2[i] = lerp(journeyMood.drift2[i], journeyMood.targetDrift2[i], 0.04)
      }
      const b = journeyMood.base
      const d1 = journeyMood.drift1
      const d2 = journeyMood.drift2

      // very dark warm base — keeps text readable regardless of mood
      x!.fillStyle = '#0a0608'
      x!.fillRect(0, 0, W, H)

      // anchored base glow rising from the bottom-centre
      const g0 = x!.createRadialGradient(W * 0.5, H * 1.15, 0, W * 0.5, H * 1.15, H * 1.3)
      g0.addColorStop(0, `rgba(${b[0] | 0},${b[1] | 0},${b[2] | 0},0.85)`)
      g0.addColorStop(0.45, `rgba(${b[0] | 0},${b[1] | 0},${b[2] | 0},0.4)`)
      g0.addColorStop(0.85, `rgba(${b[0] | 0},${b[1] | 0},${b[2] | 0},0.08)`)
      g0.addColorStop(1, 'rgba(10,6,8,0)')
      x!.fillStyle = g0
      x!.fillRect(0, 0, W, H)

      // drift orb 1 — fast, sweeping wide arcs
      const p1x = W * (0.22 + 0.38 * Math.sin(t * 1.3))
      const p1y = H * (0.30 + 0.28 * Math.cos(t * 1.1))
      const g1 = x!.createRadialGradient(p1x, p1y, 0, p1x, p1y, H * 0.75)
      g1.addColorStop(0, `rgba(${d1[0] | 0},${d1[1] | 0},${d1[2] | 0},0.6)`)
      g1.addColorStop(0.5, `rgba(${d1[0] | 0},${d1[1] | 0},${d1[2] | 0},0.18)`)
      g1.addColorStop(1, 'rgba(10,6,8,0)')
      x!.fillStyle = g1
      x!.fillRect(0, 0, W, H)

      // drift orb 2 — counter-orbit
      const p2x = W * (0.78 - 0.34 * Math.sin(t * 1.05 + 1.7))
      const p2y = H * (0.28 + 0.30 * Math.cos(t * 1.5 + 0.4))
      const g2 = x!.createRadialGradient(p2x, p2y, 0, p2x, p2y, H * 0.7)
      g2.addColorStop(0, `rgba(${d2[0] | 0},${d2[1] | 0},${d2[2] | 0},0.55)`)
      g2.addColorStop(0.5, `rgba(${d2[0] | 0},${d2[1] | 0},${d2[2] | 0},0.16)`)
      g2.addColorStop(1, 'rgba(10,6,8,0)')
      x!.fillStyle = g2
      x!.fillRect(0, 0, W, H)

      // anchored base-coloured low orb wandering near the bottom
      const p3x = W * (0.5 + 0.42 * Math.cos(t * 0.85))
      const p3y = H * (0.78 + 0.18 * Math.sin(t * 0.95))
      const g3 = x!.createRadialGradient(p3x, p3y, 0, p3x, p3y, H * 0.55)
      g3.addColorStop(0, `rgba(${b[0] | 0},${b[1] | 0},${b[2] | 0},0.45)`)
      g3.addColorStop(1, 'rgba(10,6,8,0)')
      x!.fillStyle = g3
      x!.fillRect(0, 0, W, H)

      // top-edge vignette for nav/header legibility
      const vg = x!.createLinearGradient(0, 0, 0, H * 0.3)
      vg.addColorStop(0, 'rgba(0,0,0,0.45)')
      vg.addColorStop(1, 'rgba(0,0,0,0)')
      x!.fillStyle = vg
      x!.fillRect(0, 0, W, H * 0.3)

      raf = requestAnimationFrame(frame)
    }
    frame()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen"
    />
  )
}

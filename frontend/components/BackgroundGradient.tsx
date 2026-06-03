'use client'

import { useEffect, useRef } from 'react'
import { palette, type RGB } from '@/lib/palette'

export function BackgroundGradient() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const bg = canvasRef.current
    if (!bg) return
    const parent = bg.parentElement
    if (!parent) return
    const x = bg.getContext('2d')
    if (!x) return

    function resize() {
      const r = parent!.getBoundingClientRect()
      bg!.width = r.width
      bg!.height = r.height
    }
    resize()
    window.addEventListener('resize', resize)

    /* the two top colours each slowly cycle through a warm/cool range */
    const top1: RGB[] = [
      [196, 150, 220],
      [150, 120, 210],
      [230, 160, 180],
    ]
    const top2: RGB[] = [
      [140, 180, 220],
      [120, 150, 200],
      [170, 200, 210],
    ]

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    function pick(set: RGB[], p: number): RGB {
      const n = set.length,
        s = p * n,
        i = Math.floor(s) % n,
        f = s - Math.floor(s)
      const c0 = set[i],
        c1 = set[(i + 1) % n]
      return [lerp(c0[0], c1[0], f), lerp(c0[1], c1[1], f), lerp(c0[2], c1[2], f)]
    }

    let t = 0
    let raf = 0

    function frame() {
      t += 0.0013
      const W = bg!.width,
        H = bg!.height
      x!.clearRect(0, 0, W, H)

      // dark base fill — matches page rose-dark so the hero edge is seamless
      x!.fillStyle = '#1a0810'
      x!.fillRect(0, 0, W, H)

      // static rose-red glow rising from the bottom
      const rose = x!.createRadialGradient(W * 0.5, H * 1.25, 0, W * 0.5, H * 1.25, H * 1.15)
      rose.addColorStop(0, `rgba(${palette.base[0]},${palette.base[1]},${palette.base[2]},1)`)
      rose.addColorStop(0.45, `rgba(${palette.base[0]},${palette.base[1]},${palette.base[2]},0.6)`)
      rose.addColorStop(0.8, `rgba(${palette.base[0]},${palette.base[1]},${palette.base[2]},0.2)`)
      rose.addColorStop(1, 'rgba(26,8,16,0)')
      x!.fillStyle = rose
      x!.fillRect(0, 0, W, H)

      // uniform solid-rose band across the bottom — clean handoff to next section
      const band = x!.createLinearGradient(0, H * 0.6, 0, H)
      band.addColorStop(0, `rgba(${palette.base[0]},${palette.base[1]},${palette.base[2]},0)`)
      band.addColorStop(0.7, `rgba(${palette.base[0]},${palette.base[1]},${palette.base[2]},1)`)
      band.addColorStop(1, `rgba(${palette.base[0]},${palette.base[1]},${palette.base[2]},1)`)
      x!.fillStyle = band
      x!.fillRect(0, 0, W, H)

      // two drifting colour blooms up top — write back to shared palette
      const c1 = pick(top1, (t * 0.7) % 1)
      const c2 = pick(top2, (t * 0.5 + 0.33) % 1)
      palette.drift1 = c1
      palette.drift2 = c2

      const p1x = W * (0.32 + 0.22 * Math.sin(t * 1.7))
      const p1y = H * (0.2 + 0.1 * Math.cos(t * 1.3))
      const g1 = x!.createRadialGradient(p1x, p1y, 0, p1x, p1y, H * 0.85)
      g1.addColorStop(0, `rgba(${c1[0]},${c1[1]},${c1[2]},0.55)`)
      g1.addColorStop(1, 'rgba(8,8,11,0)')
      x!.fillStyle = g1
      x!.fillRect(0, 0, W, H)

      const p2x = W * (0.68 + 0.22 * Math.cos(t * 1.4))
      const p2y = H * (0.24 + 0.12 * Math.sin(t * 1.9))
      const g2 = x!.createRadialGradient(p2x, p2y, 0, p2x, p2y, H * 0.8)
      g2.addColorStop(0, `rgba(${c2[0]},${c2[1]},${c2[2]},0.5)`)
      g2.addColorStop(1, 'rgba(8,8,11,0)')
      x!.fillStyle = g2
      x!.fillRect(0, 0, W, H)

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
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  )
}

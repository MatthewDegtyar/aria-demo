'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import type { LiveState } from '@/lib/experience/use-experience'
import type { EpisodePhase, QuestionPhase } from '@/lib/journeys'

/* Top-right dev overlay. Shows the live env numbers updating each frame
   and provides Jump buttons for every phase in the episode. Sandbox-only;
   never imported by the production /journeys tree. */

export function PhaseDebugOverlay({
  liveRef,
  phases,
  phaseIndex,
  onJump,
}: {
  liveRef: MutableRefObject<LiveState>
  phases: EpisodePhase[]
  phaseIndex: number
  onJump: (i: number) => void
}) {
  const intensityRef = useRef<HTMLSpanElement>(null)
  const warmthRef = useRef<HTMLSpanElement>(null)
  const distRef = useRef<HTMLSpanElement>(null)
  const glowRef = useRef<HTMLSpanElement>(null)

  /* mutate text content directly — don't trigger React re-renders 60x/sec */
  useEffect(() => {
    let raf = 0
    function tick() {
      const s = liveRef.current
      if (intensityRef.current) intensityRef.current.textContent = s.intensity.toFixed(2)
      if (warmthRef.current) warmthRef.current.textContent = s.warmth.toFixed(2)
      if (distRef.current) distRef.current.textContent = s.heartDistance.toFixed(2)
      if (glowRef.current) glowRef.current.textContent = s.heartGlow.toFixed(2)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [liveRef])

  const current = phases[phaseIndex]

  return (
    <div className="pointer-events-auto fixed right-4 top-4 z-50 w-[240px] rounded-[14px] border border-line bg-bg/70 p-3 font-sans text-[11px] uppercase tracking-[0.12em] text-ink-warm backdrop-blur-md">
      <div className="mb-2 text-section-tag">Sandbox · live state</div>
      <div className="space-y-1 normal-case tracking-normal">
        <Row label="phase" value={current ? abbrev(current, phaseIndex) : '—'} />
        <Row label="intensity" valueRef={intensityRef} />
        <Row label="warmth" valueRef={warmthRef} />
        <Row label="dist" valueRef={distRef} />
        <Row label="glow" valueRef={glowRef} />
      </div>
      <div className="mt-3 border-t border-line pt-3">
        <div className="mb-2 text-section-tag">Jump</div>
        <div className="flex flex-wrap gap-1">
          {phases.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onJump(i)}
              className={`rounded-md px-1.5 py-0.5 text-[10px] transition-colors ${
                i === phaseIndex
                  ? 'bg-ink text-bg'
                  : 'text-ink-warm hover:bg-bg-soft hover:text-ink'
              }`}
              title={abbrev(p, i)}
            >
              {abbrev(p, i)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Row({
  label,
  value,
  valueRef,
}: {
  label: string
  value?: string
  valueRef?: React.RefObject<HTMLSpanElement | null>
}) {
  return (
    <div className="flex items-center justify-between font-mono text-[11px]">
      <span className="text-ink-faint">{label}</span>
      {valueRef ? (
        <span ref={valueRef} className="text-ink">
          0.00
        </span>
      ) : (
        <span className="text-ink">{value}</span>
      )}
    </div>
  )
}

/* Short label for a phase — shows in the Jump grid and current-phase row. */
function abbrev(phase: EpisodePhase, idx: number): string {
  switch (phase.kind) {
    case 'threshold':
      return 'thr'
    case 'turn':
      return 'turn'
    case 'comedown':
      return 'cd'
    case 'question': {
      const q = phase as QuestionPhase
      const act = q.movement === 'reflection' ? 'II' : 'I'
      const pos = q.position ? q.position.split(' ')[0] : String(idx)
      return `${act}·${pos}`
    }
  }
}

'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EnvSnapshot } from './derive-states'

/* One clock. The hook owns:
   - phaseIndex (React state) — re-renders the Content subscriber on phase change.
   - liveRef    (mutable ref)  — animation-loop subscribers (Environment) read
                                 this each frame for smoothly lerped values.
   Subscribers consume one or the other depending on whether they re-render
   per-state-change (Content) or per-frame (Environment). */

export type LiveState = EnvSnapshot & { phaseIndex: number }

const LERP_RATE = 0.025

const NEUTRAL: EnvSnapshot = {
  intensity: 0,
  warmth: 0,
  heartDistance: 1,
  heartGlow: 0,
}

export function useExperience(snapshots: EnvSnapshot[]) {
  const total = snapshots.length
  const [phaseIndex, setPhaseIndex] = useState(0)

  const initial = snapshots[0] ?? NEUTRAL
  const targetRef = useRef<EnvSnapshot>({ ...initial })
  const liveRef = useRef<LiveState>({ ...initial, phaseIndex: 0 })

  /* Push the chosen phase snapshot into the target ref. The frame loop
     eases — we never write live values directly. */
  useEffect(() => {
    const next = snapshots[phaseIndex] ?? NEUTRAL
    targetRef.current = { ...next }
  }, [phaseIndex, snapshots])

  /* The clock. Continuous, cheap (4 multiplies/adds per frame). */
  useEffect(() => {
    let raf = 0
    function tick() {
      const cur = liveRef.current
      const tgt = targetRef.current
      cur.intensity += (tgt.intensity - cur.intensity) * LERP_RATE
      cur.warmth += (tgt.warmth - cur.warmth) * LERP_RATE
      cur.heartDistance += (tgt.heartDistance - cur.heartDistance) * LERP_RATE
      cur.heartGlow += (tgt.heartGlow - cur.heartGlow) * LERP_RATE
      cur.phaseIndex = phaseIndex /* snap — discrete label the env's spin trigger reads */
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phaseIndex])

  /* Advance the phase. Pass delayMs > 0 to defer the commit — used by
     the audio-aware shell to land the phase change on a musical bar.
     A pending delay is cancelled if advance/retreat/goTo is called
     again before it fires. */
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelPending = useCallback(() => {
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current)
      pendingTimerRef.current = null
    }
  }, [])

  const advance = useCallback(
    (delayMs = 0) => {
      cancelPending()
      const commit = () => setPhaseIndex(i => Math.min(total - 1, i + 1))
      if (delayMs <= 0) commit()
      else pendingTimerRef.current = setTimeout(commit, delayMs)
    },
    [total, cancelPending],
  )

  const retreat = useCallback(() => {
    cancelPending()
    setPhaseIndex(i => Math.max(0, i - 1))
  }, [cancelPending])

  const goTo = useCallback(
    (i: number) => {
      cancelPending()
      setPhaseIndex(Math.max(0, Math.min(total - 1, i)))
    },
    [total, cancelPending],
  )

  return useMemo(
    () => ({
      phaseIndex,
      liveRef,
      advance,
      retreat,
      goTo,
      total,
      isFirst: phaseIndex === 0,
      isLast: phaseIndex === total - 1,
    }),
    [phaseIndex, advance, retreat, goTo, total],
  )
}

export type UseExperienceReturn = ReturnType<typeof useExperience>

'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  HeartPulse,
  LightSwirl,
} from '@/components/experience/EnvironmentLayer'
import {
  createAudioEngine,
  type AudioEngine,
  type EngineEvent,
} from '@/lib/audio/engine'
import { getJourneyConfig } from '@/lib/journeys/registry'
import { Choreographer } from '@/lib/visual/choreographer'
import { deriveSnapshots } from './derive-states'
import { eyebrowFor } from './eyebrow'
import type { Palette } from './palette'
import {
  fireTransition,
  useTransitionRefs,
  type TransitionRefs,
  type TransitionWindow,
} from './transitions'
import { useExperience } from './use-experience'

/* Shared engine bundle for the experience. Owns:
   · audio engine (preload, start, mute, cue firing)
   · per-transition refs (shatter/trampoline/ring/multiply/orbit)
   · pulse + swirl refs (heart beat + light swirl during wait)
   · text/button opacity state (visual choreography)
   · handleAdvance — fires the cue, schedules visual fades, advances
                     the phase index at the next 4-bar boundary
   · toggleAudio — mutes/unmutes without stopping the transport

   Used by both ExperienceShell (production) and SandboxShell. Sandbox
   passes `onEngineEvent` to tap into the engine's event stream for
   its diagnostic log; production omits it. */

export type UseEngineOptions = {
  onEngineEvent?: (e: EngineEvent) => void
}

export function useExperienceEngine(slug: string, options?: UseEngineOptions) {
  const journey = getJourneyConfig(slug)
  if (!journey) throw new Error(`Unknown journey: ${slug}`)
  const { data, cues, transitions, samples } = journey
  const phases = data.phases
  const snapshots = useMemo(() => deriveSnapshots(phases), [phases])
  const eyebrows = useMemo(
    () => phases.map(p => eyebrowFor(p, data)),
    [phases, data],
  )
  const palette: Palette = useMemo(
    () => ({ base: data.base, drift1: data.drift[0], drift2: data.drift[1] }),
    [data],
  )
  const exp = useExperience(snapshots)

  /* ---- audio engine ownership ---- */
  const engineRef = useRef<AudioEngine | null>(null)
  const readyPromiseRef = useRef<Promise<void> | null>(null)
  const startedRef = useRef(false)
  const [audioOn, setAudioOn] = useState(true)
  /* Keep the latest onEngineEvent in a ref so the engine effect can
     stay stable across parent re-renders that pass a new callback. */
  const onEngineEventRef = useRef(options?.onEngineEvent)
  useEffect(() => {
    onEngineEventRef.current = options?.onEngineEvent
  }, [options?.onEngineEvent])

  /* ---- visual choreography ---- */
  const choreoRef = useRef<Choreographer>(new Choreographer())
  const pulseRef = useRef<HeartPulse | null>(null)
  const swirlRef = useRef<LightSwirl | null>(null)
  const transitionRefs: TransitionRefs = useTransitionRefs()
  const [textOpacity, setTextOpacity] = useState(1)
  const [buttonOpacity, setButtonOpacity] = useState(1)

  useEffect(() => () => choreoRef.current.cancel(), [])

  /* Engine lifecycle — instantiate once per journey, dispose on unmount. */
  useEffect(() => {
    const eng = createAudioEngine({
      bpm: 120,
      onEvent: e => onEngineEventRef.current?.(e),
    })
    engineRef.current = eng
    readyPromiseRef.current = eng.preload(samples)
    return () => {
      eng.stop()
      engineRef.current = null
      readyPromiseRef.current = null
      startedRef.current = false
    }
  }, [samples])

  const handleAdvance = useCallback(async () => {
    const eng = engineRef.current
    if (!eng) {
      exp.advance(0)
      return
    }

    /* Kick off AudioContext unlock synchronously inside the click
       handler. Catch+log; if it fails the cue still fires once
       Transport is running. */
    if (!startedRef.current) {
      startedRef.current = true
      eng
        .start()
        .then(() => eng.setMuted(!audioOn))
        .catch(err => {
          console.error('[engine] start failed:', err)
          startedRef.current = false
        })
    }

    try {
      const ready = readyPromiseRef.current
      if (ready) await ready

      const nextPhase = Math.min(phases.length - 1, exp.phaseIndex + 1)
      const cue = cues[nextPhase]
      let extraBars = 0
      if (cue) {
        const result = cue(eng)
        if (result?.extraBars) extraBars = result.extraBars
      }

      const baseMs = eng.msUntilNextBoundary()
      const extraMs = eng.barsToMs(extraBars)
      const audioDelayMs = baseMs + extraMs

      const nowMs = performance.now()
      const anchorMs = nowMs + audioDelayMs

      swirlRef.current = {
        startMs: nowMs,
        sustainMs: nowMs + 200,
        decayStartMs: anchorMs,
        decayEndMs: anchorMs + 1500,
      }

      /* If less than ~2 seconds remain until the next bar boundary,
         a fancy transition would have to play frantically. Fall back
         to the default breathe (shrink + blow-up) which looks fine
         at any pace. */
      const MIN_TRANSITION_MS = 2000
      const configured = transitions[exp.phaseIndex] ?? 'spin'
      const kind =
        audioDelayMs < MIN_TRANSITION_MS ? 'spin' : configured

      /* Default-transition breathe curve: heart slowly shrinks then
         blows back up to full size at the downbeat. Only set on
         'spin' — custom transitions (shatter, trampoline, …) own
         the heart scale themselves and would conflict. */
      if (kind === 'spin') {
        pulseRef.current = {
          startMs: nowMs,
          endMs: anchorMs,
          shrinkAmount: 0.25,
        }
      } else {
        pulseRef.current = null
      }

      const transitionWindow: TransitionWindow = {
        startMs: nowMs,
        downbeatMs: anchorMs,
        endMs: anchorMs + 250,
      }
      fireTransition(kind, transitionRefs, transitionWindow)

      choreoRef.current.cue([
        {
          atMs: 0,
          label: 'fade out',
          do: () => {
            setTextOpacity(0)
            setButtonOpacity(0)
          },
        },
        { atMs: audioDelayMs, label: 'text in', do: () => setTextOpacity(1) },
        {
          atMs: audioDelayMs + 500,
          label: 'button in',
          do: () => setButtonOpacity(1),
        },
      ])

      exp.advance(audioDelayMs)
    } catch (err) {
      console.error('[engine] handleAdvance error:', err)
      exp.advance(0)
    }
  }, [audioOn, cues, exp, phases.length, transitionRefs, transitions])

  const toggleAudio = useCallback(() => {
    setAudioOn(prev => {
      const next = !prev
      engineRef.current?.setMuted(!next)
      return next
    })
  }, [])

  return {
    journey,
    phases,
    eyebrows,
    palette,
    exp,
    engineRef,
    audioOn,
    toggleAudio,
    pulseRef,
    swirlRef,
    transitionRefs,
    textOpacity,
    buttonOpacity,
    handleAdvance,
  }
}

'use client'

import { useCallback, useState } from 'react'
import * as Tone from 'tone'
import { ContentLayer } from '@/components/experience/ContentLayer'
import { EnvironmentLayer } from '@/components/experience/EnvironmentLayer'
import type { EngineEvent } from '@/lib/audio/engine'
import { useExperienceEngine } from '@/lib/experience/use-engine'
import { AudioMonitor, type LogEntry } from './AudioMonitor'
import { PhaseDebugOverlay } from './PhaseDebugOverlay'

/* Sandbox-flavored shell. Same shared engine as production, plus:
   · PhaseDebugOverlay (top-right)
   · AudioMonitor      (bottom-left) — live audio state
   · Audio off toggle  (inside AudioMonitor) so we can mute without leaving */

export function SandboxShell({ slug }: { slug: string }) {
  const [log, setLog] = useState<LogEntry[]>([])

  /* Subscribe to the engine's `fired` events for the diagnostic log.
     Memoized so the hook's engine effect doesn't tear down on every
     render. */
  const onEngineEvent = useCallback((e: EngineEvent) => {
    if (e.type === 'fired') {
      setLog(prev =>
        [
          { id: e.event.id, action: e.event.action, firedAt: Date.now() },
          ...prev,
        ].slice(0, 30),
      )
    }
  }, [])

  const eng = useExperienceEngine(slug, { onEngineEvent })

  /* Diagnostic: bypass the engine entirely. Use raw Tone.start +
     Tone.Synth to verify that basic audio output works in this
     environment. */
  const pushLog = useCallback((label: string) => {
    const entry: LogEntry = {
      id: `diag_${Date.now()}_${Math.random()}`,
      action: { kind: 'one-shot', sampleId: 'kick' },
      firedAt: Date.now(),
      label,
    }
    setLog(prev => [entry, ...prev].slice(0, 30))
  }, [])

  const testSound = useCallback(async () => {
    pushLog('test-kick clicked')
    try {
      await Tone.start()
      pushLog(`ctx → ${Tone.getContext().state}`)
      const synth = new Tone.Synth().toDestination()
      synth.triggerAttackRelease('C4', '0.3')
      pushLog('synth.trigger fired')
      setTimeout(() => {
        try {
          synth.dispose()
        } catch {
          /* swallow */
        }
      }, 1500)
    } catch (err) {
      pushLog(`ERROR: ${String(err).slice(0, 40)}`)
    }
  }, [pushLog])

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-bg">
      <EnvironmentLayer
        liveRef={eng.exp.liveRef}
        palette={eng.palette}
        pulseRef={eng.pulseRef}
        swirlRef={eng.swirlRef}
        shatterRef={eng.transitionRefs.shatter}
        trampolineRef={eng.transitionRefs.trampoline}
        ringRef={eng.transitionRefs.ring}
        multiplyRef={eng.transitionRefs.multiply}
        orbitRef={eng.transitionRefs.orbit}
      />

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 md:px-8">
        <ContentLayer
          phases={eng.phases}
          phaseIndex={eng.exp.phaseIndex}
          eyebrows={eng.eyebrows}
          onAdvance={() => void eng.handleAdvance()}
          textOpacity={eng.textOpacity}
          buttonOpacity={eng.buttonOpacity}
        />
      </div>

      <PhaseDebugOverlay
        liveRef={eng.exp.liveRef}
        phases={eng.phases}
        phaseIndex={eng.exp.phaseIndex}
        onJump={eng.exp.goTo}
      />

      <AudioMonitor
        engineRef={eng.engineRef}
        log={log}
        audioOn={eng.audioOn}
        onToggleAudio={eng.toggleAudio}
        onTestSound={testSound}
      />
    </main>
  )
}

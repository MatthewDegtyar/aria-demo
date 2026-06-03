'use client'

import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import type { AudioAction, AudioEngine, PendingEvent } from '@/lib/audio/engine'
import type { SampleId } from '@/lib/audio/sample-catalog'

/* Bottom-left dev overlay for the audio engine.
   Renders four things live, all derived from the engine ref:
     · Transport position (bar:beat)
     · Currently looping samples
     · Queued events with seconds-until-fire countdown
     · Recent fires (a short log)
   Plus an "Audio off" toggle that cuts the transport without unmounting. */

const POLL_MS = 100
const LOG_LIMIT = 12

type LogEntry = {
  id: string
  action: AudioAction
  firedAt: number /* Date.now() */
  /* optional override label, for diagnostic entries that don't
     correspond to a real audio action */
  label?: string
}

export function AudioMonitor({
  engineRef,
  log,
  audioOn,
  onToggleAudio,
  onTestSound,
}: {
  engineRef: MutableRefObject<AudioEngine | null>
  log: LogEntry[]
  audioOn: boolean
  onToggleAudio: () => void
  onTestSound?: () => void
}) {
  const [active, setActive] = useState<SampleId[]>([])
  const [pending, setPending] = useState<PendingEvent[]>([])
  const [transport, setTransport] = useState({ bar: 0, beat: 0, sec: 0 })
  const [diag, setDiag] = useState({
    engine: false /* engineRef set */,
    started: false /* Tone.Transport running */,
    contextState: 'unknown' as string,
    loadedCount: 0,
    totalCount: 0,
    isLoaded: false,
    epochSec: null as number | null,
    nextBarSec: null as number | null,
  })

  /* poll engine state into local React state */
  useEffect(() => {
    const tick = () => {
      const eng = engineRef.current
      if (!eng) {
        setDiag(d => ({ ...d, engine: false }))
        return
      }
      setActive(eng.activeLoops())
      setPending(eng.getPendingEvents())
      const pos = eng.getTransportPosition()
      setTransport({ bar: pos.bar, beat: pos.beat, sec: eng.getTransportSeconds() })
      setDiag({
        engine: true,
        started: eng.isStarted,
        contextState: eng.getContextState(),
        loadedCount: eng.loadedSampleCount(),
        totalCount: eng.totalSampleCount(),
        isLoaded: eng.isLoaded(),
        epochSec: eng.getGridEpoch(),
        nextBarSec: eng.getNextBarSec(),
      })
    }
    tick()
    const id = setInterval(tick, POLL_MS)
    return () => clearInterval(id)
  }, [engineRef])

  return (
    <div className="pointer-events-auto fixed bottom-4 left-4 z-50 w-[320px] rounded-[14px] border border-line bg-bg/75 p-3 font-sans text-[11px] text-ink-warm backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-tag uppercase tracking-[0.12em] text-section-tag">
          Sandbox · audio
        </span>
        <button
          type="button"
          onClick={onToggleAudio}
          className={`rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
            audioOn
              ? 'bg-rose text-bg'
              : 'border border-line text-ink-warm hover:bg-bg-soft hover:text-ink'
          }`}
        >
          {audioOn ? '◼ Audio off' : '▶ Audio on'}
        </button>
      </div>

      {/* diagnostics */}
      <div className="mb-2 grid grid-cols-2 gap-x-2 gap-y-1 border-b border-line pb-2 font-mono text-[10px]">
        <span className="text-ink-faint">
          ctx{' '}
          <span className={diag.contextState === 'running' ? 'text-sky' : 'text-rose'}>
            {diag.contextState}
          </span>
        </span>
        <span className="text-ink-faint">
          tx{' '}
          <span className={diag.started ? 'text-sky' : 'text-rose'}>
            {diag.started ? 'running' : 'stopped'}
          </span>
        </span>
        <span className="text-ink-faint">
          eng{' '}
          <span className={diag.engine ? 'text-sky' : 'text-rose'}>
            {diag.engine ? 'ok' : 'null'}
          </span>
        </span>
        <span className="text-ink-faint">
          buf{' '}
          <span
            className={
              diag.isLoaded
                ? 'text-sky'
                : diag.loadedCount > 0
                  ? 'text-amber'
                  : 'text-rose'
            }
          >
            {diag.loadedCount}/{diag.totalCount}
          </span>
        </span>
      </div>

      {/* transport */}
      <div className="flex items-baseline gap-3 font-mono text-[11px]">
        <span className="text-ink-faint">transport</span>
        <span className="text-ink">
          bar <span className="text-ink-warm">{transport.bar}</span> · beat{' '}
          <span className="text-ink-warm">{transport.beat}</span>
        </span>
        <span className="ml-auto text-ink-faint">{transport.sec.toFixed(2)}s</span>
      </div>

      {/* grid epoch + next bar — everything schedules on this grid */}
      <div className="flex items-baseline gap-3 border-b border-line pb-2 font-mono text-[10px]">
        <span className="text-ink-faint">grid</span>
        {diag.epochSec === null ? (
          <span className="text-ink-faint">not anchored</span>
        ) : (
          <>
            <span className="text-ink-warm">epoch {diag.epochSec.toFixed(2)}s</span>
            {diag.nextBarSec !== null && (
              <span className="ml-auto text-lilac">
                next bar in {Math.max(0, diag.nextBarSec - transport.sec).toFixed(2)}s
              </span>
            )}
          </>
        )}
      </div>

      {/* test sound — bypasses cue system; fires kick directly */}
      {onTestSound && (
        <div className="mt-2 flex items-center justify-between border-b border-line pb-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-section-tag">
            diagnostic
          </span>
          <button
            type="button"
            onClick={onTestSound}
            className="rounded-md border border-line px-2 py-0.5 font-mono text-[10px] text-ink-warm transition-colors hover:border-ink-warm hover:text-ink"
          >
            ★ test kick
          </button>
        </div>
      )}

      {/* active loops */}
      <section className="mt-2 border-b border-line pb-2">
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-tag uppercase tracking-[0.12em] text-section-tag">
            Active loops
          </span>
          <span className="font-mono text-[10px] text-ink-faint">{active.length}</span>
        </div>
        {active.length === 0 ? (
          <div className="font-mono text-[11px] text-ink-faint">—</div>
        ) : (
          <ul className="space-y-0.5">
            {active.map(id => (
              <li
                key={id}
                className="flex items-center gap-2 font-mono text-[11px] text-ink"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose" />
                {id}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* queue */}
      <section className="mt-2 border-b border-line pb-2">
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-tag uppercase tracking-[0.12em] text-section-tag">
            Queued
          </span>
          <span className="font-mono text-[10px] text-ink-faint">{pending.length}</span>
        </div>
        {pending.length === 0 ? (
          <div className="font-mono text-[11px] text-ink-faint">—</div>
        ) : (
          <ul className="space-y-0.5">
            {pending.map(p => {
              const remaining = Math.max(0, p.atSec - transport.sec)
              return (
                <li
                  key={p.id}
                  className="flex items-center gap-2 font-mono text-[11px]"
                >
                  <span className="w-10 text-right text-lilac">
                    in {remaining.toFixed(1)}s
                  </span>
                  <span className="flex-1 truncate text-ink">{describeAction(p.action)}</span>
                  <span className="text-ink-faint">{p.at}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* log */}
      <section className="mt-2">
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-tag uppercase tracking-[0.12em] text-section-tag">
            Recent fires
          </span>
          <span className="font-mono text-[10px] text-ink-faint">{log.length}</span>
        </div>
        {log.length === 0 ? (
          <div className="font-mono text-[11px] text-ink-faint">—</div>
        ) : (
          <ul className="space-y-0.5 max-h-[160px] overflow-y-auto">
            {log.map(entry => (
              <LogRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function LogRow({ entry }: { entry: LogEntry }) {
  /* re-renders every second so the "Xs ago" stays current */
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const ago = Math.max(0, (Date.now() - entry.firedAt) / 1000)
  return (
    <li className="flex items-center gap-2 font-mono text-[11px]">
      <span className="w-12 text-right text-ink-faint">
        {ago < 1 ? 'just now' : `${ago.toFixed(0)}s ago`}
      </span>
      <span className="flex-1 truncate text-ink">
        {entry.label ?? describeAction(entry.action)}
      </span>
    </li>
  )
}

export function describeAction(a: AudioAction): string {
  switch (a.kind) {
    case 'start-loop':
      return `▶ ${a.sampleId}`
    case 'stop-loop':
      return `◼ ${a.sampleId}`
    case 'replace-loop':
      return `${a.from} → ${a.to}`
    case 'one-shot':
      return `★ ${a.sampleId}`
    case 'one-shot-for':
      return `★ ${a.sampleId} ×${a.bars}m`
    case 'stop-one-shot':
      return `◼ ${a.sampleId}`
  }
}

export type { LogEntry }

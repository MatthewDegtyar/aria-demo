'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as Tone from 'tone'
import { createAudioEngine, type AudioEngine, type EngineEvent } from '@/lib/audio/engine'
import { ALL_SAMPLES, type SampleId } from '@/lib/audio/sample-catalog'

/* Dev sandbox for the audio engine.
   - Start the transport (user gesture unlocks AudioContext).
   - Each sample row has a Toggle that schedules play/stop on the next
     4-bar boundary.
   - "Run threshold → Q1 transition" fires the canonical sequence:
       Bar N      : Plucks 1 is already looping (kick it off manually first)
                    → INSERT Laser as a 4-bar one-shot
       Bar N+4    : REPLACE Plucks 1 → Plucks 2  +  fire Downlifter
   - The bar counter / event log show what the engine is doing each tick. */

const TRANSPORT_TICK_MS = 50

export function AudioSandbox() {
  const engineRef = useRef<AudioEngine | null>(null)
  const [ready, setReady] = useState(false) /* samples preloaded */
  const [started, setStarted] = useState(false)
  const [bar, setBar] = useState(0)
  const [beat, setBeat] = useState(0)
  const [loops, setLoops] = useState<Set<SampleId>>(new Set())
  const [eventLog, setEventLog] = useState<string[]>([])

  /* Create the engine once. */
  useEffect(() => {
    const eng = createAudioEngine({
      bpm: 120,
      onEvent: e => {
        const line = formatEvent(e)
        if (line) setEventLog(prev => [line, ...prev].slice(0, 30))
        if (e.type === 'fired' || e.type === 'scheduled') {
          /* refresh active-loops view on every transport action */
          setTimeout(() => {
            setLoops(new Set(engineRef.current?.activeLoops() ?? []))
          }, 50)
        }
      },
    })
    engineRef.current = eng

    /* Preload all samples up front; the sandbox UI lights up when ready. */
    eng.preload(ALL_SAMPLES).then(() => setReady(true))

    return () => {
      eng.stop()
      engineRef.current = null
    }
  }, [])

  /* Bar/beat tick — read Transport position into React state for the
     headline counter. Cheap (50ms interval); independent of audio rate. */
  useEffect(() => {
    if (!started) return
    const interval = setInterval(() => {
      const [b, q] = Tone.Transport.position.toString().split(':') /* "bar:quarter:sixteenth" */
      setBar(Number(b))
      setBeat(Number(q))
    }, TRANSPORT_TICK_MS)
    return () => clearInterval(interval)
  }, [started])

  /* ---- actions ---- */

  const handleStart = useCallback(async () => {
    await engineRef.current?.start()
    setStarted(true)
  }, [])

  const handleStop = useCallback(() => {
    engineRef.current?.stop()
    setStarted(false)
    setLoops(new Set())
  }, [])

  const toggleLoop = useCallback((id: SampleId) => {
    const eng = engineRef.current
    if (!eng) return
    if (eng.isLooping(id)) eng.stopLoop(id)
    else eng.startLoop(id)
  }, [])

  const fireOneShot = useCallback((id: SampleId) => {
    engineRef.current?.fireOneShot(id)
  }, [])

  const fireFourBar = useCallback((id: SampleId) => {
    engineRef.current?.fireOneShotFor(id, 4)
  }, [])

  /* Canonical transition demo. Schedules everything at the next
     4-bar boundary so the engine's bar-locked scheduling can be
     verified by ear. Add hats + snare on top of whatever's running
     and punctuate with a downlifter. */
  const runThresholdToQ1Transition = useCallback(() => {
    const eng = engineRef.current
    if (!eng) return
    eng.startLoop('hats')
    eng.startLoop('snare')
    eng.fireOneShot('downlifter')
  }, [])

  const samples = useMemo(() => ALL_SAMPLES, [])

  return (
    <main className="min-h-dvh bg-bg px-6 py-10 md:px-10">
      <header className="mx-auto max-w-[1100px]">
        <div className="font-sans text-tag uppercase text-section-tag">
          Sandbox · audio engine
        </div>
        <h1 className="mt-2 font-serif text-[clamp(32px,4vw,52px)] font-normal leading-[1.05]">
          Bar-locked <em className="italic text-lilac">transitions</em>.
        </h1>
        <p className="mt-3 max-w-prose font-sans text-body-sm text-ink-dim">
          Tone.Transport at 120 BPM. Every play / stop / replace snaps to the next 4-bar
          boundary so scene changes ride the musical grid. Looping samples use a 3-voice
          pool so delay tails from one iteration bleed into the next.
        </p>
      </header>

      {/* transport */}
      <section className="mx-auto mt-8 flex max-w-[1100px] flex-wrap items-center gap-4 rounded-card border border-line bg-bg-soft p-5">
        <button
          type="button"
          onClick={started ? handleStop : handleStart}
          disabled={!ready}
          className={`grid h-11 w-32 place-items-center rounded-pill font-sans text-[13px] font-medium transition ${
            started
              ? 'bg-rose text-bg'
              : 'bg-ink text-bg disabled:cursor-not-allowed disabled:opacity-30'
          }`}
        >
          {started ? '◼ Stop' : '▶ Start'}
        </button>

        <div className="font-mono text-[13px] text-ink-warm">
          120 BPM · 4/4
        </div>

        <div className="ml-auto flex items-baseline gap-4 font-mono text-[13px]">
          <span className="text-ink-faint">bar</span>
          <span className="w-10 text-right text-ink">{bar}</span>
          <span className="text-ink-faint">beat</span>
          <span className="w-6 text-right text-ink">{beat}</span>
          {ready ? null : <span className="text-ink-faint">loading…</span>}
        </div>
      </section>

      {/* transition */}
      <section className="mx-auto mt-6 max-w-[1100px] rounded-card border border-line bg-bg-soft/60 p-5">
        <div className="mb-3 font-sans text-tag uppercase text-section-tag">
          Canonical transition
        </div>
        <p className="mb-4 max-w-prose font-sans text-body-sm text-ink-dim">
          Start Plucks 1 below first. Then click this to fire the threshold→Q1 transition:
          Laser inserted on the next 4-bar boundary, Plucks 1 → Plucks 2 + Downlifter at the
          same downbeat.
        </p>
        <button
          type="button"
          onClick={runThresholdToQ1Transition}
          disabled={!started}
          className="rounded-pill bg-ink px-5 py-2 font-sans text-[13px] font-medium text-bg transition hover:-translate-y-0.5 hover:shadow-primary-hover disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:translate-y-0"
        >
          Run threshold → Q1 transition
        </button>
      </section>

      {/* samples */}
      <section className="mx-auto mt-6 max-w-[1100px] rounded-card border border-line bg-bg-soft/60 p-5">
        <div className="mb-4 font-sans text-tag uppercase text-section-tag">Samples</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {samples.map(s => {
            const isPlaying = loops.has(s.id)
            return (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-card-sm border border-line bg-bg/60 px-4 py-3"
              >
                <div>
                  <div className="font-serif text-[15px] text-ink">{s.label}</div>
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-ink-faint">
                    {s.loops ? 'loop' : 'one-shot'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {s.loops ? (
                    <button
                      type="button"
                      onClick={() => toggleLoop(s.id)}
                      disabled={!started}
                      className={`rounded-pill px-3 py-1 font-sans text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-30 ${
                        isPlaying
                          ? 'bg-rose text-bg'
                          : 'border border-line text-ink-warm hover:border-ink-warm hover:text-ink'
                      }`}
                    >
                      {isPlaying ? 'stop' : 'loop'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => fireOneShot(s.id)}
                        disabled={!started}
                        className="rounded-pill border border-line px-3 py-1 font-sans text-[11px] text-ink-warm transition hover:border-ink-warm hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        fire
                      </button>
                      <button
                        type="button"
                        onClick={() => fireFourBar(s.id)}
                        disabled={!started}
                        className="rounded-pill border border-line px-3 py-1 font-sans text-[11px] text-ink-warm transition hover:border-ink-warm hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                        title="Play for 4 bars then auto-stop"
                      >
                        4-bar
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* event log */}
      <section className="mx-auto mt-6 max-w-[1100px] rounded-card border border-line bg-bg-soft/40 p-5">
        <div className="mb-3 font-sans text-tag uppercase text-section-tag">Event log</div>
        {eventLog.length === 0 ? (
          <div className="font-mono text-[12px] text-ink-faint">no events yet</div>
        ) : (
          <ol className="space-y-1 font-mono text-[12px] text-ink-warm">
            {eventLog.map((line, i) => (
              <li key={i} className="text-ink-dim">
                {line}
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  )
}

function formatEvent(e: EngineEvent): string | null {
  switch (e.type) {
    case 'started':
      return '▶ transport started'
    case 'stopped':
      return '◼ transport stopped'
    case 'sample-loaded':
      return `· loaded ${e.sampleId}`
    case 'scheduled':
      return `→ queued: ${describeAction(e.event.action)} @ ${e.event.at}`
    case 'fired':
      return `★ fired: ${describeAction(e.event.action)}`
    default:
      return null
  }
}

function describeAction(a: import('@/lib/audio/engine').AudioAction): string {
  switch (a.kind) {
    case 'start-loop': return `start ${a.sampleId}`
    case 'stop-loop': return `stop ${a.sampleId}`
    case 'replace-loop': return `${a.from} → ${a.to}`
    case 'one-shot': return `oneshot ${a.sampleId}`
    case 'one-shot-for': return `${a.sampleId} for ${a.bars}m`
    case 'stop-one-shot': return `auto-stop ${a.sampleId} (after ${a.bars}m)`
  }
}

'use client'

import * as Tone from 'tone'
import { sampleUrl, type SampleDef, type SampleId } from './sample-catalog'

/* Transport-driven sample engine.

   Bar-locked scheduling
     Every play / stop / replace snaps to the next 4-bar boundary via
     Tone.Transport.nextSubdivision('4m'). The author of a journey
     doesn't think about beats — they think about which sample plays at
     which scene change, and the engine lines those up with the grid.

   Pool of voices per looping sample
     Each looping sample owns a small pool of Tone.Player instances and
     alternates between them on retrigger, so the previous voice's
     delay tail (which may extend past the 4-bar boundary) keeps
     ringing while the next iteration starts on top.

   Structured events
     Every schedule produces a PendingEvent (with unique id, structured
     AudioAction, target Transport time, target wall-clock seconds).
     The engine emits `scheduled` immediately and `fired` when the
     scheduleOnce callback runs. UIs can match these pairs to render
     queue + log + active-loop state. */

/* One player per sample. For looping samples, Tone.Player.loop=true
   handles the retrigger internally (loops at loopEnd='4m'), so we
   never need to manually schedule retriggers.
   `scheduled` is a guard so a second startLoop call before the first
   has fired becomes a no-op (prevents double player.start() races). */
type SampleVoices = {
  def: SampleDef
  player: Tone.Player
  scheduled: boolean
}

export type AudioAction =
  | { kind: 'start-loop'; sampleId: SampleId }
  | { kind: 'stop-loop'; sampleId: SampleId }
  | { kind: 'replace-loop'; from: SampleId; to: SampleId }
  | { kind: 'one-shot'; sampleId: SampleId }
  | { kind: 'one-shot-for'; sampleId: SampleId; bars: number }
  | { kind: 'stop-one-shot'; sampleId: SampleId; bars: number }

export type PendingEvent = {
  id: string
  action: AudioAction
  /* Musical time string (e.g. "16:0:0") — for log display. */
  at: string
  /* Absolute Tone time in seconds — for countdown math. */
  atSec: number
  /* When the event was scheduled, for "queued X ago" display. */
  scheduledAt: number
}

export type EngineEvent =
  | { type: 'started' }
  | { type: 'stopped' }
  | { type: 'sample-loaded'; sampleId: SampleId }
  | { type: 'scheduled'; event: PendingEvent }
  | { type: 'fired'; event: PendingEvent }

export type AudioEngine = ReturnType<typeof createAudioEngine>

const BAR_UNIT = '4m'

export function createAudioEngine(opts?: {
  bpm?: number
  onEvent?: (e: EngineEvent) => void
}) {
  const onEvent = opts?.onEvent ?? (() => {})
  Tone.Transport.bpm.value = opts?.bpm ?? 120
  Tone.Transport.timeSignature = 4

  const voices = new Map<SampleId, SampleVoices>()
  const pending = new Map<string, PendingEvent>()
  /* Each spawnOneShot creates a disposable Player and a setTimeout that
     disposes it after the sample is audibly done. We track both so
     stop() can cancel pending disposals and dispose live players
     immediately — otherwise an HMR or navigate-during-play leaks a
     Player whose timer fires after the engine is gone. */
  type OneShotHandle = { player: Tone.Player; timer: ReturnType<typeof setTimeout> }
  const oneShots = new Set<OneShotHandle>()
  let started = false
  let idCounter = 0
  const uid = () => `evt_${++idCounter}`

  /* The grid epoch is the Transport time of bar-1-beat-1 on OUR grid.
     Everything (every loop start, every retrigger, every one-shot) is
     scheduled as epoch + N × 4m. That guarantees one global timeline
     no event can drift off — fixes the laser-off-beat / loop-out-of-sync
     bug where one-shots were on the global Tone grid (0,8,16…) while
     loops were on an offset grid (e.g. 0.02,8.02,16.02…).

     null means "no grid established yet" — first scheduling call sets
     it to "now + small lookahead" so the first audio fires ~immediately
     while still anchoring the grid to a clean reference time. */
  let gridEpochSec: number | null = null
  const LOOKAHEAD_SEC = 0.15 /* extra cushion for Tone's lookahead + React scheduling jitter */

  /* ---- transport ---- */

  async function start(): Promise<void> {
    if (started) return
    await Tone.start()
    Tone.Transport.start()
    started = true
    onEvent({ type: 'started' })
  }

  function stop(): void {
    if (!started) return
    Tone.Transport.stop()
    Tone.Transport.cancel()
    voices.forEach(v => {
      try {
        v.player.stop()
      } catch {
        /* swallow */
      }
      v.scheduled = false
    })
    /* Tear down any in-flight one-shot players + their disposal timers. */
    oneShots.forEach(({ player, timer }) => {
      clearTimeout(timer)
      try {
        player.stop()
        player.dispose()
      } catch {
        /* swallow */
      }
    })
    oneShots.clear()
    pending.clear()
    gridEpochSec = null /* next start will anchor a fresh grid */
    started = false
    onEvent({ type: 'stopped' })
  }

  function setBpm(bpm: number): void {
    Tone.Transport.bpm.rampTo(bpm, 0.1)
  }

  /* Mute the master output without stopping the transport. Loops keep
     ticking; users just don't hear them. Unmute and audio resumes
     wherever the timeline now is — no need to re-fire cues. */
  function setMuted(muted: boolean): void {
    Tone.Destination.mute = muted
  }
  function isMuted(): boolean {
    return Tone.Destination.mute
  }

  /* ---- BPM / beat helpers ----
     Internally the engine speaks Tone's seconds, but for cue authors,
     UI consumers, and visual-sync math the right abstraction is beats
     against the current BPM — like DJ → light-rig sync. */

  function getBpm(): number {
    return Tone.Transport.bpm.value
  }
  function getBeatsPerBar(): number {
    return Number(Tone.Transport.timeSignature)
  }
  function beatsToMs(beats: number): number {
    return (60_000 / getBpm()) * beats
  }
  function barsToMs(bars: number): number {
    return beatsToMs(bars * getBeatsPerBar())
  }
  function msUntilNextBoundary(): number {
    return timeUntilNextBar() * 1000
  }
  function beatsUntilNextBoundary(): number {
    return timeUntilNextBar() * (getBpm() / 60)
  }

  /* ---- loading ---- */

  let loaded = false
  /* Half-bar crossfade at 120 BPM. When we retrigger the next voice
     in a pool, the previous voice fades out over this duration while
     the new voice rides in at full volume. */
  const VOICE_FADE_SEC = 0.5

  async function preload(defs: SampleDef[]): Promise<void> {
    defs.forEach(d => {
      if (voices.has(d.id)) return
      const url = sampleUrl(d.file)
      /* For looping samples: native Tone.Player loop with loopEnd at
         4 measures. Tone retriggers internally at sample-accurate
         timing — no manual scheduleRepeat needed.
         For one-shots: no loop config, plays to natural end. */
      const player = new Tone.Player({
        url,
        fadeIn: 0,
        fadeOut: VOICE_FADE_SEC,
        loop: d.loops,
        loopStart: 0,
        /* loopEnd as explicit seconds to avoid any string-parsing
           quirks. 4 measures at the current BPM. */
        loopEnd: d.loops ? Tone.Time(BAR_UNIT).toSeconds() : undefined,
      }).toDestination()
      voices.set(d.id, { def: d, player, scheduled: false })
    })
    await Tone.loaded()
    loaded = true
    defs.forEach(d => onEvent({ type: 'sample-loaded', sampleId: d.id }))
  }
  function isLoaded(): boolean {
    return loaded
  }
  function loadedSampleCount(): number {
    let n = 0
    voices.forEach(v => {
      if (v.player.loaded) n++
    })
    return n
  }
  function totalSampleCount(): number {
    return voices.size
  }

  /* AudioContext / Tone context state — for the diagnostics UI. */
  function getContextState(): string {
    try {
      return Tone.getContext().state
    } catch {
      return 'unknown'
    }
  }

  /* ---- helpers ---- */

  function timeToSec(t: Tone.Unit.Time): number {
    return Tone.Time(t).toSeconds()
  }

  function timeToBBS(t: Tone.Unit.Time): string {
    return Tone.Time(t).toBarsBeatsSixteenths()
  }

  /* Returns (and lazily initializes) the grid epoch. First call from
     silence locks the grid to "now + lookahead" so the first audio
     event fires almost immediately AND establishes the reference line
     every subsequent event aligns to. */
  function ensureGridEpoch(): number {
    if (gridEpochSec === null) {
      gridEpochSec = Tone.Transport.seconds + LOOKAHEAD_SEC
    }
    return gridEpochSec
  }

  /* Next 4-bar grid boundary in absolute Transport seconds, anchored
     to our epoch. If Transport hasn't reached the epoch yet (very
     first scheduling), returns the epoch itself. */
  function nextBarTime(): number {
    const epoch = ensureGridEpoch()
    const now = Tone.Transport.seconds
    const barInterval = timeToSec(BAR_UNIT)
    if (now < epoch) return epoch
    const elapsed = (now - epoch) % barInterval
    return now + (barInterval - elapsed)
  }

  function schedule(action: AudioAction, when: Tone.Unit.Time, run: (time: number) => void): PendingEvent {
    const event: PendingEvent = {
      id: uid(),
      action,
      at: timeToBBS(when),
      atSec: timeToSec(when),
      scheduledAt: Date.now(),
    }
    pending.set(event.id, event)
    Tone.Transport.scheduleOnce(time => {
      pending.delete(event.id)
      run(time)
      onEvent({ type: 'fired', event })
    }, when)
    onEvent({ type: 'scheduled', event })
    return event
  }

  /* ---- looping playback ---- */

  /* Convert a bar offset into seconds at current BPM. */
  function barsToSec(bars: number): number {
    return bars * timeToSec('1m')
  }

  /* "Schedule N bars from the next grid line." All public scheduling
     methods route through this so every event lives on the same grid. */
  function actionTimeAt(barsOffset: number): number {
    return nextBarTime() + barsToSec(barsOffset)
  }

  /* Seconds remaining until the next 4-bar boundary. The UI uses this
     to elongate visual fades so they end together with audio events. */
  function timeUntilNextBar(): number {
    if (!started) return 0
    return Math.max(0, timeToSec(nextBarTime()) - Tone.Transport.seconds)
  }

  function startLoop(id: SampleId, barsOffset = 0): void {
    const v = voices.get(id)
    if (!v) return console.warn(`[audio] startLoop: unknown sample ${id}`)
    if (!v.def.loops) return console.warn(`[audio] startLoop: ${id} is not a looping sample`)
    if (v.player.state === 'started' || v.scheduled) return /* already looping or queued */

    v.scheduled = true
    const startSec = actionTimeAt(barsOffset)
    schedule({ kind: 'start-loop', sampleId: id }, startSec, time => {
      if (v.player.loaded) v.player.start(time)
      v.scheduled = false
    })
  }

  function stopLoop(id: SampleId, barsOffset = 0): void {
    const v = voices.get(id)
    if (!v) return
    const when = actionTimeAt(barsOffset)
    schedule({ kind: 'stop-loop', sampleId: id }, when, time => {
      try {
        v.player.stop(time)
      } catch {
        /* ignore */
      }
      v.scheduled = false
    })
  }

  /* ---- one-shots ---- */

  /* Each one-shot fire spawns a FRESH Tone.Player sharing the loaded
     buffer of the persistent player. After multiple start/stop cycles
     on a single Player instance, Tone's internal source management
     gets confused — symptom: laser fires correctly the first two
     transitions then goes silent. Spawning fresh sidesteps the issue
     entirely; the buffer itself is shared so there's no re-load cost,
     just a small Player allocation per fire (disposed shortly after). */
  function spawnOneShot(v: SampleVoices, time: number, stopAfterSec?: number): void {
    const buffer = v.player.buffer
    if (!buffer.loaded) return
    const fresh = new Tone.Player({
      url: buffer,
      fadeIn: 0,
      fadeOut: VOICE_FADE_SEC,
    }).toDestination()
    fresh.start(time)
    if (stopAfterSec !== undefined) fresh.stop(time + stopAfterSec)
    /* GC the disposable player after it's audibly done. Tracked in
       oneShots so engine.stop() can pre-empt the disposal on teardown. */
    const cleanupSec =
      (stopAfterSec ?? buffer.duration) + VOICE_FADE_SEC + 0.5
    const handle: OneShotHandle = {
      player: fresh,
      timer: setTimeout(() => {
        oneShots.delete(handle)
        try {
          fresh.dispose()
        } catch {
          /* swallow */
        }
      }, cleanupSec * 1000),
    }
    oneShots.add(handle)
  }

  function fireOneShot(id: SampleId, barsOffset = 0): void {
    const v = voices.get(id)
    if (!v) return
    const startSec = actionTimeAt(barsOffset)
    schedule({ kind: 'one-shot', sampleId: id }, startSec, time => {
      spawnOneShot(v, time)
    })
  }

  function fireOneShotFor(id: SampleId, bars: number, barsOffset = 0): void {
    const v = voices.get(id)
    if (!v) return
    const startSec = actionTimeAt(barsOffset)
    const stopAfterSec = bars * timeToSec('1m')
    schedule({ kind: 'one-shot-for', sampleId: id, bars }, startSec, time => {
      spawnOneShot(v, time, stopAfterSec)
    })
  }

  /* ---- replace (atomic stop-A + start-B at the same bar) ---- */

  function replaceLoop(oldId: SampleId, newId: SampleId, barsOffset = 0): void {
    const oldV = voices.get(oldId)
    const newV = voices.get(newId)
    if (!oldV || !newV) return
    if (newV.player.state === 'started' || newV.scheduled) return /* already running */

    newV.scheduled = true
    const when = actionTimeAt(barsOffset)
    schedule({ kind: 'replace-loop', from: oldId, to: newId }, when, time => {
      /* old fades out over Player.fadeOut starting at `time`;
         new starts at `time` at full volume. Half-bar crossfade. */
      try {
        oldV.player.stop(time)
      } catch {
        /* ignore */
      }
      oldV.scheduled = false
      if (newV.player.loaded) newV.player.start(time)
      newV.scheduled = false
    })
  }

  /* ---- introspection ---- */

  function isLooping(id: SampleId): boolean {
    const v = voices.get(id)
    return !!v && v.def.loops && v.player.state === 'started'
  }

  function activeLoops(): SampleId[] {
    const out: SampleId[] = []
    voices.forEach((v, id) => {
      if (v.def.loops && v.player.state === 'started') out.push(id)
    })
    return out
  }

  function getPendingEvents(): PendingEvent[] {
    return Array.from(pending.values()).sort((a, b) => a.atSec - b.atSec)
  }

  function getTransportSeconds(): number {
    return Tone.Transport.seconds
  }

  function getTransportPosition(): { bar: number; beat: number; sixteenth: number } {
    const parts = Tone.Transport.position.toString().split(':')
    return {
      bar: Number(parts[0] ?? 0),
      beat: Number(parts[1] ?? 0),
      sixteenth: Number(parts[2] ?? 0),
    }
  }

  return {
    start,
    stop,
    setBpm,
    setMuted,
    isMuted,
    preload,
    startLoop,
    stopLoop,
    fireOneShot,
    fireOneShotFor,
    replaceLoop,
    isLooping,
    activeLoops,
    isLoaded,
    loadedSampleCount,
    totalSampleCount,
    getContextState,
    getGridEpoch: () => gridEpochSec,
    getNextBarSec: () => (gridEpochSec === null ? null : nextBarTime()),
    /* timing in beats / bars / seconds */
    getBpm,
    getBeatsPerBar,
    beatsToMs,
    barsToMs,
    timeUntilNextBar /* seconds */,
    msUntilNextBoundary,
    beatsUntilNextBoundary,
    getPendingEvents,
    getTransportSeconds,
    getTransportPosition,
    get isStarted() {
      return started
    },
  }
}

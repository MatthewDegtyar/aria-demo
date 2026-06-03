/* Visual choreographer — a tiny scheduler for UI state changes timed
   against an external clock (typically the audio engine's bar grid).

   You hand it a list of beats:
     [{ atMs: 0,    do: () => setTextOpacity(0) },
      { atMs: 1800, do: () => setTextOpacity(1) },
      { atMs: 2300, do: () => setButtonOpacity(1) }]
   and `cue()` fires each one at the right wall-clock moment via
   setTimeout.

   `cancel()` clears the in-flight queue. Always called before re-cueing
   so rapid interactions don't pile up stale timers. */

export type ChoreoBeat = {
  /** Wall-clock ms from "now" when this beat fires. */
  atMs: number
  /** What to do at that moment. */
  do: () => void
  /** Optional label (useful for logging / debugging). */
  label?: string
}

export class Choreographer {
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private onBeatFired: ((beat: ChoreoBeat) => void) | null = null

  /** Optional observer — called every time a beat fires. */
  setOnBeatFired(cb: ((beat: ChoreoBeat) => void) | null): void {
    this.onBeatFired = cb
  }

  /** Replace any in-flight choreography with this new sequence. */
  cue(beats: ChoreoBeat[]): void {
    this.cancel()
    beats.forEach(beat => {
      const fireMs = Math.max(0, beat.atMs)
      const timer = setTimeout(() => {
        this.timers.delete(timer)
        beat.do()
        this.onBeatFired?.(beat)
      }, fireMs)
      this.timers.add(timer)
    })
  }

  /** Cancel everything queued. */
  cancel(): void {
    this.timers.forEach(t => clearTimeout(t))
    this.timers.clear()
  }
}

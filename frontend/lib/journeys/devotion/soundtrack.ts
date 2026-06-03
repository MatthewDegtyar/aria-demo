import type { Cue } from '@/lib/audio/soundtrack'

/* Devotion v0 soundtrack. Index = phaseIndex in the journey's phases[].

   Arc:
     threshold  → silence
     actI_q1    → synth lead enters (the constant thread of the journey)
     actI_q2    → hats + snare layer in
     actI_q3    → kick + bass complete the kit
     turn       → strip back to synth lead, add pads (the "held" moment)
     actII_q1   → re-introduce hats + snare
     actII_q2   → bring back bass + kick
     comedown   → strip drums/bass; only synth lead + pads remain

   A downlifter one-shot punctuates every meaningful change after the
   first phase to mark the bar boundary. */
export const DEVOTION_CUES: Cue[] = [
  /* 0 — threshold. Silence. */
  () => {},

  /* 1 — actI_q1. The synth lead carries the whole journey. */
  eng => {
    eng.startLoop('synth-lead')
  },

  /* 2 — actI_q2. Hats + snare layer in. */
  eng => {
    eng.startLoop('hats')
    eng.startLoop('snare')
    eng.fireOneShot('downlifter')
  },

  /* 3 — actI_q3. Kick + bass complete the kit. */
  eng => {
    eng.startLoop('kick')
    eng.startLoop('bass')
    eng.fireOneShot('downlifter')
  },

  /* 4 — turn. Strip the kit back, leave synth lead, add pads — the
     "held" moment between the two acts. */
  eng => {
    eng.stopLoop('hats')
    eng.stopLoop('snare')
    eng.stopLoop('kick')
    eng.stopLoop('bass')
    eng.startLoop('pads')
    eng.fireOneShot('downlifter')
  },

  /* 5 — actII_q1. Hats + snare return on top of pads + synth lead. */
  eng => {
    eng.startLoop('hats')
    eng.startLoop('snare')
    eng.fireOneShot('downlifter')
  },

  /* 6 — actII_q2. Bass + kick return — full kit again, over pads. */
  eng => {
    eng.startLoop('bass')
    eng.startLoop('kick')
    eng.fireOneShot('downlifter')
  },

  /* 7 — comedown. Strip drums + bass; pads + synth lead carry out. */
  eng => {
    eng.stopLoop('hats')
    eng.stopLoop('snare')
    eng.stopLoop('kick')
    eng.stopLoop('bass')
    eng.fireOneShot('downlifter')
  },
]

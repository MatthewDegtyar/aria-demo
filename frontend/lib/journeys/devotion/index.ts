import devotionData from '@/data/journeys/devotion.json'
import { ALL_SAMPLES } from '@/lib/audio/sample-catalog'
import type { Journey } from '..'
import type { JourneyConfig } from '../types'
import { DEVOTION_CUES } from './soundtrack'
import { DEVOTION_TRANSITIONS } from './transitions'

/* Devotion v0 — assembles content + soundtrack + per-boundary
   transitions + sample list into a single config the engine can
   consume. Add a new journey by mirroring this folder structure. */
export const devotion: JourneyConfig = {
  data: devotionData as Journey,
  cues: DEVOTION_CUES,
  transitions: DEVOTION_TRANSITIONS,
  samples: ALL_SAMPLES,
}

/* Inventory of the assets in /_temp/. The id is what the engine + UI
   reference; the file is the literal name (spaces and all — the API
   route URL-encodes for us). loops=true means the sample is meant to
   retrigger every 4 bars; loops=false means it's a one-shot. */

export type SampleId =
  | 'synth-lead'
  | 'pads'
  | 'bass'
  | 'kick'
  | 'hats'
  | 'snare'
  | 'downlifter'

export type SampleDef = {
  id: SampleId
  file: string
  loops: boolean
  /* Human-readable label for the sandbox UI. */
  label: string
}

export const SAMPLES: Record<SampleId, SampleDef> = {
  'synth-lead': { id: 'synth-lead', file: 'Synth Lead.wav', loops: true, label: 'Synth Lead' },
  pads: { id: 'pads', file: 'Pads.wav', loops: true, label: 'Pads' },
  bass: { id: 'bass', file: 'Bass.wav', loops: true, label: 'Bass' },
  kick: { id: 'kick', file: 'Kick.wav', loops: true, label: 'Kick' },
  hats: { id: 'hats', file: 'Hats.wav', loops: true, label: 'Hats' },
  snare: { id: 'snare', file: 'Snare.wav', loops: true, label: 'Snare' },
  downlifter: { id: 'downlifter', file: 'Downlifter.wav', loops: false, label: 'Downlifter (oneshot)' },
}

export const ALL_SAMPLES: SampleDef[] = Object.values(SAMPLES)

export function sampleUrl(file: string): string {
  return `/api/audio/${encodeURIComponent(file)}`
}

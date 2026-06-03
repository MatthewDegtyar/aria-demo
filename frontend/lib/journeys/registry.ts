import { devotion } from './devotion'
import type { JourneyConfig } from './types'

/* Single source of truth for the journeys the engine knows about.
   Add a new journey by importing it here. */
const JOURNEYS: Record<string, JourneyConfig> = {
  devotion,
}

export const ALL_JOURNEYS: JourneyConfig[] = Object.values(JOURNEYS).sort(
  (a, b) => a.data.number.localeCompare(b.data.number),
)

export function getJourneyConfig(slug: string): JourneyConfig | undefined {
  return JOURNEYS[slug]
}

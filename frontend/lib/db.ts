/* Mock DB layer. v0 reads from the in-process journey registry; later
   this is where a real DB call would go. The function signatures
   stay the same — every page + route handler imports through here. */

import { cache } from 'react'
import type { Journey } from './journeys'
import { ALL_JOURNEYS, getJourneyConfig } from './journeys/registry'
import type { JourneyConfig } from './journeys/types'

/* React `cache` dedupes calls within a single request even though
   the underlying lookup is synchronous now. */
export const getAllJourneys = cache(async (): Promise<Journey[]> => {
  return ALL_JOURNEYS.map(c => c.data)
})

export const getJourney = cache(
  async (slug: string): Promise<Journey | undefined> => {
    return getJourneyConfig(slug)?.data
  },
)

export const getJourneyConfigBySlug = cache(
  async (slug: string): Promise<JourneyConfig | undefined> => {
    return getJourneyConfig(slug)
  },
)

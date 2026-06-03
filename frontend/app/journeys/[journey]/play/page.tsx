import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ExperienceShell } from '@/components/experience/ExperienceShell'
import { getAllJourneys, getJourney } from '@/lib/db'

export async function generateStaticParams() {
  const journeys = await getAllJourneys()
  return journeys.filter(j => j.phases.length > 0).map(j => ({ journey: j.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ journey: string }>
}): Promise<Metadata> {
  const { journey } = await params
  const j = await getJourney(journey)
  if (!j) return { title: 'Aria — Journey not found' }
  return { title: `Aria — ${j.title}`, description: j.description }
}

export default async function JourneyPlayPage({
  params,
}: {
  params: Promise<{ journey: string }>
}) {
  const { journey } = await params
  const j = await getJourney(journey)
  if (!j) notFound()
  /* If the journey isn't authored yet, bounce back to the intermediate
     page rather than rendering an empty engine. */
  if (j.phases.length === 0) redirect(`/journeys/${j.slug}`)

  /* Back link goes one level up — to the intermediate breakdown — so the
     user can review the arc or step further out to the carousel. The
     shell looks the JourneyConfig (with cues, transitions, samples) up
     itself from the registry to keep function-valued cues out of the
     server→client serialization boundary. */
  return <ExperienceShell slug={j.slug} backHref={`/journeys/${j.slug}`} />
}

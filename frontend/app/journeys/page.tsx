import type { Metadata } from 'next'
import Link from 'next/link'
import { Brand } from '@/components/Brand'
import { JourneyCarousel } from '@/components/JourneyCarousel'
import { JourneysGradient } from '@/components/JourneysGradient'
import { getAllJourneys } from '@/lib/db'

export const metadata: Metadata = {
  title: 'Aria — Journeys',
  description:
    "Choose this evening's journey. Each is a sitting for two — about forty-five quiet minutes, an arc of four questions, one shared reveal.",
}

export default async function JourneysPage() {
  const journeys = await getAllJourneys()
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden">
      <JourneysGradient />

      <header className="relative z-20 flex shrink-0 items-center justify-between px-[22px] py-4 md:px-10 md:py-5">
        <Link href="/" aria-label="Aria home">
          <Brand />
        </Link>
        <Link
          href="/"
          className="font-sans text-ui text-ink-dim transition-colors hover:text-ink"
        >
          ← Home
        </Link>
      </header>

      <section className="relative z-10 mx-auto w-full max-w-column shrink-0 px-[22px] pt-2 md:px-10 md:pt-4">
        <div className="font-sans text-tag uppercase text-section-tag">
          This month&apos;s roster
        </div>
        <div className="mt-2 flex items-end justify-between gap-8">
          <h1 className="max-w-prose font-serif text-[clamp(28px,3.6vw,44px)] font-normal leading-[1.1]">
            Choose this evening&apos;s <em className="italic text-lilac">journey</em>.
          </h1>
          <p className="hidden max-w-[360px] pb-2 font-sans text-body-sm text-ink-dim lg:block">
            Each is about forty-five quiet minutes — four questions, one shared reveal.
          </p>
        </div>
      </section>

      <section className="relative z-10 flex min-h-0 flex-1 flex-col pb-5 pt-5 md:pb-6 md:pt-6">
        <JourneyCarousel journeys={journeys} />
      </section>
    </main>
  )
}

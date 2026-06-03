import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/Button'
import { getAllJourneys, getJourney } from '@/lib/db'
import type { Accent, EpisodePhase, QuestionPhase } from '@/lib/journeys'

const accentText: Record<Accent, string> = {
  rose: 'text-rose',
  lilac: 'text-lilac',
  sky: 'text-sky',
  amber: 'text-amber',
}

const accentBloom: Record<Accent, string> = {
  rose: 'bg-rose',
  lilac: 'bg-lilac',
  sky: 'bg-sky',
  amber: 'bg-amber',
}

export async function generateStaticParams() {
  const journeys = await getAllJourneys()
  return journeys.map(j => ({ journey: j.slug }))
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

/* Group phases into the canonical episode shape so we can render a
   meaningful "what's inside" outline regardless of how the JSON was
   authored (e.g., when a journey skips the turn). */
function summarisePhases(phases: EpisodePhase[]) {
  const threshold = phases.find(p => p.kind === 'threshold')
  const turn = phases.find(p => p.kind === 'turn')
  const comedown = phases.find(p => p.kind === 'comedown')
  const turnIdx = phases.findIndex(p => p.kind === 'turn')
  const questions = phases.filter((p): p is QuestionPhase => p.kind === 'question')
  const actI = questions.filter(q =>
    q.movement === 'open-up' || (turnIdx >= 0 && phases.indexOf(q) < turnIdx),
  )
  const actII = questions.filter(q =>
    q.movement === 'reflection' || (turnIdx >= 0 && phases.indexOf(q) > turnIdx),
  )
  return { threshold, turn, comedown, actI, actII }
}

export default async function JourneyIntermediatePage({
  params,
}: {
  params: Promise<{ journey: string }>
}) {
  const { journey } = await params
  const j = await getJourney(journey)
  if (!j) notFound()
  const summary = summarisePhases(j.phases)
  const hasEpisode = j.phases.length > 0
  const accent = accentText[j.accent]

  const rows: Array<{ label: string; meaning: string }> = []
  if (summary.threshold) rows.push({ label: 'Threshold', meaning: 'A deliberate arrival.' })
  if (summary.actI.length > 0) {
    rows.push({
      label: `Act I · ${summary.actI.length} question${summary.actI.length === 1 ? '' : 's'}`,
      meaning: 'Opening up. You speak only of yourself.',
    })
  }
  if (summary.turn) {
    rows.push({ label: 'The turn', meaning: 'A named, ceremonial permission. The episode shifts.' })
  }
  if (summary.actII.length > 0) {
    rows.push({
      label: `Act II · ${summary.actII.length} question${summary.actII.length === 1 ? '' : 's'}`,
      meaning: 'Reflection. You speak about each other.',
    })
  }
  if (summary.comedown) {
    rows.push({ label: 'Comedown', meaning: 'A soft landing. Re-entry, not an ending.' })
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-rose-deep">
      <div
        className={`pointer-events-none absolute -right-[15%] -top-[20%] h-[55%] w-[55%] rounded-full opacity-25 blur-3xl ${accentBloom[j.accent]}`}
        aria-hidden
      />
      <div
        className={`pointer-events-none absolute -bottom-[25%] -left-[10%] h-[45%] w-[45%] rounded-full opacity-15 blur-3xl ${accentBloom[j.accent]}`}
        aria-hidden
      />

      <header className="relative z-10 flex shrink-0 items-center justify-between px-[22px] py-4 md:px-10 md:py-5">
        <Link href="/" aria-label="Aria home">
          <Brand />
        </Link>
        <Link
          href="/journeys"
          className="font-sans text-ui text-ink-dim transition-colors hover:text-ink"
        >
          ← All journeys
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-column flex-1 flex-col px-[22px] py-8 md:px-10 md:py-12">
        <div className="font-sans text-tag uppercase text-section-tag">
          Journey {j.number} · {j.duration}
        </div>
        <h1 className="mt-6 font-serif text-[clamp(48px,6vw,84px)] font-normal leading-[1] tracking-[-0.015em]">
          <em className={`italic ${accent}`}>{j.title}</em>
        </h1>
        <p className="mt-6 max-w-prose font-serif text-[clamp(20px,2.4vw,28px)] font-normal leading-[1.3] text-ink-subtle">
          {j.subtitle}
        </p>
        <p className="mt-5 max-w-prose font-sans text-body-sm text-ink-dim">
          {j.description}
        </p>

        {hasEpisode ? (
          <div className="mt-12 max-w-prose">
            <div className="mb-4 font-sans text-tag uppercase text-section-tag">
              What&apos;s inside
            </div>
            <ol className="border-y border-line">
              {rows.map((r, i) => (
                <li
                  key={i}
                  className="grid grid-cols-[28px_1fr] items-baseline gap-5 border-b border-line py-4 last:border-b-0"
                >
                  <span className="font-mono text-[12px] text-ink-faint">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <div className={`font-serif text-[20px] font-normal ${accent}`}>
                      {r.label}
                    </div>
                    <div className="mt-1 font-sans text-body-sm text-ink-dim">{r.meaning}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="mt-12 max-w-prose rounded-card border border-line bg-bg-soft/60 p-7 md:p-9">
            <div className="font-sans text-tag uppercase text-section-tag">Coming soon</div>
            <p className="mt-3 font-serif text-[clamp(18px,2vw,22px)] font-normal leading-[1.4] text-ink-subtle">
              This journey is sketched but not yet authored as a full episode.
            </p>
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-3">
          {hasEpisode && (
            <Button variant="primary" href={`/journeys/${j.slug}/play`}>
              Begin journey →
            </Button>
          )}
          <Button variant="nav" href="/journeys">
            ← Back to journeys
          </Button>
        </div>
      </section>
    </main>
  )
}

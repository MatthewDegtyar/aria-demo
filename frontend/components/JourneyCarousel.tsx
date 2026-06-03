'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Accent, Journey } from '@/lib/journeys'
import { setMood } from '@/lib/journey-mood'
import { Button } from './Button'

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

export function JourneyCarousel({ journeys }: { journeys: Journey[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  /* find the card whose centre is closest to the visible centre of the
     track — more reliable than IntersectionObserver thresholds when
     adjacent cards overlap the visible area. */
  const recompute = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const centreX = track.scrollLeft + track.clientWidth / 2
    const cards = Array.from(track.querySelectorAll<HTMLElement>('[data-journey-card]'))
    let nearest = 0
    let nearestDist = Infinity
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centreX)
      if (d < nearestDist) {
        nearestDist = d
        nearest = i
      }
    })
    setActive(prev => (prev === nearest ? prev : nearest))
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(recompute)
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    recompute()
    return () => {
      cancelAnimationFrame(raf)
      track.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [recompute])

  useEffect(() => {
    const j = journeys[active]
    if (!j) return
    setMood(j.base, j.drift[0], j.drift[1])
  }, [active, journeys])

  const scrollToCard = useCallback((i: number) => {
    const track = trackRef.current
    if (!track) return
    const target = track.querySelector<HTMLElement>(`[data-index="${i}"]`)
    if (!target) return
    const left = target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2
    track.scrollTo({ left, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        scrollToCard(Math.min(journeys.length - 1, active + 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        scrollToCard(Math.max(0, active - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, scrollToCard, journeys.length])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={trackRef}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory items-stretch gap-4 overflow-x-auto scroll-smooth md:gap-6 [scroll-padding-inline:max(22px,calc((100vw-min(360px,82vw))/2))] [padding-inline:max(22px,calc((100vw-min(360px,82vw))/2))] md:[scroll-padding-inline:max(40px,calc((100vw-72vh*3/4)/2))] md:[padding-inline:max(40px,calc((100vw-72vh*3/4)/2))]"
      >
        {journeys.map((j, i) => (
          <JourneyCardView key={j.slug} journey={j} index={i} active={i === active} />
        ))}
      </div>

      <div className="mt-5 flex shrink-0 items-center justify-center gap-6 md:mt-6 md:gap-10">
        <CarouselArrow
          direction="left"
          disabled={active === 0}
          onClick={() => scrollToCard(Math.max(0, active - 1))}
        />
        <div className="flex items-center gap-2">
          {journeys.map((j, i) => (
            <button
              key={j.slug}
              type="button"
              aria-label={`Go to ${j.title}`}
              onClick={() => scrollToCard(i)}
              className={`h-1.5 rounded-full bg-ink-warm transition-all duration-300 ${
                active === i ? 'w-9 opacity-100' : 'w-1.5 opacity-40 hover:opacity-80'
              }`}
            />
          ))}
        </div>
        <CarouselArrow
          direction="right"
          disabled={active === journeys.length - 1}
          onClick={() => scrollToCard(Math.min(journeys.length - 1, active + 1))}
        />
      </div>
    </div>
  )
}

function CarouselArrow({
  direction,
  disabled,
  onClick,
}: {
  direction: 'left' | 'right'
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 'left' ? 'Previous journey' : 'Next journey'}
      className="grid h-11 w-11 place-items-center rounded-pill border border-line text-ink-dim transition hover:border-ink-warm hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-line disabled:hover:text-ink-dim"
    >
      {direction === 'left' ? '←' : '→'}
    </button>
  )
}

function JourneyCardView({
  journey,
  index,
  active,
}: {
  journey: Journey
  index: number
  active: boolean
}) {
  return (
    <article
      data-journey-card
      data-index={index}
      className={`relative aspect-[3/4] w-[min(360px,82vw)] flex-shrink-0 snap-center overflow-hidden rounded-[28px] bg-bg-soft transition-all duration-500 md:h-full md:w-auto ${
        active ? 'scale-100 opacity-100' : 'scale-[0.92] opacity-50'
      }`}
    >
      {/* big accent bloom, top-right */}
      <div
        className={`absolute -right-1/4 -top-1/4 h-[70%] w-[70%] rounded-full opacity-70 blur-3xl ${accentBloom[journey.accent]}`}
        aria-hidden
      />
      {/* secondary bloom, bottom-left */}
      <div
        className={`absolute -bottom-1/4 -left-1/4 h-[55%] w-[55%] rounded-full opacity-40 blur-3xl ${accentBloom[journey.accent]}`}
        aria-hidden
      />
      {/* dark veil bottom-up — protects bottom content legibility */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent"
        aria-hidden
      />
      {/* fine inset hairline (gives the card depth) */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[28px] [box-shadow:inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        aria-hidden
      />

      <div className="relative flex h-full flex-col justify-between p-7 md:p-10">
        <header className="flex items-center justify-between">
          <div className="font-sans text-tag uppercase text-section-tag">
            Journey {journey.number}
          </div>
          <div className="font-sans text-tag uppercase text-ink-warm">
            {journey.duration}
          </div>
        </header>

        <div className="my-auto">
          <h2 className="font-serif text-[clamp(44px,6.4vh,84px)] font-normal leading-[0.95] tracking-[-0.02em]">
            <em className={`italic ${accentText[journey.accent]}`}>{journey.title}</em>
          </h2>
          <p className="mt-4 max-w-[88%] font-serif text-[clamp(18px,2.2vh,26px)] font-normal leading-[1.25] text-ink-subtle">
            {journey.subtitle}
          </p>
        </div>

        <footer className="space-y-5">
          <p className="max-w-prose font-sans text-body-sm text-ink-dim">
            {journey.description}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
            <Button variant="primary" href={`/journeys/${journey.slug}/play`}>
              Begin journey →
            </Button>
            <Button variant="nav" href={`/journeys/${journey.slug}`}>
              See what&apos;s inside
            </Button>
          </div>
        </footer>
      </div>

      {/* clickable overlay only when inactive — clicking a peeked card scrolls it into focus */}
      {!active && (
        <Link
          href={`/journeys/${journey.slug}`}
          aria-label={`Begin ${journey.title}`}
          className="absolute inset-0"
        />
      )}
    </article>
  )
}

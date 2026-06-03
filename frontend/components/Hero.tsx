import { BackgroundGradient } from './BackgroundGradient'
import { HeartCanvas } from './HeartCanvas'
import { Button } from './Button'

/* Full-viewport opener. Animated bg gradient is clipped to this header
   via overflow-hidden — it must never bleed into the sections below. */
export function Hero() {
  return (
    <header className="relative flex h-screen min-h-[680px] flex-col items-center justify-center overflow-hidden text-center">
      <BackgroundGradient />
      <HeartCanvas />

      <div className="hero-blur-panel pointer-events-none relative z-[5] px-[70px] py-[54px]">
        <div className="mb-[26px] animate-rise-1 font-sans text-eyebrow uppercase text-ink-warm opacity-0">
          A journey for two
        </div>
        <h1 className="animate-rise-2 font-serif text-hero font-normal opacity-0">
          Know each other<br />
          like it&apos;s the <em className="italic text-rose">first time</em>.
        </h1>
        <p className="mx-auto mt-[26px] max-w-copy animate-rise-3 text-center text-body text-ink-subtle opacity-0">
          A guided evening in. No reservations, no spend, no leaving the couch — just the
          questions you never quite get around to asking.
        </p>
        <div className="pointer-events-auto mt-[38px] flex animate-rise-4 justify-center gap-[14px] opacity-0">
          <Button variant="primary" href="/journeys">
            Begin this month&apos;s journey
          </Button>
          <Button variant="ghost" href="#demo">
            See how it works
          </Button>
        </div>
      </div>

      <div className="scroll-hint-line absolute bottom-[34px] left-1/2 z-[5] -translate-x-1/2 animate-fadein-late text-ui-tight uppercase text-scroll-hint opacity-0">
        Scroll
      </div>
    </header>
  )
}

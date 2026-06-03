import { Nav } from '@/components/Nav'
import { Hero } from '@/components/Hero'
import { Section } from '@/components/Section'
import { SectionTag } from '@/components/SectionTag'
import { QuestionCard } from '@/components/QuestionCard'
import { RevealPanel } from '@/components/RevealPanel'
import { DepthTiers } from '@/components/DepthTiers'
import { ClosingCTA } from '@/components/ClosingCTA'
import { Footer } from '@/components/Footer'

export default function HomePage() {
  return (
    <>
      <Nav />
      <Hero />

      <Section id="how">
        <SectionTag>The idea</SectionTag>
        <h2 className="max-w-prose font-serif text-section font-normal">
          Most couples stop being <em className="italic text-lilac">curious</em> long before
          they stop being in love. Aria is a standing invitation to stay curious — one
          journey, every month.
        </h2>
      </Section>

      <Section id="demo" tone="soft" bordered>
        <SectionTag>How a sitting works</SectionTag>
        <h2 className="font-serif text-section font-normal">
          You each answer alone. Then you <em className="italic text-lilac">reveal together</em>.
        </h2>
        <div className="mt-14 grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-[60px]">
          <QuestionCard />
          <RevealPanel />
        </div>
      </Section>

      <Section id="tiers">
        <SectionTag>The depth gradient</SectionTag>
        <h2 className="max-w-prose font-serif text-section font-normal">
          Every journey climbs — gently — from <em className="italic text-lilac">easy</em> to
          the things that actually matter.
        </h2>
        <DepthTiers />
      </Section>

      <ClosingCTA />
      <Footer />
    </>
  )
}

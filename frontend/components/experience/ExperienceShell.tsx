'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { useExperienceEngine } from '@/lib/experience/use-engine'
import { ContentLayer } from './ContentLayer'
import { EnvironmentLayer } from './EnvironmentLayer'
import { MuteButton } from './MuteButton'

/* Production shell. Drives the engine through useExperienceEngine
   and renders the immersive layout with a mute toggle (top-left)
   and an escape link (top-right). Looks the journey up by slug so
   we don't try to pass function-valued cues across the server→
   client serialization boundary. */

export function ExperienceShell({
  slug,
  backHref,
}: {
  slug: string
  /* Where to send the user when they advance past the last phase, or
     click the escape link in the corner. */
  backHref: string
}) {
  const router = useRouter()
  const eng = useExperienceEngine(slug)

  const onAdvance = useCallback(() => {
    if (eng.exp.isLast) {
      router.push(backHref)
    } else {
      void eng.handleAdvance()
    }
  }, [eng, router, backHref])

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-bg">
      <EnvironmentLayer
        liveRef={eng.exp.liveRef}
        palette={eng.palette}
        pulseRef={eng.pulseRef}
        swirlRef={eng.swirlRef}
        shatterRef={eng.transitionRefs.shatter}
        trampolineRef={eng.transitionRefs.trampoline}
        ringRef={eng.transitionRefs.ring}
        multiplyRef={eng.transitionRefs.multiply}
        orbitRef={eng.transitionRefs.orbit}
      />

      {/* Mute (top-left) + escape link (top-right). Both inside the
          5% safe area so TV overscan can't clip them. */}
      <header className="relative z-20 flex shrink-0 items-center justify-between px-[5vw] py-[3vh]">
        <MuteButton on={eng.audioOn} onToggle={eng.toggleAudio} />
        <Link
          href={backHref}
          className="font-sans text-tv-link font-medium text-ink-subtle transition-colors hover:text-ink"
        >
          ← Leave
        </Link>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center px-[5vw] py-[2vh]">
        <ContentLayer
          phases={eng.phases}
          phaseIndex={eng.exp.phaseIndex}
          eyebrows={eng.eyebrows}
          onAdvance={onAdvance}
          textOpacity={eng.textOpacity}
          buttonOpacity={eng.buttonOpacity}
        />
      </div>
    </main>
  )
}

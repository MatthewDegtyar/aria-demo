'use client'

import type {
  ComedownPhase,
  EpisodePhase,
  QuestionPhase,
  ThresholdPhase,
  TurnPhase,
} from '@/lib/journeys'

/* Pure presentational layer. Renders the phase at `phaseIndex`, with
   opacity controlled EXTERNALLY via `textOpacity` and `buttonOpacity`.

   Typography is TV-first:
     · sizes in vw via the tv-* fontSize tokens
     · line length capped in ch so prose wraps at 30-40 chars
     · generous leading + bright contrast against the chrome bg

   The parent shell drives the transition choreography (typically via
   lib/visual/choreographer), so the same ContentLayer works whether
   the parent times fades against audio bars or fires them on a
   wall-clock interval. */

export type ContentLayerProps = {
  phases: EpisodePhase[]
  phaseIndex: number
  /* One per phase. Required — produced by the engine hook via
     lib/experience/eyebrow.eyebrowFor(). */
  eyebrows: string[]
  onAdvance: () => void
  /** 0 = invisible, 1 = visible. Defaults to 1 (no fade). */
  textOpacity?: number
  buttonOpacity?: number
  /** CSS transition duration for each (ms). */
  textFadeMs?: number
  buttonFadeMs?: number
}

export function ContentLayer({
  phases,
  phaseIndex,
  eyebrows,
  onAdvance,
  textOpacity = 1,
  buttonOpacity = 1,
  textFadeMs = 400,
  buttonFadeMs = 300,
}: ContentLayerProps) {
  const phase = phases[phaseIndex]
  if (!phase) return null
  const eyebrow = eyebrows[phaseIndex]

  const wrapperStyle: React.CSSProperties = {
    opacity: textOpacity,
    transition: `opacity ${textFadeMs}ms ease-out`,
    /* CSS custom props let the inner Button styling read its opacity
       without having to plumb the prop down through every screen. */
    ['--button-opacity' as string]: String(buttonOpacity),
    ['--button-fade' as string]: `${buttonFadeMs}ms`,
  }

  return (
    <div
      className="scene-blur-panel pointer-events-none relative z-10 mx-auto flex w-full max-w-[min(1100px,80vw)] flex-col items-stretch px-[clamp(28px,4vw,80px)] py-[clamp(36px,4vw,72px)]"
      style={wrapperStyle}
    >
      <PhaseScreen phase={phase} eyebrow={eyebrow} onAdvance={onAdvance} />
    </div>
  )
}

function PhaseScreen({
  phase,
  eyebrow,
  onAdvance,
}: {
  phase: EpisodePhase
  eyebrow: string
  onAdvance: () => void
}) {
  switch (phase.kind) {
    case 'threshold':
    case 'turn':
    case 'comedown':
      return <ProseScreen phase={phase} eyebrow={eyebrow} onAdvance={onAdvance} />
    case 'question':
      return <QuestionScreen phase={phase} eyebrow={eyebrow} onAdvance={onAdvance} />
  }
}

/* Buttons across all screens use the same CSS-var-driven opacity so
   the parent can control their reveal without prop drilling. */
const buttonStyle: React.CSSProperties = {
  opacity: 'var(--button-opacity)' as unknown as number,
  transition: 'opacity var(--button-fade) ease-out',
}

function ProseScreen({
  phase,
  eyebrow,
  onAdvance,
}: {
  phase: ThresholdPhase | TurnPhase | ComedownPhase
  eyebrow: string
  onAdvance: () => void
}) {
  return (
    <div className="pointer-events-auto text-center">
      <div className="mb-[clamp(20px,2vw,40px)] font-sans text-tv-eyebrow uppercase font-medium text-section-tag">
        {eyebrow}
      </div>
      <div className="flex flex-col gap-[clamp(14px,1.4vw,28px)]">
        {phase.body.map((p, i) => (
          <p
            key={i}
            className="font-serif text-tv-body font-normal text-ink"
          >
            {p}
          </p>
        ))}
      </div>
      <button
        type="button"
        onClick={onAdvance}
        className="mt-[clamp(28px,3vw,56px)] inline-flex items-center justify-center rounded-pill bg-ink px-[clamp(28px,2.4vw,48px)] py-[clamp(14px,1.4vw,24px)] font-sans text-tv-button font-medium text-bg transition duration-300 hover:-translate-y-0.5 hover:shadow-primary-hover"
        style={buttonStyle}
      >
        {phase.advanceLabel}
      </button>
    </div>
  )
}

function QuestionScreen({
  phase,
  eyebrow,
  onAdvance,
}: {
  phase: QuestionPhase
  eyebrow: string
  onAdvance: () => void
}) {
  return (
    <div className="pointer-events-auto">
      <div className="mb-[clamp(18px,1.8vw,36px)] text-center font-sans text-tv-eyebrow uppercase font-medium text-section-tag">
        {eyebrow}
      </div>
      <h2 className="text-center font-serif text-tv-prompt font-normal text-ink">
        {phase.question}
      </h2>
      <p className="mt-[clamp(16px,1.8vw,32px)] text-center font-sans text-tv-helper font-normal text-ink-subtle">
        {phase.helper}
      </p>
      {phase.whoStarts && (
        <p className="mt-[clamp(10px,1vw,20px)] text-center font-serif text-tv-helper italic font-normal text-ink-subtle/85">
          {phase.whoStarts}
        </p>
      )}

      {phase.listenerNudge && (
        <div className="mt-[clamp(28px,3vw,56px)] rounded-card border border-line bg-card-soft/60 p-[clamp(18px,2vw,36px)]">
          <div className="mb-[clamp(8px,0.8vw,16px)] font-sans text-tv-eyebrow uppercase font-medium text-lilac">
            For the listener
          </div>
          <p className="font-sans text-tv-nudge font-normal text-ink-subtle">
            {phase.listenerNudge}
          </p>
        </div>
      )}

      <div className="mt-[clamp(28px,3vw,56px)] flex justify-end">
        <button
          type="button"
          onClick={onAdvance}
          className="inline-flex items-center justify-center rounded-pill bg-ink px-[clamp(28px,2.4vw,48px)] py-[clamp(12px,1.2vw,22px)] font-sans text-tv-button font-medium text-bg transition duration-300 hover:-translate-y-0.5 hover:shadow-primary-hover"
          style={buttonStyle}
        >
          {phase.advanceLabel}
        </button>
      </div>
    </div>
  )
}

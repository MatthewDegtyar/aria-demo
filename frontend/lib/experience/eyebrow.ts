import type { EpisodePhase, Journey, QuestionPhase } from '../journeys'

/* The eyebrow label shown above each phase's content. Threshold says
   where you are; the turn and comedown announce themselves; questions
   carry act + position + tier label. Pure derivation — same input
   always produces the same string. */
export function eyebrowFor(phase: EpisodePhase, journey: Journey): string {
  switch (phase.kind) {
    case 'threshold':
      return journey.title
    case 'turn':
      return 'The turn'
    case 'comedown':
      return 'Comedown'
    case 'question': {
      const q = phase as QuestionPhase
      const actLabel = q.movement === 'reflection' ? 'Act II' : 'Act I'
      return [actLabel, q.position, q.tierLabel].filter(Boolean).join(' · ')
    }
  }
}

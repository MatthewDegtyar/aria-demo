import type { SampleDef } from '../audio/sample-catalog'
import type { Cue } from '../audio/soundtrack'
import type { Journey } from '../journeys'

/* The visual transition fired at each phase boundary. Each value
   maps 1:1 to a transition the engine knows how to play; the shell
   doesn't need to know the implementation details.
     · spin       — default angular-velocity kick on phase change
     · shatter    — sphere of small hearts (explode + collapse)
     · trampoline — slingshot side hearts with kinematic arc back
     · ring       — heart at top, clockwise rosary of small hearts
     · multiply   — copies march right and wrap through the screen
     · orbit      — two hearts orbit each other around the Z axis */
export type TransitionKind =
  | 'spin'
  | 'shatter'
  | 'trampoline'
  | 'ring'
  | 'multiply'
  | 'orbit'

/* Everything the engine needs to run one journey end-to-end.
     · data        — phases, palette, metadata (loaded from JSON)
     · cues        — soundtrack cue per phase index
     · transitions — visual transition per phase BOUNDARY
                     (length = phases.length − 1; transitions[i]
                     fires when going from phase i to i+1)
     · samples     — sample defs the audio engine preloads */
export type JourneyConfig = {
  data: Journey
  cues: Cue[]
  transitions: TransitionKind[]
  samples: SampleDef[]
}

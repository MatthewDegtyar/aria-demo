import type { TransitionKind } from '../types'

/* Per-boundary visual transitions for Devotion.
   Index i fires when going from phase i to phase i+1.
   Length = phases.length − 1.

   Phase indices:
     0 threshold
     1 actI_q1
     2 actI_q2
     3 actI_q3
     4 turn
     5 actII_q1
     6 actII_q2
     7 comedown */
export const DEVOTION_TRANSITIONS: TransitionKind[] = [
  'spin',    /* 0 → 1: threshold → actI_q1 */
  'spin',    /* 1 → 2: actI_q1 → actI_q2 */
  'spin',    /* 2 → 3: actI_q2 → actI_q3 */
  'spin',    /* 3 → 4: actI_q3 → turn */
  'spin',    /* 4 → 5: turn → actII_q1 */
  'spin',    /* 5 → 6: actII_q1 → actII_q2 */
  'shatter', /* 6 → 7: actII_q2 → comedown */
]

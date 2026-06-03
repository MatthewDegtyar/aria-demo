'use client'

import { useRef, type MutableRefObject } from 'react'
import type {
  MultiplyTransition,
  OrbitTransition,
  RingTransition,
  ShatterTransition,
  TrampolineTransition,
} from '@/components/experience/EnvironmentLayer'
import type { TransitionKind } from '@/lib/journeys/types'

/* Bundle of refs the EnvironmentLayer reads for each custom
   transition. The 'spin' transition has no ref — it's fired
   implicitly inside EnvironmentLayer when phaseIndex changes. */
export type TransitionRefs = {
  shatter: MutableRefObject<ShatterTransition | null>
  trampoline: MutableRefObject<TrampolineTransition | null>
  ring: MutableRefObject<RingTransition | null>
  multiply: MutableRefObject<MultiplyTransition | null>
  orbit: MutableRefObject<OrbitTransition | null>
}

/* Timing window every custom transition takes: when the click
   happened, when the audio downbeat lands (= where the new scene
   "arrives"), and when the ref should auto-clear after that. */
export type TransitionWindow = {
  startMs: number
  downbeatMs: number
  endMs: number
}

/* Create + own all the transition refs in one place. Use the
   returned object both as the source for fireTransition and as the
   props sink for EnvironmentLayer. */
export function useTransitionRefs(): TransitionRefs {
  return {
    shatter: useRef<ShatterTransition | null>(null),
    trampoline: useRef<TrampolineTransition | null>(null),
    ring: useRef<RingTransition | null>(null),
    multiply: useRef<MultiplyTransition | null>(null),
    orbit: useRef<OrbitTransition | null>(null),
  }
}

/* Set the appropriate ref based on the transition kind. 'spin' is
   the default behaviour and has no ref to set — the spin kick fires
   inside EnvironmentLayer purely on phaseIndex change. */
export function fireTransition(
  kind: TransitionKind,
  refs: TransitionRefs,
  window: TransitionWindow,
): void {
  switch (kind) {
    case 'spin':
      return
    case 'shatter':
      refs.shatter.current = window
      return
    case 'trampoline':
      refs.trampoline.current = window
      return
    case 'ring':
      refs.ring.current = window
      return
    case 'multiply':
      refs.multiply.current = window
      return
    case 'orbit':
      refs.orbit.current = window
      return
  }
}

import type { Metadata } from 'next'
import { SandboxShell } from './_components/SandboxShell'

export const metadata: Metadata = {
  title: 'Aria · Experience sandbox',
  robots: { index: false, follow: false },
}

/* Sandbox-only. Not linked from any nav. Reach via URL.
   Uses the SAME engine code as the production /journeys page; just
   composed with extra dev tools (PhaseDebugOverlay). Swap the slug
   below to test against different content. */
export default function ExperienceSandboxPage() {
  return <SandboxShell slug="devotion" />
}

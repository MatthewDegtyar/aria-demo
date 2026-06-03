import type { Metadata } from 'next'
import { AudioSandbox } from './_components/AudioSandbox'

export const metadata: Metadata = {
  title: 'Aria · Audio sandbox',
  robots: { index: false, follow: false },
}

/* Sandbox for the bar-locked audio engine. Not linked from any nav. */
export default function AudioSandboxPage() {
  return <AudioSandbox />
}

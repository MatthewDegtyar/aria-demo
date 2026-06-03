'use client'

/* Icon-only mute toggle for the production experience. Subtle by
   default — low-contrast outline that brightens on hover, swaps a
   speaker glyph for a muted version based on `on`. */

export function MuteButton({
  on,
  onToggle,
}: {
  on: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={on ? 'Mute audio' : 'Unmute audio'}
      aria-pressed={!on}
      style={{ width: 'clamp(36px, 3.4vw, 60px)', height: 'clamp(36px, 3.4vw, 60px)' }}
      className="inline-flex items-center justify-center rounded-full border border-line/60 bg-card-soft/30 text-ink-subtle transition-colors hover:border-line hover:text-ink"
    >
      {on ? <SpeakerOn /> : <SpeakerOff />}
    </button>
  )
}

/* SVG sized via viewBox + 60% of the button — scales with the
   button's clamp() dimensions, no hardcoded pixels. */
function SpeakerOn() {
  return (
    <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a4 4 0 0 1 0 7" />
      <path d="M18 5.5a8 8 0 0 1 0 13" />
    </svg>
  )
}

function SpeakerOff() {
  return (
    <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  )
}

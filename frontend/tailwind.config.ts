import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0c',
        'bg-soft': '#101014',
        'rose-deep': '#1a0810',
        ink: '#f4f3f1',
        'ink-dim': '#cec6ca',
        'ink-faint': '#c5b9be',
        'ink-subtle': '#e6dedd',
        'ink-warm': '#d4c6c9',
        'section-tag': '#e0d4d8',
        'scroll-hint': '#c4b0b8',
        rose: '#f3c7d4',
        lilac: '#cdc4ee',
        sky: '#bcd6ec',
        amber: '#e6c9a8',
        'rose-glow': 'rgb(150,28,58)',
        line: 'rgba(255,255,255,0.08)',
        'card-deep': '#16161b',
        'card-soft': '#0e0e12',
        'input-bg': '#0a0a0d',
        'nav-veil': 'rgba(10,10,12,0.7)',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Newsreader', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'Hanken Grotesk', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      fontSize: {
        hero: ['clamp(40px, 6.6vw, 82px)', { lineHeight: '1.04', letterSpacing: '-0.015em' }],
        section: ['clamp(28px, 3.6vw, 44px)', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
        closing: ['clamp(30px, 4.4vw, 54px)', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
        'demo-h3': ['32px', { lineHeight: '1.2' }],
        'card-q': ['27px', { lineHeight: '1.32', letterSpacing: '-0.005em' }],
        eyebrow: ['12px', { lineHeight: '1', letterSpacing: '0.32em' }],
        tag: ['12px', { lineHeight: '1', letterSpacing: '0.28em' }],
        micro: ['12px', { lineHeight: '1.4' }],
        ui: ['13px', { lineHeight: '1', letterSpacing: '0.02em' }],
        'ui-tight': ['11px', { lineHeight: '1', letterSpacing: '0.22em' }],
        body: ['16px', { lineHeight: '1.65' }],
        'body-sm': ['15px', { lineHeight: '1.7' }],
        /* TV-scale type for the experience. Viewport-unit driven so
           it grows on real TVs from across a room. Sizes intentionally
           moderate — the originally-spec'd 4.4vw / 2.4vw read huge on
           a typical laptop preview. Bump vw values if a real TV test
           shows them small at distance. */
        /* Sized so 1440px laptop preview reads like a normal web
           page, and a 1920px TV (= 1080p) renders ~30% larger so
           it stays comfortable from across a room. Floors keep
           tiny preview windows readable; ceilings keep 4K TVs from
           ballooning. */
        'tv-prompt': ['clamp(22px, 2.4vw, 48px)', { lineHeight: '1.22', letterSpacing: '-0.005em' }],
        'tv-body': ['clamp(16px, 1.5vw, 28px)', { lineHeight: '1.5' }],
        'tv-helper': ['clamp(14px, 1.3vw, 24px)', { lineHeight: '1.55' }],
        'tv-nudge': ['clamp(14px, 1.3vw, 24px)', { lineHeight: '1.55' }],
        'tv-eyebrow': ['clamp(11px, 0.85vw, 16px)', { lineHeight: '1', letterSpacing: '0.18em' }],
        'tv-button': ['clamp(13px, 1vw, 18px)', { lineHeight: '1', letterSpacing: '0.005em' }],
        'tv-link': ['clamp(12px, 0.9vw, 16px)', { lineHeight: '1', letterSpacing: '0.02em' }],
      },
      maxWidth: {
        column: '1100px',
        prose: '620px',
        copy: '400px',
        closing: '660px',
      },
      borderRadius: {
        pill: '100px',
        card: '22px',
        'card-sm': '14px',
        'card-xs': '12px',
        tiers: '18px',
      },
      boxShadow: {
        'card': '0 30px 80px rgba(0,0,0,0.5)',
        'primary-hover': '0 12px 40px rgba(243,199,212,0.18)',
      },
      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(22px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadein: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'rise-1': 'rise 1.1s 0.2s forwards',
        'rise-2': 'rise 1.1s 0.4s forwards',
        'rise-3': 'rise 1.1s 0.6s forwards',
        'rise-4': 'rise 1.1s 0.8s forwards',
        'fadein-late': 'fadein 1.4s 1.6s forwards',
      },
    },
  },
  plugins: [],
}

export default config

type Tier = {
  n: string
  name: string
  accent: 'sky' | 'rose' | 'lilac' | 'amber'
  desc: string
}

const tiers: Tier[] = [
  {
    n: 'I',
    name: 'Surface',
    accent: 'sky',
    desc: 'Warm, low-stakes openers. The point is rhythm — getting comfortable answering each other again.',
  },
  {
    n: 'II',
    name: 'Values',
    accent: 'rose',
    desc: 'What you each want, fear, and quietly believe a good life is made of. Where alignment hides.',
  },
  {
    n: 'III',
    name: 'Vulnerability',
    accent: 'lilac',
    desc: 'The softer interior — pride, insecurity, the things rarely said out loud, surfaced with care.',
  },
  {
    n: 'IV',
    name: 'Friction',
    accent: 'amber',
    desc: 'The honest, harder questions — handled like a good counsellor would, never like an argument.',
  },
]

const accentClasses: Record<Tier['accent'], string> = {
  sky: 'text-sky',
  rose: 'text-rose',
  lilac: 'text-lilac',
  amber: 'text-amber',
}

export function DepthTiers() {
  return (
    <div className="mt-[54px] grid grid-cols-2 gap-px overflow-hidden rounded-tiers border border-line bg-line md:grid-cols-4">
      {tiers.map(t => (
        <div
          key={t.n}
          className="bg-bg p-[34px_26px] transition-colors duration-300 hover:bg-bg-soft"
        >
          <div className="font-serif text-[13px] text-ink-faint">{t.n}</div>
          <h4
            className={`mt-[14px] mb-[10px] font-serif text-xl font-normal ${accentClasses[t.accent]}`}
          >
            {t.name}
          </h4>
          <p className="font-sans text-[13px] leading-[1.6] text-ink-dim">{t.desc}</p>
        </div>
      ))}
    </div>
  )
}

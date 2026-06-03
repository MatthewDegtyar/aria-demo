type Reveal = {
  who: string
  accent: 'rose' | 'lilac'
  said: string
}

const reveals: Reveal[] = [
  {
    who: 'Maya said',
    accent: 'rose',
    said: '"The night you stayed up fixing my talk. You didn\'t mention it."',
  },
  {
    who: 'Daniel said',
    accent: 'lilac',
    said: '"Honestly? Every time you make a room less tense without trying."',
  },
]

const accentClasses: Record<Reveal['accent'], string> = {
  rose: 'text-rose',
  lilac: 'text-lilac',
}

export function RevealPanel() {
  return (
    <div>
      <h3 className="mb-[18px] font-serif text-demo-h3 font-normal">
        The <em className="italic text-rose">reveal</em> is the moment.
      </h3>
      <p className="mb-[26px] font-sans text-body-sm text-ink-dim">
        Answering apart keeps both of you honest — no reading the room, no softening it.
        Then the cards turn over at once, and you finally hear the version they&apos;d never
        say to your face.
      </p>
      <div className="flex gap-[14px]">
        {reveals.map(r => (
          <div
            key={r.who}
            className="flex-1 rounded-card-sm border border-line bg-card-soft p-[18px]"
          >
            <div
              className={`mb-[9px] font-sans text-[11px] uppercase tracking-[0.18em] ${accentClasses[r.accent]}`}
            >
              {r.who}
            </div>
            <div className="font-serif text-[15px] leading-[1.45] text-ink">{r.said}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

import { Button } from './Button'

export function QuestionCard() {
  return (
    <div className="relative rounded-card border border-line bg-gradient-to-br from-card-deep to-bg-soft p-[42px_38px] shadow-card">
      <div className="card-glow" />

      <div className="flex justify-between font-sans text-[11px] uppercase tracking-[0.26em] text-ink-faint">
        <span>Sitting 02 · Question 04</span>
        <b className="font-medium text-rose">Depth III</b>
      </div>

      <div className="my-[26px] mb-[30px] font-serif text-card-q">
        When did you last feel quietly proud of me — and did I ever know?
      </div>

      <div className="mb-[30px] flex gap-1.5">
        <span className="h-[3px] flex-1 rounded-sm bg-rose" />
        <span className="h-[3px] flex-1 rounded-sm bg-rose" />
        <span className="h-[3px] flex-1 rounded-sm bg-rose" />
        <span className="h-[3px] flex-1 rounded-sm bg-line" />
      </div>

      <textarea
        rows={3}
        placeholder="Your answer stays sealed until you both finish…"
        className="w-full resize-none rounded-card-xs border border-line bg-input-bg p-[14px_16px] font-sans text-sm leading-[1.6] text-ink transition duration-200 placeholder:text-ink-faint focus:border-[rgba(243,199,212,0.5)] focus:outline-none"
      />

      <div className="mt-[22px] flex items-center justify-between">
        <div className="flex items-center gap-[7px] font-sans text-[11.5px] text-ink-faint before:block before:h-[5px] before:w-[5px] before:rounded-full before:bg-sky before:content-['']">
          Private until reveal
        </div>
        <Button variant="card-cta">Seal answer →</Button>
      </div>
    </div>
  )
}

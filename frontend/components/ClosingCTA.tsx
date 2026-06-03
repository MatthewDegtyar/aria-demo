import { Button } from './Button'

export function ClosingCTA() {
  return (
    <section className="border-t border-line bg-bg-soft px-[22px] pb-[50px] pt-[110px] text-center md:px-10 md:pb-[60px] md:pt-[150px]">
      <h2 className="mx-auto max-w-closing font-serif text-closing font-normal">
        This month&apos;s journey is <em className="italic text-rose">free</em>.<br />
        It expires when the month does.
      </h2>
      <div className="mt-[36px]">
        <Button variant="primary" href="/journeys">
          Open this month&apos;s journey
        </Button>
      </div>
      <div className="mt-[18px] font-sans text-micro text-ink-faint">
        New journey on the 1st · Past journeys kept in your archive
      </div>
    </section>
  )
}

import { Brand } from './Brand'
import { Button } from './Button'

export function Nav() {
  return (
    <nav className="fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-nav-veil to-transparent px-[22px] py-[18px] backdrop-blur-[14px] md:px-10 md:py-[22px]">
      <Brand />
      <div className="hidden gap-[34px] font-sans text-ui text-ink-dim md:flex">
        <a href="#how" className="transition-colors hover:text-ink">
          The journey
        </a>
        <a href="#demo" className="transition-colors hover:text-ink">
          How it works
        </a>
        <a href="#tiers" className="transition-colors hover:text-ink">
          Depth
        </a>
      </div>
      <Button variant="nav" href="/journeys">
        Start free this month
      </Button>
    </nav>
  )
}

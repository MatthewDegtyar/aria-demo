import { Brand } from './Brand'

export function Footer() {
  return (
    <footer className="flex items-center justify-between bg-bg-soft px-[22px] py-[34px] font-sans text-micro text-ink-faint md:px-10">
      <Brand />
      <div>An evening in, for two.</div>
    </footer>
  )
}

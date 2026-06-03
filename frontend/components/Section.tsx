import type { ReactNode } from 'react'

type Tone = 'default' | 'soft'

type SectionProps = {
  id?: string
  tone?: Tone
  bordered?: boolean
  className?: string
  children: ReactNode
}

const toneClasses: Record<Tone, string> = {
  default: 'bg-rose-deep',
  soft: 'bg-bg-soft',
}

/* Outer band holds the background + optional hairline borders.
   Inner column holds the max-width and the section padding scale.
   Every block below the hero composes from this — never reinvent the
   column width or padding values elsewhere. */
export function Section({
  id,
  tone = 'default',
  bordered = false,
  className = '',
  children,
}: SectionProps) {
  const outer = `${toneClasses[tone]} ${bordered ? 'border-y border-line' : ''}`.trim()
  return (
    <section id={id} className={outer}>
      <div
        className={`mx-auto max-w-column px-[22px] py-[90px] md:px-10 md:py-[130px] ${className}`}
      >
        {children}
      </div>
    </section>
  )
}

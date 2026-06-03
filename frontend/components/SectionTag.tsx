import type { ReactNode } from 'react'

export function SectionTag({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 font-sans text-tag uppercase text-section-tag">{children}</div>
  )
}

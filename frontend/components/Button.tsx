import Link from 'next/link'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'nav' | 'card-cta'

const base =
  'inline-flex items-center justify-center rounded-pill font-sans transition duration-300 cursor-pointer whitespace-nowrap'

/* Each variant encodes both style and size — these are the four distinct
   button shapes in the reference. New buttons should reuse a variant
   rather than invent new padding/sizing combinations. */
const variants: Record<Variant, string> = {
  primary:
    'bg-ink text-bg font-medium text-sm px-7 py-[14px] hover:-translate-y-0.5 hover:shadow-primary-hover',
  ghost:
    'text-ink-warm border border-line text-sm px-[22px] py-[14px] hover:text-ink hover:border-ink-dim',
  nav:
    'text-ink border border-line text-ui px-[18px] py-[9px] hover:bg-ink hover:text-bg',
  'card-cta':
    'bg-ink text-bg font-medium text-ui px-[22px] py-[11px] border-none hover:-translate-y-0.5',
}

type CommonProps = {
  variant: Variant
  children: ReactNode
  className?: string
}

type ButtonAsAnchor = CommonProps & { href: string } & Omit<
  ComponentPropsWithoutRef<'a'>,
  'href' | 'className' | 'children'
>

type ButtonAsButton = CommonProps & { href?: undefined } & Omit<
  ComponentPropsWithoutRef<'button'>,
  'className' | 'children'
>

export function Button(props: ButtonAsAnchor | ButtonAsButton) {
  const { variant, children, className = '' } = props
  const cls = `${base} ${variants[variant]} ${className}`.trim()

  if ('href' in props && props.href !== undefined) {
    const { href, variant: _v, children: _c, className: _cls, ...rest } = props
    return (
      <Link href={href} className={cls} {...rest}>
        {children}
      </Link>
    )
  }

  const { variant: _v, children: _c, className: _cls, ...rest } = props as ButtonAsButton
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  )
}

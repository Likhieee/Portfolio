import type { ReactNode } from 'react'
import { PointerGlyph } from './Icons'

interface Props {
  index: string
  label: string
  title: ReactNode
  intro?: ReactNode
  color: string
  aside?: ReactNode
}

/** Editorial section opener: index rule, a large two-tone title, optional intro. */
export function SectionHeader({ index, label, title, intro, color, aside }: Props) {
  return (
    <header className="mb-14 md:mb-20">
      <div data-reveal data-reveal-y="12" className="flex items-center gap-3 border-t border-line pt-5">
        <PointerGlyph color={color} size={10} />
        <span className="eyebrow !text-ink">{index}</span>
        <span className="eyebrow">/ {label}</span>
        {aside ? <span className="eyebrow ml-auto hidden md:inline">{aside}</span> : null}
      </div>
      <div className="mt-8 grid grid-cols-12 gap-x-6 gap-y-6">
        <h2 data-reveal-lines className="display col-span-12 text-[clamp(2.5rem,5.4vw,5.6rem)] lg:col-span-8">
          {title}
        </h2>
        {intro ? (
          <p data-reveal data-reveal-delay="0.15" className="col-span-12 max-w-[42ch] self-end text-[16px] leading-[1.6] text-ink-soft lg:col-span-4">
            {intro}
          </p>
        ) : null}
      </div>
    </header>
  )
}

/** Helper for masked title lines. */
export function Line({ children }: { children: ReactNode }) {
  return (
    <span className="line">
      <span className="line-inner">{children}</span>
    </span>
  )
}

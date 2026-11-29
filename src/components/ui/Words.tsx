import { Fragment, type ReactNode } from 'react'
import { useAnchor } from '../../swarm/SwarmProvider'
import { cx } from '../../lib/utils'

/** A single word the agents can find, point at and highlight. */
export function Word({ id, group, children, className }: { id: string; group: string; children: ReactNode; className?: string }) {
  const ref = useAnchor<HTMLSpanElement>(id, group, { aim: 'word' })
  return (
    <span ref={ref} className={cx('swarm-word', className)}>
      {children}
    </span>
  )
}

/** Splits a phrase into individually addressable words, preserving natural spacing. */
export function Words({ text, group, idPrefix, className }: { text: string; group: string; idPrefix: string; className?: string }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <Word id={`${idPrefix}-${i}`} group={group} className={className}>
            {w}
          </Word>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </>
  )
}

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useRef, type ReactNode, type PointerEvent as RPointerEvent } from 'react'
import { useAnchor } from '../../swarm/SwarmProvider'
import { cx, useMergedRefs } from '../../lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost'

interface Props {
  children: ReactNode
  href?: string
  onClick?: () => void
  variant?: Variant
  className?: string
  anchorId?: string
  anchorGroup?: string
  external?: boolean
  download?: string | boolean
  ariaLabel?: string
  strength?: number
}

const styles: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-[#000]',
  secondary: 'bg-white text-ink border border-line hover:border-ink/25 shadow-[0_1px_2px_rgba(21,21,21,0.04)]',
  ghost: 'text-ink hover:bg-ink/[0.04]',
}

/** Buttons that lean toward your pointer — and that the agents can see and "press". */
export function MagneticButton({
  children,
  href,
  onClick,
  variant = 'primary',
  className,
  anchorId,
  anchorGroup = 'cta',
  external,
  download,
  ariaLabel,
  strength = 0.32,
}: Props) {
  const local = useRef<HTMLElement | null>(null)
  const anchorRef = useAnchor<HTMLElement>(anchorId, anchorGroup, { aim: 'corner' })
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 240, damping: 18, mass: 0.35 })
  const sy = useSpring(y, { stiffness: 240, damping: 18, mass: 0.35 })
  const ix = useTransform(sx, (v) => v * 0.45)
  const iy = useTransform(sy, (v) => v * 0.45)

  const onMove = (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse' || !local.current) return
    const r = local.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const onLeave = () => {
    x.set(0)
    y.set(0)
  }

  const cls = cx(
    'swarm-btn group relative inline-flex select-none items-center gap-2.5 rounded-full px-5 py-3 text-[14px] font-medium tracking-[-0.01em] transition-colors duration-300',
    styles[variant],
    className,
  )
  const inner = (
    <motion.span style={{ x: ix, y: iy }} className="relative inline-flex items-center gap-2.5">
      {children}
    </motion.span>
  )
  const ref = useMergedRefs<HTMLElement>(local, anchorRef)

  if (href) {
    return (
      <motion.a
        ref={ref as never}
        href={href}
        style={{ x: sx, y: sy }}
        className={cls}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={onClick}
        aria-label={ariaLabel}
        download={download}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {inner}
      </motion.a>
    )
  }
  return (
    <motion.button
      ref={ref as never}
      type="button"
      style={{ x: sx, y: sy }}
      className={cls}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {inner}
    </motion.button>
  )
}

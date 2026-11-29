import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { profile } from '../content/profile'
import { scrollToTarget } from '../lib/smooth'
import { cx } from '../lib/utils'
import { ROLES } from '../swarm/engine/roles'
import { useSwarm, useSwarmEvent } from '../swarm/SwarmProvider'
import { PointerGlyph } from './ui/Icons'

export const NAV_LINKS = [
  { id: 'about', label: 'About', color: '#8758FF' },
  { id: 'expertise', label: 'Expertise', color: '#13B89A' },
  { id: 'projects', label: 'Projects', color: '#3478F6' },
  { id: 'journey', label: 'Experience', color: '#FF963B' },
  { id: 'contact', label: 'Contact', color: '#FF5A70' },
]

/** Maps every section to the nav item that represents it. */
const SECTION_TO_NAV: Record<string, string> = {
  about: 'about',
  expertise: 'expertise',
  projects: 'projects',
  lab: 'projects',
  journey: 'journey',
  workflow: 'journey',
  contact: 'contact',
}

function NavLink({ id, label, active, color, onGo }: { id: string; label: string; active: boolean; color: string; onGo: (id: string) => void }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const onMove = (e: RPointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setOff({ x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.3 })
  }
  return (
    <li className="relative">
      <motion.a
        ref={ref}
        href={`#${id}`}
        onClick={(e) => {
          e.preventDefault()
          onGo(id)
        }}
        onPointerMove={onMove}
        onPointerLeave={() => setOff({ x: 0, y: 0 })}
        animate={off}
        transition={{ type: 'spring', stiffness: 300, damping: 20, mass: 0.4 }}
        className={cx('relative block rounded-full px-3.5 py-2 text-[13.5px] tracking-[-0.01em] transition-colors', active ? 'text-ink' : 'text-ink-2 hover:text-ink')}
        aria-current={active ? 'true' : undefined}
      >
        {label}
        {active && (
          <motion.span layoutId="nav-pointer" className="absolute -bottom-1 left-1/2" transition={{ type: 'spring', stiffness: 380, damping: 30 }}>
            <PointerGlyph color={color} size={9} />
          </motion.span>
        )}
      </motion.a>
    </li>
  )
}

export function Nav() {
  const engine = useSwarm()
  const [visible, setVisible] = useState(engine.director.revealed)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [paused, setPaused] = useState(false)

  useSwarmEvent('reveal', () => setVisible(true))
  useSwarmEvent('count', (n: number) => setCount(n))
  useSwarmEvent('paused', (p: boolean) => setPaused(p))

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const ids = Object.keys(SECTION_TO_NAV)
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) setActive(SECTION_TO_NAV[en.target.id] ?? null)
      },
      { rootMargin: '-48% 0px -48% 0px' },
    )
    els.forEach((el) => io.observe(el))
    const onTop = () => {
      if (window.scrollY < window.innerHeight * 0.5) setActive(null)
    }
    window.addEventListener('scroll', onTop, { passive: true })
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onTop)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('scroll-locked', open)
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    scrollToTarget(`#${id}`, id === 'contact' ? 0 : -40)
  }

  const activeColor = NAV_LINKS.find((l) => l.id === active)?.color ?? '#151515'

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3"
        initial={false}
        animate={visible ? { y: 0, opacity: 1 } : { y: -20, opacity: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: visible ? 0.6 : 0 }}
      >
        <nav
          aria-label="Primary"
          className={cx(
            'flex w-full max-w-[1440px] items-center justify-between rounded-[14px] border py-2 pl-3 pr-2 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500',
            scrolled ? 'border-line bg-white/82 shadow-float backdrop-blur-xl' : 'border-transparent bg-transparent',
          )}
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault()
              scrollToTarget(0)
            }}
            className="group flex items-center gap-3"
            aria-label={`${profile.name} — back to top`}
          >
            <span className="relative grid h-9 w-9 place-items-center rounded-[9px] bg-ink font-mono text-[12px] font-semibold tracking-[-0.02em] text-white">
              {profile.monogram}
              <span className="absolute -bottom-1 -right-1 transition-transform duration-500 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
                <PointerGlyph color={activeColor} size={9} />
              </span>
            </span>
            <span className="hidden text-[14px] font-medium tracking-[-0.02em] sm:inline">{profile.name}</span>
          </a>

          <ul className="hidden items-center md:flex">
            {NAV_LINKS.map((l) => (
              <NavLink key={l.id} {...l} active={active === l.id} onGo={go} />
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engine.setPaused(!paused)}
              aria-pressed={!paused}
              title={paused ? 'Resume the agents' : 'Pause the agents'}
              className="group flex items-center gap-2.5 rounded-full border border-line bg-white/70 py-1.5 pl-2 pr-3 transition-colors hover:border-ink/25"
            >
              <span className="flex -space-x-1">
                {ROLES.slice(0, 4).map((r) => (
                  <span key={r.key} className="h-3.5 w-3.5 rounded-full border-[1.5px] border-white" style={{ background: paused ? '#D9D8D2' : r.color }} />
                ))}
              </span>
              <span className="font-mono text-[11px] tabular-nums tracking-[0.02em] text-ink">
                {paused ? 'Paused' : `${count} agents`}
              </span>
              <span className={cx('h-1.5 w-1.5 rounded-full', paused ? 'bg-ink-2' : 'pulse-dot bg-agent-emerald')} />
              <span className="sr-only">{paused ? 'Resume the agent swarm' : 'Pause the agent swarm'}</span>
            </button>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full md:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              <span className="relative block h-3 w-5">
                <span className={cx('absolute left-0 h-[1.5px] w-5 bg-ink transition-transform duration-300', open ? 'top-1.5 rotate-45' : 'top-0')} />
                <span className={cx('absolute left-0 h-[1.5px] w-5 bg-ink transition-transform duration-300', open ? 'top-1.5 -rotate-45' : 'top-3')} />
              </span>
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-[45] flex flex-col justify-end bg-canvas px-6 pb-10 pt-24 md:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((l, i) => (
                <motion.li key={l.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                  <a
                    href={`#${l.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      go(l.id)
                    }}
                    className="flex items-baseline gap-4 border-b border-line py-3"
                  >
                    <span className="font-mono text-[11px] text-ink-2">0{i + 1}</span>
                    <span className="display text-[2.6rem]">{l.label}</span>
                    <span className="ml-auto">
                      <PointerGlyph color={l.color} size={12} />
                    </span>
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

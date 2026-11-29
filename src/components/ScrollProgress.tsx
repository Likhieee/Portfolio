import { motion, useScroll, useSpring } from 'framer-motion'
import { useEffect, useState } from 'react'
import { scrollToTarget } from '../lib/smooth'
import { cx } from '../lib/utils'
import { useSwarm, useSwarmEvent } from '../swarm/SwarmProvider'

const SECTIONS = [
  { id: 'top', n: '01', label: 'Intro' },
  { id: 'about', n: '02', label: 'About' },
  { id: 'expertise', n: '03', label: 'Expertise' },
  { id: 'projects', n: '04', label: 'Work' },
  { id: 'lab', n: '05', label: 'AI Lab' },
  { id: 'journey', n: '06', label: 'Journey' },
  { id: 'workflow', n: '07', label: 'Process' },
  { id: 'contact', n: '08', label: 'Contact' },
]

/** Top hairline progress + a slim right-hand section rail that lives inside the page gutter. */
export function ScrollProgress() {
  const engine = useSwarm()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  const [active, setActive] = useState('top')
  const [visible, setVisible] = useState(engine.director.revealed)
  useSwarmEvent('reveal', () => setVisible(true))

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) setActive(en.target.id)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const show = visible && active !== 'top'

  return (
    <>
      <motion.div className="fixed inset-x-0 top-0 z-[55] h-[2px] origin-left bg-ink" style={{ scaleX }} aria-hidden="true" />
      <motion.nav
        aria-label="Sections"
        className="group/rail fixed right-3 top-1/2 z-50 hidden -translate-y-1/2 xl:block"
        initial={false}
        animate={{ opacity: show ? 1 : 0, x: show ? 0 : 10 }}
        transition={{ duration: 0.6 }}
        style={{ pointerEvents: show ? 'auto' : 'none' }}
      >
        <ul className="flex flex-col items-end gap-3">
          {SECTIONS.map((s) => {
            const on = active === s.id
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    scrollToTarget(s.id === 'top' ? 0 : `#${s.id}`, s.id === 'contact' ? 0 : -40)
                  }}
                  className="flex items-center gap-2.5 py-0.5"
                  aria-current={on ? 'true' : undefined}
                  aria-label={`${s.n} ${s.label}`}
                >
                  <span className="pointer-events-none translate-x-1 rounded-full bg-canvas/95 px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-ink uppercase opacity-0 shadow-[0_0_0_1px_#E8E7E2] transition-all duration-300 group-hover/rail:translate-x-0 group-hover/rail:opacity-100">
                    {s.n} {s.label}
                  </span>
                  <span className={cx('h-px transition-all duration-500', on ? 'w-6 bg-ink' : 'w-3 bg-ink/25')} />
                </a>
              </li>
            )
          })}
        </ul>
      </motion.nav>
    </>
  )
}

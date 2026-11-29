import { LayoutGroup, motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { certificationCount, certificationGroups, journey, type JourneyItem, type JourneyKind } from '../../content/profile'
import { useReveal } from '../../hooks/useReveal'
import { gsap, prefersReducedMotion, ScrollTrigger } from '../../lib/smooth'
import { cx, pad, useMergedRefs } from '../../lib/utils'
import { useAnchor } from '../../swarm/SwarmProvider'
import { Line, SectionHeader } from '../ui/SectionHeader'

const FILTERS: { key: JourneyKind | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'experience', label: 'Internships' },
  { key: 'project', label: 'Projects' },
  { key: 'hackathon', label: 'Hackathons' },
  { key: 'activity', label: 'Activities' },
  { key: 'coursework', label: 'Coursework' },
  { key: 'education', label: 'Education' },
]

const KIND_COLOR: Record<JourneyKind, string> = {
  education: '#8758FF',
  experience: '#6741D9',
  project: '#3478F6',
  hackathon: '#13B89A',
  coursework: '#FF963B',
  activity: '#E84CB8',
}

const KIND_LABEL: Record<JourneyKind, string> = {
  education: 'Education',
  experience: 'Internship',
  project: 'Project',
  hackathon: 'Hackathon',
  coursework: 'Coursework',
  activity: 'Activity',
}

function Milestone({ item, i }: { item: JourneyItem; i: number }) {
  const dot = useAnchor<HTMLSpanElement>(`milestone-${i}`, 'milestone', {
    aim: 'center',
    onHit: (_a, color) => {
      const el = document.getElementById(`ms-dot-${i}`)
      if (el) {
        el.style.background = color
        el.style.borderColor = color
        el.style.transform = 'scale(1.35)'
        window.setTimeout(() => (el.style.transform = 'scale(1)'), 420)
      }
    },
  })
  const color = KIND_COLOR[item.kind]
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className="relative grid grid-cols-12 gap-x-6 pb-14 md:pb-16"
    >
      <div className="col-span-12 pl-10 md:col-span-3 md:pl-0 md:text-right">
        <span className="font-mono text-[12px] tracking-[0.04em] text-ink">{item.date}</span>
        <span className="mt-1 block font-mono text-[10px] tracking-[0.14em] text-ink-2 uppercase">{KIND_LABEL[item.kind]}</span>
      </div>
      <span
        ref={dot}
        className="absolute left-[11px] top-[2px] grid h-[18px] w-[18px] -translate-x-1/2 place-items-center md:left-[calc(25%+0px)]"
        aria-hidden="true"
      >
        <span
          id={`ms-dot-${i}`}
          className="block h-[11px] w-[11px] rounded-full border-2 bg-canvas transition-[background-color,border-color,transform] duration-500"
          style={{ borderColor: color }}
        />
      </span>
      <div className="col-span-12 mt-3 pl-10 md:col-span-8 md:col-start-5 md:mt-0 md:pl-0">
        <div className={cx('rounded-[10px]', item.highlight ? 'border border-line bg-white p-6 shadow-float' : '')}>
          {item.highlight ? (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] text-white" style={{ background: color }}>
              ★ Highlight
            </span>
          ) : null}
          <h3 className="text-[clamp(1.4rem,2.2vw,1.9rem)] font-medium leading-[1.1] tracking-[-0.03em]">{item.title}</h3>
          <p className="mt-1.5 text-[14.5px] text-ink-2">{item.context}</p>
          <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.65] text-ink-soft">{item.body}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <span key={t} className="rounded-full bg-canvas-2 px-2.5 py-1 font-mono text-[10.5px] text-ink">
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.li>
  )
}

export function Journey() {
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:journey', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  const timeline = useRef<HTMLDivElement>(null)
  const [filter, setFilter] = useState<JourneyKind | 'all'>('all')
  useReveal(root)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-progress]',
        { scaleY: 0 },
        { scaleY: 1, ease: 'none', scrollTrigger: { trigger: timeline.current, start: 'top 62%', end: 'bottom 62%', scrub: 0.4 } },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 450)
    return () => window.clearTimeout(id)
  }, [filter])

  const items = journey.map((item, i) => ({ item, i })).filter(({ item }) => filter === 'all' || item.kind === filter)

  return (
    <section id="journey" ref={sectionRef} aria-labelledby="journey-title" className="relative px-5 py-28 md:px-10 md:py-36 lg:px-14">
      <SectionHeader
        index="06"
        label="Experience"
        color="#FF963B"
        aside="Internships · projects · buildathon · certifications"
        title={
          <span id="journey-title">
            <Line>The journey</Line>
            <Line>
              <span className="serif-accent">so far.</span>
            </Line>
          </span>
        }
        intro="Internship and education dates come from my résumé; project dates show when each project was published on GitHub."
      />

      <LayoutGroup>
        <div data-reveal className="mb-14 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter the timeline">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cx('relative rounded-full px-4 py-2 text-[13px] transition-colors', filter === f.key ? 'text-white' : 'text-ink-soft hover:text-ink')}
            >
              {filter === f.key ? <motion.span layoutId="journey-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 34 }} /> : null}
              <span className="relative">{f.label}</span>
            </button>
          ))}
        </div>

        <div ref={timeline} className="relative">
          <div className="absolute bottom-0 left-[11px] top-0 w-px bg-line md:left-[25%]" aria-hidden="true">
            <div data-progress className="absolute inset-0 origin-top bg-ink" />
          </div>
          <ol>
            {items.map(({ item, i }) => (
              <Milestone key={`${item.title}-${i}`} item={item} i={i} />
            ))}
          </ol>
        </div>
      </LayoutGroup>

      <div className="mt-20">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/80 pb-4">
          <h3 className="text-[clamp(1.5rem,2.2vw,2rem)] font-medium tracking-[-0.03em]">
            {certificationCount} certifications <span className="serif-accent">& programmes</span>
          </h3>
          <a href="https://verify.onwingspan.com" target="_blank" rel="noopener noreferrer" className="eyebrow u-link !text-ink">
            Verify Infosys Springboard certificates ↗
          </a>
        </div>
        <div className="gap-x-10 pt-10 md:columns-2 xl:columns-3">
          {certificationGroups.map((g) => (
            <div key={g.name} data-reveal className="mb-12 break-inside-avoid">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full" style={{ background: g.color }} />
                <span className="eyebrow !text-ink">{g.name}</span>
                <span className="font-mono text-[10.5px] text-ink-2">{pad(g.items.length)}</span>
              </div>
              <ul className="mt-3">
                {g.items.map((c) => (
                  <li key={c.title} className="flex items-baseline justify-between gap-4 border-b border-line py-3.5">
                    <span>
                      <span className="block text-[15.5px] font-medium leading-snug tracking-[-0.02em]">{c.title}</span>
                      <span className="mt-1 block font-mono text-[10.5px] tracking-[0.04em] text-ink-2">{c.issuer}</span>
                    </span>
                    {c.date ? <span className="shrink-0 font-mono text-[10.5px] text-ink-2">{c.date}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { gsap, prefersReducedMotion } from '../../lib/smooth'
import { cx, hexA, pad, useMergedRefs } from '../../lib/utils'
import { ROLE, ROLES } from '../../swarm/engine/roles'
import { useAnchor, useSwarm, useSwarmEvent } from '../../swarm/SwarmProvider'
import { PointerGlyph } from '../ui/Icons'

const STAGES: { title: string; role: number | null; desc: string; practice: string }[] = [
  { title: 'Idea', role: ROLE.PRODUCT, desc: 'Frame a real problem worth solving.', practice: 'A halted subscription. A lost inquiry. A threat link nobody can see.' },
  { title: 'Research', role: ROLE.RESEARCH, desc: 'Understand the system before touching it.', practice: 'Literature surveys as a research intern; mapping Razorpay’s state machine before writing a rule.' },
  { title: 'Architecture', role: ROLE.ARCHITECT, desc: 'Choose boundaries, contracts and data shapes.', practice: 'Rules before models. A knowledge graph before dashboards.' },
  { title: 'UI design', role: ROLE.UI, desc: 'Design for the person, not the database.', practice: 'Orbit’s six-question form with a live summary of the inquiry.' },
  { title: 'Frontend', role: ROLE.FRONTEND, desc: 'Interfaces that feel effortless.', practice: 'React, Vite, Tailwind CSS and Framer Motion.' },
  { title: 'Backend', role: ROLE.BACKEND, desc: 'Validated inputs, safe defaults, clear APIs.', practice: 'Express, FastAPI and Spring Boot — Zod schemas, HMAC-verified webhooks.' },
  { title: 'AI engineering', role: ROLE.AI, desc: 'Intelligence only where it earns its place.', practice: 'Gemini and Groq behind guardrails; LangGraph reasoning over Neo4j.' },
  { title: 'Quality', role: ROLE.QUALITY, desc: 'Prove it works — then keep proving it.', practice: '74 automated tests on every push; two real bugs caught by tests.' },
  { title: 'Deployment', role: null, desc: 'Ship it where people can use it.', practice: 'FastAPI behind nginx on AWS EC2; Vercel + Render for Orbit, which is live today.' },
]

function StageCard({ i, active, flash }: { i: number; active: boolean; flash: string | null }) {
  const s = STAGES[i]
  const anchor = useAnchor<HTMLDivElement>(`stage:${i}`, 'stage', { live: true, aim: 'corner' })
  const role = s.role !== null ? ROLES[s.role] : null
  const color = role?.color ?? '#151515'
  return (
    <div
      ref={anchor}
      data-stage={i}
      className={cx(
        'relative flex h-[min(56svh,440px)] w-[min(82vw,340px)] shrink-0 flex-col justify-between rounded-[12px] border bg-white p-6 transition-[border-color,box-shadow,transform,opacity] duration-500',
        active ? '-translate-y-1.5 shadow-lift' : 'opacity-70',
      )}
      style={{ borderColor: active ? color : '#E8E7E2', boxShadow: flash ? `0 0 0 4px ${hexA(flash, 0.25)}` : undefined }}
    >
      <div>
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] text-ink-2">{pad(i + 1)} / 09</span>
          {role ? (
            <span className="inline-flex items-center gap-2 rounded-[5px] px-2 py-1 font-sans text-[11px] font-medium" style={{ background: color, color: role.ink }}>
              {role.name}
            </span>
          ) : (
            <span className="flex -space-x-1">
              {ROLES.map((r) => (
                <span key={r.key} className="h-3 w-3 rounded-full border border-white" style={{ background: r.color }} />
              ))}
            </span>
          )}
        </div>
        <h3 className="display mt-8 text-[clamp(2rem,3vw,2.8rem)]">{s.title}</h3>
        <p className="mt-3 text-[15px] leading-[1.55] text-ink-soft">{s.desc}</p>
      </div>
      <div>
        <div className="mb-3 flex items-center gap-2">
          <PointerGlyph color={color} size={10} />
          <span className="eyebrow !text-[10px]">In my work</span>
        </div>
        <p className="text-[14px] leading-[1.55] text-ink">{s.practice}</p>
      </div>
    </div>
  )
}

export function Workflow() {
  const engine = useSwarm()
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:workflow', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  const pin = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLDivElement>(null)
  const wide = useMediaQuery('(min-width: 1024px)')
  const [stage, setStage] = useState(0)
  const [flash, setFlash] = useState<{ i: number; c: string } | null>(null)
  const stageRef = useRef(0)

  const go = (i: number) => {
    if (i === stageRef.current) return
    stageRef.current = i
    setStage(i)
    engine.setWorkflowStage(i)
  }

  useSwarmEvent('stageHit', (p: { stage: number; color: string }) => {
    setFlash({ i: p.stage, c: p.color })
    window.setTimeout(() => setFlash(null), 700)
  })

  // Desktop: pinned horizontal storytelling, scrubbed by scroll.
  useLayoutEffect(() => {
    if (!wide || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const t = track.current!
      const dist = () => Math.max(0, t.scrollWidth - window.innerWidth + 120)
      gsap.to(t, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin.current,
          start: 'top top',
          end: () => `+=${dist()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            go(Math.min(STAGES.length - 1, Math.floor(self.progress * STAGES.length * 0.9999)))
            if (fill.current) fill.current.style.transform = `scaleX(${self.progress})`
          },
        },
      })
    }, root)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide])

  // Mobile / reduced motion: vertical list, active card by viewport position.
  useEffect(() => {
    if (wide && !prefersReducedMotion()) return
    const cards = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-stage]') ?? [])
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) go(Number((en.target as HTMLElement).dataset.stage))
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    cards.forEach((c) => io.observe(c))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide])

  const horizontal = wide && !prefersReducedMotion()

  return (
    <section id="workflow" ref={sectionRef} aria-labelledby="workflow-title" className="relative">
      <div ref={pin} className={cx('relative flex flex-col overflow-hidden', horizontal ? 'h-[100svh] justify-center' : 'py-28')}>
        <div className="px-5 md:px-10 lg:px-14">
          <div className="flex items-center gap-3 border-t border-line pt-5">
            <PointerGlyph color="#28BCE8" size={10} />
            <span className="eyebrow !text-ink">07</span>
            <span className="eyebrow">/ Process</span>
            <span className="eyebrow ml-auto hidden md:inline">A visual metaphor — not a claim of autonomous agents</span>
          </div>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <h2 id="workflow-title" className="display text-[clamp(2.3rem,4.4vw,4.4rem)]">
              How the collective <span className="serif-accent">builds.</span>
            </h2>
            <p className="max-w-[40ch] text-[15px] leading-[1.6] text-ink-soft">
              Nine roles, one product. Each stage is a hat I wear on every project — the pointers simply make the hand-offs visible.
            </p>
          </div>
        </div>

        <div className={cx('relative mt-10', horizontal ? '' : 'px-5 md:px-10')}>
          {horizontal ? (
            <div className="absolute left-14 right-14 top-1/2 h-px bg-line" aria-hidden="true">
              <div ref={fill} className="h-full origin-left bg-ink" style={{ transform: 'scaleX(0)' }} />
            </div>
          ) : null}
          <div ref={track} className={cx('relative flex gap-5', horizontal ? 'w-max pl-14 pr-[40vw]' : 'flex-col items-center')}>
            {STAGES.map((_, i) => (
              <StageCard key={i} i={i} active={stage === i} flash={flash && flash.i === i ? flash.c : null} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

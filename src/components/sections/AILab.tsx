import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { labNotes } from '../../content/profile'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useReveal } from '../../hooks/useReveal'
import { useMergedRefs } from '../../lib/utils'
import { useAnchor } from '../../swarm/SwarmProvider'
import { KG_LEGEND } from '../lab/legend'
import { RecoveryRouter } from '../lab/RecoveryRouter'
import { Line, SectionHeader } from '../ui/SectionHeader'

const KnowledgeGraph3D = lazy(() => import('../lab/KnowledgeGraph3D'))

const STATUS: Record<string, string> = { Shipped: '#13B89A', Research: '#3478F6', Capstone: '#6741D9', Experiment: '#FF963B', Concept: '#8758FF' }

function Panel({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  const ref = useAnchor<HTMLDivElement>(id, 'lab', { aim: 'corner' })
  return (
    <div ref={ref} className={`swarm-frame relative overflow-hidden rounded-[12px] border border-line bg-white ${className}`}>
      {children}
    </div>
  )
}

function GraphPanel() {
  const wrap = useRef<HTMLDivElement>(null)
  const [load, setLoad] = useState(false)
  const [inView, setInView] = useState(false)
  const [info, setInfo] = useState<{ label: string; color: string; degree: number } | null>(null)
  const fine = useMediaQuery('(pointer: fine)')

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(
      ([en]) => {
        setInView(en.isIntersecting)
        if (en.isIntersecting) setLoad(true)
      },
      { rootMargin: '300px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="relative h-[440px] md:h-[540px] lg:h-full lg:min-h-[560px]" data-no-summon>
      <div className="paper-grid absolute inset-0 opacity-60" />
      {load ? (
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center font-mono text-[11px] text-ink-2">Loading graph…</div>}>
          <KnowledgeGraph3D active={inView} interactive={fine} onHover={setInfo} />
        </Suspense>
      ) : null}
      <div className="pointer-events-none absolute left-5 top-5">
        <p className="eyebrow !text-ink">EXP-02 · Knowledge graph</p>
        <p className="mt-2 max-w-[30ch] text-[13px] leading-[1.5] text-ink-2">ThreatMapper’s schema in 3D — {fine ? 'drag to orbit, hover a node' : 'auto-rotating'}.</p>
      </div>
      <AnimatePresence>
        {info ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute right-5 top-5 rounded-[8px] border border-line bg-white/95 px-3 py-2 font-mono text-[11px]"
          >
            <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: info.color }} />
            {info.label} · {info.degree} relationships
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-ink-2">
        {KG_LEGEND.map((t) => (
          <span key={t.label} className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full" style={{ background: t.color }} />
            {t.label}
          </span>
        ))}
        <span className="ml-auto">synthetic data · real schema</span>
      </div>
    </div>
  )
}

export function AILab() {
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:lab', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  useReveal(root)

  return (
    <section id="lab" ref={sectionRef} aria-labelledby="lab-title" className="relative bg-canvas-2 px-5 py-28 md:px-10 md:py-36 lg:px-14">
      <div className="paper-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="relative">
        <SectionHeader
          index="05"
          label="AI Lab"
          color="#E84CB8"
          aside="Experiments · shipped & conceptual"
          title={
            <span id="lab-title">
              <Line>A research studio for</Line>
              <Line>
                <span className="serif-accent">applied intelligence.</span>
              </Line>
            </span>
          }
          intro="The ideas underneath my projects, pulled out and made interactive. Each experiment is labelled honestly: shipped, experiment, or concept."
        />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8" data-reveal>
            <Panel id="lab-graph" className="h-full">
              <GraphPanel />
            </Panel>
          </div>
          <div className="lg:col-span-4">
            <Panel id="lab-notes" className="h-full">
              <ul className="divide-y divide-line" data-reveal-stagger>
                {labNotes.map((n) => (
                  <li key={n.code} className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10.5px] text-ink-2">{n.code}</span>
                      <span className="rounded-full px-2 py-0.5 font-mono text-[9.5px] text-white" style={{ background: STATUS[n.status] }}>
                        {n.status}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-[16px] font-medium tracking-[-0.02em]">{n.title}</h3>
                    <p className="mt-1.5 text-[13px] leading-[1.55] text-ink-soft">{n.body}</p>
                    <p className="mt-2 font-mono text-[10px] text-ink-2">↳ {n.source}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
          <div className="lg:col-span-12" data-reveal>
            <Panel id="lab-router" className="p-6 md:p-9">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
                <div>
                  <p className="eyebrow !text-ink">EXP-01 · Recovery router</p>
                  <h3 className="mt-3 text-[clamp(1.5rem,2.4vw,2.1rem)] font-medium tracking-[-0.03em]">
                    Rules first, <span className="serif-accent">LLM second.</span>
                  </h3>
                </div>
                <p className="max-w-[46ch] text-[13.5px] leading-[1.6] text-ink-2">
                  A faithful, in-browser re-creation of the Subscription Recovery Agent’s documented routing table. No API or model calls happen here.
                </p>
              </div>
              <RecoveryRouter />
            </Panel>
          </div>
        </div>
      </div>
    </section>
  )
}

import { ArrowUpRight } from 'lucide-react'
import { useRef, type ComponentType } from 'react'
import { archive, projects, type Project, type ProjectVisual } from '../../content/profile'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useReveal } from '../../hooks/useReveal'
import { cx, pad, useMergedRefs } from '../../lib/utils'
import { useAnchor, useSwarm } from '../../swarm/SwarmProvider'
import { GitHubIcon, PointerGlyph } from '../ui/Icons'
import { Line, SectionHeader } from '../ui/SectionHeader'
import { FederatedVisual } from '../visuals/FederatedVisual'
import { LedgerVisual } from '../visuals/LedgerVisual'
import { OrbitVisual } from '../visuals/OrbitVisual'
import { RecoveryVisual } from '../visuals/RecoveryVisual'
import { ThreatVisual } from '../visuals/ThreatVisual'
import { TwinVisual } from '../visuals/TwinVisual'

/** Phone heights per visual — interactive ones need room; aspect-ratio takes over from md up. */
const MOBILE_H: Record<ProjectVisual, number> = {
  recovery: 290,
  orbit: 270,
  threatmapper: 340,
  federated: 300,
  twin: 600,
  ledger: 400,
}

const VISUALS: Record<ProjectVisual, ComponentType> = {
  recovery: RecoveryVisual,
  orbit: OrbitVisual,
  threatmapper: ThreatVisual,
  federated: FederatedVisual,
  twin: TwinVisual,
  ledger: LedgerVisual,
}

/** Which focus areas a project demonstrates — ties the work back to software, cloud and data. */
function FocusTags({ p, className = '' }: { p: Project; className?: string }) {
  return (
    <div data-reveal className={`flex flex-wrap gap-1.5 ${className}`}>
      {p.focus.map((f) => (
        <span key={f} className="inline-flex items-center gap-1.5 rounded-full border border-ink/12 bg-canvas-2 px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-ink uppercase">
          <i className="h-1.5 w-1.5 rounded-full" style={{ background: p.accent }} />
          {f}
        </span>
      ))}
    </div>
  )
}

function ProjectLinks({ p }: { p: Project }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      {p.links.length === 0 ? <span className="font-mono text-[11px] text-ink-2">Team capstone — no public repository</span> : null}
      {p.links.map((l) => (
        <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5 text-[14px] font-medium">
          {l.label === 'GitHub' ? <GitHubIcon className="h-3.5 w-3.5" /> : null}
          <span className="u-link">{l.label}</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      ))}
    </div>
  )
}

/** The main project: full-width, first, and unmistakably the headline act. */
function LeadProject({ p }: { p: Project }) {
  const engine = useSwarm()
  const visualAnchor = useAnchor<HTMLDivElement>(`project-visual-${p.id}`, 'project-visual', { aim: 'inside' })
  const titleAnchor = useAnchor<HTMLHeadingElement>(`project-title-${p.id}`, 'project-title', { aim: 'word' })
  const md = useMediaQuery('(min-width: 768px)')
  const Visual = VISUALS[p.visual]
  const focusId = `project:${p.id}`

  return (
    <article id="main-project" className="relative scroll-mt-28 rounded-[16px] border border-line bg-white/70 p-5 md:p-10" aria-labelledby={`p-${p.id}`}>
      <div className="grid grid-cols-12 gap-x-6 gap-y-8">
        <div className="col-span-12 lg:col-span-7">
          <div data-reveal className="flex flex-wrap items-center gap-3">
            <span className="font-serif text-[64px] italic leading-none tracking-[-0.04em] text-ink">01</span>
            <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10.5px] tracking-[0.12em] text-white uppercase" style={{ background: p.accent }}>
              ★ Main project
            </span>
            <span className="eyebrow">{p.year}</span>
          </div>
          <p data-reveal className="eyebrow mt-8" style={{ color: p.accent }}>
            {p.kicker}
          </p>
          <h3 ref={titleAnchor} id={`p-${p.id}`} data-reveal className="display mt-3 text-[clamp(2.5rem,5.4vw,5.2rem)]">
            {p.title}
          </h3>
          <p data-reveal className="mt-3 font-mono text-[11px] tracking-[0.04em] text-ink-2">{p.role}</p>
        </div>
        <div className="col-span-12 lg:col-span-5 lg:self-end">
          <p data-reveal className="text-[18px] leading-[1.6] text-ink-soft">
            {p.summary}
          </p>
          <FocusTags p={p} className="mt-5" />
        </div>
      </div>

      <figure data-reveal data-reveal-y="60" className="mt-10">
        <div
          ref={visualAnchor}
          onPointerEnter={(e) =>
            e.pointerType === 'mouse' &&
            engine.focus({ id: focusId, anchorIds: [`project-visual-${p.id}`], label: `Inspecting · ${p.title}`, mode: 'perimeter', count: 14, marquee: true })
          }
          onPointerLeave={() => engine.blur(focusId)}
          className="swarm-frame dot-grid relative w-full overflow-hidden rounded-[12px] border-2 bg-white md:aspect-[32/15]"
          style={{ borderColor: p.accent, ...(md ? { minHeight: 380 } : { height: MOBILE_H[p.visual] }) }}
        >
          <Visual />
        </div>
        <figcaption className="mt-4 flex items-center justify-between gap-4 font-mono text-[10.5px] tracking-[0.06em] text-ink-2">
          <span>{p.caption}</span>
          <span className="hidden items-center gap-1.5 md:inline-flex">
            <PointerGlyph color={p.accent} size={8} /> hover to inspect
          </span>
        </figcaption>
      </figure>

      <div data-reveal-stagger className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <h4 className="eyebrow !text-ink">The problem</h4>
          <p className="mt-2.5 text-[14.5px] leading-[1.65] text-ink-soft">{p.problem}</p>
        </div>
        <div>
          <h4 className="eyebrow !text-ink">The approach</h4>
          <p className="mt-2.5 text-[14.5px] leading-[1.65] text-ink-soft">{p.solution}</p>
        </div>
        <div>
          <h4 className="eyebrow !text-ink">My part</h4>
          <ul className="mt-2.5 space-y-2.5">
            {p.highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-[14.5px] leading-[1.5]">
                <span className="mt-[3px] shrink-0">
                  <PointerGlyph color={p.accent} size={8} />
                </span>
                {h}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="eyebrow !text-ink">Built with</h4>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {p.stack.map((s) => (
              <span key={s} className="rounded-full border border-line bg-white px-2.5 py-1 font-mono text-[10.5px] text-ink">
                {s}
              </span>
            ))}
          </div>
          <div className="mt-6">
            <ProjectLinks p={p} />
          </div>
        </div>
      </div>
    </article>
  )
}

function ProjectRow({ p, i }: { p: Project; i: number }) {
  const engine = useSwarm()
  const visualAnchor = useAnchor<HTMLDivElement>(`project-visual-${p.id}`, 'project-visual', { aim: 'inside' })
  const titleAnchor = useAnchor<HTMLHeadingElement>(`project-title-${p.id}`, 'project-title', { aim: 'word' })
  const Visual = VISUALS[p.visual]
  const md = useMediaQuery('(min-width: 768px)')
  const flip = i % 2 === 0
  const focusId = `project:${p.id}`

  const inspect = () =>
    engine.focus({ id: focusId, anchorIds: [`project-visual-${p.id}`], label: `Inspecting · ${p.title}`, mode: 'perimeter', count: 12, marquee: true })
  const release = () => engine.blur(focusId)

  return (
    <article className="grid grid-cols-12 gap-x-6 gap-y-10 border-t border-line pt-10 md:pt-14" aria-labelledby={`p-${p.id}`}>
      {/* Text */}
      <div className={cx('col-span-12 lg:col-span-5', flip ? 'lg:order-2 lg:col-start-8' : '')}>
        <div data-reveal className="flex items-center gap-3">
          <span className="font-serif text-[64px] italic leading-none tracking-[-0.04em] text-ink">{pad(i + 1)}</span>
          <span className="h-px flex-1 bg-line" />
          <span className="eyebrow">{p.year}</span>
        </div>
        <p data-reveal className="eyebrow mt-8" style={{ color: p.accent }}>
          {p.kicker}
        </p>
        <h3 ref={titleAnchor} id={`p-${p.id}`} data-reveal className="display mt-3 text-[clamp(2.2rem,3.8vw,3.6rem)]">
          {p.title}
        </h3>
        <p data-reveal className="mt-2 font-mono text-[11px] tracking-[0.04em] text-ink-2">{p.role}</p>
        <FocusTags p={p} className="mt-4" />
        <p data-reveal className="mt-6 text-[16.5px] leading-[1.6] text-ink-soft">
          {p.summary}
        </p>

        <div data-reveal-stagger className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <h4 className="eyebrow !text-ink">The problem</h4>
            <p className="mt-2.5 text-[14px] leading-[1.6] text-ink-soft">{p.problem}</p>
          </div>
          <div>
            <h4 className="eyebrow !text-ink">The approach</h4>
            <p className="mt-2.5 text-[14px] leading-[1.6] text-ink-soft">{p.solution}</p>
          </div>
        </div>

        <ul data-reveal-stagger className="mt-8 space-y-2.5">
          {p.highlights.map((h) => (
            <li key={h} className="flex items-start gap-3 text-[14px] leading-[1.5]">
              <span className="mt-[3px] shrink-0">
                <PointerGlyph color={p.accent} size={8} />
              </span>
              {h}
            </li>
          ))}
        </ul>

        <div data-reveal className="mt-8 flex flex-wrap gap-1.5">
          {p.stack.map((s) => (
            <span key={s} className="rounded-full border border-line bg-white px-2.5 py-1 font-mono text-[10.5px] text-ink">
              {s}
            </span>
          ))}
        </div>

        <div data-reveal className="mt-8">
          <ProjectLinks p={p} />
        </div>
      </div>

      {/* Visual */}
      <div className={cx('col-span-12 lg:col-span-7', flip ? 'lg:order-1 lg:col-start-1' : '')}>
        <div className="lg:sticky lg:top-24">
          <figure data-reveal data-reveal-y="60">
            <div
              ref={visualAnchor}
              onPointerEnter={(e) => e.pointerType === 'mouse' && inspect()}
              onPointerLeave={release}
              className="swarm-frame relative w-full overflow-hidden rounded-[10px] border border-line bg-white transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)] hover:scale-[1.008] md:aspect-[16/11]"
              style={md ? { minHeight: 360 } : { height: MOBILE_H[p.visual] }}
            >
              <Visual />
            </div>
            <figcaption className="mt-4 flex items-center justify-between gap-4 font-mono text-[10.5px] tracking-[0.06em] text-ink-2">
              <span>{p.caption}</span>
              <span className="hidden items-center gap-1.5 md:inline-flex">
                <PointerGlyph color={p.accent} size={8} /> hover to inspect
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </article>
  )
}

export function Projects() {
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:projects', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  useReveal(root)
  const lead = projects.find((p) => p.lead)
  const rest = projects.filter((p) => !p.lead)

  return (
    <section id="projects" ref={sectionRef} aria-labelledby="projects-title" className="relative px-5 py-28 md:px-10 md:py-36 lg:px-14">
      <SectionHeader
        index="04"
        label="Selected work"
        color="#3478F6"
        aside={`${pad(projects.length)} featured · archive below`}
        title={
          <span id="projects-title">
            <Line>Things I’ve built —</Line>
            <Line>
              <span className="serif-accent">and shipped.</span>
            </Line>
          </span>
        }
        intro="Six case studies, led by my main project — the VFL capstone — then a research-internship platform on AWS, a buildathon agent and a live product. Each visual is either the real product or a working model of how it works."
      />

      <div className="space-y-28 md:space-y-40">
        {lead ? <LeadProject p={lead} /> : null}
        {rest.map((p, k) => (
          <ProjectRow key={p.id} p={p} i={k + (lead ? 1 : 0)} />
        ))}
      </div>

      <div className="mt-32">
        <div data-reveal className="flex items-end justify-between border-b border-ink/80 pb-4">
          <h3 className="text-[clamp(1.5rem,2.2vw,2rem)] font-medium tracking-[-0.03em]">
            Archive <span className="serif-accent">& coursework</span>
          </h3>
          <a href="https://github.com/Likhieee?tab=repositories" target="_blank" rel="noopener noreferrer" className="eyebrow u-link !text-ink">
            All repositories ↗
          </a>
        </div>
        <ul data-reveal-stagger>
          {archive.map((a) => {
            const row = (
              <>
                <span className="col-span-2 font-mono text-[11px] text-ink-2 md:col-span-1">{a.year || '—'}</span>
                <span className="col-span-10 text-[18px] font-medium tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-1.5 md:col-span-4">{a.title}</span>
                <span className="col-span-12 text-[14px] text-ink-soft md:col-span-4">{a.note}</span>
                <span className="col-span-10 font-mono text-[10.5px] text-ink-2 md:col-span-2">{a.stack}</span>
                <span className="col-span-2 flex justify-end md:col-span-1">
                  {a.href ? <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /> : null}
                </span>
              </>
            )
            const cls = 'group grid grid-cols-12 items-baseline gap-4 border-b border-line py-5 transition-colors'
            return (
              <li key={a.title}>
                {a.href ? (
                  <a href={a.href} target="_blank" rel="noopener noreferrer" className={`${cls} hover:bg-white/70`}>
                    {row}
                  </a>
                ) : (
                  <div className={cls}>{row}</div>
                )}
              </li>
            )
          })}
        </ul>
        <p data-reveal className="mt-4 font-mono text-[10.5px] text-ink-2">Rows without a link are listed on my résumé without a public repository.</p>
      </div>
    </section>
  )
}

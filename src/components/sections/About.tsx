import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useRef, type PointerEvent as RPointerEvent } from 'react'
import { about, profile } from '../../content/profile'
import { useReveal } from '../../hooks/useReveal'
import { pad, useMergedRefs } from '../../lib/utils'
import { useAnchor } from '../../swarm/SwarmProvider'
import { PointerGlyph } from '../ui/Icons'
import { Portrait } from '../ui/Portrait'
import { Line, SectionHeader } from '../ui/SectionHeader'
import { Words } from '../ui/Words'

/** Portrait with a gentle 3D tilt toward the pointer. */
function TiltPortrait() {
  const anchor = useAnchor<HTMLDivElement>('about-portrait', 'portrait:about', { aim: 'inside' })
  const local = useRef<HTMLDivElement>(null)
  const frameRef = useMergedRefs<HTMLDivElement>(local, anchor)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 140, damping: 16 })
  const sry = useSpring(ry, { stiffness: 140, damping: 16 })
  const glareX = useTransform(sry, [-8, 8], ['20%', '80%'])
  const glare = useTransform(glareX, (x) => `radial-gradient(circle at ${x} 20%, rgba(255,255,255,0.45), transparent 55%)`)
  const onMove = (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse' || !local.current) return
    const r = local.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    ry.set(px * 12)
    rx.set(-py * 10)
  }
  const reset = () => {
    rx.set(0)
    ry.set(0)
  }
  return (
    <div className="[perspective:1100px]" data-reveal>
      <motion.div
        ref={frameRef}
        onPointerMove={onMove}
        onPointerLeave={reset}
        style={{ rotateX: srx, rotateY: sry, transformStyle: 'preserve-3d' }}
        className="swarm-frame relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-canvas-2 shadow-lift"
      >
        <Portrait variant="about" />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{ background: glare }}
        />
      </motion.div>
    </div>
  )
}

function Fact({ i, label, value, detail }: { i: number; label: string; value: string; detail: string }) {
  const ref = useAnchor<HTMLDivElement>(`about-fact-${i}`, 'facts:about', { aim: 'corner' })
  return (
    <div ref={ref} className="grid grid-cols-12 items-baseline gap-4 border-t border-line py-5">
      <span className="eyebrow col-span-12 sm:col-span-3">{label}</span>
      <span className="col-span-12 text-[19px] font-medium tracking-[-0.02em] sm:col-span-5">{value}</span>
      <span className="col-span-12 text-[14px] leading-[1.5] text-ink-2 sm:col-span-4">{detail}</span>
    </div>
  )
}

function Principle({ i, title, body, source }: { i: number; title: string; body: string; source: string }) {
  const ref = useAnchor<HTMLDivElement>(`principle-${i}`, 'principles', { aim: 'corner' })
  const colors = ['#13B89A', '#3478F6', '#6741D9', '#A5C940']
  return (
    <div ref={ref} className="group relative border-t border-ink/80 pt-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-ink">{pad(i + 1)}</span>
        <span className="transition-transform duration-500 group-hover:-translate-x-1 group-hover:-translate-y-1">
          <PointerGlyph color={colors[i % colors.length]} size={11} />
        </span>
      </div>
      <h3 className="mt-6 text-[22px] font-medium leading-[1.15] tracking-[-0.03em]">{title}</h3>
      <p className="mt-3 text-[14.5px] leading-[1.6] text-ink-soft">{body}</p>
      <p className="eyebrow mt-5 !text-[10px]">From · {source}</p>
    </div>
  )
}

export function About() {
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:about', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  useReveal(root)
  const s = about.statement

  return (
    <section id="about" ref={sectionRef} aria-labelledby="about-title" className="relative px-5 py-28 md:px-10 md:py-36 lg:px-14">
      <SectionHeader
        index="02"
        label="About"
        color="#8758FF"
        aside="The human behind the intelligence"
        title={
          <span id="about-title">
            <Line>The human behind</Line>
            <Line>
              <span className="serif-accent">the intelligence.</span>
            </Line>
          </span>
        }
      />

      <div className="grid grid-cols-12 gap-x-6 gap-y-16">
        <div className="col-span-12 lg:col-span-7">
          <p data-reveal className="text-[clamp(1.6rem,2.7vw,2.6rem)] font-[450] leading-[1.18] tracking-[-0.03em]">
            <Words text={s.before} group="words:about" idPrefix="ab-a" />{' '}
            <span className="serif-accent text-[1.08em]">
              <Words text={s.emphasis} group="words:about" idPrefix="ab-b" />
            </span>{' '}
            <Words text={s.after} group="words:about" idPrefix="ab-c" />
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-2" data-reveal-stagger>
            {about.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="text-[16px] leading-[1.7] text-ink-soft">
                {p}
              </p>
            ))}
          </div>

          <div className="mt-14" data-reveal-stagger>
            {about.facts.map((f, i) => (
              <Fact key={f.label} i={i} {...f} />
            ))}
            <div className="border-t border-line" />
          </div>
        </div>

        <div className="col-span-12 md:col-span-8 md:col-start-3 lg:col-span-4 lg:col-start-9">
          <div className="lg:sticky lg:top-28">
            <TiltPortrait />
            <div data-reveal className="mt-5 flex items-start justify-between">
              <p className="font-mono text-[10.5px] leading-[1.6] tracking-[0.08em] text-ink-2 uppercase">
                Fig. 02 — {profile.name}
                <br />
                Hover to tilt
              </p>
              <PointerGlyph color="#8758FF" size={11} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-28">
        <div data-reveal className="mb-10 flex items-end justify-between gap-6">
          <h3 className="text-[clamp(1.6rem,2.4vw,2.2rem)] font-medium tracking-[-0.03em]">
            How I build — <span className="serif-accent">in four principles</span>
          </h3>
          <p className="eyebrow hidden md:block">Pulled from my own READMEs</p>
        </div>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4" data-reveal-stagger>
          {about.principles.map((p, i) => (
            <Principle key={p.title} i={i} {...p} />
          ))}
        </div>
      </div>
    </section>
  )
}

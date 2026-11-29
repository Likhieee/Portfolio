import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { ArrowDown, ArrowUpRight, Download } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { portraitUrl, profile, resumeUrl } from '../../content/profile'
import { gsap, scrollToTarget } from '../../lib/smooth'
import { hexA, useMergedRefs } from '../../lib/utils'
import { useAnchor, useSwarm, useSwarmEvent } from '../../swarm/SwarmProvider'
import { PointerGlyph } from '../ui/Icons'
import { MagneticButton } from '../ui/MagneticButton'
import { Portrait } from '../ui/Portrait'
import { Words } from '../ui/Words'

/** The last word of the headline gets rewritten live by an agent: select → delete → type. */
function Rotator() {
  const words = profile.headline.rotating
  const ref = useAnchor<HTMLSpanElement>('hero-rotator', 'rotator', { aim: 'word' })
  const [text, setText] = useState(words[0])
  const [sel, setSel] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const busy = useRef(false)
  const idx = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  useSwarmEvent('rewrite', (p: { color: string }) => {
    if (busy.current) return
    busy.current = true
    const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
    setSel(p.color)
    later(520, () => {
      setSel(null)
      setText('')
      setTyping(true)
      idx.current = (idx.current + 1) % words.length
      const next = words[idx.current]
      next.split('').forEach((_, i) => later(70 + i * 62, () => setText(next.slice(0, i + 1))))
      later(70 + next.length * 62 + 700, () => {
        setTyping(false)
        busy.current = false
      })
    })
  })

  return (
    <span className="relative whitespace-nowrap" aria-hidden="true">
      <span
        ref={ref}
        className="serif-accent relative inline-block pr-[0.04em] transition-[background-color,box-shadow] duration-200"
        style={sel ? { backgroundColor: hexA(sel, 0.2), boxShadow: `0 0 0 3px ${hexA(sel, 0.2)}`, borderRadius: 4 } : undefined}
      >
        {text || '​'}
        {typing ? <span className="caret" /> : null}
      </span>
    </span>
  )
}

/** Live agent count, isolated so the hero itself never re-renders on swarm events. */
export function AgentCount() {
  const [n, setN] = useState(0)
  useSwarmEvent('count', (c: number) => setN(c))
  return <span className="tabular-nums">{n}</span>
}

/** Scales a single line of text to exactly fill its container. */
function useFitText<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      const parent = el.parentElement
      if (!parent) return
      el.style.fontSize = '100px'
      const w = el.offsetWidth
      const avail = parent.clientWidth
      if (w > 0) el.style.fontSize = `${Math.min(260, (avail / w) * 100)}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement!)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [])
  return ref
}

export function Hero() {
  const engine = useSwarm()
  const rootRef = useRef<HTMLElement>(null)
  const sectionAnchor = useAnchor<HTMLElement>('section:hero', 'section')
  const headlineRef = useAnchor<HTMLHeadingElement>('hero-headline', 'hero')
  const portraitRef = useAnchor<HTMLDivElement>('hero-portrait', 'portrait:hero', { aim: 'inside' })
  const nameAnchor = useAnchor<HTMLDivElement>('hero-name', 'hero')
  const ctaRef = useAnchor<HTMLDivElement>('hero-cta', 'hero')
  const rolesRef = useAnchor<HTMLParagraphElement>('hero-roles', 'meta:hero', { aim: 'word' })
  const statusRef = useAnchor<HTMLDivElement>('hero-status', 'meta:hero', { aim: 'corner' })
  const nameFit = useFitText<HTMLDivElement>()
  const hudRef = useRef<HTMLSpanElement>(null)
  const sectionRef = useMergedRefs<HTMLElement>(rootRef, sectionAnchor)
  const ctx = useRef<gsap.Context | null>(null)
  const [revealed, setRevealed] = useState(engine.director.revealed)

  useSwarmEvent('reveal', () => setRevealed(true))

  useEffect(() => {
    engine.setHud(hudRef.current)
    return () => engine.setHud(null)
  }, [engine])

  // Hidden until the collective "builds" it.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    ctx.current = gsap.context(() => {
      if (engine.director.revealed) return
      gsap.set('[data-hero-line]', { yPercent: 118 })
      gsap.set('[data-hero-fade]', { opacity: 0, y: 22 })
      gsap.set('[data-hero-char]', { yPercent: 108 })
      gsap.set('[data-hero-portrait]', { clipPath: 'inset(100% 0% 0% 0%)' })
      gsap.set('[data-hero-portrait-inner]', { scale: 1.3 })
      gsap.set('[data-hero-rule]', { scaleX: 0 })
    }, root)
    return () => ctx.current?.revert()
  }, [engine])

  useEffect(() => {
    if (!revealed || !ctx.current) return
    ctx.current.add(() => {
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .to('[data-hero-line]', { yPercent: 0, duration: 1.45, stagger: 0.11 }, 0)
        .to('[data-hero-portrait]', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0.05)
        .to('[data-hero-portrait-inner]', { scale: 1, duration: 2.2 }, 0.1)
        .to('[data-hero-char]', { yPercent: 0, duration: 1.35, stagger: 0.026 }, 0.2)
        .to('[data-hero-rule]', { scaleX: 1, duration: 1.6, ease: 'expo.inOut' }, 0.2)
        .to('[data-hero-fade]', { opacity: 1, y: 0, duration: 1.2, stagger: 0.06 }, 0.38)
    })
  }, [revealed])

  // Subtle portrait parallax following the visitor's pointer.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 18 })
  const sy = useSpring(my, { stiffness: 60, damping: 18 })
  const imgX = useTransform(sx, (v) => v * -10)
  const imgY = useTransform(sy, (v) => v * -10)
  const frameX = useTransform(sx, (v) => v * 6)
  const frameY = useTransform(sy, (v) => v * 6)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mx.set(e.clientX / window.innerWidth - 0.5)
      my.set(e.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [mx, my])

  const nameChars = profile.name.toUpperCase().split('')

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col px-5 pb-5 pt-24 md:px-10 md:pt-28 lg:px-14"
    >
      <div className="grid flex-1 grid-cols-12 items-center gap-x-6 gap-y-10">
        {/* Left: identity + statement */}
        <div className="col-span-12 lg:col-span-8">
          <div ref={statusRef} data-hero-fade className="inline-flex items-center gap-2.5 rounded-full border border-line bg-white/80 py-1.5 pl-2.5 pr-3.5 shadow-[0_1px_2px_rgba(21,21,21,0.04)]">
            <span className="pulse-dot h-2 w-2 rounded-full bg-agent-emerald" />
            <span className="font-mono text-[10.5px] tracking-[0.14em] text-ink uppercase">{profile.status}</span>
          </div>

          <p data-hero-fade className="eyebrow mt-7">
            {profile.name} — {profile.location} · Portfolio ’26
          </p>

          <h1 id="hero-title" ref={headlineRef} className="display mt-4 text-[clamp(2.4rem,5.35vw,6.6rem)]">
            <span className="line">
              <span data-hero-line className="line-inner">
                <Words text={profile.headline.lead} group="words:hero" idPrefix="hw-lead" />
              </span>
            </span>
            <span className="line">
              <span data-hero-line className="line-inner">
                <Words text={profile.headline.verb} group="words:hero" idPrefix="hw-verb" /> <Rotator />
                <span className="sr-only">{profile.headline.rotating[0]}</span>
              </span>
            </span>
          </h1>

          <p ref={rolesRef} data-hero-fade className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] tracking-[0.06em] text-ink uppercase">
            {profile.roles.map((r, i) => (
              <span key={r} className="inline-flex items-center gap-3">
                {i > 0 ? <span className="h-3 w-px bg-line-strong" /> : null}
                {r}
              </span>
            ))}
          </p>

          <p data-hero-fade className="mt-5 max-w-[50ch] text-[16.5px] leading-[1.62] text-ink-soft">
            {profile.intro}
          </p>
          <p data-hero-fade className="mt-3 max-w-[50ch] font-serif text-[19px] italic leading-snug text-ink">
            {profile.statement}
          </p>

          <div ref={ctaRef} data-hero-fade className="mt-9 flex flex-wrap items-center gap-3">
            <MagneticButton anchorId="hero-cta-work" anchorGroup="cta:hero" onClick={() => scrollToTarget('#projects', -40)}>
              Explore my work <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
            </MagneticButton>
            <MagneticButton anchorId="hero-cta-collab" anchorGroup="cta:hero" variant="secondary" onClick={() => scrollToTarget('#contact')}>
              Let’s collaborate
            </MagneticButton>
            {resumeUrl ? (
              <MagneticButton anchorId="hero-cta-resume" anchorGroup="cta:hero" variant="ghost" href={resumeUrl} download="Likhith-Kumar-M-Resume.pdf">
                <Download className="h-4 w-4" /> Résumé
              </MagneticButton>
            ) : (
              <MagneticButton anchorId="hero-cta-contact" anchorGroup="cta:hero" variant="ghost" onClick={() => scrollToTarget('#contact')}>
                Contact me
              </MagneticButton>
            )}
          </div>

          <button
            type="button"
            data-hero-fade
            onClick={() => scrollToTarget('#main-project', -40)}
            className="group mt-6 inline-flex items-center gap-2.5 text-left font-mono text-[11px] tracking-[0.08em] text-ink uppercase"
          >
            <span className="rounded-full bg-agent-purple px-2 py-0.5 text-white">★ Main project</span>
            <span className="u-link">Verifiable Federated Intelligence (VFL)</span>
            <ArrowDown className="h-3 w-3 transition-transform duration-500 group-hover:translate-y-0.5" />
          </button>
        </div>

        {/* Right: portrait as an editorial artboard the agents are working on */}
        <div className="col-span-12 flex justify-center lg:col-span-4 lg:justify-end">
          <motion.div style={{ x: frameX, y: frameY, width: 'min(100%, calc(min(56svh, 520px) * 0.8))' }} className="relative">
            <div className="relative">
              <div data-hero-fade className="absolute -left-4 -top-4 hidden h-full w-full rounded-[6px] border border-line bg-canvas-2 md:block" aria-hidden="true" />
              <div ref={portraitRef} data-hero-portrait className="swarm-frame relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-canvas-2">
                <motion.div data-hero-portrait-inner style={{ x: imgX, y: imgY }} className="absolute -inset-3">
                  <Portrait variant="hero" />
                </motion.div>
              </div>
              {/* Design-tool selection chrome */}
              <div data-hero-fade className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute -inset-[7px] rounded-[2px] border border-agent-blue/70" />
                {[
                  '-left-[10px] -top-[10px]',
                  '-right-[10px] -top-[10px]',
                  '-left-[10px] -bottom-[10px]',
                  '-right-[10px] -bottom-[10px]',
                ].map((p) => (
                  <span key={p} className={`absolute h-[7px] w-[7px] border border-agent-blue bg-white ${p}`} />
                ))}
                <span className="absolute -top-8 left-[-7px] whitespace-nowrap font-mono text-[10.5px] text-agent-blue">
                  {portraitUrl ? 'portrait.webp' : 'identity.card'} — 4:5 crop
                </span>
              </div>
            </div>
            <div data-hero-fade className="mt-6 flex items-start justify-between gap-6">
              <p className="font-mono text-[10.5px] leading-[1.6] tracking-[0.08em] text-ink-2 uppercase">
                Fig. 01 — {profile.name}
                <br />
                B.Tech CSE, PES University · {profile.location}
              </p>
              <PointerGlyph color="#3478F6" size={11} />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Giant name */}
      <div className="relative mt-10 md:mt-6">
        <div data-hero-rule className="h-px origin-left bg-ink/80" />
        <div ref={nameAnchor} className="overflow-hidden pt-3" aria-hidden="true">
          <div ref={nameFit} className="display inline-block whitespace-nowrap font-semibold leading-[0.84] tracking-[-0.055em]">
            {nameChars.map((c, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span data-hero-char className="inline-block">
                  {c === ' ' ? ' ' : c}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Footer meta row */}
      <div data-hero-fade className="mt-4 flex items-center justify-between gap-4 font-mono text-[10.5px] tracking-[0.12em] text-ink-2 uppercase">
        <button type="button" onClick={() => scrollToTarget('#about', -40)} className="group inline-flex items-center gap-2 text-ink">
          <span className="relative grid h-7 w-4 place-items-start overflow-hidden rounded-full border border-ink/40">
            <motion.span
              className="mx-auto mt-1 block h-1.5 w-0.5 rounded-full bg-ink"
              animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </span>
          Scroll to explore
          <ArrowDown className="h-3 w-3 transition-transform duration-500 group-hover:translate-y-0.5" />
        </button>
        <span className="hidden items-center gap-2 md:inline-flex">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-agent-emerald" />
          <AgentCount /> agents · collective active
        </span>
        <span ref={hudRef} className="hidden tabular-nums lg:inline">
          x 0000 · y 0000
        </span>
      </div>
    </section>
  )
}

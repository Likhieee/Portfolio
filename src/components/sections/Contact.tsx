import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { ArrowUpRight, Check, Copy, Download, Mail } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { links, profile, resumeUrl } from '../../content/profile'
import { useReveal } from '../../hooks/useReveal'
import { prefersReducedMotion } from '../../lib/smooth'
import { useMergedRefs } from '../../lib/utils'
import { useAnchor, useSwarm, useSwarmEvent } from '../../swarm/SwarmProvider'
import { GitHubIcon, LinkedInIcon, PointerGlyph } from '../ui/Icons'
import { Line } from '../ui/SectionHeader'

interface Channel {
  key: string
  label: string
  value: string
  href: string
  icon: ReactNode
  copy?: string
  download?: boolean
}

function channels(): Channel[] {
  const out: Channel[] = []
  if (links.email) out.push({ key: 'email', label: 'Email', value: links.email, href: `mailto:${links.email}`, icon: <Mail className="h-4 w-4" />, copy: links.email })
  out.push({ key: 'linkedin', label: 'LinkedIn', value: 'likhith-kumar-m', href: links.linkedin, icon: <LinkedInIcon className="h-4 w-4" /> })
  out.push({ key: 'github', label: 'GitHub', value: '@Likhieee', href: links.github, icon: <GitHubIcon className="h-4 w-4" /> })
  if (links.whatsapp) out.push({ key: 'whatsapp', label: 'WhatsApp', value: 'Message me', href: links.whatsapp, icon: <ArrowUpRight className="h-4 w-4" /> })
  if (links.instagram) out.push({ key: 'instagram', label: 'Instagram', value: 'Follow along', href: links.instagram, icon: <ArrowUpRight className="h-4 w-4" /> })
  if (resumeUrl) out.push({ key: 'resume', label: 'Résumé', value: 'Download PDF', href: resumeUrl, icon: <Download className="h-4 w-4" />, download: true })
  return out
}

function ChannelRow({ c, i, shown }: { c: Channel; i: number; shown: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    if (!c.copy) return
    try {
      await navigator.clipboard.writeText(c.copy)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = c.href
    }
  }
  return (
    <motion.li
      initial={false}
      animate={shown ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 18, filter: 'blur(4px)' }}
      transition={{ duration: 0.8, delay: shown ? 0.15 + i * 0.08 : 0, ease: [0.16, 1, 0.3, 1] }}
      className="group border-b border-line"
    >
      <div className="flex items-center gap-4 py-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white text-ink transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-white">
          {c.icon}
        </span>
        <a
          href={c.href}
          {...(c.download ? { download: 'Likhith-Kumar-M-Resume.pdf' } : { target: c.key === 'email' ? undefined : '_blank', rel: 'noopener noreferrer' })}
          className="flex flex-1 items-baseline justify-between gap-4"
          tabIndex={shown ? 0 : -1}
        >
          <span>
            <span className="eyebrow block">{c.label}</span>
            <span className="mt-1.5 block text-[clamp(1.1rem,1.6vw,1.4rem)] font-medium tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-1">{c.value}</span>
          </span>
          <ArrowUpRight className="h-5 w-5 shrink-0 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
        </a>
        {c.copy ? (
          <button type="button" onClick={copy} className="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-white" aria-label={`Copy ${c.label.toLowerCase()}`} tabIndex={shown ? 0 : -1}>
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span key="ok" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
                  <Check className="h-4 w-4 text-agent-emerald" />
                </motion.span>
              ) : (
                <motion.span key="copy" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
                  <Copy className="h-4 w-4" />
                </motion.span>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {copied ? (
                <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: -30 }} exit={{ opacity: 0 }} className="absolute whitespace-nowrap rounded-full bg-ink px-2 py-1 font-mono text-[10px] text-white">
                  Copied
                </motion.span>
              ) : null}
            </AnimatePresence>
          </button>
        ) : null}
      </div>
    </motion.li>
  )
}

/** The orb the whole collective gathers around — and Agent 001 finally clicks. */
function CtaOrb({ unlocked }: { unlocked: boolean }) {
  const anchor = useAnchor<HTMLAnchorElement>('contact-cta', 'contact', { aim: 'center' })
  const local = useRef<HTMLAnchorElement>(null)
  const ref = useMergedRefs<HTMLAnchorElement>(local, anchor)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 180, damping: 16 })
  const sy = useSpring(y, { stiffness: 180, damping: 16 })
  const onMove = (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse' || !local.current) return
    const r = local.current.getBoundingClientRect()
    x.set((e.clientX - r.left - r.width / 2) * 0.35)
    y.set((e.clientY - r.top - r.height / 2) * 0.35)
  }
  const primary = links.email ? `mailto:${links.email}` : links.linkedin
  return (
    <motion.a
      ref={ref}
      href={primary}
      {...(links.email ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      onPointerMove={onMove}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
      style={{ x: sx, y: sy }}
      animate={unlocked ? { scale: [1, 0.92, 1.04, 1] } : {}}
      transition={{ duration: 0.7 }}
      className="swarm-btn group relative grid h-[168px] w-[168px] place-items-center rounded-full bg-ink text-center text-white shadow-lift md:h-[190px] md:w-[190px]"
      aria-label={links.email ? `Email ${profile.name}` : `Message ${profile.name} on LinkedIn`}
    >
      <span className="absolute inset-0 rounded-full ring-1 ring-ink/10 transition-transform duration-700 group-hover:scale-110" aria-hidden="true" />
      <span className="flex flex-col items-center gap-2">
        <PointerGlyph color="#FFFFFF" size={14} className="transition-transform duration-500 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
        <span className="text-[15px] font-medium leading-tight tracking-[-0.01em]">
          Start a<br />conversation
        </span>
      </span>
    </motion.a>
  )
}

export function Contact() {
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:contact', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  const engine = useSwarm()
  const [unlocked, setUnlocked] = useState(engine.director.contactUnlocked)
  useReveal(root)
  useSwarmEvent('contactUnlock', () => setUnlocked(true))

  // Fallback: never hold the contact details hostage to an animation.
  useEffect(() => {
    if (unlocked) return
    if (prefersReducedMotion()) {
      setUnlocked(true)
      return
    }
    const el = root.current
    if (!el) return
    let t = 0
    const io = new IntersectionObserver(([en]) => {
      window.clearTimeout(t)
      if (en.isIntersecting) t = window.setTimeout(() => setUnlocked(true), 7000)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(t)
    }
  }, [unlocked])

  const list = channels()

  return (
    <section id="contact" ref={sectionRef} aria-labelledby="contact-title" className="relative overflow-hidden px-5 pb-24 pt-28 md:px-10 md:pt-36 lg:px-14">
      <div data-reveal className="flex items-center gap-3 border-t border-line pt-5">
        <PointerGlyph color="#FF5A70" size={10} />
        <span className="eyebrow !text-ink">08</span>
        <span className="eyebrow">/ Contact</span>
        <span className="eyebrow ml-auto hidden md:inline">The grand finale</span>
      </div>

      <div className="mt-10 grid grid-cols-12 items-center gap-x-6 gap-y-10 lg:gap-y-6">
        <div className="col-span-12 lg:col-span-7">
          <h2 id="contact-title" data-reveal-lines className="display text-[clamp(3.2rem,6.8vw,8rem)] leading-[0.9]">
            <Line>Have an idea?</Line>
            <Line>
              Let’s <span className="serif-accent">build it.</span>
            </Line>
          </h2>
          <p data-reveal className="mt-10 max-w-[44ch] text-[18px] leading-[1.6] text-ink-soft">
            Have a project, collaboration or ambitious idea? Let’s make it real.
          </p>
          <p data-reveal className="mt-4 inline-flex items-center gap-2.5 rounded-full border border-line bg-white/80 py-1.5 pl-2.5 pr-3.5 font-mono text-[10.5px] tracking-[0.1em] text-ink uppercase">
            <span className="pulse-dot h-2 w-2 rounded-full bg-agent-emerald" />
            {profile.availability} · {profile.location}
          </p>
        </div>
        {/* The orb spans both rows on desktop; on phones it sits between the pitch and the links. */}
        <div className="relative col-span-12 flex min-h-[360px] items-center justify-center lg:col-span-5 lg:row-span-2 lg:min-h-[600px]">
          <CtaOrb unlocked={unlocked} />
        </div>
        <div className="col-span-12 lg:col-span-7">
          <ul className="border-t border-line" aria-live="polite">
            {list.map((c, i) => (
              <ChannelRow key={c.key} c={c} i={i} shown={unlocked} />
            ))}
          </ul>
          {!unlocked ? <p className="mt-4 font-mono text-[10.5px] text-ink-2">Agents are assembling your contact card…</p> : null}
        </div>
      </div>
    </section>
  )
}

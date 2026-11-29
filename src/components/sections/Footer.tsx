import { ArrowUp } from 'lucide-react'
import { links, profile } from '../../content/profile'
import { scrollToTarget } from '../../lib/smooth'
import { useAnchor, useSwarm } from '../../swarm/SwarmProvider'
import { NAV_LINKS } from '../Nav'
import { GitHubIcon, LinkedInIcon, PointerGlyph } from '../ui/Icons'

export function Footer() {
  const anchor = useAnchor<HTMLElement>('section:footer', 'section')
  const total = useSwarm().agents.length
  const year = new Date().getFullYear()
  return (
    <footer ref={anchor} className="relative border-t border-line px-5 pb-8 pt-16 md:px-10 lg:px-14">
      <div className="grid grid-cols-12 gap-x-6 gap-y-12">
        <div className="col-span-12 md:col-span-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-ink font-mono text-[14px] font-semibold text-white">{profile.monogram}</span>
            <div>
              <div className="text-[16px] font-medium tracking-[-0.02em]">{profile.name}</div>
              <div className="font-mono text-[11px] text-ink-2">{profile.title} · {profile.location}</div>
            </div>
          </div>
          <p className="mt-6 max-w-[46ch] text-[13.5px] leading-[1.65] text-ink-2">
            The pointers on this site are a choreographed simulation: {total} agents with their own physics and
            personalities, drawn on a single canvas in your browser. No AI services are called — the collective is a metaphor
            for how I work.
          </p>
        </div>
        <nav className="col-span-6 md:col-span-2 md:col-start-7" aria-label="Footer">
          <p className="eyebrow">Index</p>
          <ul className="mt-4 space-y-2">
            {NAV_LINKS.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    scrollToTarget(`#${l.id}`, -40)
                  }}
                  className="u-link text-[14px]"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="col-span-6 md:col-span-2">
          <p className="eyebrow">Elsewhere</p>
          <ul className="mt-4 space-y-2">
            <li>
              <a href={links.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[14px]">
                <GitHubIcon className="h-3.5 w-3.5" /> <span className="u-link">GitHub</span>
              </a>
            </li>
            <li>
              <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[14px]">
                <LinkedInIcon className="h-3.5 w-3.5" /> <span className="u-link">LinkedIn</span>
              </a>
            </li>
          </ul>
        </div>
        <div className="col-span-12 md:col-span-2">
          <p className="eyebrow">Colophon</p>
          <p className="mt-4 text-[12.5px] leading-[1.7] text-ink-2">React · TypeScript · Vite · Canvas 2D · GSAP · Framer Motion · Three.js · Lenis · Geist & Instrument Serif</p>
        </div>
      </div>

      <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 font-mono text-[10.5px] tracking-[0.08em] text-ink-2 uppercase">
        <span>
          © {year} {profile.name}
        </span>
        <span className="hidden items-center gap-2 md:inline-flex">
          <PointerGlyph color="#3478F6" size={8} /> 100+ minds. One digital identity.
        </span>
        <button type="button" onClick={() => scrollToTarget(0)} className="group inline-flex items-center gap-2 text-ink">
          Back to top <ArrowUp className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </footer>
  )
}

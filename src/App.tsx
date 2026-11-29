import { useEffect } from 'react'
import { IntroOverlay } from './components/IntroOverlay'
import { Nav } from './components/Nav'
import { ScrollProgress } from './components/ScrollProgress'
import { About } from './components/sections/About'
import { AILab } from './components/sections/AILab'
import { Contact } from './components/sections/Contact'
import { Footer } from './components/sections/Footer'
import { Hero } from './components/sections/Hero'
import { Journey } from './components/sections/Journey'
import { Projects } from './components/sections/Projects'
import { TechUniverse } from './components/sections/TechUniverse'
import { Workflow } from './components/sections/Workflow'
import { lockScroll, prefersReducedMotion, scrollToTarget } from './lib/smooth'
import { SwarmProvider, useSwarm } from './swarm/SwarmProvider'

/** Decides which intro to play and starts it once fonts are ready (so anchors measure true layout). */
function IntroController() {
  const engine = useSwarm()
  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem('collective:intro-seen') === '1'
    } catch {
      /* storage unavailable */
    }
    const hash = window.location.hash
    const mode = prefersReducedMotion() ? 'none' : seen || hash ? 'short' : 'full'
    if (mode === 'full') lockScroll(true)
    const off = engine.on('introDone', () => {
      lockScroll(false)
      if (hash && hash.length > 1) window.setTimeout(() => scrollToTarget(hash, hash === '#contact' ? 0 : -40), 150)
    })
    let started = false
    const start = () => {
      if (started) return
      started = true
      engine.startIntro(mode)
    }
    const t = window.setTimeout(start, 1500)
    document.fonts?.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(start)))
    return () => {
      window.clearTimeout(t)
      off()
    }
  }, [engine])
  return null
}

export default function App() {
  return (
    <SwarmProvider>
      <IntroController />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <IntroOverlay />
      <Nav />
      <ScrollProgress />
      <main id="main">
        <Hero />
        <About />
        <TechUniverse />
        <Projects />
        <AILab />
        <Journey />
        <Workflow />
        <Contact />
      </main>
      <Footer />
      <div className="grain" aria-hidden="true" />
    </SwarmProvider>
  )
}

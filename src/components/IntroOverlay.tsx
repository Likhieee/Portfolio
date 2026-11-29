import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useSwarm, useSwarmEvent } from '../swarm/SwarmProvider'
import { ROLES } from '../swarm/engine/roles'
import { pad } from '../lib/utils'

interface IntroState {
  phase: string
  count: number
  total: number
}

const MESSAGES: Record<string, string> = {
  boot: 'Initializing the collective',
  first: 'Agent 001 online',
  wave: 'Agents joining',
  collab: 'Assembling a digital identity',
}

/**
 * The first ten seconds. Text sits *under* the swarm canvas so the agents visibly work
 * over it. Skippable by button, scroll, swipe or any key.
 */
export function IntroOverlay() {
  const engine = useSwarm()
  const [s, setS] = useState<IntroState>({ phase: 'idle', count: 0, total: engine.agents.length })
  const [done, setDone] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [typed, setTyped] = useState('')

  useSwarmEvent('intro', (p: IntroState) => setS((prev) => ({ ...prev, ...p })))
  useSwarmEvent('reveal', () => setRevealed(true))
  useSwarmEvent('introDone', () => setDone(true))

  const running = !done && s.phase !== 'idle' && s.phase !== 'short' && s.phase !== 'done'

  // Skip on intent: wheel, swipe, keys.
  useEffect(() => {
    if (!running) return
    const skip = () => engine.skipIntro()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Shift') return
      skip()
    }
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      window.removeEventListener('keydown', onKey)
    }
  }, [running, engine])

  // Typewriter for the status line.
  const message = s.phase === 'wave' ? `${s.count} agents online` : (MESSAGES[s.phase] ?? '')
  useEffect(() => {
    if (!message) return
    let i = 0
    setTyped('')
    const id = window.setInterval(() => {
      i++
      setTyped(message.slice(0, i))
      if (i >= message.length) window.clearInterval(id)
    }, s.phase === 'wave' ? 12 : 34)
    return () => window.clearInterval(id)
  }, [message, s.phase])

  if (done) return null
  const showCenter = running && !revealed && ['boot', 'first', 'wave', 'collab'].includes(s.phase)
  const showTagline = running && !revealed && (s.phase === 'formation' || s.phase === 'click')
  const showRoster = running && !revealed && (s.phase === 'collab' || s.phase === 'formation')
  const progress = s.total ? s.count / s.total : 0

  return (
    <div className="pointer-events-none fixed inset-0 z-30" aria-live="polite">
      <AnimatePresence>
        {showCenter && (
          <motion.div
            key="center"
            className="absolute left-1/2 top-1/2 w-[min(88vw,460px)] -translate-x-1/2 -translate-y-1/2 text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.5 } }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="eyebrow">The Collective — v1.0</div>
            <div className="mt-4 font-sans text-[17px] tracking-[-0.01em] text-ink">
              {typed}
              <span className="caret" />
              {s.phase === 'boot' ? <span className="text-ink-2">…</span> : null}
            </div>
            <div className="mx-auto mt-5 flex w-[220px] items-center gap-3">
              <span className="font-mono text-[11px] tabular-nums text-ink">{pad(s.count, 3)}</span>
              <span className="relative h-px flex-1 bg-line">
                <motion.span
                  className="absolute inset-y-0 left-0 bg-ink"
                  animate={{ width: `${progress * 100}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
              <span className="font-mono text-[11px] tabular-nums text-ink-2">{pad(s.total, 3)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTagline && (
          <motion.div
            key="tagline"
            className="absolute inset-x-0 bottom-[9vh] text-center"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="font-sans text-[clamp(1.05rem,1.6vw,1.35rem)] font-medium tracking-[-0.02em] text-ink">
              {s.total}+ minds. <span className="serif-accent text-[1.12em]">One digital identity.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collaborator roster, like a multiplayer design file. */}
      <AnimatePresence>
        {showRoster && (
          <motion.div
            key="roster"
            className="absolute right-5 top-5 hidden items-center gap-3 sm:flex"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex -space-x-1.5">
              {ROLES.slice(0, 6).map((r, i) => (
                <motion.span
                  key={r.key}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: i * 0.06, type: 'spring', stiffness: 400, damping: 22 }}
                  className="grid h-7 w-7 place-items-center rounded-full border-2 border-canvas font-mono text-[9px] font-semibold"
                  style={{ background: r.color, color: r.ink }}
                  title={r.name}
                >
                  {r.short}
                </motion.span>
              ))}
              <span className="grid h-7 min-w-7 place-items-center rounded-full border-2 border-canvas bg-ink px-1.5 font-mono text-[9px] font-semibold text-white">
                +{Math.max(0, s.total - 6)}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chrome: credits + skip. */}
      <AnimatePresence>
        {running && !revealed && (
          <motion.div
            key="chrome"
            className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 md:p-7"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            <div className="eyebrow hidden md:block">Swarm engine · Canvas 2D · {s.total} agents</div>
            <button
              type="button"
              onClick={() => engine.skipIntro()}
              className="pointer-events-auto ml-auto inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 font-mono text-[11px] tracking-[0.12em] text-ink uppercase backdrop-blur transition-colors hover:border-ink/30"
            >
              Skip intro <span aria-hidden="true">→</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

import { gsap } from 'gsap'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AnchorOpts } from './engine/AnchorRegistry'
import { CursorEngine } from './engine/CursorEngine'

const SwarmContext = createContext<CursorEngine | null>(null)

/**
 * Mounts the single swarm canvas and drives the engine from GSAP's ticker — the same
 * requestAnimationFrame loop that powers Lenis and every ScrollTrigger on the page.
 */
export function SwarmProvider({ children }: { children: ReactNode }) {
  const [engine] = useState(() => new CursorEngine())
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    engine.mount(canvas)
    if (import.meta.env.DEV) (window as unknown as { __swarm: CursorEngine }).__swarm = engine
    const tick = (_time: number, deltaMs: number) => engine.tick(deltaMs / 1000)
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      engine.unmount()
    }
  }, [engine])

  return (
    <SwarmContext.Provider value={engine}>
      {children}
      <canvas ref={canvasRef} className="swarm-canvas" aria-hidden="true" />
    </SwarmContext.Provider>
  )
}

export function useSwarm() {
  const e = useContext(SwarmContext)
  if (!e) throw new Error('useSwarm must be used inside <SwarmProvider>')
  return e
}

/** Ref callback that registers an element as something the agents can see and touch. */
export function useAnchor<T extends HTMLElement = HTMLElement>(id: string | null | undefined, group: string, opts?: AnchorOpts) {
  const engine = useSwarm()
  const optsRef = useRef(opts)
  optsRef.current = opts
  return useCallback(
    (el: T | null) => {
      if (!el || !id) return
      engine.registerAnchor(id, el, group, {
        ...optsRef.current,
        onHit: optsRef.current?.onHit ? (a, c) => optsRef.current?.onHit?.(a, c) : undefined,
      })
      return () => engine.unregisterAnchor(id)
    },
    [engine, id, group],
  )
}

/** Subscribe to an engine event for the lifetime of the component. */
export function useSwarmEvent(ev: string, fn: (payload?: any) => void) {
  const engine = useSwarm()
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => engine.on(ev, (p) => fnRef.current(p)), [engine, ev])
}

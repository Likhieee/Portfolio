import { useEffect, useRef, type RefObject } from 'react'
import { gsap } from '../lib/smooth'

/**
 * Runs `fn(dt, time)` on the shared GSAP ticker — but only while `ref` is on screen.
 * Every animated visual on the page shares the same requestAnimationFrame loop.
 */
export function useInViewTicker(ref: RefObject<Element | null>, fn: (dt: number, time: number) => void, margin = '120px') {
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let active = false
    const tick = (time: number, deltaMs: number) => fnRef.current(Math.min(deltaMs / 1000, 1 / 20), time)
    const io = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting && !active) {
          active = true
          gsap.ticker.add(tick)
        } else if (!en.isIntersecting && active) {
          active = false
          gsap.ticker.remove(tick)
        }
      },
      { rootMargin: margin },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      if (active) gsap.ticker.remove(tick)
    }
  }, [ref, margin])
}

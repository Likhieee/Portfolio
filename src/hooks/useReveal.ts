import { useLayoutEffect, type RefObject } from 'react'
import { gsap, prefersReducedMotion } from '../lib/smooth'

/**
 * Scroll-triggered reveals for a section:
 *   [data-reveal]        fade + rise (optional data-reveal-delay, data-reveal-y)
 *   [data-reveal-lines]  masked line reveal of its .line-inner children
 *   [data-reveal-stagger] children rise in sequence
 */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = scope.current
    if (!root) return
    const reduced = prefersReducedMotion()
    const ctx = gsap.context(() => {
      const singles = gsap.utils.toArray<HTMLElement>('[data-reveal]')
      const lines = gsap.utils.toArray<HTMLElement>('[data-reveal-lines]')
      const groups = gsap.utils.toArray<HTMLElement>('[data-reveal-stagger]')
      if (reduced) {
        gsap.set(singles, { opacity: 1, y: 0 })
        return
      }
      singles.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: Number(el.dataset.revealY ?? 34) },
          {
            opacity: 1,
            y: 0,
            duration: 1.2,
            ease: 'expo.out',
            delay: Number(el.dataset.revealDelay ?? 0),
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          },
        )
      })
      lines.forEach((block) => {
        gsap.fromTo(
          block.querySelectorAll('.line-inner'),
          { yPercent: 112 },
          {
            yPercent: 0,
            duration: 1.3,
            ease: 'expo.out',
            stagger: 0.085,
            scrollTrigger: { trigger: block, start: 'top 88%', once: true },
          },
        )
      })
      groups.forEach((g) => {
        gsap.fromTo(
          g.children,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 1.05,
            ease: 'expo.out',
            stagger: 0.07,
            scrollTrigger: { trigger: g, start: 'top 88%', once: true },
          },
        )
      })
    }, root)
    return () => ctx.revert()
  }, [scope])
}

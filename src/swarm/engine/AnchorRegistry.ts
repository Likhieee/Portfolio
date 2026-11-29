import type { CursorAgent } from './CursorAgent'
import { rr, type RNG } from './math'

export type Aim = 'word' | 'inside' | 'corner' | 'center'

export interface AnchorOpts {
  /** Re-measure every frame (for elements that move by transform, e.g. a horizontal track). */
  live?: boolean
  aim?: Aim
  /** Custom reaction when an agent clicks this element. */
  onHit?: (agent: CursorAgent, color: string) => void
}

export interface Anchor {
  id: string
  group: string
  el: HTMLElement
  /** Document-space rectangle. */
  x: number
  y: number
  w: number
  h: number
  live: boolean
  aim: Aim
  onHit?: (agent: CursorAgent, color: string) => void
  lastHit: number
}

/** DOM elements the swarm can see, aim at and interact with. Rects are cached in page space. */
export class AnchorRegistry {
  private byId = new Map<string, Anchor>()
  private byGroup = new Map<string, Anchor[]>()
  version = 0

  register(id: string, el: HTMLElement, group: string, opts: AnchorOpts = {}, scrollY = window.scrollY) {
    this.unregister(id)
    const a: Anchor = {
      id,
      group,
      el,
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      live: !!opts.live,
      aim: opts.aim ?? 'inside',
      onHit: opts.onHit,
      lastHit: -10,
    }
    this.measure(a, scrollY)
    this.byId.set(id, a)
    const list = this.byGroup.get(group)
    if (list) list.push(a)
    else this.byGroup.set(group, [a])
    this.version++
    return a
  }

  unregister(id: string) {
    const a = this.byId.get(id)
    if (!a) return
    this.byId.delete(id)
    const list = this.byGroup.get(a.group)
    if (list) {
      const i = list.indexOf(a)
      if (i >= 0) list.splice(i, 1)
    }
    this.version++
  }

  measure(a: Anchor, scrollY: number) {
    const r = a.el.getBoundingClientRect()
    a.x = r.left
    a.y = r.top + scrollY
    a.w = r.width
    a.h = r.height
  }

  refreshAll(scrollY: number) {
    for (const a of this.byId.values()) this.measure(a, scrollY)
  }

  refreshLive(scrollY: number, group?: string) {
    for (const a of this.byId.values()) if (a.live && (!group || a.group.startsWith(group))) this.measure(a, scrollY)
  }

  get(id: string) {
    return this.byId.get(id) ?? null
  }

  group(name: string): readonly Anchor[] {
    return this.byGroup.get(name) ?? []
  }

  isVisible(a: Anchor, scrollY: number, vh: number, margin = 30) {
    return a.w > 0 && a.h > 0 && a.y + a.h > scrollY + margin && a.y < scrollY + vh - margin
  }

  pickVisible(groups: readonly string[], rng: RNG, scrollY: number, vh: number, vw: number): Anchor | null {
    const pool: Anchor[] = []
    for (const g of groups) {
      for (const a of this.group(g)) {
        if (this.isVisible(a, scrollY, vh) && a.x < vw && a.x + a.w > 0) pool.push(a)
      }
    }
    if (!pool.length) return null
    return pool[Math.floor(rng() * pool.length)]
  }

  /** A natural place for a pointer to rest on this element (document space). */
  aimPoint(a: Anchor, rng: RNG): { x: number; y: number } {
    switch (a.aim) {
      case 'word':
        return { x: a.x + a.w * rr(rng, 0.25, 0.8), y: a.y + a.h * rr(rng, 0.45, 0.78) }
      case 'corner': {
        const right = rng() < 0.6
        return { x: right ? a.x + a.w - rr(rng, 2, 10) : a.x + rr(rng, 2, 10), y: a.y + a.h * rr(rng, 0.55, 0.95) }
      }
      case 'center':
        return { x: a.x + a.w * rr(rng, 0.4, 0.6), y: a.y + a.h * rr(rng, 0.4, 0.62) }
      default:
        return { x: a.x + a.w * rr(rng, 0.12, 0.88), y: a.y + a.h * rr(rng, 0.14, 0.86) }
    }
  }
}

import type { Anchor } from './AnchorRegistry'
import type { CursorAgent } from './CursorAgent'
import { rr, wobble, type Rect } from './math'
import type { Behavior, EngineCtx, MoveOpts, Point } from './types'

/** Free exploration in screen space — the "explorer" default. */
export class Wander implements Behavior {
  readonly name = 'wander'
  readonly separate = true
  readonly avoid = true
  private dwellUntil = -1
  constructor(
    private region?: (e: EngineCtx) => Rect,
    private clickChance = 0.08,
    private moveOpts: MoveOpts = {},
  ) {}

  enter(a: CursorAgent, e: EngineCtx) {
    this.next(a, e)
  }

  private next(a: CursorAgent, e: EngineCtx) {
    const r = this.region ? this.region(e) : e.viewportRect(36)
    a.goTo(rr(e.rng, r.x, r.x + r.w), rr(e.rng, r.y, r.y + r.h), 'screen', e.rng, this.moveOpts)
    this.dwellUntil = -1
  }

  update(a: CursorAgent, e: EngineCtx) {
    if (!a.arrived) return
    if (this.dwellUntil < 0) {
      this.dwellUntil = e.time + a.dwell(e.rng)
      if (e.rng() < this.clickChance) e.click(a)
    } else if (e.time >= this.dwellUntil) this.next(a, e)
  }
}

/** Visit real DOM elements: hover a word, rest on a button, click to highlight. */
export class Inspect implements Behavior {
  readonly name = 'inspect'
  readonly separate = true
  readonly avoid = true
  private anchor: Anchor | null = null
  private dwellUntil = -1
  constructor(
    private groups: readonly string[],
    private clickChance = 0.45,
    private dwellMul = 1.25,
  ) {}

  enter(a: CursorAgent, e: EngineCtx) {
    this.next(a, e)
  }

  private next(a: CursorAgent, e: EngineCtx) {
    const an = e.anchors.pickVisible(this.groups, e.rng, e.scrollY, e.vh, e.vw)
    this.anchor = an
    this.dwellUntil = -1
    if (!an) {
      const r = e.viewportRect(40)
      a.goTo(rr(e.rng, r.x, r.x + r.w), rr(e.rng, r.y, r.y + r.h), 'screen', e.rng)
      return
    }
    const p = e.anchors.aimPoint(an, e.rng)
    a.goTo(p.x, p.y, 'page', e.rng, { precision: 2 })
  }

  update(a: CursorAgent, e: EngineCtx) {
    if (!a.arrived) {
      // The element scrolled away before we got there — pick something visible instead.
      const ty = a.tSpace === 'page' ? a.ty - e.scrollY : a.ty
      if (ty < -60 || ty > e.vh + 60) this.next(a, e)
      return
    }
    if (this.dwellUntil < 0) {
      this.dwellUntil = e.time + a.dwell(e.rng) * this.dwellMul
      const an = this.anchor
      if (an && e.rng() < this.clickChance) e.click(a, () => e.hitAnchor(an, a))
    } else if (e.time >= this.dwellUntil) this.next(a, e)
  }
}

/** Continuous moving target — formations, scans, rings. */
export class Slot implements Behavior {
  readonly name = 'slot'
  readonly separate = false
  readonly avoid: boolean
  constructor(
    private target: (e: EngineCtx, a: CursorAgent) => Point | null,
    private opts: MoveOpts = {},
    avoid = false,
  ) {
    this.avoid = avoid
  }

  enter(a: CursorAgent, e: EngineCtx) {
    const p = this.target(e, a)
    if (p) a.goTo(p.x, p.y, p.space, e.rng, { curve: 0, ...this.opts })
  }

  update(a: CursorAgent, e: EngineCtx) {
    const p = this.target(e, a)
    if (p) a.setTarget(p.x, p.y, p.space)
  }
}

/** Elliptical orbit around a moving centre (e.g. the portrait). */
export class Orbit implements Behavior {
  readonly name = 'orbit'
  readonly separate = false
  readonly avoid = true
  constructor(
    private center: (e: EngineCtx) => Point | null,
    private rx: number,
    private ry: number,
    private speed: number,
    private phase: number,
  ) {}

  enter(a: CursorAgent, e: EngineCtx) {
    a.goTo(a.x, a.y, 'screen', e.rng, { speed: 0.7, curve: 0.2 })
    this.update(a, e)
  }

  update(a: CursorAgent, e: EngineCtx) {
    const c = this.center(e)
    if (!c) return
    const ang = this.phase + e.time * this.speed
    const breathe = 1 + wobble(e.time * 0.4, a.p1, a.p2) * 0.05
    a.setTarget(c.x + Math.cos(ang) * this.rx * breathe, c.y + Math.sin(ang) * this.ry * breathe, c.space)
  }
}

/** Trails a leader at a loose offset — leader/follower groups. */
export class Follow implements Behavior {
  readonly name = 'follow'
  readonly separate = true
  readonly avoid = true
  private fallback = new Wander()
  private usingFallback = false
  constructor(
    private leader: CursorAgent,
    private angle: number,
    private dist: number,
  ) {}

  enter(a: CursorAgent, e: EngineCtx) {
    a.goTo(a.x, a.y, 'screen', e.rng, { speed: 1, curve: 0.1 })
  }

  update(a: CursorAgent, e: EngineCtx, dt: number) {
    const l = this.leader
    if (!l.active || l.exiting) {
      if (!this.usingFallback) {
        this.usingFallback = true
        this.fallback.enter(a, e)
      }
      this.fallback.update(a, e)
      return
    }
    if (this.usingFallback) this.usingFallback = false
    void dt
    const ang = this.angle + wobble(e.time * 0.35, a.p1, a.p2) * 0.7
    a.setTarget(l.x + Math.cos(ang) * this.dist, l.y + Math.sin(ang) * this.dist, 'screen')
  }
}

/** Approaches the visitor's real pointer, keeps a respectful distance, then loses interest. */
export class Curious implements Behavior {
  readonly name = 'curious'
  readonly separate = true
  avoid = true
  private state: 'idle' | 'engaged' | 'bored' = 'idle'
  private until = 0
  private wander = new Wander(undefined, 0.05)
  private ang = 0
  private dist = 56

  enter(a: CursorAgent, e: EngineCtx) {
    this.ang = rr(e.rng, 0, Math.PI * 2)
    this.dist = rr(e.rng, 44, 78)
    this.wander.enter(a, e)
  }

  update(a: CursorAgent, e: EngineCtx) {
    const p = e.pointer
    const recent = p.active && !p.coarse && e.time - p.lastMove < 2.5
    if (this.state === 'engaged') {
      if (!recent || e.time > this.until) {
        this.state = 'bored'
        this.until = e.time + rr(e.rng, 5, 10)
        this.avoid = true
        this.wander.enter(a, e)
        return
      }
      const ang = this.ang + wobble(e.time * 0.45, a.p1, a.p2) * 0.9
      a.setTarget(p.x + Math.cos(ang) * this.dist, p.y + Math.sin(ang) * this.dist, 'screen')
      return
    }
    this.wander.update(a, e)
    if (recent && (this.state === 'idle' || e.time > this.until)) {
      if (Math.hypot(a.x - p.x, a.y - p.y) < 460) {
        this.state = 'engaged'
        this.avoid = false
        this.until = e.time + rr(e.rng, 3.5, 7.5)
        a.goTo(p.x, p.y, 'screen', e.rng, { speed: 0.8 })
      }
    }
  }
}

/** Leave through the nearest screen edge, then switch off. */
export class Exit implements Behavior {
  readonly name = 'exit'
  readonly separate = false
  readonly avoid = false

  enter(a: CursorAgent, e: EngineCtx) {
    a.exiting = true
    const d = [a.x, e.vw - a.x, a.y, e.vh - a.y]
    const m = Math.min(...d)
    const j = rr(e.rng, -120, 120)
    let x = a.x + j
    let y = a.y + j
    if (m === d[0]) x = -60
    else if (m === d[1]) x = e.vw + 60
    else if (m === d[2]) y = -60
    else y = e.vh + 60
    a.goTo(x, y, 'screen', e.rng, { speed: rr(e.rng, 0.75, 1.15), precision: 30 })
  }

  update(a: CursorAgent, e: EngineCtx) {
    if (a.arrived || a.x < -50 || a.x > e.vw + 50 || a.y < -50 || a.y > e.vh + 50) e.deactivate(a)
  }
}

/** Stays exactly where it is placed (reduced-motion compositions). */
export class Hold implements Behavior {
  readonly name = 'hold'
  readonly separate = false
  readonly avoid = false
  update() {}
}

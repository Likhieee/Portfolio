import { AgentLabelManager } from './AgentLabelManager'
import { AnchorRegistry, type Anchor, type AnchorOpts } from './AnchorRegistry'
import { CursorAgent, TRAIL_POINTS, type Personality } from './CursorAgent'
import { CursorInteractionManager } from './CursorInteractionManager'
import { avoidPointer, integrate, separate } from './CursorPhysics'
import { CursorRenderer, type Link, type Marquee, type Ripple } from './CursorRenderer'
import { CAST, Director, type FocusSpec, type IntroMode, type SceneName } from './Director'
import { mulberry32, rr, type RNG, type Rect } from './math'
import { ROLES } from './roles'
import type { Behavior, EngineCtx, Space, Step } from './types'

export type Edge = 'left' | 'right' | 'top' | 'bottom'
type Handler = (payload?: any) => void

export interface RippleOpts {
  color: string
  r0?: number
  r1?: number
  dur?: number
  lw?: number
  a?: number
  delay?: number
}

const SEED = 20261122

function personalityFor(id: number, rng: RNG): Personality {
  if (id === 0) return 'leader'
  const m = id % 8
  if (m === 0) return 'leader'
  if (m === 1 || m === 2) return 'follower'
  const r = rng()
  if (r < 0.18) return 'fast'
  if (r < 0.32) return 'slow'
  if (r < 0.46) return 'curious'
  if (r < 0.66) return 'coordinated'
  if (r < 0.88) return 'explorer'
  return 'synced'
}

/**
 * CursorEngine — owns the swarm. One canvas, one loop, zero React re-renders per frame.
 * React talks to it through anchors (DOM elements the agents can see), focus/blur
 * calls (hover inspections) and a tiny event emitter (intro progress, reveals).
 */
export class CursorEngine implements EngineCtx {
  readonly agents: CursorAgent[] = []
  readonly anchors = new AnchorRegistry()
  readonly labels = new AgentLabelManager()
  readonly director: Director
  readonly rng: RNG = mulberry32(SEED)
  readonly isTouch: boolean
  readonly reduced: boolean
  readonly interaction: CursorInteractionManager

  time = 0
  vw = 1280
  vh = 800
  dpr = 1
  scrollY = 0
  paused = false
  fade = 1

  ripples: Ripple[] = []
  marquees: Marquee[] = []
  links: Link[] = []
  private linkTarget = 0

  private renderer: CursorRenderer | null = null
  private mounted = false
  private handlers = new Map<string, Set<Handler>>()
  private anchorTimer = 0
  private castScale = 1
  private trails = true
  private quality = 2
  private frameAcc = 0
  private frameCount = 0
  private countDirty = true
  private lastCountEmit = -1
  private ro: ResizeObserver | null = null
  private hitTimers = new WeakMap<HTMLElement, number>()

  constructor() {
    const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches
    this.isTouch = mq('(pointer: coarse)') && !mq('(pointer: fine)')
    this.reduced = mq('(prefers-reduced-motion: reduce)')
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280
    const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 8
    let n = 150
    if (w < 640) n = 40
    else if (w < 1024 || this.isTouch) n = 64
    else if (cores <= 2) n = 72
    else if (cores <= 4) n = 120
    if (this.reduced) n = 24
    this.castScale = Math.max(0.4, n / 150)

    for (let i = 0; i < n; i++) {
      const role = (i + 1) % ROLES.length
      this.agents.push(new CursorAgent(i, role, personalityFor(i, this.rng), this.rng))
    }
    for (const a of this.agents) if (a.personality === 'follower') a.leader = this.agents[a.id - (a.id % 8)] ?? null
    this.labels.max = w < 768 ? 3 : 7

    this.interaction = new CursorInteractionManager(
      () => this.time,
      (x, y) => this.director.summon(x, y),
    )
    this.director = new Director(this)
  }

  get pointer() {
    return this.interaction.pointer
  }

  // ───────────────────────────── lifecycle ─────────────────────────────
  mount(canvas: HTMLCanvasElement) {
    if (this.mounted) return
    this.mounted = true
    this.renderer = new CursorRenderer(canvas)
    this.measureViewport()
    this.scrollY = window.scrollY
    window.addEventListener('resize', this.onResize)
    this.interaction.attach()
    this.ro = new ResizeObserver(() => (this.anchorTimer = 0))
    this.ro.observe(document.body)
    document.fonts?.ready.then(() => {
      this.renderer?.invalidateLabels()
      this.anchorTimer = 0
    })
  }

  unmount() {
    if (!this.mounted) return
    this.mounted = false
    window.removeEventListener('resize', this.onResize)
    this.interaction.detach()
    this.ro?.disconnect()
    this.ro = null
  }

  private onResize = () => {
    this.measureViewport()
    this.anchorTimer = 0
  }

  private measureViewport() {
    this.vw = window.innerWidth
    this.vh = window.innerHeight
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.renderer?.resize(this.vw, this.vh, this.dpr, this.vw < 640 ? 0.9 : 1)
  }

  // ───────────────────────────── events ─────────────────────────────
  on(ev: string, fn: Handler) {
    let set = this.handlers.get(ev)
    if (!set) this.handlers.set(ev, (set = new Set()))
    set.add(fn)
    return () => {
      set!.delete(fn)
    }
  }

  emit(ev: string, payload?: unknown) {
    const set = this.handlers.get(ev)
    if (set) for (const fn of [...set]) fn(payload)
  }

  // ───────────────────────────── public API ─────────────────────────────
  registerAnchor(id: string, el: HTMLElement, group: string, opts?: AnchorOpts) {
    return this.anchors.register(id, el, group, opts, window.scrollY)
  }

  unregisterAnchor(id: string) {
    this.anchors.unregister(id)
  }

  startIntro(mode: IntroMode) {
    this.anchors.refreshAll(window.scrollY)
    this.director.startIntro(this.reduced ? 'none' : mode)
  }

  skipIntro() {
    this.director.skipIntro()
  }

  get introState() {
    return this.director.intro
  }

  focus(spec: FocusSpec) {
    this.director.focusOn(spec)
  }

  blur(id: string) {
    this.director.releaseFocus(id)
  }

  setWorkflowStage(i: number) {
    this.director.setWorkflowStage(i)
  }

  setHud(el: HTMLElement | null) {
    this.interaction.setHud(el)
  }

  setPaused(p: boolean) {
    this.paused = p
    this.emit('paused', p)
  }

  castFor(scene: SceneName) {
    return Math.min(this.agents.length, Math.round(CAST[scene] * this.castScale))
  }

  activeCount() {
    let n = 0
    for (const a of this.agents) if (a.active && !a.exiting) n++
    return n
  }

  viewportRect(margin = 36): Rect {
    const top = 84
    return { x: margin, y: top, w: Math.max(40, this.vw - margin * 2), h: Math.max(40, this.vh - top - margin) }
  }

  // ───────────────────────────── agent ops ─────────────────────────────
  spawnAt(a: CursorAgent, x: number, y: number, alpha = 0) {
    a.active = true
    a.exiting = false
    a.retiring = false
    a.focused = false
    a.x = x
    a.y = y
    a.vx = 0
    a.vy = 0
    a.alpha = alpha
    a.alphaTarget = 1
    a.script = []
    a.stepStarted = false
    a.pendingBehavior = null
    a.pressed = false
    a.arrived = false
    a.resetTrail()
    a.setTarget(x, y, 'screen')
    this.countDirty = true
  }

  spawnFromEdge(a: CursorAgent, edge: Edge) {
    const m = 36
    let x = 0
    let y = 0
    if (edge === 'left' || edge === 'right') {
      x = edge === 'left' ? -m : this.vw + m
      y = rr(this.rng, this.vh * 0.08, this.vh * 0.92)
    } else {
      x = rr(this.rng, this.vw * 0.06, this.vw * 0.94)
      y = edge === 'top' ? -m : this.vh + m
    }
    this.spawnAt(a, x, y, 1)
    const s = rr(this.rng, 200, 520)
    a.vx = edge === 'left' ? s : edge === 'right' ? -s : 0
    a.vy = edge === 'top' ? s : edge === 'bottom' ? -s : 0
  }

  deactivate(a: CursorAgent) {
    a.active = false
    a.exiting = false
    a.retiring = false
    a.focused = false
    a.behavior = null
    a.pendingBehavior = null
    a.script = []
    a.label = null
    a.labelLock = false
    a.labelAlpha = 0
    a.x = -200
    a.y = -200
    this.countDirty = true
  }

  private setBehavior(a: CursorAgent, b: Behavior) {
    a.behavior = b
    b.enter?.(a, this)
  }

  click(a: CursorAgent, fn?: (a: CursorAgent) => void, size = 1) {
    a.clickAt = this.time
    const page = a.attach > 0.5
    this.ripple(a.x, page ? a.y + this.scrollY : a.y, page ? 'page' : 'screen', {
      color: ROLES[a.role].color,
      r0: 3,
      r1: 20 * size + 4,
      dur: 0.5 + 0.18 * size,
      lw: 1.6,
      a: 0.85,
    })
    fn?.(a)
  }

  hitAnchor(an: Anchor, a: CursorAgent) {
    if (this.time - an.lastHit < 0.8) return
    an.lastHit = this.time
    const color = ROLES[a.role].color
    if (an.onHit) {
      an.onHit(a, color)
      return
    }
    const el = an.el
    el.style.setProperty('--hit', color)
    el.classList.add('swarm-hit')
    const prev = this.hitTimers.get(el)
    if (prev) window.clearTimeout(prev)
    this.hitTimers.set(
      el,
      window.setTimeout(() => el.classList.remove('swarm-hit'), 1150),
    )
  }

  ripple(x: number, y: number, space: Space, o: RippleOpts) {
    this.ripples.push({
      x,
      y,
      space,
      t0: this.time + (o.delay ?? 0),
      dur: o.dur ?? 0.6,
      r0: o.r0 ?? 3,
      r1: o.r1 ?? 22,
      color: o.color,
      lw: o.lw ?? 1.5,
      a: o.a ?? 0.8,
    })
  }

  addMarquee(m: Marquee) {
    this.marquees.push(m)
    return m
  }

  setLinks(links: Link[], alpha: number) {
    this.links = links
    this.linkTarget = alpha
  }

  fadeLinks() {
    this.linkTarget = 0
  }

  // ───────────────────────────── scripts ─────────────────────────────
  private runScript(a: CursorAgent) {
    const s: Step = a.script[0]
    if (!a.stepStarted) {
      a.stepStarted = true
      a.stepTime = this.time
      switch (s.k) {
        case 'move':
          a.goTo(s.x, s.y, s.space, this.rng, s.o)
          break
        case 'moveTo': {
          const p = s.to()
          if (p) a.goTo(p.x, p.y, p.space, this.rng, s.o)
          break
        }
        case 'press':
          a.pressed = true
          s.fn?.(a)
          break
        case 'release':
          a.pressed = false
          s.fn?.(a)
          break
        case 'click':
          this.click(a, s.fn, s.size)
          break
        case 'call':
          s.fn(a)
          break
        case 'label':
          if (s.text) this.labels.force(a, s.text, s.d ?? 2.5, this.time)
          else a.labelUntil = 0
          break
        case 'wait':
          break
      }
    }
    // The step may have replaced the script (e.g. a 'call' that sets new work).
    if (a.script[0] !== s) return
    let done = true
    switch (s.k) {
      case 'move':
        done = a.arrived
        break
      case 'moveTo': {
        const p = s.to()
        if (p) {
          a.setTarget(p.x, p.y, p.space)
          done = a.arrived
        }
        break
      }
      case 'wait':
        done = this.time - a.stepTime >= s.d
        break
      case 'click':
        done = this.time - a.stepTime >= 0.14
        break
    }
    if (done) {
      a.script.shift()
      a.stepStarted = false
      if (!a.script.length && a.behavior) a.behavior.enter?.(a, this)
    }
  }

  // ───────────────────────────── frame ─────────────────────────────
  tick(dtRaw: number) {
    if (!this.mounted || !this.renderer) return
    const dt = Math.min(Math.max(dtRaw, 0), 1 / 20)
    this.time += dt

    const sy = window.scrollY
    const dS = sy - this.scrollY
    this.scrollY = sy

    this.fade += ((this.paused ? 0 : 1) - this.fade) * Math.min(1, dt * 6)

    // Anchors: full refresh ~1×/s, live ones every frame while their scene is on.
    this.anchorTimer -= dt
    if (this.anchorTimer <= 0) {
      this.anchors.refreshAll(sy)
      this.anchorTimer = 1
    } else if (this.director.scene === 'workflow') this.anchors.refreshLive(sy, 'stage')

    // Page-locked agents ride along with the content as it scrolls — but, like a real
    // pointer, they can never be carried far off-screen: they park just past the edge,
    // ready to re-enter the moment they get somewhere visible to go.
    const park = 90
    for (const a of this.agents) {
      if (!a.active || a.attach === 0) continue
      if (dS !== 0) {
        a.y -= dS * a.attach
        if (a.hasTrail) for (let i = 1; i < TRAIL_POINTS * 2; i += 2) a.trail[i] -= dS * a.attach
      }
      // (Reduced motion: still compositions track the page exactly, so they are never parked.)
      if (this.reduced) continue
      if (a.y < -park) {
        a.y = -park
        if (a.vy < 0) a.vy = 0
        a.resetTrail()
      } else if (a.y > this.vh + park) {
        a.y = this.vh + park
        if (a.vy > 0) a.vy = 0
        a.resetTrail()
      }
    }

    if (this.paused) {
      this.renderFrame()
      return
    }

    this.director.update(dt)

    for (const a of this.agents) {
      if (!a.active) continue
      if (a.pendingBehavior && this.time >= a.pendingAt) {
        const b = a.pendingBehavior
        a.pendingBehavior = null
        this.setBehavior(a, b)
      }
      if (a.script.length) this.runScript(a)
      else a.behavior?.update(a, this, dt)
    }

    if (!this.reduced) {
      separate(this.agents)
      avoidPointer(this.agents, this.pointer, this.time)
    }

    for (const a of this.agents) {
      if (!a.active) continue
      if (!this.reduced) integrate(a, sy, this.time, dt)
      const pressTarget = a.pressed || this.time - a.clickAt < 0.075 ? 1 : 0
      a.press += (pressTarget - a.press) * Math.min(1, dt * 26)
      a.alpha += (a.alphaTarget - a.alpha) * Math.min(1, dt * 5)
      if (a.hasTrail && this.trails) a.pushTrail()
    }

    this.labels.update(this.agents, this, dt)

    for (const m of this.marquees) {
      if (m.dragging && m.agent) {
        m.x1 = m.agent.x
        m.y1 = m.agent.y + (m.space === 'page' ? sy : 0)
      } else if (m.visible && m.fx1 !== undefined && m.fy1 !== undefined) {
        const k = Math.min(1, dt * 7)
        m.x1 += (m.fx1 - m.x1) * k
        m.y1 += (m.fy1 - m.y1) * k
      }
      const target = m.fading ? 0 : m.visible ? 1 : 0
      m.alpha += (target - m.alpha) * Math.min(1, dt * (m.fading ? 3 : 10))
    }
    this.marquees = this.marquees.filter((m) => !(m.fading && m.alpha < 0.01))

    if (this.links.length) {
      for (const l of this.links) l.alpha += (this.linkTarget - l.alpha) * Math.min(1, dt * 3)
      if (this.linkTarget === 0 && this.links[0].alpha < 0.01) this.links = []
    }

    this.ripples = this.ripples.filter((r) => this.time - r.t0 < r.dur)

    this.renderFrame()

    if (this.countDirty && this.time - this.lastCountEmit > 0.12) {
      this.countDirty = false
      this.lastCountEmit = this.time
      this.emit('count', this.activeCount())
    }

    this.monitor(dtRaw)
  }

  private renderFrame() {
    this.renderer!.draw({
      agents: this.agents,
      ripples: this.ripples,
      marquees: this.marquees,
      links: this.links,
      scrollY: this.scrollY,
      time: this.time,
      vw: this.vw,
      vh: this.vh,
      fade: this.fade,
      trails: this.trails && !this.reduced,
    })
  }

  /** Adaptive quality: if frames get slow after the intro, shed trails, then agents. */
  private monitor(dt: number) {
    if (this.director.intro !== 'done' || dt > 0.1) return
    this.frameAcc += dt
    this.frameCount++
    if (this.frameCount < 150) return
    const avg = this.frameAcc / this.frameCount
    this.frameAcc = 0
    this.frameCount = 0
    if (avg < 0.026 || this.quality === 0) return
    this.quality--
    if (this.quality === 1) this.trails = false
    else {
      this.castScale *= 0.6
      this.labels.max = Math.min(this.labels.max, 3)
      this.director.setScene(this.director.scene)
    }
  }
}

import type { Anchor } from './AnchorRegistry'
import { Curious, Exit, Follow, Hold, Inspect, Orbit, Slot, Wander } from './behaviors'
import type { CursorAgent } from './CursorAgent'
import type { CursorEngine, Edge } from './CursorEngine'
import {
  assignByAngle,
  assignGreedy,
  giantPointer,
  gridLayout,
  neuralLayout,
  perimeterLayout,
  ringLayout,
  type XY,
} from './CursorFormationManager'
import { TAU, pick, rr, wobble, type Rect } from './math'
import type { Marquee } from './CursorRenderer'
import { INK, ROLE, ROLES } from './roles'
import type { Behavior, EngineCtx, MoveOpts, Point, Space, Step } from './types'

export type IntroMode = 'full' | 'short' | 'none'
export type SceneName = 'hero' | 'about' | 'expertise' | 'projects' | 'lab' | 'journey' | 'workflow' | 'contact'

/** How many agents each scene keeps on stage (desktop; scaled down on smaller devices). */
export const CAST: Record<SceneName, number> = {
  hero: 34,
  about: 22,
  expertise: 28,
  projects: 24,
  lab: 16,
  journey: 18,
  workflow: 30,
  contact: 1000,
}

/** Which role "owns" each stage of the build pipeline (null = everyone: deployment). */
export const WORKFLOW_ROLES: (number | null)[] = [
  ROLE.PRODUCT,
  ROLE.RESEARCH,
  ROLE.ARCHITECT,
  ROLE.UI,
  ROLE.FRONTEND,
  ROLE.BACKEND,
  ROLE.AI,
  ROLE.QUALITY,
  null,
]

export interface FocusSpec {
  id: string
  anchorIds: string[]
  label?: string
  count?: number
  mode: 'perimeter' | 'points'
  marquee?: boolean
}

const EDGES: Edge[] = ['left', 'right', 'top', 'bottom']

const move = (x: number, y: number, space: Space, o?: MoveOpts): Step => ({ k: 'move', x, y, space, o })
const moveTo = (to: () => Point | null, o?: MoveOpts): Step => ({ k: 'moveTo', to, o })
const wait = (d: number): Step => ({ k: 'wait', d })
const click = (fn?: (a: CursorAgent) => void, size?: number): Step => ({ k: 'click', fn, size })
const call = (fn: (a: CursorAgent) => void): Step => ({ k: 'call', fn })

interface Timed {
  at: number
  fn: () => void
}

export class Director {
  scene: SceneName = 'hero'
  intro: 'idle' | 'running' | 'done' = 'idle'
  revealed = false
  contactUnlocked = false

  private queue: Timed[] = []
  private clock = 0
  private timers: Timed[] = []
  private focus: { id: string; agents: CursorAgent[]; marquee: Marquee | null } | null = null
  private formation: { cx: number; cy: number; tip: XY; squeeze: number; squeezeAt: number } | null = null
  private nextRewrite = 0

  // Contact finale.
  private contactStage: 'idle' | 'gather' | 'rings' | 'click' | 'after' | 'settled' = 'idle'
  private contactT = 0
  private radii: number[] = []
  private ringRot: number[] = []
  private ringScale = 1
  private ringScaleTarget = 1
  private ringSlots = new Map<CursorAgent, { ring: number; index: number; count: number }>()
  private freeRingSlots: { ring: number; index: number; count: number }[] = []

  // Workflow pipeline.
  private workflowStage = 0
  private workflowCrew: CursorAgent[] = []

  constructor(private e: CursorEngine) {}

  // ───────────────────────────── timing helpers ─────────────────────────────
  private at(t: number, fn: () => void) {
    this.queue.push({ at: t, fn })
  }
  private later(delay: number, fn: () => void) {
    this.timers.push({ at: this.e.time + delay, fn })
  }
  private sortQueue() {
    this.queue.sort((a, b) => a.at - b.at)
  }

  private setBehavior(a: CursorAgent, b: Behavior, enter = true) {
    a.behavior = b
    a.pendingBehavior = null
    if (enter) b.enter?.(a, this.e)
  }

  /** Assign a scene behaviour after a small, per-agent delay so the swarm never moves in lockstep. */
  assignScene(a: CursorAgent, scene: SceneName, delay: number) {
    if (a.retiring || a.exiting) return
    a.pendingBehavior = this.behaviorFor(a, scene)
    a.pendingAt = this.e.time + delay
  }

  private retire(a: CursorAgent, delay: number) {
    if (a.id === 0 && this.e.agents.length > 1) return
    a.retiring = true
    a.focused = false
    a.pendingBehavior = new Exit()
    a.pendingAt = this.e.time + delay
  }

  private centerOf(id: string, dy = 0) {
    return (ee: EngineCtx): Point | null => {
      const an = ee.anchors.get(id)
      return an ? { x: an.x + an.w / 2, y: an.y + an.h / 2 + dy, space: 'page' } : null
    }
  }

  private localRegion(x: number, y: number, w: number, h: number) {
    return (ee: EngineCtx): Rect => {
      const rx = Math.max(24, Math.min(ee.vw - 24 - w, x - w / 2))
      const ry = Math.max(80, Math.min(ee.vh - 24 - h, y - h / 2))
      return { x: rx, y: ry, w, h }
    }
  }

  private sectionRegion(id: string) {
    return (ee: EngineCtx): Rect => {
      const an = ee.anchors.get(id)
      const vr = ee.viewportRect(40)
      if (!an) return vr
      const top = Math.max(vr.y, an.y - ee.scrollY)
      const bottom = Math.min(vr.y + vr.h, an.y + an.h - ee.scrollY)
      if (bottom - top < 120) return vr
      return { x: vr.x, y: top, w: vr.w, h: bottom - top }
    }
  }

  // ───────────────────────────── intro ─────────────────────────────
  startIntro(mode: IntroMode) {
    if (this.intro !== 'idle') return
    this.intro = 'running'
    this.clock = 0
    this.queue = []
    if (mode === 'none') {
      this.staticComposition()
      this.reveal(false)
      this.finishIntro()
      return
    }
    if (mode === 'short') this.buildShortIntro()
    else this.buildFullIntro()
    this.sortQueue()
  }

  skipIntro() {
    if (this.intro !== 'running' || this.e.reduced) return
    this.queue = []
    const e = this.e
    e.emit('intro', { phase: 'skip', count: e.activeCount(), total: e.agents.length })
    e.labels.clearAll(e.agents)
    this.formation = null
    for (const m of e.marquees) {
      m.fading = true
      m.dragging = false
      m.agent = null
    }
    e.fadeLinks()
    if (!this.revealed) this.reveal(false)
    this.at(this.clock + 0.3, () => this.finishIntro())
  }

  private randomHome(): XY {
    const e = this.e
    const cx = e.vw / 2
    const cy = e.vh / 2
    for (let i = 0; i < 30; i++) {
      const x = rr(e.rng, 40, e.vw - 40)
      const y = rr(e.rng, 96, e.vh - 40)
      if (Math.abs(x - cx) < 250 && Math.abs(y - cy) < 100) continue
      return { x, y }
    }
    return { x: rr(e.rng, 40, e.vw - 40), y: rr(e.rng, 96, e.vh * 0.3) }
  }

  private buildFullIntro() {
    const e = this.e
    const N = e.agents.length
    const cx = e.vw / 2
    const cy = e.vh / 2
    const A0 = e.agents[0]

    this.at(0, () => e.emit('intro', { phase: 'boot', count: 0, total: N }))

    // Scene 1 → 2: the first mind wakes up, crosses the canvas and clicks once.
    this.at(0.85, () => {
      e.spawnAt(A0, -24, e.vh * 0.72, 1)
      A0.vx = 380
      this.setBehavior(A0, new Hold(), false)
      e.labels.lock(A0, 'Agent 001')
      A0.script = [
        move(cx - 4, cy + 62, 'screen', { speed: 0.42, curve: -0.2, precision: 1.5 }),
        wait(0.32),
        click(() => e.emit('intro', { phase: 'first', count: 1, total: N }), 1.7),
        wait(0.5),
        call((a) => {
          e.labels.unlock(a, e.time, 1.4)
          this.setBehavior(a, new Wander(this.localRegion(a.x, a.y, 180, 110), 0.15))
        }),
      ]
    })

    // Waves: 5 → 15 → 30 → 60 → everyone.
    const scale = N / 150
    const plan = [5, 15, 30, 60].map((p) => Math.max(1, Math.round(p * scale)))
    const times = [2.2, 2.9, 3.5, 4.1, 4.7]
    const edgeSets: Edge[][] = [['right', 'top'], ['bottom', 'left'], EDGES, EDGES, EDGES]
    let used = 1
    for (let w = 0; w < 5 && used < N; w++) {
      const size = w < 4 ? Math.min(plan[w], N - used) : N - used
      const t = times[w]
      for (let i = 0; i < size; i++) {
        const a = e.agents[used + i]
        const edge = pick(e.rng, edgeSets[w])
        this.at(t + rr(e.rng, 0, 0.5), () => {
          e.spawnFromEdge(a, edge)
          const home = this.randomHome()
          this.setBehavior(a, new Wander(this.localRegion(home.x, home.y, 150, 110), 0.1), false)
          a.goTo(home.x, home.y, 'screen', e.rng, { speed: rr(e.rng, 0.6, 1) })
        })
      }
      used += size
      const count = used
      this.at(t + 0.3, () => e.emit('intro', { phase: 'wave', count, total: N }))
    }

    // Scene 3: collaboration. Scene 4: one identity. Then the reveal.
    this.at(5.3, () => this.collaborate())
    this.at(7.9, () => this.toGiantPointer())
    this.at(9.35, () => this.giantClick())
    this.at(9.55, () => this.reveal(true))
    this.at(10.8, () => this.finishIntro())
  }

  private buildShortIntro() {
    const e = this.e
    const R = e.castFor('hero')
    e.emit('intro', { phase: 'short', count: 0, total: e.agents.length })
    for (let i = 0; i < R; i++) {
      const a = e.agents[i]
      this.at(rr(e.rng, 0, 0.4), () => {
        e.spawnFromEdge(a, pick(e.rng, EDGES))
        this.setBehavior(a, new Inspect(['words:hero', 'cta:hero'], 0.5, 0.5))
      })
    }
    this.at(0.5, () => this.reveal(false))
    this.at(1.2, () => this.finishIntro())
  }

  /** Scene 3 — every role does its job at once: an ecosystem of collaborators. */
  private collaborate() {
    const e = this.e
    e.emit('intro', { phase: 'collab', count: e.activeCount(), total: e.agents.length })
    const act = e.agents.filter((a) => a.active)
    const byRole: CursorAgent[][] = ROLES.map(() => [])
    for (const a of act) byRole[a.role].push(a)

    const headline = e.anchors.get('hero-headline')
    const portrait = e.anchors.get('hero-portrait')
    const name = e.anchors.get('hero-name')
    const t0 = e.time

    // UI designers: draw selection marquees exactly where the layout will appear.
    const targets: [Anchor | null, string][] = [
      [headline, 'headline.tsx'],
      [portrait, 'portrait'],
      [name, 'identity.tsx'],
    ]
    byRole[ROLE.UI].forEach((a, i) => {
      const [an, label] = targets[i] ?? [null, '']
      if (an) {
        this.setBehavior(a, new Inspect(['words:hero', 'portrait:hero'], 0.3), false)
        this.drawMarquee(a, an, label, 0.55)
        e.labels.lock(a, ROLES[ROLE.UI].name)
        this.later(2.3, () => e.labels.unlock(a, e.time, 0.2))
      } else this.setBehavior(a, new Inspect(['words:hero', 'portrait:hero'], 0.4))
    })

    // Frontend agents: working through the headline, word by word.
    byRole[ROLE.FRONTEND].forEach((a) => {
      if (a.id !== 0 || !a.scripted) this.setBehavior(a, new Inspect(['words:hero'], 0.75, 0.55))
    })

    // AI engineers: a living neural network, wired together.
    const ai = byRole[ROLE.AI]
    const layers = ai.length >= 14 ? [3, 4, 4, 3] : ai.length >= 10 ? [3, 4, 3] : ai.length >= 7 ? [2, 3, 2] : []
    const nn = layers.reduce((s, c) => s + c, 0)
    if (nn) {
      const gx = e.vw < 768 ? 40 : 56
      const gy = e.vw < 768 ? 30 : 40
      const cxN = e.vw < 768 ? e.vw * 0.5 : e.vw * 0.8
      const cyN = e.vw < 768 ? e.vh * 0.24 : e.vh * 0.3
      const { points, edges } = neuralLayout(cxN, cyN, layers, gx, gy)
      const members = ai.slice(0, nn)
      const map = assignGreedy(members, points)
      const owner = new Map<XY, CursorAgent>()
      members.forEach((a) => {
        const p = map.get(a)!
        owner.set(p, a)
        this.setBehavior(
          a,
          new Slot((ee, ag) => ({ x: p.x + wobble(ee.time * 0.8, ag.p1, ag.p2) * 3, y: p.y + wobble(ee.time * 0.7, ag.p2, ag.p1) * 3, space: 'screen' }), {
            speed: rr(e.rng, 0.75, 1.05),
            curve: rr(e.rng, -0.3, 0.3),
          }),
        )
      })
      e.setLinks(
        edges.map(([i, j]) => ({ a: owner.get(points[i])!, b: owner.get(points[j])!, alpha: 0, color: ROLES[ROLE.AI].color })),
        0.42,
      )
      ai.slice(nn).forEach((a) => this.setBehavior(a, new Wander()))
    }

    // Motion agents: orbit the portrait.
    byRole[ROLE.MOTION].forEach((a, i, arr) => {
      if (portrait) this.setBehavior(a, new Orbit(this.centerOf('hero-portrait'), portrait.w * 0.64, portrait.h * 0.58, 0.55, (i / arr.length) * TAU))
      else this.setBehavior(a, new Wander())
    })

    // Research agents: a scan line sweeping the page.
    byRole[ROLE.RESEARCH].forEach((a, i, arr) => {
      this.setBehavior(
        a,
        new Slot(
          (ee) => ({
            x: 50 + ((i + 0.5) / arr.length) * (ee.vw - 100),
            y: 96 + (((ee.time - t0) * 190 + i * 3) % Math.max(200, ee.vh - 150)),
            space: 'screen',
          }),
          { speed: 1.4, accel: 1.5 },
        ),
      )
    })

    // Code architects: a precise grid — structure first.
    const arch = byRole[ROLE.ARCHITECT]
    const g = e.vw < 768 ? 26 : 32
    const grid = gridLayout(e.vw < 768 ? 28 : e.vw * 0.07, e.vh * 0.72, 5, g, arch.length)
    arch.forEach((a, i) => this.setBehavior(a, new Slot(() => ({ ...grid[i], space: 'screen' }), { speed: rr(e.rng, 0.8, 1.1), curve: 0.15 })))

    // Product strategists: orbiting the idea at the centre.
    byRole[ROLE.PRODUCT].forEach((a, i, arr) => {
      const cx = e.vw / 2
      const cy = e.vh / 2
      this.setBehavior(
        a,
        new Orbit(() => ({ x: cx, y: cy, space: 'screen' }), Math.min(260, e.vw * 0.36), 104, 0.32, (i / arr.length) * TAU),
      )
    })

    // Backend agents gather at the CTA; quality agents check everyone's work; directors review.
    byRole[ROLE.BACKEND].forEach((a) => this.setBehavior(a, new Inspect(['cta:hero', 'meta:hero'], 0.6, 0.7)))
    byRole[ROLE.QUALITY].forEach((a) => this.setBehavior(a, new Inspect(['words:hero', 'cta:hero', 'portrait:hero'], 0.9, 0.5)))
    byRole[ROLE.DIRECTOR].forEach((a) => this.setBehavior(a, new Wander(undefined, 0.2, { speed: 0.6 })))

    // The roster moment: one name tag per role.
    ROLES.forEach((r, i) => {
      const a = byRole[i].find((x) => !x.label && x.id !== 0)
      if (a) e.labels.force(a, r.name, rr(e.rng, 2.0, 2.5), e.time)
    })
  }

  /** Scene 4 — one hundred and fifty pointers become one pointer. */
  private toGiantPointer() {
    const e = this.e
    e.emit('intro', { phase: 'formation', count: e.activeCount(), total: e.agents.length })
    e.labels.clearAll(e.agents)
    e.fadeLinks()
    for (const m of e.marquees) {
      m.dragging = false
      m.agent = null
    }
    const act = e.agents.filter((a) => a.active)
    const small = e.vw < 768
    const H = small ? Math.min(e.vh * 0.46, 330) : Math.min(e.vh * 0.64, 600)
    const cx = e.vw / 2
    const cy = e.vh / 2 + H * 0.02
    const { slots, tip } = giantPointer(cx, cy, H, act.length)
    const map = assignByAngle(act, slots, cx, cy)
    this.formation = { cx, cy, tip, squeeze: 0, squeezeAt: -10 }
    for (const a of act) {
      a.script = []
      a.pressed = false
      const s = map.get(a)
      if (!s) continue
      this.setBehavior(
        a,
        new Slot(
          () => {
            const f = this.formation
            if (!f) return null
            const k = 1 - f.squeeze * 0.075
            return { x: f.tip.x + (s.x - f.tip.x) * k, y: f.tip.y + (s.y - f.tip.y) * k, space: 'screen' }
          },
          { speed: rr(e.rng, 1.0, 1.35), accel: 1.4, precision: 1.2, overshoot: 0.9, curve: rr(e.rng, -0.35, 0.35) },
        ),
      )
    }
  }

  private giantClick() {
    const e = this.e
    const f = this.formation
    if (!f) return
    f.squeezeAt = e.time
    e.ripple(f.tip.x, f.tip.y, 'screen', { color: INK, r0: 4, r1: 250, dur: 1.25, lw: 2, a: 0.5 })
    e.ripple(f.tip.x, f.tip.y, 'screen', { color: ROLES[ROLE.FRONTEND].color, r0: 4, r1: 180, dur: 1.05, lw: 1.6, a: 0.7, delay: 0.08 })
    e.ripple(f.tip.x, f.tip.y, 'screen', { color: ROLES[ROLE.UI].color, r0: 4, r1: 120, dur: 0.95, lw: 1.4, a: 0.7, delay: 0.16 })
    e.emit('intro', { phase: 'click', count: e.activeCount(), total: e.agents.length })
  }

  /** Scene 5 — the swarm disperses and the identity is revealed. */
  private reveal(burst: boolean) {
    const e = this.e
    this.revealed = true
    e.emit('reveal')
    for (const m of e.marquees) m.fading = true
    e.fadeLinks()
    const f = this.formation
    const R = e.castFor('hero')
    for (const a of e.agents) {
      if (!a.active) continue
      a.script = []
      a.pressed = false
      if (burst && f) {
        const dx = a.x - f.cx
        const dy = a.y - f.cy
        const d = Math.hypot(dx, dy) || 1
        const imp = rr(e.rng, 520, 1150)
        a.vx += (dx / d) * imp
        a.vy += (dy / d) * imp
      }
      if (a.id < R) this.assignScene(a, 'hero', burst ? rr(e.rng, 0.35, 1.1) : rr(e.rng, 0, 0.5))
      else this.retire(a, burst ? rr(e.rng, 0.05, 1.3) : rr(e.rng, 0, 0.6))
    }
    for (let i = 0; i < R && i < e.agents.length; i++) {
      const a = e.agents[i]
      if (!a.active) {
        e.spawnFromEdge(a, pick(e.rng, EDGES))
        this.assignScene(a, 'hero', rr(e.rng, 0, 0.3))
      }
    }
    this.formation = null
    this.later(1.2, () => (e.labels.enabled = true))
  }

  private finishIntro() {
    if (this.intro === 'done') return
    this.intro = 'done'
    this.queue = []
    this.nextRewrite = this.e.time + 4.5
    try {
      sessionStorage.setItem('collective:intro-seen', '1')
    } catch {
      /* storage unavailable — fine */
    }
    this.e.emit('intro', { phase: 'done', count: this.e.activeCount(), total: this.e.agents.length })
    this.e.emit('introDone')
  }

  /** Reduced motion: a still, editorial composition of pointers resting on the hero. */
  private staticComposition() {
    const e = this.e
    const pts: XY[] = []
    for (const w of e.anchors.group('words:hero')) pts.push({ x: w.x + w.w * 0.7, y: w.y + w.h * 0.72 })
    for (const c of e.anchors.group('cta:hero')) pts.push({ x: c.x + c.w * 0.8, y: c.y + c.h * 0.7 })
    const p = e.anchors.get('hero-portrait')
    if (p) pts.push({ x: p.x - 8, y: p.y + 30 }, { x: p.x + p.w - 30, y: p.y + p.h + 10 }, { x: p.x + p.w * 0.5, y: p.y - 14 })
    const n = Math.min(e.agents.length, 12, pts.length)
    const step = pts.length / n
    for (let i = 0; i < n; i++) {
      const a = e.agents[i]
      const q = pts[Math.floor(i * step)]
      e.spawnAt(a, q.x, q.y - e.scrollY, 1)
      a.setTarget(q.x, q.y, 'page')
      this.setBehavior(a, new Hold(), false)
      if (i % 3 === 0) e.labels.lock(a, ROLES[a.role].name)
    }
  }

  // ───────────────────────────── per-frame ─────────────────────────────
  update(dt: number) {
    const e = this.e
    if (this.timers.length) {
      const due = this.timers.filter((t) => t.at <= e.time)
      if (due.length) {
        this.timers = this.timers.filter((t) => t.at > e.time)
        for (const t of due) t.fn()
      }
    }

    if (this.formation && this.formation.squeezeAt > 0) {
      const t = (e.time - this.formation.squeezeAt) / 0.3
      this.formation.squeeze = t < 1 ? Math.sin(t * Math.PI) : 0
    }

    if (this.intro === 'running') {
      this.clock += dt
      while (this.queue.length && this.queue[0].at <= this.clock) this.queue.shift()!.fn()
      return
    }
    if (this.intro !== 'done') return

    const s = this.detectScene()
    if (s && s !== this.scene) this.setScene(s)

    if (e.reduced) {
      if (this.scene === 'contact' && !this.contactUnlocked) this.reducedContact()
      return
    }
    if (this.scene === 'hero') this.updateHero()
    else if (this.scene === 'contact') this.updateContact(dt)
  }

  private detectScene(): SceneName | null {
    const e = this.e
    const line = e.scrollY + e.vh * 0.5
    for (const a of e.anchors.group('section')) {
      if (line >= a.y && line < a.y + a.h) {
        const id = a.id.slice('section:'.length)
        return (id === 'footer' ? 'contact' : id) as SceneName
      }
    }
    return null
  }

  setScene(s: SceneName) {
    const e = this.e
    const prev = this.scene
    this.scene = s
    this.releaseFocus()
    if (prev === 'contact') this.leaveContact()
    if (prev === 'workflow') this.workflowCrew = []
    if (e.reduced) return

    const target = e.castFor(s)
    const live = e.agents.filter((a) => a.active && !a.exiting && !a.retiring)
    if (live.length < target) {
      const idle = e.agents.filter((a) => !a.active)
      const need = Math.min(target - live.length, idle.length)
      for (let i = 0; i < need; i++) {
        const a = idle[i]
        this.later(rr(e.rng, 0, 0.9), () => {
          if (this.scene !== s || a.active) return
          e.spawnFromEdge(a, pick(e.rng, EDGES))
          if (s === 'contact') this.joinRings(a)
          else if (s === 'workflow') this.joinWorkflow(a)
          else this.assignScene(a, s, 0)
        })
      }
    } else if (live.length > target) {
      const extra = live
        .filter((a) => a.id !== 0)
        .sort((p, q) => q.id - p.id)
        .slice(0, live.length - target)
      for (const a of extra) this.retire(a, rr(e.rng, 0, 1.1))
    }

    if (s === 'contact') this.enterContact()
    else if (s === 'workflow') this.enterWorkflow()
    else for (const a of live) this.assignScene(a, s, rr(e.rng, 0, 0.8))
  }

  private behaviorFor(a: CursorAgent, scene: SceneName): Behavior {
    const e = this.e
    const k = a.id % 10
    if (a.personality === 'curious' && scene !== 'workflow') return new Curious()
    if (a.personality === 'follower' && a.leader && a.leader.active && !a.leader.exiting && scene !== 'workflow')
      return new Follow(a.leader, rr(e.rng, 0, TAU), rr(e.rng, 26, 44))
    switch (scene) {
      case 'hero': {
        if (k <= 2) return new Inspect(['words:hero'], 0.5)
        if (k === 3) return new Inspect(['cta:hero'], 0.55)
        const p = e.anchors.get('hero-portrait')
        if (k === 4 && p) return new Orbit(this.centerOf('hero-portrait'), p.w * 0.6 + 18, p.h * 0.54 + 14, (a.id % 4 < 2 ? 1 : -1) * rr(e.rng, 0.14, 0.24), rr(e.rng, 0, TAU))
        if (k === 5) return new Inspect(['portrait:hero', 'meta:hero'], 0.3)
        return new Wander()
      }
      case 'about': {
        const p = e.anchors.get('about-portrait')
        if (k <= 2 && p) return new Orbit(this.centerOf('about-portrait'), p.w * 0.58 + 16, p.h * 0.52 + 14, (a.id % 2 ? 1 : -1) * rr(e.rng, 0.15, 0.25), rr(e.rng, 0, TAU))
        if (k <= 5) return new Inspect(['words:about', 'facts:about', 'principles'], 0.5)
        return new Wander(this.sectionRegion('section:about'))
      }
      case 'expertise':
        return k <= 5 ? new Inspect(['skill'], 0.35, 0.9) : new Wander(this.sectionRegion('section:expertise'))
      case 'projects':
        return k <= 4 ? new Inspect(['project-visual', 'project-title'], 0.4) : new Wander(this.sectionRegion('section:projects'))
      case 'lab':
        return k <= 4 ? new Inspect(['lab'], 0.35) : new Wander(this.sectionRegion('section:lab'))
      case 'journey':
        return k <= 5 ? new Inspect(['milestone'], 0.75, 0.9) : new Wander(this.sectionRegion('section:journey'))
      default:
        return new Wander()
    }
  }

  private updateHero() {
    const e = this.e
    if (e.time < this.nextRewrite) return
    this.nextRewrite = e.time + rr(e.rng, 7.5, 10.5)
    const rot = e.anchors.get('hero-rotator')
    if (!rot || !e.anchors.isVisible(rot, e.scrollY, e.vh)) return
    const pool = e.agents.filter((a) => a.active && !a.exiting && !a.retiring && !a.scripted && !a.focused)
    if (!pool.length) return
    const directors = pool.filter((a) => a.role === ROLE.DIRECTOR)
    const cands = directors.length ? directors : pool
    const tx = rot.x + rot.w
    const ty = rot.y + rot.h / 2 - e.scrollY
    const ag = cands.reduce((b, a) => (Math.hypot(a.x - tx, a.y - ty) < Math.hypot(b.x - tx, b.y - ty) ? a : b))
    e.labels.lock(ag, ROLES[ag.role].name)
    ag.script = [
      moveTo(
        () => {
          const r = e.anchors.get('hero-rotator')
          return r ? { x: r.x + r.w - 4, y: r.y + r.h * 0.6, space: 'page' } : null
        },
        { speed: 0.75, precision: 1.5 },
      ),
      wait(0.16),
      click(undefined, 0.6),
      wait(0.08),
      click((a) => e.emit('rewrite', { color: ROLES[a.role].color }), 0.6),
      wait(2.3),
      call((a) => e.labels.unlock(a, e.time, 0.5)),
    ]
  }

  // ───────────────────────────── hover focus ─────────────────────────────
  focusOn(spec: FocusSpec) {
    const e = this.e
    if (this.intro !== 'done' || e.reduced || e.paused) return
    if (this.focus?.id === spec.id) return
    this.releaseFocus()
    const anchors = spec.anchorIds.map((id) => e.anchors.get(id)).filter((a): a is Anchor => !!a)
    if (!anchors.length) return
    e.anchors.refreshAll(e.scrollY)
    const main = anchors[0]
    const count = Math.min(spec.count ?? 10, e.isTouch ? 5 : 14)
    const cx = main.x + main.w / 2
    const cy = main.y + main.h / 2 - e.scrollY
    const pool = e.agents
      .filter((a) => a.active && !a.exiting && !a.retiring && !a.scripted)
      .sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy))
    const crew = pool.slice(0, count)
    if (crew.length < count) {
      for (const a of e.agents) {
        if (crew.length >= count) break
        if (!a.active) {
          e.spawnFromEdge(a, cx < e.vw / 2 ? 'left' : 'right')
          crew.push(a)
        }
      }
    }
    for (const a of crew) {
      a.focused = true
      a.retiring = false
      a.pendingBehavior = null
    }

    let marquee: Marquee | null = null
    if (spec.mode === 'perimeter') {
      const slots = perimeterLayout({ x: 0, y: 0, w: main.w, h: main.h }, crew.length, 18)
      const vSlots = slots.map((s) => ({ x: main.x + s.x, y: main.y + s.y - e.scrollY, rel: s }))
      const map = assignGreedy(crew, vSlots)
      for (const a of crew) {
        const rel = map.get(a)?.rel ?? { x: 0, y: 0 }
        this.setBehavior(
          a,
          new Slot(
            (ee, ag) => {
              const m = ee.anchors.get(main.id)
              if (!m) return null
              return {
                x: m.x + rel.x + wobble(ee.time * 0.9, ag.p1, ag.p2) * 3,
                y: m.y + rel.y + wobble(ee.time * 0.8, ag.p2, ag.p1) * 2,
                space: 'page',
              }
            },
            { speed: rr(e.rng, 0.95, 1.3), curve: rr(e.rng, -0.3, 0.3) },
          ),
        )
      }
      if (spec.marquee && crew[0]) {
        marquee = this.drawMarquee(crew[0], main, spec.label ?? null, 0.75)
        e.labels.lock(crew[0], spec.label ?? ROLES[crew[0].role].name)
      }
      crew.slice(1, 4).forEach((a, i) =>
        this.later(0.7 + i * 0.4, () => {
          if (a.focused && !a.scripted) e.click(a)
        }),
      )
    } else {
      crew.forEach((a, i) => {
        const an = anchors[i % anchors.length]
        const ox = an.w - rr(e.rng, 4, 14)
        const oy = an.h * rr(e.rng, 0.6, 0.95)
        this.setBehavior(
          a,
          new Slot(
            (ee, ag) => {
              const m = ee.anchors.get(an.id)
              return m ? { x: m.x + ox + wobble(ee.time, ag.p1, ag.p2) * 2, y: m.y + oy, space: 'page' } : null
            },
            { speed: rr(e.rng, 1, 1.35), curve: rr(e.rng, -0.25, 0.25) },
          ),
        )
      })
      if (spec.label && crew[0]) e.labels.lock(crew[0], spec.label)
    }
    this.focus = { id: spec.id, agents: crew, marquee }
  }

  releaseFocus(id?: string) {
    const f = this.focus
    if (!f || (id && f.id !== id)) return
    this.focus = null
    const e = this.e
    if (f.marquee) {
      f.marquee.fading = true
      f.marquee.dragging = false
      f.marquee.agent = null
    }
    for (const a of f.agents) {
      a.focused = false
      if (a.labelLock) e.labels.unlock(a, e.time, 0.4)
      if (a.active && !a.exiting) {
        a.script = []
        a.pressed = false
        if (this.scene === 'contact') this.joinRings(a)
        else if (this.scene === 'workflow') this.joinWorkflow(a)
        else this.assignScene(a, this.scene, rr(e.rng, 0, 0.5))
      }
    }
  }

  /** A pointer click-drags a selection rectangle around an element, like a designer would. */
  private drawMarquee(a: CursorAgent, an: Anchor, label: string | null, dragSpeed: number): Marquee {
    const e = this.e
    const pad = 10
    const x0 = an.x - pad
    const y0 = an.y - pad
    const x1 = an.x + an.w + pad
    const y1 = an.y + an.h + pad
    const role = ROLES[a.role]
    const m = e.addMarquee({
      x0,
      y0,
      x1: x0,
      y1: y0,
      fx1: x1,
      fy1: y1,
      space: 'page',
      color: role.color,
      ink: role.ink,
      label,
      alpha: 0,
      visible: false,
      fading: false,
      dragging: false,
      agent: null,
    })
    // Speeds are normalised per agent so even a "slow" personality finishes its drag on cue.
    const sp = (px: number) => px / a.baseSpeed
    const ac = (px: number) => px / a.baseAccel
    a.script = [
      move(x0, y0, 'page', { speed: sp(1500), accel: ac(6000), precision: 1.4, overshoot: 0.9 }),
      wait(0.1),
      {
        k: 'press',
        fn: (ag) => {
          m.visible = true
          m.dragging = true
          m.agent = ag
        },
      },
      move(x1, y1, 'page', { speed: sp(1100 * dragSpeed), accel: ac(2600), curve: 0.03, precision: 1.4, overshoot: 0.85 }),
      {
        k: 'release',
        fn: () => {
          m.dragging = false
          m.agent = null
          m.x1 = x1
          m.y1 = y1
        },
      },
      wait(0.25),
    ]
    return m
  }

  /** Visitor clicked empty space: nearby agents come to see. */
  summon(x: number, y: number) {
    const e = this.e
    if (this.intro !== 'done' || e.reduced || e.paused) return
    e.ripple(x, y, 'screen', { color: INK, r0: 2, r1: 30, dur: 0.65, lw: 1.2, a: 0.32 })
    const crew = e.agents
      .filter((a) => a.active && !a.exiting && !a.retiring && !a.scripted && !a.focused && Math.hypot(a.x - x, a.y - y) < 560)
      .sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))
      .slice(0, e.isTouch ? 5 : 9)
    crew.forEach((a, i) => {
      const ang = (i / crew.length) * TAU + rr(e.rng, -0.25, 0.25)
      const r = rr(e.rng, 24, 40) + (i % 2) * 14
      a.script = [
        move(x + Math.cos(ang) * r, y + Math.sin(ang) * r, 'screen', { speed: rr(e.rng, 0.9, 1.3), precision: 2 }),
        wait(rr(e.rng, 0.25, 0.7)),
        ...(i === 0 ? [click(undefined, 0.8)] : []),
        wait(rr(e.rng, 0.5, 1.2)),
      ]
      if (i === 0) e.labels.force(a, ROLES[a.role].name, 2.2, e.time)
    })
  }

  // ───────────────────────────── workflow pipeline ─────────────────────────────
  setWorkflowStage(i: number) {
    if (i === this.workflowStage) return
    this.workflowStage = i
    if (this.scene === 'workflow' && this.intro === 'done' && !this.e.reduced) this.applyWorkflowStage(true)
  }

  private enterWorkflow() {
    const e = this.e
    this.workflowCrew = e.agents.filter((a) => a.active && !a.exiting && !a.retiring).slice(0, e.castFor('workflow'))
    this.applyWorkflowStage(true)
  }

  private joinWorkflow(a: CursorAgent) {
    if (!this.workflowCrew.includes(a)) this.workflowCrew.push(a)
    this.applyWorkflowStage(false)
  }

  private applyWorkflowStage(announce: boolean) {
    const e = this.e
    const id = `stage:${this.workflowStage}`
    const an = e.anchors.get(id)
    const crew = this.workflowCrew.filter((a) => a.active && !a.exiting && !a.retiring && !a.focused)
    if (!an || !crew.length) return
    e.anchors.measure(an, e.scrollY)
    const slots = perimeterLayout({ x: 0, y: 0, w: an.w, h: an.h }, crew.length, 16)
    const vSlots = slots.map((s) => ({ x: an.x + s.x, y: an.y + s.y - e.scrollY, rel: s }))
    const map = assignGreedy(crew, vSlots)
    for (const a of crew) {
      const rel = map.get(a)?.rel ?? { x: 0, y: 0 }
      a.script = []
      this.setBehavior(
        a,
        new Slot(
          (ee, ag) => {
            const m = ee.anchors.get(id)
            return m
              ? { x: m.x + rel.x + wobble(ee.time * 0.9, ag.p1, ag.p2) * 3, y: m.y + rel.y + wobble(ee.time * 0.7, ag.p2, ag.p1) * 3, space: 'page' }
              : null
          },
          { speed: rr(e.rng, 0.75, 1.25), curve: rr(e.rng, -0.35, 0.35) },
        ),
      )
    }
    if (!announce) return
    const role = WORKFLOW_ROLES[this.workflowStage]
    const own = role === null ? crew[0] : crew.find((a) => a.role === role) ?? crew[0]
    e.labels.force(own, role === null ? 'All agents' : ROLES[own.role].name, 2.6, e.time)
    this.later(0.9, () => {
      if (own.active && !own.scripted) e.click(own, () => e.emit('stageHit', { stage: this.workflowStage, color: ROLES[own.role].color }))
    })
  }

  // ───────────────────────────── contact finale ─────────────────────────────
  private ringCenter(): XY | null {
    const cta = this.e.anchors.get('contact-cta')
    return cta ? { x: cta.x + cta.w / 2, y: cta.y + cta.h / 2 } : null
  }

  private ringTarget(s: { ring: number; index: number; count: number }, a: CursorAgent): Point | null {
    const c = this.ringCenter()
    if (!c) return null
    const e = this.e
    const R = this.radii[s.ring] * this.ringScale * (1 + Math.sin(e.time * 1.3 + s.ring * 1.7) * 0.025)
    const ang = (s.index / s.count) * TAU + this.ringRot[s.ring]
    return {
      x: c.x + Math.cos(ang) * R + wobble(e.time * 0.6, a.p1, a.p2) * 1.5,
      y: c.y + Math.sin(ang) * R * 0.94,
      space: 'page',
    }
  }

  private enterContact() {
    const e = this.e
    this.contactT = 0
    if (e.reduced) return
    const center = this.ringCenter()
    if (!center) return
    const small = e.vw < 768
    this.radii = small ? [60, 88, 116, 144] : [100, 138, 178, 220, 262]
    this.ringRot = this.radii.map((_, i) => i * 0.4)
    this.ringScale = 1
    this.ringScaleTarget = 1

    if (this.contactUnlocked) {
      this.contactStage = 'settled'
      this.settleContact()
      return
    }

    this.contactStage = 'gather'
    const layout = ringLayout(this.radii, e.agents.length)
    const cy = center.y - e.scrollY
    const slotsV = layout.map((s) => {
      const ang = (s.index / s.count) * TAU + this.ringRot[s.ring]
      return { ...s, x: center.x + Math.cos(ang) * this.radii[s.ring], y: cy + Math.sin(ang) * this.radii[s.ring] }
    })
    const act = e.agents.filter((a) => a.active)
    for (const a of act) {
      a.exiting = false
      a.retiring = false
      a.pendingBehavior = null
      a.script = []
    }
    const map = assignByAngle(act, slotsV, center.x, cy)
    const used = new Set(map.values())
    this.freeRingSlots = slotsV.filter((s) => !used.has(s))
    this.ringSlots.clear()
    for (const a of act) {
      const s = map.get(a)
      if (s) this.ringBehavior(a, s)
    }
  }

  private ringBehavior(a: CursorAgent, s: { ring: number; index: number; count: number }) {
    const e = this.e
    this.ringSlots.set(a, s)
    this.setBehavior(a, new Slot((_ee, ag) => this.ringTarget(s, ag), { speed: rr(e.rng, 0.85, 1.25), accel: 1.1, curve: rr(e.rng, -0.4, 0.4) }))
  }

  private joinRings(a: CursorAgent) {
    if (this.contactStage === 'settled' || this.contactStage === 'idle') {
      this.assignScene(a, 'contact', 0)
      return
    }
    const s = this.freeRingSlots.shift()
    if (s) this.ringBehavior(a, s)
    else this.setBehavior(a, new Wander(this.sectionRegion('section:contact')))
  }

  private leaveContact() {
    this.contactStage = 'idle'
    this.ringSlots.clear()
    this.freeRingSlots = []
  }

  private updateContact(dt: number) {
    if (this.contactStage === 'idle') return
    // The finale is a performance: it only advances while the orb is actually on screen.
    const cta = this.e.anchors.get('contact-cta')
    const staged = this.contactStage === 'gather' || this.contactStage === 'rings' || this.contactStage === 'click'
    if (!staged || (cta && this.e.anchors.isVisible(cta, this.e.scrollY, this.e.vh, 40))) this.contactT += dt
    const spin = this.contactStage === 'gather' ? 0.35 : this.contactStage === 'settled' ? 0.45 : 1
    const speeds = [0.36, -0.29, 0.23, -0.18, 0.14]
    this.ringRot = this.ringRot.map((r, i) => r + speeds[i] * spin * dt)
    this.ringScale += (this.ringScaleTarget - this.ringScale) * Math.min(1, dt * 2.2)

    if (this.contactStage === 'gather' && this.contactT > 2.1) {
      this.contactStage = 'rings'
      this.contactT = 0
    } else if (this.contactStage === 'rings' && this.contactT > 1.4) {
      this.contactStage = 'click'
      this.contactT = 0
      this.finalClick()
    } else if (this.contactStage === 'click' && this.contactT > 4.5) {
      this.unlockContact() // safety net
    } else if (this.contactStage === 'after' && this.contactT > 1.7) {
      this.contactStage = 'settled'
      this.ringScaleTarget = 1
      this.settleContact()
    }
  }

  /** Agent 001 — the first mind of the intro — performs the final click. */
  private finalClick() {
    const e = this.e
    const c = this.ringCenter()
    if (!c) return
    const act = e.agents.filter((a) => a.active && !a.exiting)
    const hero = e.agents[0].active ? e.agents[0] : act[0]
    if (!hero) {
      this.unlockContact()
      return
    }
    e.labels.lock(hero, 'Agent 001')
    hero.script = [
      moveTo(() => {
        const cc = this.ringCenter()
        return cc ? { x: cc.x + 6, y: cc.y + 4, space: 'page' } : null
      }, { speed: 0.72, precision: 1.6, curve: 0.25 }),
      wait(0.4),
      click(() => this.unlockContact(), 2.6),
      wait(0.7),
      call((a) => e.labels.unlock(a, e.time, 1.5)),
    ]
  }

  private unlockContact() {
    if (this.contactUnlocked) return
    const e = this.e
    this.contactUnlocked = true
    this.contactStage = 'after'
    this.contactT = 0
    this.ringScaleTarget = 1.45
    const c = this.ringCenter()
    if (c) {
      e.ripple(c.x, c.y, 'page', { color: INK, r0: 10, r1: 320, dur: 1.4, lw: 1.6, a: 0.4 })
      e.ripple(c.x, c.y, 'page', { color: ROLES[ROLE.MOTION].color, r0: 10, r1: 240, dur: 1.2, lw: 1.4, a: 0.6, delay: 0.1 })
      e.ripple(c.x, c.y, 'page', { color: ROLES[ROLE.AI].color, r0: 10, r1: 170, dur: 1.0, lw: 1.4, a: 0.6, delay: 0.2 })
    }
    e.emit('contactUnlock')
  }

  /** After the finale: the inner rings stay as a halo; everyone else drifts or heads home. */
  private settleContact() {
    const e = this.e
    const keep = Math.round(e.castFor('hero') * 0.55)
    let kept = 0
    for (const a of e.agents) {
      if (!a.active || a.exiting) continue
      const s = this.ringSlots.get(a)
      if (s && s.ring <= 1) continue
      if (kept < keep || a.id === 0) {
        kept++
        a.script = []
        this.setBehavior(a, new Wander(this.sectionRegion('section:contact'), 0.06, { speed: 0.55 }))
      } else this.retire(a, rr(e.rng, 0, 1.6))
    }
  }

  private reducedContact() {
    const e = this.e
    const c = this.ringCenter()
    if (!c) return
    this.contactUnlocked = true
    const n = Math.min(e.agents.length, 16)
    for (let i = 0; i < n; i++) {
      const a = e.agents[i]
      const ang = (i / n) * TAU
      const r = i % 2 ? 118 : 150
      const x = c.x + Math.cos(ang) * r
      const y = c.y + Math.sin(ang) * r
      e.spawnAt(a, x, y - e.scrollY, 1)
      a.setTarget(x, y, 'page')
      this.setBehavior(a, new Hold(), false)
    }
    e.emit('contactUnlock')
  }
}

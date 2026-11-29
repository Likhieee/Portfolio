import { rr, type RNG } from './math'
import type { Behavior, MoveOpts, Space, Step } from './types'

export type Personality =
  | 'fast'
  | 'slow'
  | 'curious'
  | 'coordinated'
  | 'explorer'
  | 'synced'
  | 'leader'
  | 'follower'

interface Profile {
  speed: [number, number]
  accel: [number, number]
  curve: [number, number]
  dwell: [number, number]
  /** >1 brakes late (small human-like overshoot), <1 brakes early. */
  overshoot: [number, number]
  trail: boolean
}

const PROFILES: Record<Personality, Profile> = {
  fast: { speed: [1250, 1700], accel: [6000, 8200], curve: [0.12, 0.28], dwell: [0.15, 0.6], overshoot: [1.1, 1.3], trail: true },
  slow: { speed: [300, 520], accel: [1100, 1700], curve: [0.05, 0.18], dwell: [1.2, 3.2], overshoot: [0.85, 1], trail: false },
  curious: { speed: [780, 1100], accel: [3600, 4800], curve: [0.15, 0.35], dwell: [0.4, 1.4], overshoot: [1, 1.15], trail: false },
  coordinated: { speed: [900, 1200], accel: [4600, 5600], curve: [0.04, 0.12], dwell: [0.6, 1.4], overshoot: [0.9, 1], trail: false },
  explorer: { speed: [700, 1300], accel: [3200, 5200], curve: [0.28, 0.48], dwell: [0.3, 1.1], overshoot: [1, 1.2], trail: false },
  synced: { speed: [1000, 1000], accel: [5000, 5000], curve: [0.1, 0.1], dwell: [0.8, 0.8], overshoot: [0.95, 0.95], trail: false },
  leader: { speed: [1050, 1350], accel: [4800, 6000], curve: [0.1, 0.24], dwell: [0.7, 1.8], overshoot: [1, 1.12], trail: true },
  follower: { speed: [1200, 1600], accel: [6000, 7500], curve: [0.05, 0.15], dwell: [0.3, 0.8], overshoot: [0.95, 1.05], trail: false },
}

export const TRAIL_POINTS = 7

export class CursorAgent {
  readonly id: number
  readonly role: number
  readonly personality: Personality
  readonly size: number

  // Kinematics — viewport (CSS px) coordinates.
  x = -200
  y = -200
  vx = 0
  vy = 0
  /** Accumulated external acceleration for this frame (px/s²). */
  fx = 0
  fy = 0

  // Target. Page-space targets are stored in document coordinates.
  tx = 0
  ty = 0
  tSpace: Space = 'screen'
  /** 0 = screen-locked (like a real pointer), 1 = page-locked (rides along with the content). */
  attach = 0

  // Motion character.
  readonly baseSpeed: number
  readonly baseAccel: number
  readonly baseCurve: number
  readonly baseOvershoot: number
  readonly dwellRange: [number, number]
  speedMul = 1
  accelMul = 1
  curve = 0
  overshoot = 1
  precision = 2.5

  // Lifecycle.
  active = false
  exiting = false
  retiring = false
  alpha = 0
  alphaTarget = 1
  arrived = false
  arrivedAt = 0

  // Click / press.
  pressed = false
  press = 0 // 0..1 animated press amount
  clickAt = -10

  // Noise phases.
  readonly p1: number
  readonly p2: number

  // Brain.
  behavior: Behavior | null = null
  pendingBehavior: Behavior | null = null
  pendingAt = 0
  script: Step[] = []
  stepStarted = false
  stepTime = 0
  focused = false

  // Label.
  label: string | null = null
  labelAlpha = 0
  labelUntil = 0
  labelLock = false

  // Trail ring buffer (x, y pairs).
  readonly hasTrail: boolean
  readonly trail = new Float32Array(TRAIL_POINTS * 2)
  trailHead = 0
  trailCount = 0

  leader: CursorAgent | null = null

  constructor(id: number, role: number, personality: Personality, rng: RNG) {
    this.id = id
    this.role = role
    this.personality = personality
    const p = PROFILES[personality]
    this.baseSpeed = rr(rng, p.speed[0], p.speed[1])
    this.baseAccel = rr(rng, p.accel[0], p.accel[1])
    this.baseCurve = rr(rng, p.curve[0], p.curve[1])
    this.baseOvershoot = rr(rng, p.overshoot[0], p.overshoot[1])
    this.dwellRange = p.dwell
    this.hasTrail = p.trail
    this.size = personality === 'leader' ? 1.08 : rr(rng, 0.94, 1.03)
    this.p1 = rng() * 100
    this.p2 = rng() * 100
    this.overshoot = this.baseOvershoot
  }

  get scripted() {
    return this.script.length > 0
  }

  dwell(rng: RNG) {
    return rr(rng, this.dwellRange[0], this.dwellRange[1])
  }

  /** Start a fresh movement towards a point. Resets arrival state. */
  goTo(x: number, y: number, space: Space, rng: RNG, o: MoveOpts = {}) {
    this.setTarget(x, y, space)
    this.arrived = false
    this.speedMul = o.speed ?? 1
    this.accelMul = o.accel ?? 1
    this.precision = o.precision ?? 2.5
    this.overshoot = o.overshoot ?? this.baseOvershoot
    const sign = rng() < 0.5 ? -1 : 1
    this.curve = o.curve ?? sign * this.baseCurve * rr(rng, 0.6, 1.2)
  }

  /** Update the target without resetting motion state (for moving targets). */
  setTarget(x: number, y: number, space: Space) {
    this.tx = x
    this.ty = y
    this.tSpace = space
    this.attach = space === 'page' ? 1 : 0
  }

  pushTrail() {
    const i = this.trailHead * 2
    this.trail[i] = this.x
    this.trail[i + 1] = this.y
    this.trailHead = (this.trailHead + 1) % TRAIL_POINTS
    if (this.trailCount < TRAIL_POINTS) this.trailCount++
  }

  resetTrail() {
    this.trailCount = 0
    this.trailHead = 0
  }
}

import type { CursorAgent } from './CursorAgent'
import { rr, type RNG } from './math'
import { ROLES } from './roles'

/**
 * Keeps a handful of role labels on screen at any time — enough to tell the story,
 * never enough to clutter. Labels drift in, linger, and fade out on their own clock.
 */
export class AgentLabelManager {
  max = 7
  enabled = false
  private timer = 0.5

  update(agents: readonly CursorAgent[], ctx: { time: number; vw: number; vh: number; rng: RNG }, dt: number) {
    const { time } = ctx
    let visible = 0
    for (const a of agents) {
      if (!a.active) {
        a.label = null
        a.labelAlpha = 0
        a.labelLock = false
        continue
      }
      const want = !!a.label && (a.labelLock || time < a.labelUntil)
      const k = Math.min(1, dt * (want ? 10 : 6))
      a.labelAlpha += ((want ? 1 : 0) - a.labelAlpha) * k
      if (!want && a.labelAlpha < 0.02) {
        a.label = null
        a.labelAlpha = 0
      }
      if (a.label) visible++
    }

    if (!this.enabled) return
    this.timer -= dt
    if (this.timer > 0 || visible >= this.max) return
    this.timer = rr(ctx.rng, 0.35, 1.0)

    const pool: CursorAgent[] = []
    for (const a of agents) {
      if (
        a.active &&
        !a.exiting &&
        !a.label &&
        a.alpha > 0.9 &&
        a.x > 24 &&
        a.x < ctx.vw - 150 &&
        a.y > 84 &&
        a.y < ctx.vh - 48
      )
        pool.push(a)
    }
    if (!pool.length) return
    const leaders = pool.filter((a) => a.personality === 'leader')
    const a =
      leaders.length && ctx.rng() < 0.45
        ? leaders[Math.floor(ctx.rng() * leaders.length)]
        : pool[Math.floor(ctx.rng() * pool.length)]
    a.label = ROLES[a.role].name
    a.labelUntil = time + rr(ctx.rng, 2.2, 4.4)
  }

  force(a: CursorAgent, text: string, duration: number, time: number) {
    a.label = text
    a.labelUntil = time + duration
    a.labelLock = false
  }

  lock(a: CursorAgent, text: string) {
    a.label = text
    a.labelLock = true
  }

  unlock(a: CursorAgent, time: number, linger = 0.8) {
    a.labelLock = false
    a.labelUntil = time + linger
  }

  clearAll(agents: readonly CursorAgent[]) {
    for (const a of agents) {
      a.labelLock = false
      a.labelUntil = 0
    }
  }
}

import type { CursorAgent } from './CursorAgent'
import { smoothstep, wobble } from './math'
import type { PointerState } from './types'

/**
 * Steering integrator. Each agent seeks its target with an acceleration limit and a
 * constant-deceleration braking profile (v = √(2·a·d)) — which yields the smooth
 * ballistic-then-corrective motion of a real hand on a mouse. A perpendicular
 * "curve" term bends paths into natural arcs, and a tiny wobble adds hand tremor.
 */
export function integrate(a: CursorAgent, scrollY: number, time: number, dt: number) {
  const tx = a.tx
  const ty = a.tSpace === 'page' ? a.ty - scrollY : a.ty
  const dx = tx - a.x
  const dy = ty - a.y
  const dist = Math.hypot(dx, dy)

  const maxSpeed = a.baseSpeed * a.speedMul
  const maxAccel = a.baseAccel * a.accelMul

  let dvx = 0
  let dvy = 0
  if (dist > 0.01) {
    const brake = Math.sqrt(2 * maxAccel * 0.78 * a.overshoot * dist)
    const desired = Math.min(maxSpeed, brake)
    const ux = dx / dist
    const uy = dy / dist
    dvx = ux * desired
    dvy = uy * desired
    // Arc the path; fades out on final approach so we land precisely.
    const bend = a.curve * smoothstep(6, 260, dist) + wobble(time * 1.7, a.p1, a.p2) * 0.06 * smoothstep(12, 160, dist)
    if (bend !== 0) {
      dvx += -uy * desired * bend
      dvy += ux * desired * bend
    }
  }

  let sx = dvx - a.vx
  let sy = dvy - a.vy
  const sm = Math.hypot(sx, sy)
  const lim = maxAccel * dt
  if (sm > lim) {
    sx *= lim / sm
    sy *= lim / sm
  }
  a.vx += sx + a.fx * dt
  a.vy += sy + a.fy * dt
  a.fx = 0
  a.fy = 0

  a.x += a.vx * dt
  a.y += a.vy * dt

  const speed = Math.hypot(a.vx, a.vy)
  if (dist < a.precision && speed < 70) {
    if (!a.arrived) {
      a.arrived = true
      a.arrivedAt = time
    }
    if (dist < 0.6 && speed < 12) {
      a.x = tx
      a.y = ty
      a.vx = 0
      a.vy = 0
    }
  } else if (dist > a.precision * 4 + 4) {
    a.arrived = false
  }
}

/** Soft separation so cursors never pile up into a blob. O(n²) — trivial at n ≤ 150. */
export function separate(agents: CursorAgent[], radius = 19, strength = 1100) {
  const r2 = radius * radius
  const n = agents.length
  for (let i = 0; i < n; i++) {
    const a = agents[i]
    if (!a.active || !a.behavior?.separate || a.scripted) continue
    for (let j = i + 1; j < n; j++) {
      const b = agents[j]
      if (!b.active || !b.behavior?.separate || b.scripted) continue
      const dx = a.x - b.x
      const dy = a.y - b.y
      const d2 = dx * dx + dy * dy
      if (d2 > r2 || d2 < 0.0001) continue
      const d = Math.sqrt(d2)
      const f = ((radius - d) / radius) * strength
      const ux = dx / d
      const uy = dy / d
      a.fx += ux * f
      a.fy += uy * f
      b.fx -= ux * f
      b.fy -= uy * f
    }
  }
}

/** Agents make way for the visitor's pointer — politely, like people stepping aside. */
export function avoidPointer(agents: CursorAgent[], p: PointerState, time: number, radius = 86, strength = 5200) {
  if (!p.active || p.coarse) return
  const fresh = time - p.lastMove < 3
  if (!fresh) return
  for (const a of agents) {
    if (!a.active || !a.behavior?.avoid || a.scripted) continue
    const dx = a.x - p.x
    const dy = a.y - p.y
    const d = Math.hypot(dx, dy)
    if (d > radius || d < 0.001) continue
    const k = 1 - d / radius
    const f = k * k * strength
    a.fx += (dx / d) * f
    a.fy += (dy / d) * f
  }
}

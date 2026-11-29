import type { CursorAgent } from './CursorAgent'
import { TAU, type Rect } from './math'

export interface XY {
  x: number
  y: number
}

/** Polygon of the arrow pointer (same shape as each agent), in pointer units. */
const ARROW: XY[] = [
  { x: 1, y: 1 },
  { x: 1, y: 18.5 },
  { x: 5.2, y: 14.6 },
  { x: 8.1, y: 21.4 },
  { x: 9.3, y: 21.9 },
  { x: 11.1, y: 21.1 },
  { x: 11.6, y: 19.9 },
  { x: 8.8, y: 13.4 },
  { x: 14.5, y: 13.4 },
]
const ARROW_CX = 7.75
const ARROW_CY = 11.45
const ARROW_H = 20.9

function inside(p: XY, poly: XY[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c
  }
  return c
}

function distToSeg(p: XY, a: XY, b: XY) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function distToPoly(p: XY, poly: XY[]) {
  let d = Infinity
  for (let i = 0; i < poly.length; i++) d = Math.min(d, distToSeg(p, poly[i], poly[(i + 1) % poly.length]))
  return d
}

/** Evenly spaced points along a closed polyline. */
function samplePerimeter(poly: XY[], n: number): XY[] {
  const segs: number[] = []
  let total = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const l = Math.hypot(b.x - a.x, b.y - a.y)
    segs.push(l)
    total += l
  }
  const out: XY[] = []
  const step = total / n
  let seg = 0
  let acc = 0
  for (let k = 0; k < n; k++) {
    const d = k * step
    while (acc + segs[seg] < d && seg < segs.length - 1) {
      acc += segs[seg]
      seg++
    }
    const a = poly[seg]
    const b = poly[(seg + 1) % poly.length]
    const t = (d - acc) / segs[seg]
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
  }
  return out
}

/**
 * One giant pointer made of many pointers — "100+ minds, one identity".
 * Returns slot positions (screen space) plus the giant tip for the click ripple.
 */
export function giantPointer(cx: number, cy: number, height: number, n: number) {
  const s = height / ARROW_H
  const nOutline = Math.max(8, Math.round(n * 0.64))
  const nFill = Math.max(0, n - nOutline)
  const outline = samplePerimeter(ARROW, nOutline)

  // Interior: hex grid inside the polygon, shrinking spacing until enough points fit.
  let fill: XY[] = []
  if (nFill > 0) {
    let spacing = 2.4
    for (let attempt = 0; attempt < 14; attempt++) {
      const pts: XY[] = []
      let row = 0
      for (let y = 1; y <= 22; y += spacing * 0.87, row++) {
        for (let x = 1 + (row % 2 ? spacing / 2 : 0); x <= 14.5; x += spacing) {
          const p = { x, y }
          if (inside(p, ARROW) && distToPoly(p, ARROW) > spacing * 0.55) pts.push(p)
        }
      }
      if (pts.length >= nFill) {
        const stride = pts.length / nFill
        fill = Array.from({ length: nFill }, (_, i) => pts[Math.floor(i * stride)])
        break
      }
      spacing *= 0.88
    }
    while (fill.length < nFill) fill.push(outline[fill.length % outline.length])
  }

  const map = (p: XY): XY => ({ x: cx + (p.x - ARROW_CX) * s, y: cy + (p.y - ARROW_CY) * s })
  return {
    slots: [...outline, ...fill].map(map),
    tip: map(ARROW[0]),
  }
}

/** Concentric rotating rings — synchronized choreography for the finale. */
export function ringLayout(radii: number[], n: number) {
  const total = radii.reduce((s, r) => s + r, 0)
  const counts = radii.map((r) => Math.max(3, Math.round((r / total) * n)))
  let diff = n - counts.reduce((s, c) => s + c, 0)
  for (let i = counts.length - 1; diff !== 0; i = (i - 1 + counts.length) % counts.length) {
    if (diff > 0) {
      counts[i]++
      diff--
    } else if (counts[i] > 3) {
      counts[i]--
      diff++
    }
  }
  const slots: { ring: number; index: number; count: number }[] = []
  counts.forEach((count, ring) => {
    for (let index = 0; index < count; index++) slots.push({ ring, index, count })
  })
  return slots
}

export function gridLayout(x: number, y: number, cols: number, gap: number, n: number): XY[] {
  return Array.from({ length: n }, (_, i) => ({ x: x + (i % cols) * gap, y: y + Math.floor(i / cols) * gap }))
}

/** Points evenly around a rectangle, `pad` px outside it. */
export function perimeterLayout(r: Rect, n: number, pad: number): XY[] {
  const x = r.x - pad
  const y = r.y - pad
  const w = r.w + pad * 2
  const h = r.h + pad * 2
  return samplePerimeter(
    [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ],
    n,
  )
}

/** A small layered network (input → hidden → output) with its edges. */
export function neuralLayout(cx: number, cy: number, layers: number[], gx: number, gy: number) {
  const points: XY[] = []
  const layerStart: number[] = []
  const width = (layers.length - 1) * gx
  layers.forEach((count, li) => {
    layerStart.push(points.length)
    const height = (count - 1) * gy
    for (let i = 0; i < count; i++) points.push({ x: cx - width / 2 + li * gx, y: cy - height / 2 + i * gy })
  })
  const edges: [number, number][] = []
  for (let li = 0; li < layers.length - 1; li++) {
    for (let i = 0; i < layers[li]; i++) {
      for (let j = 0; j < layers[li + 1]; j++) edges.push([layerStart[li] + i, layerStart[li + 1] + j])
    }
  }
  return { points, edges }
}

export function ellipsePoint(cx: number, cy: number, rx: number, ry: number, angle: number): XY {
  return { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry }
}

/** Assign agents to slots by sorting both by polar angle — produces a coherent swirl, no criss-crossing. */
export function assignByAngle<T extends XY>(agents: CursorAgent[], slots: T[], cx: number, cy: number) {
  const ang = (x: number, y: number) => (Math.atan2(y - cy, x - cx) + TAU) % TAU
  const as = agents.map((a) => ({ a, t: ang(a.x, a.y) })).sort((p, q) => p.t - q.t)
  const ss = slots.map((s) => ({ s, t: ang(s.x, s.y) })).sort((p, q) => p.t - q.t)
  // Rotate the slot list to best align the two sequences.
  let best = 0
  let bestCost = Infinity
  const n = Math.min(as.length, ss.length)
  const tries = Math.min(n, 24)
  for (let k = 0; k < tries; k++) {
    const off = Math.floor((k / tries) * n)
    let cost = 0
    for (let i = 0; i < n; i += 3) {
      const s = ss[(i + off) % n].s
      cost += Math.hypot(as[i].a.x - s.x, as[i].a.y - s.y)
    }
    if (cost < bestCost) {
      bestCost = cost
      best = off
    }
  }
  const out = new Map<CursorAgent, T>()
  for (let i = 0; i < n; i++) out.set(as[i].a, ss[(i + best) % n].s)
  return out
}

/** Greedy nearest-slot assignment (good for small groups). */
export function assignGreedy<T extends XY>(agents: CursorAgent[], slots: T[]) {
  const free = new Set(slots)
  const out = new Map<CursorAgent, T>()
  for (const a of agents) {
    let best: T | null = null
    let bd = Infinity
    for (const s of free) {
      const d = (a.x - s.x) ** 2 + (a.y - s.y) ** 2
      if (d < bd) {
        bd = d
        best = s
      }
    }
    if (!best) break
    free.delete(best)
    out.set(a, best)
  }
  return out
}

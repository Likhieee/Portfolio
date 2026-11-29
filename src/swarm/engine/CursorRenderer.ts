import type { CursorAgent } from './CursorAgent'
import { TRAIL_POINTS } from './CursorAgent'
import { TAU, easeOutCubic, hexToRgb, rgba } from './math'
import { ROLES } from './roles'
import type { Space } from './types'

/** Classic desktop arrow pointer. Hotspot (tip) at (1, 1). */
export const POINTER_PATH =
  'M1 1 L1 18.5 L5.2 14.6 L8.1 21.4 C8.3 21.9 8.8 22.1 9.3 21.9 L11.1 21.1 C11.6 20.9 11.8 20.4 11.6 19.9 L8.8 13.4 L14.5 13.4 Z'

export const FONT_SANS = '"Geist Variable", "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
export const FONT_MONO = '"Geist Mono Variable", "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace'

export interface Ripple {
  x: number
  y: number
  space: Space
  t0: number
  dur: number
  r0: number
  r1: number
  color: string
  lw: number
  a: number
}

export interface Marquee {
  x0: number
  y0: number
  x1: number
  y1: number
  space: Space
  color: string
  ink: string
  label: string | null
  alpha: number
  visible: boolean
  fading: boolean
  dragging: boolean
  agent: CursorAgent | null
  /** Intended final corner — an interrupted drag eases to it instead of freezing half-drawn. */
  fx1?: number
  fy1?: number
}

export interface Link {
  a: CursorAgent
  b: CursorAgent
  alpha: number
  color: string
}

interface Sprite {
  c: HTMLCanvasElement
  w: number
  h: number
  hx: number
  hy: number
}

interface LabelSprite {
  c: HTMLCanvasElement
  w: number
  h: number
}

export interface FrameState {
  agents: readonly CursorAgent[]
  ripples: readonly Ripple[]
  marquees: readonly Marquee[]
  links: readonly Link[]
  scrollY: number
  time: number
  vw: number
  vh: number
  fade: number
  trails: boolean
}

export class CursorRenderer {
  private ctx: CanvasRenderingContext2D
  private dpr = 1
  private sprites: Sprite[] = []
  private labels = new Map<string, LabelSprite>()
  private cursorScale = 1

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) throw new Error('Canvas 2D is not available')
    this.ctx = ctx
  }

  resize(vw: number, vh: number, dpr: number, cursorScale: number) {
    this.dpr = dpr
    this.canvas.width = Math.round(vw * dpr)
    this.canvas.height = Math.round(vh * dpr)
    this.canvas.style.width = `${vw}px`
    this.canvas.style.height = `${vh}px`
    if (cursorScale !== this.cursorScale || !this.sprites.length || this.spriteDpr !== dpr) {
      this.cursorScale = cursorScale
      this.spriteDpr = dpr
      this.sprites = ROLES.map((r) => this.makeSprite(r.color))
      this.labels.clear()
    }
  }
  private spriteDpr = 0

  /** Fonts finished loading — label sprites must be re-rasterised with the real typeface. */
  invalidateLabels() {
    this.labels.clear()
  }

  private makeSprite(color: string): Sprite {
    const dpr = this.dpr
    const s = this.cursorScale
    const pad = 6
    const w = Math.ceil(16 * s + pad * 2)
    const h = Math.ceil(23 * s + pad * 2)
    const c = document.createElement('canvas')
    c.width = Math.ceil(w * dpr)
    c.height = Math.ceil(h * dpr)
    const g = c.getContext('2d')!
    g.scale(dpr, dpr)
    g.translate(pad, pad)
    g.scale(s, s)
    const p = new Path2D(POINTER_PATH)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    // White outline with a soft, slightly lifted shadow.
    g.shadowColor = 'rgba(21,21,21,0.30)'
    g.shadowBlur = 4.5 * dpr
    g.shadowOffsetY = 1.6 * dpr
    g.fillStyle = '#FFFFFF'
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 2.6 / s
    g.fill(p)
    g.stroke(p)
    g.shadowColor = 'transparent'
    // Coloured body.
    g.fillStyle = color
    g.fill(p)
    // Subtle top light for a crafted, physical feel.
    const grad = g.createLinearGradient(0, 0, 0, 22)
    grad.addColorStop(0, 'rgba(255,255,255,0.26)')
    grad.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fill(p)
    return { c, w, h, hx: pad + 1 * s, hy: pad + 1 * s }
  }

  private label(text: string, bg: string, ink: string): LabelSprite {
    const key = `${text}|${bg}`
    const hit = this.labels.get(key)
    if (hit) return hit
    const dpr = this.dpr
    const font = `500 11px ${FONT_SANS}`
    const m = document.createElement('canvas').getContext('2d')!
    m.font = font
    const tw = Math.ceil(m.measureText(text).width)
    const w = tw + 14
    const h = 19
    const pad = 3
    const c = document.createElement('canvas')
    c.width = Math.ceil((w + pad * 2) * dpr)
    c.height = Math.ceil((h + pad * 2) * dpr)
    const g = c.getContext('2d')!
    g.scale(dpr, dpr)
    g.translate(pad, pad)
    g.shadowColor = 'rgba(21,21,21,0.18)'
    g.shadowBlur = 3 * dpr
    g.shadowOffsetY = 1 * dpr
    g.fillStyle = bg
    g.beginPath()
    g.roundRect(0, 0, w, h, 5)
    g.fill()
    g.shadowColor = 'transparent'
    g.fillStyle = ink
    g.font = font
    g.textBaseline = 'middle'
    g.fillText(text, 7, h / 2 + 0.5)
    const sprite = { c, w: w + pad * 2, h: h + pad * 2 }
    this.labels.set(key, sprite)
    return sprite
  }

  draw(f: FrameState) {
    const g = this.ctx
    const dpr = this.dpr
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    if (f.fade <= 0.001) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)

    this.drawMarquees(f)
    this.drawLinks(f)
    if (f.trails) this.drawTrails(f)
    this.drawRipples(f)
    this.drawAgents(f)
    this.drawLabels(f)
    g.globalAlpha = 1
  }

  private drawMarquees(f: FrameState) {
    const g = this.ctx
    for (const m of f.marquees) {
      if (m.alpha <= 0.01) continue
      const oy = m.space === 'page' ? f.scrollY : 0
      const x = Math.min(m.x0, m.x1)
      const y = Math.min(m.y0, m.y1) - oy
      const w = Math.abs(m.x1 - m.x0)
      const h = Math.abs(m.y1 - m.y0)
      if (y > f.vh + 40 || y + h < -40) continue
      const a = m.alpha * f.fade
      g.globalAlpha = a
      g.fillStyle = rgba(m.color, 0.055)
      g.fillRect(x, y, w, h)
      g.strokeStyle = m.color
      g.lineWidth = 1
      g.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w), Math.round(h))
      // Handles.
      const hs = 6
      g.fillStyle = '#FFFFFF'
      const corners = [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ]
      if (w > 60 && h > 40) {
        corners.push([x + w / 2, y], [x + w / 2, y + h], [x, y + h / 2], [x + w, y + h / 2])
      }
      for (const [cx, cy] of corners) {
        g.fillRect(Math.round(cx - hs / 2) + 0.5, Math.round(cy - hs / 2) + 0.5, hs, hs)
        g.strokeRect(Math.round(cx - hs / 2) + 0.5, Math.round(cy - hs / 2) + 0.5, hs, hs)
      }
      // Dimension badge.
      if (w > 24 && h > 12) {
        const text = `${Math.round(w)} × ${Math.round(h)}`
        g.font = `500 10px ${FONT_MONO}`
        const tw = g.measureText(text).width
        const bw = tw + 10
        const bx = x + w / 2 - bw / 2
        const by = y + h + 8
        g.fillStyle = m.color
        g.beginPath()
        g.roundRect(bx, by, bw, 16, 4)
        g.fill()
        g.fillStyle = m.ink
        g.textBaseline = 'middle'
        g.fillText(text, bx + 5, by + 8.5)
      }
      // Layer name, top-left like a design tool.
      if (m.label) {
        g.font = `500 10.5px ${FONT_MONO}`
        g.fillStyle = m.color
        g.textBaseline = 'alphabetic'
        g.fillText(m.label, x, y - 7)
      }
    }
  }

  private drawLinks(f: FrameState) {
    const g = this.ctx
    if (!f.links.length) return
    g.lineWidth = 1
    for (const l of f.links) {
      if (!l.a.active || !l.b.active || l.alpha <= 0.01) continue
      // Only wire agents that are actually near each other — no lines streaking across the page.
      const d = Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y)
      const near = d < 130 ? 1 : d > 240 ? 0 : 1 - (d - 130) / 110
      if (near <= 0.01) continue
      g.globalAlpha = l.alpha * near * f.fade * Math.min(l.a.alpha, l.b.alpha)
      g.strokeStyle = l.color
      g.beginPath()
      g.moveTo(l.a.x + 4, l.a.y + 6)
      g.lineTo(l.b.x + 4, l.b.y + 6)
      g.stroke()
    }
  }

  private drawTrails(f: FrameState) {
    const g = this.ctx
    g.lineCap = 'round'
    for (const a of f.agents) {
      if (!a.active || !a.hasTrail || a.trailCount < 3) continue
      if (a.x < -10 || a.y < -10 || a.x > f.vw + 10 || a.y > f.vh + 10) continue
      const speed = Math.hypot(a.vx, a.vy)
      if (speed < 320) continue
      const strength = Math.min(1, (speed - 320) / 1100) * a.alpha * f.fade
      const [r, gg, b] = hexToRgb(ROLES[a.role].color)
      let px = a.x
      let py = a.y
      for (let i = 1; i < a.trailCount; i++) {
        const idx = ((a.trailHead - 1 - i + TRAIL_POINTS * 2) % TRAIL_POINTS) * 2
        const x = a.trail[idx]
        const y = a.trail[idx + 1]
        const t = 1 - i / a.trailCount
        g.strokeStyle = `rgba(${r},${gg},${b},${0.34 * t * strength})`
        g.lineWidth = 2.4 * t + 0.4
        g.beginPath()
        g.moveTo(px, py)
        g.lineTo(x, y)
        g.stroke()
        px = x
        py = y
      }
    }
  }

  private drawRipples(f: FrameState) {
    const g = this.ctx
    for (const r of f.ripples) {
      const t = (f.time - r.t0) / r.dur
      if (t < 0 || t >= 1) continue
      const e = easeOutCubic(t)
      const y = r.space === 'page' ? r.y - f.scrollY : r.y
      const rad = r.r0 + (r.r1 - r.r0) * e
      g.globalAlpha = (1 - t) * r.a * f.fade
      g.strokeStyle = r.color
      g.lineWidth = r.lw * (1 - t * 0.55)
      g.beginPath()
      g.arc(r.x, y, rad, 0, TAU)
      g.stroke()
      if (t < 0.35) {
        g.globalAlpha = (1 - t / 0.35) * 0.18 * r.a * f.fade
        g.fillStyle = r.color
        g.beginPath()
        g.arc(r.x, y, rad * 0.8, 0, TAU)
        g.fill()
      }
    }
  }

  private drawAgents(f: FrameState) {
    const g = this.ctx
    for (const a of f.agents) {
      if (!a.active || a.alpha <= 0.01) continue
      if (a.x < -40 || a.y < -40 || a.x > f.vw + 20 || a.y > f.vh + 20) continue
      const s = this.sprites[a.role]
      const k = a.size * (1 - a.press * 0.17)
      g.globalAlpha = a.alpha * f.fade
      g.drawImage(s.c, a.x - s.hx * k, a.y - s.hy * k, s.w * k, s.h * k)
    }
  }

  private drawLabels(f: FrameState) {
    const g = this.ctx
    for (const a of f.agents) {
      if (!a.active || !a.label || a.labelAlpha <= 0.01) continue
      if (a.x < -40 || a.y < -40 || a.x > f.vw + 20 || a.y > f.vh + 20) continue
      const role = ROLES[a.role]
      const l = this.label(a.label, role.color, role.ink)
      const la = a.labelAlpha
      const k = 0.86 + 0.14 * la
      g.globalAlpha = la * a.alpha * f.fade
      const x = a.x + 10 * this.cursorScale * a.size
      const y = a.y + 16 * this.cursorScale * a.size + (1 - la) * 4
      g.drawImage(l.c, x, y, (l.c.width / this.dpr) * k, (l.c.height / this.dpr) * k)
    }
  }
}

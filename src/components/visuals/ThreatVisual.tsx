import { useEffect, useRef, useState } from 'react'
import { useInViewTicker } from '../../hooks/useInViewTicker'

/** Node types from ThreatMapper's README. Data below is synthetic — the schema is real. */
export const THREAT_TYPES = [
  { key: 'actor', label: 'Threat actor', color: '#FF5A70' },
  { key: 'malware', label: 'Malware', color: '#8758FF' },
  { key: 'technique', label: 'ATT&CK technique', color: '#3478F6' },
  { key: 'cve', label: 'CVE', color: '#FF963B' },
  { key: 'ioc', label: 'IOC', color: '#13B89A' },
  { key: 'pulse', label: 'OTX pulse', color: '#28BCE8' },
] as const

interface GNode {
  t: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

function buildGraph(seed = 11) {
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const nodes: GNode[] = []
  const edges: [number, number][] = []
  const add = (t: number) => {
    nodes.push({ t, x: rnd(), y: rnd(), vx: 0, vy: 0, r: t === 0 ? 7 : t === 1 ? 6 : 4.2 })
    return nodes.length - 1
  }
  const actors = Array.from({ length: 5 }, () => add(0))
  const malware = Array.from({ length: 7 }, () => add(1))
  const tech = Array.from({ length: 8 }, () => add(2))
  const cves = Array.from({ length: 5 }, () => add(3))
  const iocs = Array.from({ length: 9 }, () => add(4))
  const pulses = Array.from({ length: 5 }, () => add(5))
  const pick = (arr: number[]) => arr[Math.floor(rnd() * arr.length)]
  actors.forEach((a) => {
    for (let i = 0; i < 2; i++) edges.push([a, pick(malware)]) // USES
    for (let i = 0; i < 2; i++) edges.push([a, pick(tech)]) // USES
  })
  malware.forEach((m) => edges.push([m, pick(cves)]))
  iocs.forEach((i) => edges.push([i, pick(malware)])) // INDICATES
  pulses.forEach((p) => {
    edges.push([p, pick(actors)]) // MENTIONS
    edges.push([p, pick(actors)])
  })
  return { nodes, edges, actors, malware, iocs, pulses }
}

/** Animated knowledge graph with a periodic "hidden link" discovery. */
export function ThreatVisual() {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const graph = useRef(buildGraph())
  const settled = useRef(false)
  const path = useRef<number[]>([])
  const pathT = useRef(0)
  const [caption, setCaption] = useState('Scanning relationships…')

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      c.width = c.clientWidth * dpr
      c.height = c.clientHeight * dpr
    })
    ro.observe(c)
    return () => ro.disconnect()
  }, [])

  const choosePath = () => {
    const g = graph.current
    // Pulse → Actor → Malware ← IOC: a link no single feed shows on its own.
    for (let tries = 0; tries < 30; tries++) {
      const p = g.pulses[Math.floor(Math.random() * g.pulses.length)]
      const pa = g.edges.filter(([a]) => a === p).map(([, b]) => b)
      if (!pa.length) continue
      const a = pa[Math.floor(Math.random() * pa.length)]
      const am = g.edges.filter(([x, y]) => x === a && g.nodes[y].t === 1).map(([, y]) => y)
      if (!am.length) continue
      const m = am[Math.floor(Math.random() * am.length)]
      const mi = g.edges.filter(([x, y]) => y === m && g.nodes[x].t === 4).map(([x]) => x)
      if (!mi.length) continue
      path.current = [p, a, m, mi[Math.floor(Math.random() * mi.length)]]
      setCaption('Hidden link: OTX pulse → actor → malware ← IOC')
      return
    }
  }

  useInViewTicker(wrap, (dt, time) => {
    const c = canvas.current
    if (!c || !c.width) return
    const ctx = c.getContext('2d')!
    const W = c.width
    const H = c.height
    const dpr = W / c.clientWidth
    const g = graph.current
    const n = g.nodes

    // Light force layout in unit space (settles once, then breathes).
    const iters = settled.current ? 1 : 60
    for (let it = 0; it < iters; it++) {
      for (let i = 0; i < n.length; i++) {
        for (let j = i + 1; j < n.length; j++) {
          const dx = n[i].x - n[j].x
          const dy = n[i].y - n[j].y
          const d2 = dx * dx + dy * dy + 0.0004
          const f = 0.00009 / d2
          n[i].vx += dx * f
          n[i].vy += dy * f
          n[j].vx -= dx * f
          n[j].vy -= dy * f
        }
      }
      for (const [a, b] of g.edges) {
        const dx = n[b].x - n[a].x
        const dy = n[b].y - n[a].y
        const d = Math.hypot(dx, dy) || 0.001
        const f = (d - 0.16) * 0.012
        n[a].vx += (dx / d) * f
        n[a].vy += (dy / d) * f
        n[b].vx -= (dx / d) * f
        n[b].vy -= (dy / d) * f
      }
      for (const p of n) {
        p.vx += (0.5 - p.x) * 0.002
        p.vy += (0.5 - p.y) * 0.002
        p.vx *= 0.82
        p.vy *= 0.82
        p.x = Math.min(0.95, Math.max(0.05, p.x + p.vx))
        p.y = Math.min(0.92, Math.max(0.08, p.y + p.vy))
      }
    }
    settled.current = true

    const px = (p: GNode, k: number) => {
      const w = Math.sin(time * 0.6 + k * 1.7) * 3 * dpr
      return [p.x * W + w, p.y * H + Math.cos(time * 0.5 + k) * 3 * dpr] as const
    }

    pathT.current += dt
    if (pathT.current > 5.5 || !path.current.length) {
      pathT.current = 0
      choosePath()
    }
    const on = new Set(path.current)
    const pairOn = (a: number, b: number) => {
      const i = path.current.indexOf(a)
      const j = path.current.indexOf(b)
      return i >= 0 && j >= 0 && Math.abs(i - j) === 1
    }
    const reveal = Math.min(1, pathT.current / 1.4)

    ctx.clearRect(0, 0, W, H)
    ctx.lineWidth = dpr
    for (const [a, b] of g.edges) {
      const [x1, y1] = px(n[a], a)
      const [x2, y2] = px(n[b], b)
      const hot = pairOn(a, b)
      ctx.strokeStyle = hot ? `rgba(21,21,21,${0.25 + 0.6 * reveal})` : 'rgba(21,21,21,0.1)'
      ctx.lineWidth = (hot ? 1.8 : 1) * dpr
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    }
    // Travelling pulse along the discovered path.
    if (path.current.length > 1) {
      const seg = (pathT.current * 1.6) % (path.current.length - 1)
      const i = Math.floor(seg)
      const k = seg - i
      const [x1, y1] = px(n[path.current[i]], path.current[i])
      const [x2, y2] = px(n[path.current[i + 1]], path.current[i + 1])
      ctx.fillStyle = '#151515'
      ctx.beginPath()
      ctx.arc(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 3.2 * dpr, 0, Math.PI * 2)
      ctx.fill()
    }
    n.forEach((p, i) => {
      const [x, y] = px(p, i)
      const col = THREAT_TYPES[p.t].color
      const hot = on.has(i)
      if (hot) {
        ctx.fillStyle = col + '33'
        ctx.beginPath()
        ctx.arc(x, y, (p.r + 9 * reveal) * dpr, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(x, y, (p.r + 1.6) * dpr, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(x, y, p.r * dpr, 0, Math.PI * 2)
      ctx.fill()
    })
  })

  return (
    <div ref={wrap} className="relative h-full w-full bg-white">
      <div className="dot-grid absolute inset-0 opacity-60" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label="Animated knowledge graph of threat actors, malware, techniques, CVEs, IOCs and OTX pulses, highlighting a discovered hidden link." />
      <div className="absolute left-4 top-4 rounded-full border border-line bg-white/90 px-3 py-1 font-mono text-[10px] text-ink">{caption}</div>
      <div className="absolute bottom-3 left-4 right-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-ink-2">
        {THREAT_TYPES.map((t) => (
          <span key={t.key} className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full" style={{ background: t.color }} />
            {t.label}
          </span>
        ))}
      </div>
    </div>
  )
}

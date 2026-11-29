import { useRef } from 'react'
import { useInViewTicker } from '../../hooks/useInViewTicker'
import { prefersReducedMotion } from '../../lib/smooth'

type P = [number, number]
type Kind = 'known' | 'ambiguous' | 'suppressed'

const C = { known: '#13B89A', ambiguous: '#8758FF', suppressed: '#FF5A70', ink: '#151515', line: '#E8E7E2' }

// Architecture from the project README: webhook → suppression → rules | Gemini → strategy → action → outcome.
const N = {
  hook: [80, 230] as P,
  rules: [250, 168] as P,
  llm: [250, 292] as P,
  strat: [420, 230] as P,
  link: [585, 120] as P,
  invoice: [585, 190] as P,
  qr: [585, 260] as P,
  human: [585, 330] as P,
  recovered: [728, 155] as P,
  escalated: [728, 330] as P,
  suppressed: [728, 420] as P,
}

const ACTIONS: (keyof typeof N)[] = ['link', 'invoice', 'qr']

function route(kind: Kind, r: number, r2: number): P[] {
  if (kind === 'suppressed') return [[-10, 230], N.hook, [80, 420], N.suppressed]
  const mid = kind === 'known' ? N.rules : N.llm
  const escalate = kind === 'ambiguous' ? r < 0.5 : r < 0.2
  const act = escalate ? N.human : N[ACTIONS[Math.floor(r2 * ACTIONS.length)]]
  const end = escalate ? N.escalated : N.recovered
  return [[-10, 230], N.hook, mid, N.strat, act, end]
}

interface Token {
  pts: P[]
  lens: number[]
  total: number
  d: number
  kind: Kind
  el: SVGCircleElement
}

function Box({ at, w, label, sub, color = C.ink }: { at: P; w: number; label: string; sub?: string; color?: string }) {
  const h = sub ? 38 : 26
  return (
    <g transform={`translate(${at[0] - w / 2}, ${at[1] - h / 2})`}>
      <rect width={w} height={h} rx={6} fill="#fff" stroke={C.line} />
      <circle cx={10} cy={sub ? 13 : h / 2} r={3} fill={color} />
      <text x={19} y={sub ? 16.5 : h / 2 + 3.5} fontSize={10.5} fontFamily="Geist Variable, sans-serif" fill={C.ink}>
        {label}
      </text>
      {sub ? (
        <text x={19} y={30} fontSize={8.5} fontFamily="Geist Mono Variable, monospace" fill="#777">
          {sub}
        </text>
      ) : null}
    </g>
  )
}

export function RecoveryVisual() {
  const wrap = useRef<HTMLDivElement>(null)
  const layer = useRef<SVGGElement>(null)
  const tokens = useRef<Token[]>([])
  const spawnT = useRef(0)
  const seed = useRef(7)
  const rand = () => {
    seed.current = (seed.current * 16807) % 2147483647
    return seed.current / 2147483647
  }

  useInViewTicker(wrap, (dt) => {
    const g = layer.current
    if (!g || prefersReducedMotion()) return
    spawnT.current -= dt
    if (spawnT.current <= 0 && tokens.current.length < 26) {
      spawnT.current = 0.42 + rand() * 0.35
      const r = rand()
      const kind: Kind = r < 0.14 ? 'suppressed' : r < 0.3 ? 'ambiguous' : 'known'
      const pts = route(kind, rand(), rand())
      const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
      el.setAttribute('r', '4.5')
      el.setAttribute('fill', C[kind])
      el.setAttribute('stroke', '#fff')
      el.setAttribute('stroke-width', '1.5')
      g.appendChild(el)
      tokens.current.push({ pts, lens, total: lens.reduce((s, l) => s + l, 0), d: 0, kind, el })
    }
    tokens.current = tokens.current.filter((t) => {
      t.d += dt * 150
      if (t.d >= t.total) {
        t.el.remove()
        return false
      }
      let d = t.d
      let i = 0
      while (i < t.lens.length - 1 && d > t.lens[i]) d -= t.lens[i++]
      const a = t.pts[i]
      const b = t.pts[i + 1]
      const k = d / t.lens[i]
      t.el.setAttribute('cx', String(a[0] + (b[0] - a[0]) * k))
      t.el.setAttribute('cy', String(a[1] + (b[1] - a[1]) * k))
      t.el.setAttribute('opacity', String(Math.min(1, t.d / 30, (t.total - t.d) / 30)))
      return true
    })
  })

  const lanes: P[][] = [
    [[0, 230], N.hook, N.rules, N.strat],
    [N.hook, N.llm, N.strat],
    [N.hook, [80, 420], N.suppressed],
    ...ACTIONS.map((a) => [N.strat, N[a], N.recovered] as P[]),
    [N.strat, N.human, N.escalated],
  ]
  const stages = ['Detect', 'Diagnose', 'Strategise', 'Execute', 'Measure']

  return (
    <div ref={wrap} className="relative h-full w-full bg-white">
      <svg viewBox="0 0 800 480" className="h-full w-full" role="img" aria-label="Animated diagram of the recovery pipeline: webhook, suppression check, rules engine or Gemini classifier, strategy with stopping rules, recovery action, and outcome.">
        <defs>
          <pattern id="rv-dots" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="#151515" opacity="0.1" />
          </pattern>
        </defs>
        <rect width="800" height="480" fill="url(#rv-dots)" />
        {stages.map((s, i) => (
          <g key={s} transform={`translate(${[80, 250, 420, 585, 728][i]}, 40)`}>
            <text textAnchor="middle" fontSize={9.5} letterSpacing="1.4" fontFamily="Geist Mono Variable, monospace" fill="#777">
              {`0${i + 1} ${s.toUpperCase()}`}
            </text>
            <line y1={12} y2={440} stroke="#151515" strokeOpacity={0.06} strokeDasharray="2 4" />
          </g>
        ))}
        {lanes.map((pts, i) => (
          <polyline key={i} points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#151515" strokeOpacity={0.14} strokeWidth={1.2} />
        ))}
        <g ref={layer} />
        <Box at={N.hook} w={118} label="Webhook" sub="HMAC verified" />
        <Box at={N.rules} w={118} label="Rule engine" sub="known codes" color={C.known} />
        <Box at={N.llm} w={118} label="Gemini" sub="ambiguous only" color={C.ambiguous} />
        <Box at={N.strat} w={132} label="Strategy" sub="stopping rules" />
        <Box at={N.link} w={110} label="Payment link" />
        <Box at={N.invoice} w={110} label="Invoice" />
        <Box at={N.qr} w={110} label="UPI QR" />
        <Box at={N.human} w={110} label="Human queue" color="#FF963B" />
        <Box at={N.recovered} w={92} label="Recovered" color={C.known} />
        <Box at={N.escalated} w={92} label="Escalated" color="#FF963B" />
        <Box at={N.suppressed} w={92} label="Suppressed" color={C.suppressed} />
        <text x={92} y={414} fontSize={9} fontFamily="Geist Mono Variable, monospace" fill="#777">
          revoked · closed · disputed → zero contact
        </text>
      </svg>
      <div className="pointer-events-none absolute bottom-3 right-4 flex gap-3 font-mono text-[10px] text-ink-2">
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: C.known }} />known code</span>
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: C.ambiguous }} />ambiguous</span>
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: C.suppressed }} />suppressed</span>
      </div>
    </div>
  )
}

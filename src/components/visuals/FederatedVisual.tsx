import { useRef, useState } from 'react'
import { useInViewTicker } from '../../hooks/useInViewTicker'
import { prefersReducedMotion } from '../../lib/smooth'

/**
 * One verified federated round, illustrated: institutions train locally on transaction
 * graphs, send model updates (never data) to a zk-SNARK verifier, and verified updates are
 * aggregated and recorded on a chain. Every third round one update fails verification.
 */
const BANKS = ['Bank A', 'Bank B', 'Bank C', 'Bank D']
const BY = [96, 192, 288, 384]
const VERIFIER = { x: 430, y: 240 }
const AGG = { x: 632, y: 150 }
const T = 6.4
const C = { ink: '#151515', line: '#E8E7E2', ok: '#13B89A', bad: '#FF5A70', model: '#6741D9', soft: '#777777' }

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const quad = (a: [number, number], c: [number, number], b: [number, number], t: number): [number, number] => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
]

function BankCard({ i, t, train }: { i: number; t: number; train: number }) {
  const y = BY[i]
  // Edge weights shift during training — attention (GAT) re-weighting the transaction graph.
  const w = [0, 1, 2, 3].map((k) => 0.7 + 1.9 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3 + k * 2.1)) * (0.4 + 0.6 * train))
  const acc: [number, number][] = [
    [64, y - 13],
    [64, y + 13],
  ]
  const txn: [number, number][] = [
    [116, y - 17],
    [116, y],
    [116, y + 17],
  ]
  const edges: [number, number][] = [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ]
  const r = 9
  const circ = 2 * Math.PI * r
  return (
    <g>
      <rect x={34} y={y - 38} width={176} height={76} rx={8} fill="#fff" stroke={C.line} />
      <text x={46} y={y - 22} fontSize={10.5} fontFamily="Geist Variable, sans-serif" fill={C.ink}>
        {BANKS[i]}
      </text>
      {edges.map(([a, b], k) => (
        <line key={k} x1={acc[a][0]} y1={acc[a][1] + 6} x2={txn[b][0]} y2={txn[b][1] + 6} stroke={C.model} strokeOpacity={0.55} strokeWidth={w[k]} />
      ))}
      {acc.map(([x, yy], k) => (
        <circle key={`a${k}`} cx={x} cy={yy + 6} r={4} fill={C.ink} />
      ))}
      {txn.map(([x, yy], k) => (
        <rect key={`t${k}`} x={x - 3.5} y={yy + 2.5} width={7} height={7} rx={1.5} fill="#fff" stroke={C.ink} />
      ))}
      <circle cx={180} cy={y + 4} r={r} fill="none" stroke={C.line} strokeWidth={2.5} />
      <circle
        cx={180}
        cy={y + 4}
        r={r}
        fill="none"
        stroke={C.model}
        strokeWidth={2.5}
        strokeDasharray={`${circ * train} ${circ}`}
        transform={`rotate(-90 180 ${y + 4})`}
        strokeLinecap="round"
      />
      <text x={180} y={y + 28} textAnchor="middle" fontSize={8} fontFamily="Geist Mono Variable, monospace" fill={C.soft}>
        local
      </text>
    </g>
  )
}

export function FederatedVisual() {
  const wrap = useRef<HTMLDivElement>(null)
  const [t, setT] = useState(3.1)
  useInViewTicker(wrap, (dt) => {
    if (prefersReducedMotion()) return
    setT((v) => v + dt)
  })

  const round = Math.floor(t / T) + 1
  const p = t % T
  const train = clamp01(p / 1.5)
  const travel = ease(clamp01((p - 1.5) / 1.4))
  const verify = clamp01((p - 2.9) / 0.6)
  const toAgg = ease(clamp01((p - 3.5) / 1.0))
  const committed = p > 4.5
  const broadcast = clamp01((p - 4.6) / 1.4)
  const rejected = round % 3 === 0 ? 2 : -1
  const verified = BANKS.length - (rejected >= 0 ? 1 : 0)

  // Last four blocks of the chain; the newest appears on commit.
  const latest = committed ? round : round - 1
  const blocks = [latest - 3, latest - 2, latest - 1, latest].filter((b) => b > 0)

  return (
    <div ref={wrap} className="relative h-full w-full bg-white">
      <svg viewBox="0 0 800 480" className="h-full w-full" role="img" aria-label="Illustration of a verified federated learning round: four banks train locally, send model updates to a zk-SNARK verifier, verified updates are aggregated into a global model and recorded on a blockchain.">
        <defs>
          <pattern id="fd-dots" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="#151515" opacity="0.1" />
          </pattern>
        </defs>
        <rect width="800" height="480" fill="url(#fd-dots)" />

        <text x={34} y={36} fontSize={9.5} letterSpacing="1.4" fontFamily="Geist Mono Variable, monospace" fill={C.soft}>
          {`ROUND ${String(round).padStart(2, '0')} · DATA NEVER LEAVES THE BANK`}
        </text>

        {/* Paths */}
        {BY.map((y, i) => (
          <path key={i} d={`M210 ${y} Q 320 ${y} ${VERIFIER.x - 72} ${VERIFIER.y}`} fill="none" stroke={C.ink} strokeOpacity={0.12} />
        ))}
        <path d={`M${VERIFIER.x + 72} ${VERIFIER.y} Q 540 ${VERIFIER.y} ${AGG.x - 66} ${AGG.y}`} fill="none" stroke={C.ink} strokeOpacity={0.12} />
        <line x1={AGG.x} y1={AGG.y + 28} x2={AGG.x} y2={392} stroke={C.ink} strokeOpacity={0.12} strokeDasharray="3 4" />

        {/* Broadcast of the new global model back to every bank */}
        {broadcast > 0 && broadcast < 1
          ? BY.map((y, i) => (
              <path
                key={`b${i}`}
                d={`M${AGG.x - 66} ${AGG.y} C 520 ${AGG.y - 90}, 300 ${y - 40}, 210 ${y - 10}`}
                fill="none"
                stroke={C.model}
                strokeOpacity={0.5 * (1 - broadcast)}
                strokeDasharray="4 5"
                strokeDashoffset={-broadcast * 60}
              />
            ))
          : null}

        {BANKS.map((_, i) => (
          <BankCard key={i} i={i} t={t} train={train} />
        ))}

        {/* Verifier */}
        <g transform={`translate(${VERIFIER.x - 72}, ${VERIFIER.y - 30})`}>
          <rect width={144} height={60} rx={8} fill="#fff" stroke={verify > 0 && verify < 1 ? C.model : C.line} />
          <text x={14} y={25} fontSize={11} fontFamily="Geist Variable, sans-serif" fill={C.ink}>
            zk-SNARK verifier
          </text>
          <text x={14} y={43} fontSize={8.5} fontFamily="Geist Mono Variable, monospace" fill={C.soft}>
            {verify > 0 ? `${verified}/${BANKS.length} proofs valid` : 'awaiting proofs'}
          </text>
        </g>

        {/* Aggregator / global model */}
        <g transform={`translate(${AGG.x - 66}, ${AGG.y - 28})`}>
          <rect width={132} height={56} rx={8} fill={committed ? C.model : '#fff'} stroke={committed ? C.model : C.line} />
          <text x={14} y={24} fontSize={11} fontFamily="Geist Variable, sans-serif" fill={committed ? '#fff' : C.ink}>
            Global model
          </text>
          <text x={14} y={41} fontSize={8.5} fontFamily="Geist Mono Variable, monospace" fill={committed ? 'rgba(255,255,255,0.75)' : C.soft}>
            {`v${committed ? round : round - 1} · aggregated`}
          </text>
        </g>

        {/* Model updates (Δw) travelling to the verifier, then on to aggregation */}
        {BY.map((y, i) => {
          if (p < 1.5) return null
          const bad = i === rejected
          let x: number
          let yy: number
          let op = 1
          if (p < 3.5) {
            ;[x, yy] = quad([210, y], [320, y], [VERIFIER.x - 76, VERIFIER.y - 21 + i * 14], travel)
          } else if (bad) {
            x = VERIFIER.x - 76
            yy = VERIFIER.y - 21 + i * 14 + (p - 3.5) * 40
            op = Math.max(0, 1 - (p - 3.5) / 0.8)
          } else {
            ;[x, yy] = quad([VERIFIER.x + 76, VERIFIER.y], [540, VERIFIER.y], [AGG.x - 70, AGG.y], toAgg)
            op = toAgg >= 1 ? 0 : 1
          }
          const color = verify >= 1 ? (bad ? C.bad : C.ok) : C.ink
          return (
            <g key={`u${i}`} transform={`translate(${x}, ${yy})`} opacity={op}>
              <rect x={-12} y={-8} width={24} height={16} rx={4} fill="#fff" stroke={color} strokeWidth={1.4} />
              <text x={0} y={3.5} textAnchor="middle" fontSize={8.5} fontFamily="Geist Mono Variable, monospace" fill={color}>
                {verify >= 1 ? (bad ? '✕' : '✓') : 'Δw'}
              </text>
            </g>
          )
        })}

        {/* Chain */}
        <text x={AGG.x - 130} y={384} fontSize={9.5} letterSpacing="1.4" fontFamily="Geist Mono Variable, monospace" fill={C.soft}>
          ON-CHAIN RECORD
        </text>
        {blocks.map((b, k) => {
          const x = AGG.x - 130 + k * 66
          const fresh = b === round && committed
          return (
            <g key={b} transform={`translate(${x}, 396)`} opacity={fresh ? clamp01((p - 4.5) / 0.4) : 1}>
              <rect width={58} height={44} rx={6} fill="#fff" stroke={fresh ? C.model : C.line} />
              <text x={8} y={17} fontSize={9} fontFamily="Geist Mono Variable, monospace" fill={C.ink}>
                {`#${b}`}
              </text>
              <text x={8} y={33} fontSize={8} fontFamily="Geist Mono Variable, monospace" fill={b % 3 === 0 ? C.bad : C.soft}>
                {b % 3 === 0 ? '3 ✓ 1 ✕' : '4 ✓'}
              </text>
              {k > 0 ? <line x1={-8} y1={22} x2={0} y2={22} stroke={C.ink} strokeOpacity={0.4} /> : null}
            </g>
          )
        })}
      </svg>
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-ink-2">
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-[2px] border border-ink bg-white" />
          transaction
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-ink" />
          account
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-[3px] w-4 rounded-full" style={{ background: C.model }} />
          attention-weighted edge (GAT)
        </span>
        <span className="ml-auto">illustration · not project data</span>
      </div>
    </div>
  )
}

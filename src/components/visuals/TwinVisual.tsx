import { LayoutGroup, motion } from 'framer-motion'
import { useMemo, useState } from 'react'

/**
 * A working Weighted Sum Model — the algorithm at the heart of the Personal Digital Twin.
 * Scenario values are an illustrative example; the maths is the real thing.
 */
const CRITERIA = [
  { key: 'growth', label: 'Growth', color: '#8758FF' },
  { key: 'salary', label: 'Salary', color: '#3478F6' },
  { key: 'balance', label: 'Work-life', color: '#13B89A' },
] as const

type Crit = (typeof CRITERIA)[number]['key']

const OPTIONS: { name: string; v: Record<Crit, number> }[] = [
  { name: 'Startup engineer', v: { growth: 9, salary: 6, balance: 4 } },
  { name: 'Product company', v: { growth: 7, salary: 8, balance: 7 } },
  { name: 'Master’s degree', v: { growth: 8, salary: 3, balance: 8 } },
]

export function TwinVisual() {
  const [w, setW] = useState<Record<Crit, number>>({ growth: 50, salary: 30, balance: 20 })
  const total = w.growth + w.salary + w.balance || 1

  const ranked = useMemo(
    () =>
      OPTIONS.map((o) => {
        // Normalise each criterion by its max (WSM), weight, and sum.
        const parts = CRITERIA.map((c) => {
          const max = Math.max(...OPTIONS.map((x) => x.v[c.key]))
          return { key: c.key, color: c.color, value: (o.v[c.key] / max) * (w[c.key] / total) }
        })
        return { name: o.name, parts, score: parts.reduce((s, p) => s + p.value, 0) }
      }).sort((a, b) => b.score - a.score),
    [w, total],
  )

  return (
    <div className="flex h-full w-full flex-col bg-white p-6 md:p-8">
      <div className="flex items-baseline justify-between">
        <span className="eyebrow !text-ink">Scenario · next step after graduation</span>
        <span className="font-mono text-[10px] text-ink-2">example inputs</span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {CRITERIA.map((c) => (
          <label key={c.key} className="block">
            <span className="flex items-center justify-between text-[12.5px]">
              <span className="flex items-center gap-2">
                <i className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                {c.label}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-ink-2">{Math.round((w[c.key] / total) * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={w[c.key]}
              onChange={(e) => setW((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))}
              className="mt-2 w-full"
              style={{ accentColor: c.color }}
              aria-label={`${c.label} weight`}
            />
          </label>
        ))}
      </div>

      <LayoutGroup>
        <ol className="mt-7 flex-1 space-y-3">
          {ranked.map((r, i) => (
            <motion.li key={r.name} layout transition={{ type: 'spring', stiffness: 380, damping: 34 }} className="rounded-[8px] border border-line p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-ink-2">#{i + 1}</span>
                  <span className="text-[14.5px] font-medium tracking-[-0.01em]">{r.name}</span>
                </span>
                <span className="font-mono text-[12px] tabular-nums">{(r.score * 100).toFixed(1)}</span>
              </div>
              <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-canvas-2">
                {r.parts.map((p) => (
                  <motion.span key={p.key} className="h-full" style={{ background: p.color }} animate={{ width: `${p.value * 100}%` }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
                ))}
              </div>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>
      <p className="mt-4 font-mono text-[10px] leading-[1.6] text-ink-2">score = Σ weightᵢ × (valueᵢ ÷ maxᵢ) — normalise, weigh, rank.</p>
    </div>
  )
}

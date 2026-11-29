import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../lib/smooth'

/** FNV-1a — a display hash for the illustration (the real project uses a Solidity contract). */
function fnv(str: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

interface Rec {
  i: number
  data: string
}

const START: Rec[] = [
  { i: 0, data: 'genesis' },
  { i: 1, data: 'roll 07 · present' },
  { i: 2, data: 'roll 12 · present' },
  { i: 3, data: 'roll 23 · absent' },
]

export function LedgerVisual() {
  const [recs, setRecs] = useState<Rec[]>(START)
  const [tampered, setTampered] = useState<number | null>(null)
  const next = useRef(4)
  const wrap = useRef<HTMLDivElement>(null)

  // New attendance records keep arriving while the chain is intact.
  useEffect(() => {
    if (prefersReducedMotion()) return
    const id = window.setInterval(() => {
      if (tampered !== null) return
      if (wrap.current && wrap.current.getBoundingClientRect().bottom < 0) return
      const n = next.current++
      const roll = String(((n * 7) % 40) + 1).padStart(2, '0')
      setRecs((r) => [...r.slice(-40), { i: n, data: `roll ${roll} · ${n % 3 ? 'present' : 'absent'}` }])
    }, 3200)
    return () => window.clearInterval(id)
  }, [tampered])

  // Hash over the full history; show the most recent five blocks.
  const chain = useMemo(() => {
    const out: { r: Rec; prev: string; hash: string; valid: boolean; data: string }[] = []
    let prev = '00000000'
    let broken = false
    recs.forEach((r) => {
      const data = tampered === r.i ? (r.data.includes('absent') ? r.data.replace('absent', 'present') : r.data.replace('present', 'absent')) : r.data
      const hash = fnv(`${r.i}|${data}|${prev}`)
      const honest = fnv(`${r.i}|${r.data}|${prev}`)
      const valid = !broken && hash === honest
      if (!valid) broken = true
      out.push({ r, prev, hash, valid, data })
      prev = hash
    })
    return out.slice(-5)
  }, [recs, tampered])

  return (
    <div ref={wrap} className="flex h-full w-full flex-col justify-between bg-[#FBFAF7] p-6 md:p-8">
      <div className="flex items-baseline justify-between">
        <span className="eyebrow !text-ink">Attendance ledger</span>
        <AnimatePresence mode="wait">
          {tampered === null ? (
            <motion.span key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-mono text-[10.5px] text-agent-emerald">
              ● chain valid
            </motion.span>
          ) : (
            <motion.button
              key="bad"
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTampered(null)}
              className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-agent-coral"
            >
              ● tampering detected — <RotateCcw className="h-3 w-3" /> restore
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <div className="no-scrollbar -mx-2 flex items-stretch gap-0 overflow-x-auto px-2 py-6">
        <AnimatePresence initial={false}>
          {chain.map((b, k) => (
            <motion.div key={b.r.i} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="flex items-center">
              {k > 0 ? (
                <span className="relative mx-1 block h-px w-5 shrink-0" style={{ background: b.valid ? '#151515' : '#FF5A70' }}>
                  {!b.valid ? <span className="absolute -top-2 left-1/2 -translate-x-1/2 font-mono text-[10px] text-agent-coral">✕</span> : null}
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => b.r.i > 0 && setTampered((t) => (t === b.r.i ? null : b.r.i))}
                className="w-[132px] shrink-0 rounded-[8px] border bg-white p-3 text-left transition-[border-color,box-shadow] duration-300 hover:shadow-float"
                style={{ borderColor: b.valid ? '#E8E7E2' : '#FF5A70' }}
                aria-label={b.r.i === 0 ? 'Genesis block' : `Block ${b.r.i}: ${b.data}. Click to tamper.`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-ink-2">
                  <span>#{b.r.i}</span>
                  <span style={{ color: b.valid ? '#13B89A' : '#FF5A70' }}>{b.valid ? 'valid' : 'invalid'}</span>
                </div>
                <div className="mt-2 truncate text-[12.5px] tracking-[-0.01em]">{b.data}</div>
                <div className="mt-2 font-mono text-[9.5px] leading-[1.5] text-ink-2">
                  prev {b.prev.slice(0, 6)}
                  <br />
                  hash <span className="text-ink">{b.hash.slice(0, 6)}</span>
                </div>
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <p className="font-mono text-[10px] leading-[1.6] text-ink-2">Each block stores the previous block’s hash — edit one record and every block after it breaks.</p>
    </div>
  )
}

import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { skillCategories, skills, type Skill } from '../../content/profile'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useReveal } from '../../hooks/useReveal'
import { cx, hexA, pad, useMergedRefs } from '../../lib/utils'
import { useAnchor, useSwarm } from '../../swarm/SwarmProvider'
import { PointerGlyph } from '../ui/Icons'
import { Line, SectionHeader } from '../ui/SectionHeader'

type Box = { x: number; y: number; w: number; h: number }

type Category = (typeof skillCategories)[number]
const catById = new Map<number, Category>(skillCategories.map((c) => [c.id, c]))
const skillById = new Map(skills.map((s) => [s.id, s]))

/** Undirected edges from each skill's links — tools used together in real projects. */
const EDGES: [string, string][] = (() => {
  const seen = new Set<string>()
  const out: [string, string][] = []
  for (const s of skills)
    for (const l of s.links) {
      if (!skillById.has(l)) continue
      const key = [s.id, l].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      out.push([s.id, l])
    }
  return out
})()

function related(id: string) {
  const set = new Set<string>([id])
  for (const [a, b] of EDGES) {
    if (a === id) set.add(b)
    if (b === id) set.add(a)
  }
  return set
}

/** Deterministic constellation: category clusters + rectangle-aware relaxation. */
function computeConstellation(W: number, H: number, sizes: Map<string, { w: number; h: number }>) {
  const centers: Record<number, [number, number]> = {
    1: [0.47, 0.47],
    2: [0.2, 0.17],
    3: [0.78, 0.17],
    4: [0.82, 0.66],
    5: [0.52, 0.87],
    6: [0.17, 0.79],
    7: [0.1, 0.46],
  }
  const nodes: (Box & { id: string; cx: number; cy: number })[] = []
  const perCat = new Map<number, number>()
  for (const s of skills) {
    const k = perCat.get(s.cat) ?? 0
    perCat.set(s.cat, k + 1)
    const [ux, uy] = centers[s.cat]
    const cx = ux * W
    const cy = uy * H
    const ang = k * 2.39996
    const r = 34 * Math.sqrt(k + 0.5)
    const sz = sizes.get(s.id) ?? { w: 110, h: 32 }
    nodes.push({ id: s.id, cx, cy, w: sz.w, h: sz.h, x: cx + Math.cos(ang) * r * 1.6 - sz.w / 2, y: cy + Math.sin(ang) * r - sz.h / 2 })
  }
  const m = 10
  for (let it = 0; it < 320; it++) {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]
        const ax = a.x + a.w / 2
        const ay = a.y + a.h / 2
        const bx = b.x + b.w / 2
        const by = b.y + b.h / 2
        const ox = (a.w + b.w) / 2 + m - Math.abs(ax - bx)
        const oy = (a.h + b.h) / 2 + m - Math.abs(ay - by)
        if (ox > 0 && oy > 0) {
          if (ox < oy * 1.6) {
            const s = ((ax < bx ? -1 : 1) * ox) / 2
            a.x += s
            b.x -= s
          } else {
            const s = ((ay < by ? -1 : 1) * oy) / 2
            a.y += s
            b.y -= s
          }
        }
      }
    }
    for (const n of nodes) {
      n.x += (n.cx - (n.x + n.w / 2)) * 0.014
      n.y += (n.cy - (n.y + n.h / 2)) * 0.014
      n.x = Math.max(6, Math.min(W - n.w - 6, n.x))
      n.y = Math.max(6, Math.min(H - n.h - 6, n.y))
    }
  }
  return new Map(nodes.map((n) => [n.id, { x: n.x, y: n.y, w: n.w, h: n.h }]))
}

function Node({
  s,
  box,
  state,
  onEnter,
  onLeave,
  onSelect,
  onEl,
}: {
  s: Skill
  box: Box | undefined
  state: 'idle' | 'on' | 'dim' | 'focus'
  onEnter: () => void
  onLeave: () => void
  onSelect: () => void
  onEl: (id: string, el: HTMLButtonElement | null) => void
}) {
  const anchor = useAnchor<HTMLButtonElement>(`skill-${s.id}`, 'skill', { aim: 'corner' })
  const measure = useCallback((el: HTMLButtonElement | null) => onEl(s.id, el), [onEl, s.id])
  const ref = useMergedRefs<HTMLButtonElement>(anchor, measure)
  const cat = catById.get(s.cat)!
  return (
    <button
      ref={ref}
      type="button"
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      onClick={onSelect}
      className={cx(
        'swarm-btn absolute left-0 top-0 inline-flex items-center gap-2 whitespace-nowrap rounded-full border bg-white px-3 py-1.5 text-[13px] tracking-[-0.01em] transition-[opacity,border-color,box-shadow] duration-500',
        state === 'dim' ? 'opacity-25' : 'opacity-100',
        state === 'focus' ? 'shadow-lift' : 'shadow-[0_1px_2px_rgba(21,21,21,0.04)]',
      )}
      style={{
        transform: box ? `translate(${box.x}px, ${box.y}px)` : undefined,
        visibility: box ? 'visible' : 'hidden',
        borderColor: state === 'on' || state === 'focus' ? hexA(cat.color, 0.55) : '#E8E7E2',
      }}
      aria-describedby="skill-detail"
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: cat.color }} />
      {s.name}
    </button>
  )
}

function Detail({ s }: { s: Skill }) {
  const cat = catById.get(s.cat)!
  return (
    <motion.div
      key={s.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ background: cat.color }} />
        <span className="eyebrow">
          {pad(cat.id)} · {cat.name}
        </span>
      </div>
      <h3 className="mt-3 text-[26px] font-medium tracking-[-0.03em]">{s.name}</h3>
      <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-soft">{s.desc}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {s.usedIn.length === 0 ? <span className="font-mono text-[10.5px] text-ink-2">Listed on my résumé</span> : null}
        {s.usedIn.map((u) => (
          <span key={u} className="rounded-full bg-canvas-2 px-2.5 py-1 font-mono text-[10.5px] text-ink">
            {u}
          </span>
        ))}
      </div>
    </motion.div>
  )
}

export function TechUniverse() {
  const root = useRef<HTMLElement>(null)
  const anchor = useAnchor<HTMLElement>('section:expertise', 'section')
  const sectionRef = useMergedRefs<HTMLElement>(root, anchor)
  useReveal(root)
  const engine = useSwarm()
  const onEl = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) nodeEls.current.set(id, el)
  }, [])
  const wide = useMediaQuery('(min-width: 1024px)')
  const [hover, setHover] = useState<string | null>(null)
  const [cat, setCat] = useState<number | null>(null)
  const [selected, setSelected] = useState('react')
  const boxRef = useRef<HTMLDivElement>(null)
  const nodeEls = useRef(new Map<string, HTMLButtonElement>())
  const [layout, setLayout] = useState<Map<string, Box> | null>(null)
  const [dims, setDims] = useState({ w: 0, h: 0 })

  useLayoutEffect(() => {
    if (!wide) return
    const box = boxRef.current
    if (!box) return
    const compute = () => {
      const W = box.clientWidth
      const H = box.clientHeight
      if (!W || !H) return
      const sizes = new Map<string, { w: number; h: number }>()
      nodeEls.current.forEach((el, id) => sizes.set(id, { w: el.offsetWidth, h: el.offsetHeight }))
      setLayout(computeConstellation(W, H, sizes))
      setDims({ w: W, h: H })
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(box)
    document.fonts?.ready.then(compute)
    return () => ro.disconnect()
  }, [wide])

  const active = useMemo(() => {
    if (hover) return related(hover)
    if (cat) return new Set(skills.filter((s) => s.cat === cat).map((s) => s.id))
    return null
  }, [hover, cat])

  const enterSkill = (id: string) => {
    setHover(id)
    setSelected(id)
    const rel = [...related(id)]
    engine.focus({ id: `skill:${id}`, anchorIds: [id, ...rel.filter((r) => r !== id)].map((r) => `skill-${r}`), label: skillById.get(id)!.name, mode: 'points', count: Math.min(10, rel.length + 1) })
  }
  const leaveSkill = (id: string) => {
    setHover((h) => (h === id ? null : h))
    engine.blur(`skill:${id}`)
  }
  const enterCat = (id: number) => {
    setCat(id)
    const ids = skills.filter((s) => s.cat === id).map((s) => `skill-${s.id}`)
    engine.focus({ id: `cat:${id}`, anchorIds: ids, label: catById.get(id)!.name, mode: 'points', count: Math.min(10, ids.length + 2) })
  }
  const leaveCat = (id: number) => {
    setCat((c) => (c === id ? null : c))
    engine.blur(`cat:${id}`)
  }

  const shown = skillById.get(hover ?? selected) ?? skills[0]

  return (
    <section id="expertise" ref={sectionRef} aria-labelledby="expertise-title" className="relative px-5 py-28 md:px-10 md:py-36 lg:px-14">
      <SectionHeader
        index="03"
        label="Expertise"
        color="#13B89A"
        aside={`${skills.length} technologies · ${EDGES.length} connections`}
        title={
          <span id="expertise-title">
            <Line>A technology</Line>
            <Line>
              <span className="serif-accent">universe.</span>
            </Line>
          </span>
        }
        intro="Every node comes from my résumé or the code of my projects — not a wish list. Hover a node to trace what it connects to."
      />

      {wide ? (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-3 flex flex-col justify-between">
            <ul data-reveal-stagger className="border-t border-line">
              {skillCategories.map((c) => {
                const n = skills.filter((s) => s.cat === c.id).length
                const on = cat === c.id
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onPointerEnter={() => enterCat(c.id)}
                      onPointerLeave={() => leaveCat(c.id)}
                      onFocus={() => enterCat(c.id)}
                      onBlur={() => leaveCat(c.id)}
                      className="group flex w-full items-center gap-3 border-b border-line py-3.5 text-left"
                    >
                      <span className="font-mono text-[11px] text-ink-2">{pad(c.id)}</span>
                      <span className={cx('text-[15px] tracking-[-0.01em] transition-colors', on ? 'text-ink' : 'text-ink-soft group-hover:text-ink')}>{c.name}</span>
                      <span className="ml-auto font-mono text-[11px] text-ink-2">{n}</span>
                      <span className={cx('transition-all duration-300', on ? 'opacity-100' : '-translate-x-1 opacity-0')}>
                        <PointerGlyph color={c.color} size={9} />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div id="skill-detail" className="mt-10 min-h-[220px] rounded-[10px] border border-line bg-white p-6" aria-live="polite">
              <AnimatePresence mode="wait">
                <Detail s={shown} />
              </AnimatePresence>
            </div>
          </div>

          <div className="col-span-9">
            <div ref={boxRef} data-reveal className="dot-grid relative h-[680px] overflow-hidden rounded-[12px] border border-line bg-white/60">
              <svg className="pointer-events-none absolute inset-0" width={dims.w} height={dims.h} aria-hidden="true">
                {layout &&
                  EDGES.map(([a, b]) => {
                    const p = layout.get(a)
                    const q = layout.get(b)
                    if (!p || !q) return null
                    const on = !!active && active.has(a) && active.has(b) && (!hover || a === hover || b === hover)
                    const color = catById.get(skillById.get(a)!.cat)!.color
                    return (
                      <line
                        key={`${a}-${b}`}
                        x1={p.x + p.w / 2}
                        y1={p.y + p.h / 2}
                        x2={q.x + q.w / 2}
                        y2={q.y + q.h / 2}
                        stroke={on ? color : '#151515'}
                        strokeOpacity={on ? 0.75 : active ? 0.04 : 0.1}
                        strokeWidth={on ? 1.4 : 1}
                        strokeDasharray={on ? '4 5' : undefined}
                        className={on ? 'flow-dash' : undefined}
                        style={{ transition: 'stroke-opacity .5s, stroke .5s' }}
                      />
                    )
                  })}
              </svg>
              {skills.map((s) => {
                const state = !active ? 'idle' : hover === s.id ? 'focus' : active.has(s.id) ? 'on' : 'dim'
                return (
                  <Node
                    key={s.id}
                    s={s}
                    box={layout?.get(s.id)}
                    state={state}
                    onEnter={() => enterSkill(s.id)}
                    onLeave={() => leaveSkill(s.id)}
                    onSelect={() => setSelected(s.id)}
                    onEl={onEl}
                  />
                )
              })}
              <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 font-mono text-[10.5px] text-ink-2">
                <span className="inline-block h-px w-6 bg-ink/30" /> Lines connect tools used together in my projects
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {skillCategories.map((c) => (
            <div key={c.id} data-reveal>
              <div className="flex items-center gap-3 border-t border-line pt-4">
                <span className="font-mono text-[11px] text-ink-2">{pad(c.id)}</span>
                <span className="text-[16px] font-medium tracking-[-0.01em]">{c.name}</span>
                <span className="ml-auto h-2 w-2 rounded-full" style={{ background: c.color }} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {skills
                  .filter((s) => s.cat === c.id)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelected(s.id)}
                      className={cx('rounded-full border px-3 py-1.5 text-[13px] transition-colors', selected === s.id ? 'border-ink bg-ink text-white' : 'border-line bg-white')}
                    >
                      {s.name}
                    </button>
                  ))}
              </div>
              {skillById.get(selected)?.cat === c.id ? (
                <div className="mt-4 rounded-[10px] border border-line bg-white p-5">
                  <Detail s={skillById.get(selected)!} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

import { useMemo, type Ref, type RefCallback } from 'react'

/** Stable merged ref — avoids re-registering swarm anchors on every render. */
export function useMergedRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => mergeRefs<T>(...refs), refs)
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}

/** Combine several refs (objects or callbacks, including React 19 cleanup callbacks). */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (el: T | null) => {
    const cleanups: (() => void)[] = []
    for (const r of refs) {
      if (!r) continue
      if (typeof r === 'function') {
        const c = r(el)
        if (typeof c === 'function') cleanups.push(c)
      } else (r as { current: T | null }).current = el
    }
    if (!cleanups.length) return
    return () => {
      for (const c of cleanups) c()
      for (const r of refs) if (r && typeof r !== 'function') (r as { current: T | null }).current = null
    }
  }
}

export function hexA(hex: string, a: number) {
  const h = hex.replace('#', '')
  const n = parseInt(h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

export const pad = (n: number, w = 2) => String(n).padStart(w, '0')

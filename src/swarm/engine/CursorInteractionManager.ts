import type { PointerState } from './types'

const INTERACTIVE = 'a,button,input,textarea,select,label,summary,[role="button"],[role="slider"],[data-no-summon],canvas,video'

/**
 * Tracks the visitor's real pointer (never replaced, never blocked) and turns clicks on
 * empty canvas space into a gentle "summon": nearby agents come over to see what happened.
 */
export class CursorInteractionManager {
  readonly pointer: PointerState = { x: -9999, y: -9999, active: false, lastMove: -10, coarse: false }
  private hud: HTMLElement | null = null
  private attached = false

  constructor(
    private now: () => number,
    private onSummon: (x: number, y: number) => void,
  ) {}

  attach() {
    if (this.attached) return
    this.attached = true
    window.addEventListener('pointermove', this.move, { passive: true })
    window.addEventListener('pointerdown', this.down, { passive: true })
    document.documentElement.addEventListener('pointerleave', this.leave)
    window.addEventListener('blur', this.leave)
  }

  detach() {
    if (!this.attached) return
    this.attached = false
    window.removeEventListener('pointermove', this.move)
    window.removeEventListener('pointerdown', this.down)
    document.documentElement.removeEventListener('pointerleave', this.leave)
    window.removeEventListener('blur', this.leave)
  }

  setHud(el: HTMLElement | null) {
    this.hud = el
  }

  private move = (ev: PointerEvent) => {
    const p = this.pointer
    p.x = ev.clientX
    p.y = ev.clientY
    p.active = true
    p.coarse = ev.pointerType !== 'mouse'
    p.lastMove = this.now()
    if (this.hud) {
      this.hud.textContent = `x ${String(Math.round(p.x)).padStart(4, '0')} · y ${String(Math.round(p.y)).padStart(4, '0')}`
    }
  }

  private down = (ev: PointerEvent) => {
    if (ev.button !== 0) return
    const t = ev.target as Element | null
    if (t && typeof t.closest === 'function' && t.closest(INTERACTIVE)) return
    this.onSummon(ev.clientX, ev.clientY)
  }

  private leave = () => {
    this.pointer.active = false
  }
}

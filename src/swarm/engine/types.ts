import type { CursorAgent } from './CursorAgent'
import type { RNG, Rect } from './math'
import type { Anchor, AnchorRegistry } from './AnchorRegistry'

export type Space = 'screen' | 'page'

export interface MoveOpts {
  speed?: number
  accel?: number
  curve?: number
  precision?: number
  overshoot?: number
}

export interface Point {
  x: number
  y: number
  space: Space
}

/** Choreography steps an agent can execute in sequence (overrides its behaviour while running). */
export type Step =
  | { k: 'move'; x: number; y: number; space: Space; o?: MoveOpts }
  | { k: 'moveTo'; to: () => Point | null; o?: MoveOpts }
  | { k: 'wait'; d: number }
  | { k: 'press'; fn?: (a: CursorAgent) => void }
  | { k: 'release'; fn?: (a: CursorAgent) => void }
  | { k: 'click'; fn?: (a: CursorAgent) => void; size?: number }
  | { k: 'call'; fn: (a: CursorAgent) => void }
  | { k: 'label'; text: string | null; d?: number }

export interface PointerState {
  x: number
  y: number
  active: boolean
  lastMove: number
  coarse: boolean
}

/** The slice of the engine that behaviours are allowed to touch. */
export interface EngineCtx {
  time: number
  vw: number
  vh: number
  scrollY: number
  rng: RNG
  isTouch: boolean
  pointer: PointerState
  anchors: AnchorRegistry
  click(a: CursorAgent, fn?: (a: CursorAgent) => void, size?: number): void
  hitAnchor(anchor: Anchor, a: CursorAgent): void
  deactivate(a: CursorAgent): void
  viewportRect(margin?: number): Rect
}

export interface Behavior {
  readonly name: string
  /** Apply soft separation from neighbours. */
  readonly separate: boolean
  /** Make way for the visitor's real pointer. */
  readonly avoid: boolean
  enter?(a: CursorAgent, e: EngineCtx): void
  update(a: CursorAgent, e: EngineCtx, dt: number): void
}

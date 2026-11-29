import { luminance } from './math'

export interface Role {
  key: string
  name: string
  short: string
  color: string
  /** Text colour for the label pill, chosen for legibility against `color`. */
  ink: string
}

const role = (key: string, name: string, short: string, color: string): Role => ({
  key,
  name,
  short,
  color,
  ink: luminance(color) > 0.28 ? '#151515' : '#FFFFFF',
})

/** Ten roles, ten colours — each agent's colour is its identity. */
export const ROLES: Role[] = [
  role('ui', 'UI Designer', 'UI', '#8758FF'),
  role('frontend', 'Frontend Agent', 'FE', '#3478F6'),
  role('ai', 'AI Engineer', 'AI', '#13B89A'),
  role('motion', 'Motion Agent', 'MO', '#FF5A70'),
  role('research', 'Research Agent', 'RE', '#28BCE8'),
  role('architect', 'Code Architect', 'CA', '#FF963B'),
  role('director', 'Creative Director', 'CD', '#E84CB8'),
  role('quality', 'Quality Agent', 'QA', '#A5C940'),
  role('backend', 'Backend Agent', 'BE', '#6741D9'),
  role('product', 'Product Strategist', 'PS', '#F26B38'),
]

export const ROLE = {
  UI: 0,
  FRONTEND: 1,
  AI: 2,
  MOTION: 3,
  RESEARCH: 4,
  ARCHITECT: 5,
  DIRECTOR: 6,
  QUALITY: 7,
  BACKEND: 8,
  PRODUCT: 9,
} as const

export const INK = '#151515'

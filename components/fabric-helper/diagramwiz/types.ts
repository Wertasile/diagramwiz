import type { Canvas, FabricObject } from 'fabric'
import type { LabelPadding } from '../flowchart-node'
import type { ShapeOptions } from '../object-utils'

// N means node, C means container, K means connector, L means label, M means message, S means sequence
export type ComponentKind = 'N' | 'C' | 'K' | 'L' | 'M' | 'S'

export type FamilyId =
  | 'shared'
  | 'flow'
  | 'cls'
  | 'seq'
  | 'erd'
  | 'st'
  | 'cmpnt_dply'
  | 'mm'
  | 'arch'
  | 'blk'
  | 'c4'
  | 'cyn'
  | 'evm'
  | 'gantt'
  | 'git'
  | 'ish'
  | 'kan'
  | 'pkt'
  | 'pie'
  | 'quad'
  | 'radar'
  | 'rr'
  | 'req'
  | 'snk'
  | 'tl'
  | 'tree'
  | 'tmap'
  | 'uc'
  | 'ujm'
  | 'venn'
  | 'wm'
  | 'xy'
  | 'zen'
  | 'connectors'

export type CreateOptions = ShapeOptions & {
  left?: number
  top?: number
  width?: number
  height?: number
  fontSize?: number
  label?: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  /** Per-shape text gutter at scale 1; layout scales it with the glyph. */
  labelPadding?: LabelPadding
  /** `inside` (default) or caption `below` the glyph. */
  labelPlacement?: 'inside' | 'below'
  /** When false, create without a label; double-click adds one. */
  showPlaceholder?: boolean
  /** When false, this shape never supports captions / text edit. */
  allowText?: boolean
  props?: Record<string, unknown>
}

export type ComponentVariantDef = {
  id: string
  label: string
}

export type ComponentDef = {
  id: string
  family: FamilyId[]
  kind: ComponentKind
  label: string
  /**
   * Optional short-key into shared primitives (e.g. `rect`, `diamond`).
   * Prefer id-keyed entries in the family's `icons.tsx` / `*-icons.tsx`;
   * the resolver looks up `id` first, then this key.
   */
  icon?: string
  /**
   * Sidebar preview source. Default `fabric` (live PNG thumbnail).
   * Use `icon` for frame-built nodes whose Fabric thumbnails render poorly
   * (renders the family's ReactNode mock — SVG or HTML).
   */
  preview?: 'fabric' | 'icon'
  /** One-line explanation for hover preview. */
  description?: string
  /** When false, registered for templates but hidden from Insert grid. Default true. */
  palette?: boolean
  /** For K: edge style id used when starting a connector. */
  edgeStyle?: string
  /** Optional shape variants (e.g. ERD table column sets). Palette shows default only. */
  variants?: ComponentVariantDef[]
  /** Variant id used when creating from the palette. */
  defaultVariant?: string
  create: (canvas: Canvas, options?: CreateOptions, label?: string) => FabricObject | unknown
}

export const FAMILY_LABELS: Record<FamilyId, string> = {
  shared: 'Shared',
  flow: 'Flowchart',
  cls: 'Class',
  seq: 'Sequence',
  erd: 'Entity Relationship',
  st: 'State / Activity',
  cmpnt_dply: 'Component / Deployment',
  mm: 'Mind Map',
  arch: 'Architecture',
  blk: 'Block',
  c4: 'C4',
  cyn: 'Cynefin',
  evm: 'Event Modeling',
  gantt: 'Gantt',
  git: 'Git',
  ish: 'Ishikawa',
  kan: 'Kanban',
  pkt: 'Packet',
  pie: 'Pie',
  quad: 'Quadrant',
  radar: 'Radar',
  rr: 'Railroad',
  req: 'Requirement',
  snk: 'Sankey',
  tl: 'Timeline',
  tree: 'Tree View',
  tmap: 'Treemap',
  uc: 'Use Case',
  ujm: 'User Journey',
  venn: 'Venn',
  wm: 'Wardley Maps',
  xy: 'XY',
  zen: 'ZenUML',
  connectors: 'Connectors',
}

/**
 * Families shown in Insert (software/UML + planning + charts).
 * Hidden (still in registry for loaders): blk, cyn, git, ish, pkt, rr, req, tree, wm, zen.
 */
export const FAMILY_ORDER_ACTIVE: FamilyId[] = [
  'shared',
  'flow',
  'cls',
  'seq',
  'erd',
  'st',
  'cmpnt_dply',
  'uc',
  'c4',
  'arch',
  'mm',
  'evm',
  'ujm',
  'kan',
  'gantt',
  'tl',
  'pie',
  'quad',
  'radar',
  'xy',
  'venn',
  'snk',
  'tmap',
  'connectors',
]

/** @deprecated use FAMILY_ORDER_ACTIVE */
export const FAMILY_ORDER = FAMILY_ORDER_ACTIVE

export const FAMILY_ORDER_HIDDEN: FamilyId[] = [
  'blk',
  'cyn',
  'git',
  'ish',
  'pkt',
  'rr',
  'req',
  'tree',
  'wm',
  'zen',
]

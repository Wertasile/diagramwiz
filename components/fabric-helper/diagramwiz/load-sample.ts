import type { Canvas, FabricObject } from 'fabric'
import samplesJson from '@/DiagramWiz_Samples.json'
import { clearCanvasContent } from '../canvas-io'
import { createElbowConnector, setPendingEdgeStyle } from '../connectors/elbow-connector'
import { getObjectPorts, type PortType } from '../connectors/ports'
import { addObjectToCanvas, ensureObjectId } from '../object-utils'
import { FAMILY_ORDER_ACTIVE, type FamilyId } from './types'
import { getEdgeStyle } from './edge-styles'
import { addByComponentId, getComponent } from './registry'

type SampleNode = {
  id: string
  component: string
  x: number
  y: number
  w?: number
  h?: number
  label?: string
  props?: Record<string, unknown>
}

type SampleEdge = {
  id: string
  component: string
  from: string
  to: string
  fromPort?: string
  toPort?: string
  label?: string
  props?: Record<string, unknown>
}

export type DiagramSample = {
  sampleId: string
  family: string
  title: string
  description?: string
  nodes?: SampleNode[]
  edges?: SampleEdge[]
  kind?: string
  chartTitle?: string
  donut?: boolean
  [key: string]: unknown
}

/** Sample JSON family string → DiagramWiz FamilyId. */
export const SAMPLE_FAMILY_TO_ID: Record<string, FamilyId> = {
  flowchart: 'flow',
  class: 'cls',
  sequence: 'seq',
  erd: 'erd',
  state: 'st',
  mindmap: 'mm',
  architecture: 'arch',
  c4: 'c4',
  eventmodeling: 'evm',
  kanban: 'kan',
  usecase: 'uc',
  userjourney: 'ujm',
  timeline: 'tl',
  gantt: 'gantt',
  pie: 'pie',
  quadrant: 'quad',
  radar: 'radar',
  xy: 'xy',
  venn: 'venn',
  sankey: 'snk',
  treemap: 'tmap',
}

/** Prefer these in the Templates UI (then remaining active-family samples). */
export const PRIORITY_SAMPLE_IDS = [
  'flow.order_approval',
  'flow.support_swimlane',
  'cls.shop_domain',
  'seq.login',
  'erd.ecommerce',
  'erd.chen_university',
  'st.order_lifecycle',
  'c4.banking_context',
  'arch.web_platform',
  'uc.online_shop',
  'evm.add_to_cart',
  'ujm.online_purchase',
  'kan.sprint_board',
  'gantt.website',
  'tl.company',
  'mm.product_launch',
  'pie.market_share',
  'quad.priority',
  'radar.skills',
  'xy.revenue',
  'venn.skills',
  'snk.energy',
  'tmap.budget',
] as const

const ALL_SAMPLES = (samplesJson as { samples: DiagramSample[] }).samples

export function listActiveSamples(): DiagramSample[] {
  const active = new Set(FAMILY_ORDER_ACTIVE)
  const filtered = ALL_SAMPLES.filter((s) => {
    const fid = SAMPLE_FAMILY_TO_ID[s.family]
    return fid && active.has(fid)
  })
  const priorityIndex = new Map<string, number>(
    PRIORITY_SAMPLE_IDS.map((id, i) => [id, i]),
  )
  return filtered.sort((a, b) => {
    const ai = priorityIndex.get(a.sampleId) ?? 1000
    const bi = priorityIndex.get(b.sampleId) ?? 1000
    if (ai !== bi) return ai - bi
    return a.title.localeCompare(b.title)
  })
}

export function getSample(sampleId: string): DiagramSample | null {
  return ALL_SAMPLES.find((s) => s.sampleId === sampleId) ?? null
}

function mapPort(raw?: string): PortType {
  const key = (raw ?? '').toLowerCase()
  if (key === 't' || key === 'top') return 'top'
  if (key === 'b' || key === 'bottom') return 'bottom'
  if (key === 'l' || key === 'left') return 'left'
  return 'right'
}

function placeNode(canvas: Canvas, node: SampleNode): FabricObject | null {
  const def = getComponent(node.component)
  if (!def || def.kind === 'K') return null
  const props = { ...(node.props ?? {}) }
  // Class samples use attrs/ops; ER uses rows — pass through CreateOptions.props.
  const created = addByComponentId(
    canvas,
    node.component,
    {
      left: node.x,
      top: node.y,
      width: node.w,
      height: node.h,
      label: node.label,
      props,
    },
    node.label,
  )
  if (!created || typeof created !== 'object') return null
  const obj = created as FabricObject
  ensureObjectId(obj)
  ;(obj as FabricObject & { sampleNodeId?: string }).sampleNodeId = node.id
  return obj
}

function connectNodes(
  canvas: Canvas,
  edge: SampleEdge,
  bySampleId: Map<string, FabricObject>,
) {
  const from = bySampleId.get(edge.from)
  const to = bySampleId.get(edge.to)
  if (!from || !to) return

  const style = getEdgeStyle(edge.component) ?? getEdgeStyle(getComponent(edge.component)?.edgeStyle ?? '')
  if (style) {
    setPendingEdgeStyle({
      startHead: style.startHead,
      endHead: style.endHead,
      dash: style.dash,
    })
  }

  const fromPorts = getObjectPorts(from)
  const toPorts = getObjectPorts(to)
  const fromType = mapPort(edge.fromPort)
  const toType = mapPort(edge.toPort ?? (edge.fromPort ? undefined : 'l'))
  const start = fromPorts?.[fromType] ?? {
    x: (from.left ?? 0) + (from.width ?? 40),
    y: (from.top ?? 0) + (from.height ?? 40) / 2,
  }
  const end = toPorts?.[toType] ?? {
    x: to.left ?? 0,
    y: (to.top ?? 0) + (to.height ?? 40) / 2,
  }

  const connector = createElbowConnector(canvas, start, end, {
    0: { objectId: ensureObjectId(from), type: fromType },
    1: { objectId: ensureObjectId(to), type: toType },
  })
  addObjectToCanvas(canvas, connector, { centerInViewport: false })
}

/** Data-driven charts / gantt → place the matching static compound. */
function loadDataDriven(canvas: Canvas, sample: DiagramSample) {
  const kind = sample.kind ?? sample.family
  const left = 40
  const top = 40
  if (kind === 'gantt') {
    addByComponentId(canvas, 'gantt.chart', {
      left,
      top,
      width: (sample.canvas as { w?: number } | undefined)?.w ?? 720,
      height: (sample.canvas as { h?: number } | undefined)?.h ?? 280,
      label: sample.title,
    })
    return
  }
  if (kind === 'pie') {
    addByComponentId(canvas, sample.donut ? 'pie.donut' : 'pie.chart', {
      left,
      top,
      width: 220,
      height: 220,
      label: sample.chartTitle ?? sample.title,
    })
    return
  }
  if (kind === 'quadrant') {
    addByComponentId(canvas, 'quad.plot', { left, top, width: 320, height: 280, label: sample.title })
    return
  }
  if (kind === 'radar') {
    addByComponentId(canvas, 'radar.chart', { left, top, width: 260, height: 260, label: sample.title })
    return
  }
  if (kind === 'xy') {
    addByComponentId(canvas, 'xy.chart', { left, top, width: 360, height: 260, label: sample.title })
    return
  }
  if (kind === 'venn') {
    addByComponentId(canvas, 'venn.set', { left, top, width: 160, height: 160, label: 'A' })
    addByComponentId(canvas, 'venn.set_b', { left: left + 80, top: top + 20, width: 160, height: 160, label: 'B' })
    return
  }
  if (kind === 'sankey') {
    addByComponentId(canvas, 'snk.node', { left, top, width: 80, height: 40, label: 'Source' })
    return
  }
  if (kind === 'treemap') {
    addByComponentId(canvas, 'tmap.chart', { left, top, width: 360, height: 260, label: sample.title })
  }
}

export type LoadSampleOptions = {
  /** When false, skip the replace confirm (caller already confirmed). Default true. */
  confirmReplace?: boolean
}

/**
 * Clear canvas and instantiate a DiagramWiz sample (containers → nodes → edges).
 * Returns false if the user cancelled replace, or sample missing.
 */
export function loadSample(
  canvas: Canvas,
  sampleId: string,
  options: LoadSampleOptions = {},
): boolean {
  const sample = getSample(sampleId)
  if (!sample) {
    console.warn(`[diagramwiz] unknown sample: ${sampleId}`)
    return false
  }

  const hasContent = canvas.getObjects().some((o) => !(o as { excludeFromExport?: boolean }).excludeFromExport)
  if (hasContent && options.confirmReplace !== false) {
    const ok =
      typeof window === 'undefined' ||
      window.confirm(`Replace the current canvas with “${sample.title}”?`)
    if (!ok) return false
  }

  clearCanvasContent(canvas)

  const nodes = sample.nodes ?? []
  if (nodes.length === 0 && sample.kind) {
    loadDataDriven(canvas, sample)
    canvas.requestRenderAll()
    return true
  }

  const bySampleId = new Map<string, FabricObject>()
  // Containers first (kind C), then other nodes — samples already list containers early;
  // still sort so C comes before N.
  const ordered = [...nodes].sort((a, b) => {
    const ka = getComponent(a.component)?.kind === 'C' ? 0 : 1
    const kb = getComponent(b.component)?.kind === 'C' ? 0 : 1
    return ka - kb
  })

  for (const node of ordered) {
    try {
      const obj = placeNode(canvas, node)
      if (obj) bySampleId.set(node.id, obj)
    } catch (err) {
      console.warn(`[diagramwiz] failed node ${node.id} (${node.component})`, err)
    }
  }

  for (const edge of sample.edges ?? []) {
    try {
      connectNodes(canvas, edge, bySampleId)
    } catch (err) {
      console.warn(`[diagramwiz] failed edge ${edge.id}`, err)
    }
  }

  canvas.requestRenderAll()
  return true
}

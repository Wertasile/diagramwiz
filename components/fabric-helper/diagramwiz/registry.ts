import type { Canvas } from 'fabric'
import { resolveComponentId } from './ids'
import type { ComponentDef, CreateOptions, FamilyId } from './types'
import { FAMILY_LABELS, FAMILY_ORDER_ACTIVE } from './types'
import { SHARED_COMPONENTS } from './families/shared'
import { FLOW_COMPONENTS } from './families/flow'
import { CLS_COMPONENTS } from './families/uml/structural/class/cls'
import { CMPNT_DEPLOYMENT_COMPONENTS } from './families/uml/structural/component-deployment/component'
import { ERD_COMPONENTS } from './families/erd/erd'
import { ST_COMPONENTS } from './families/uml/behavioral/act-state/st'
import { UC_COMPONENTS } from './families/uml/behavioral/use-case/uc'
import { C4_COMPONENTS } from './families/c4/c4'
import { SEQ_COMPONENTS } from './families/uml/behavioral/sequence/seq'
import { REST_ALL } from './families/rest'
import { CONNECTOR_PRESET_IDS, getEdgeStyle } from './edge-styles'

const ALL: ComponentDef[] = [
  ...SHARED_COMPONENTS,
  ...FLOW_COMPONENTS,
  ...CLS_COMPONENTS,
  ...CMPNT_DEPLOYMENT_COMPONENTS,
  ...ERD_COMPONENTS,
  ...ST_COMPONENTS,
  ...UC_COMPONENTS,
  ...C4_COMPONENTS,
  ...SEQ_COMPONENTS,
  ...REST_ALL,
]

/** Deduplicate by id (later wins). */
export const DIAGRAMWIZ_COMPONENTS: Record<string, ComponentDef> = (() => {
  const map: Record<string, ComponentDef> = {}
  for (const def of ALL) map[def.id] = def
  // Connector presets as explicit family entries for sidebar section
  for (const id of CONNECTOR_PRESET_IDS) {
    const style = getEdgeStyle(id)
    const existing = map[id]
    if (existing) {
      map[id] = { ...existing, family: existing.family }
    } else if (style) {
      map[id] = {
        id,
        family: ['connectors'],
        kind: 'K',
        label: id.split('.')[1]?.replace(/_/g, ' ') ?? id,
        icon: 'connector',
        edgeStyle: id,
        create: () => null,
      }
    }
  }
  return map
})()

export function getComponent(id: string): ComponentDef | null {
  const resolved = resolveComponentId(id)
  return DIAGRAMWIZ_COMPONENTS[resolved] ?? DIAGRAMWIZ_COMPONENTS[id] ?? null
}

/** Variants declared on a component (by id or shapeKind). Empty when none. */
export function getShapeVariants(shapeKindOrId: string | null | undefined) {
  if (!shapeKindOrId) return [] as NonNullable<ComponentDef['variants']>
  const def = getComponent(shapeKindOrId)
  return def?.variants ?? []
}

export function getShapeDefaultVariant(shapeKindOrId: string | null | undefined) {
  if (!shapeKindOrId) return undefined
  return getComponent(shapeKindOrId)?.defaultVariant
}

export function isDiagramwizId(id: string): boolean {
  return getComponent(id) !== null
}

export function addByComponentId(
  canvas: Canvas,
  id: string,
  options: CreateOptions = {},
  label?: string,
) {
  const def = getComponent(id)
  if (!def) throw new Error(`Unknown DiagramWiz component: ${id}`)
  if (def.kind === 'K') {
    // Caller should start a styled connector instead.
    return null
  }
  return def.create(canvas, options, label)
}

export function componentsForFamily(family: FamilyId): ComponentDef[] {
  return Object.values(DIAGRAMWIZ_COMPONENTS).filter(
    (c) => c.family.includes(family) && c.kind !== 'K' && c.palette !== false,
  )
}

export function connectorComponents(): ComponentDef[] {
  return CONNECTOR_PRESET_IDS.map((id) => DIAGRAMWIZ_COMPONENTS[id]).filter(Boolean)
}

export function paletteSections(): { id: FamilyId; title: string; items: ComponentDef[] }[] {
  const sections = FAMILY_ORDER_ACTIVE.map((id) => ({
    id,
    title: FAMILY_LABELS[id],
    items:
      id === 'connectors'
        ? connectorComponents()
        : componentsForFamily(id),
  })).filter((s) => s.items.length > 0)
  return sections
}

/** shapeKind → component id for placement quick-add. */
export const SHAPEKIND_TO_COMPONENT_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const def of Object.values(DIAGRAMWIZ_COMPONENTS)) {
    if (def.kind === 'K') continue
    if (!map[def.id]) map[def.id] = def.id
  }
  return map
})()

export { FAMILY_LABELS, FAMILY_ORDER_ACTIVE, resolveComponentId }
export type { ComponentDef, CreateOptions, FamilyId }

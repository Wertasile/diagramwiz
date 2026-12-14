'use client'

import type { ReactNode } from 'react'
import { C4_ICONS } from '../families/c4/icons'
import { ERD_ICONS } from '../families/erd/icons'
import { FLOW_ICONS } from '../families/flow-icons'
import { REST_ICONS } from '../families/rest-icons'
import { SHARED_ICONS } from '../families/shared-icons'
import { ST_ICONS } from '../families/uml/behavioral/act-state/icons'
import { SEQ_ICONS } from '../families/uml/behavioral/sequence/icons'
import { UC_ICONS } from '../families/uml/behavioral/use-case/icons'
import { CLS_ICONS } from '../families/uml/structural/class/icons'
import { CMPNT_DPLY_ICONS } from '../families/uml/structural/component-deployment/icons'
import { DEFAULT_ICON, PRIMITIVE_ICONS, ShapeIcon, soft, strokeProps } from './primitives'

export type DiagramIconDef = {
  id?: string
  icon?: string
  geometry?: string
} | null | undefined

/** All id-keyed family icons + short-key primitives (primitives last so ids win). */
export const DIAGRAM_ICONS: Record<string, ReactNode> = {
  ...PRIMITIVE_ICONS,
  ...SHARED_ICONS,
  ...FLOW_ICONS,
  ...CLS_ICONS,
  ...ERD_ICONS,
  ...C4_ICONS,
  ...SEQ_ICONS,
  ...ST_ICONS,
  ...UC_ICONS,
  ...CMPNT_DPLY_ICONS,
  ...REST_ICONS,
}

/** @deprecated Prefer DIAGRAM_ICONS; kept for Shapes.jsx basic tool icons. */
export const GEOMETRY_ICONS = PRIMITIVE_ICONS

/**
 * Resolve sidebar / hover icon for a DiagramWiz component.
 * 1. component id → family map
 * 2. def.icon / def.geometry → primitives (legacy short keys)
 * 3. DEFAULT_ICON
 */
export function resolveDiagramIcon(def: DiagramIconDef): ReactNode {
  if (!def) return DEFAULT_ICON
  if (def.id && DIAGRAM_ICONS[def.id]) return DIAGRAM_ICONS[def.id]
  if (def.icon && DIAGRAM_ICONS[def.icon]) return DIAGRAM_ICONS[def.icon]
  if (def.geometry && DIAGRAM_ICONS[def.geometry]) return DIAGRAM_ICONS[def.geometry]
  return DEFAULT_ICON
}

export { DEFAULT_ICON, PRIMITIVE_ICONS, ShapeIcon, soft, strokeProps }

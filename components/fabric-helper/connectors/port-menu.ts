import type { FabricObject } from 'fabric'
import { placeableIdForObject } from './placement'
import { componentsForFamily, getComponent } from '../diagramwiz/registry'
import { resolveComponentId } from '../diagramwiz/ids'
import type { ComponentDef, FamilyId } from '../diagramwiz/types'
import { FAMILY_LABELS } from '../diagramwiz/types'

export type PortMenuItem = { id: string; label: string }

export type PortMenuSection = {
  id: string
  title: string
  items: PortMenuItem[]
}

const UML_FAMILIES = new Set<FamilyId>(['cls', 'seq', 'st', 'uc', 'zen'])

const GENERIC_ITEMS: PortMenuItem[] = [
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'circle', label: 'Circle' },
  { id: 'triangle', label: 'Triangle' },
  ...componentsForFamily('shared')
    .filter((c) => c.kind === 'N' || c.kind === 'C')
    .slice(0, 8)
    .map((c) => ({ id: c.id, label: c.label })),
]

const FLOW_ITEMS: PortMenuItem[] = componentsForFamily('flow')
  .filter((c) => c.kind === 'N' || c.kind === 'C')
  .map((c) => ({ id: c.id, label: c.label }))

const nodeLike = (c: ComponentDef) => c.kind === 'N' || c.kind === 'C' || c.kind === 'L'

/** Primary host diagram family from its placeable / shapeKind id. */
export function familyForHost(host: FabricObject): FamilyId | null {
  const placeable = placeableIdForObject(host)
  if (!placeable) return null
  const def = getComponent(resolveComponentId(placeable))
  if (!def?.family?.length) return null
  // Prefer a non-shared / non-connector family when multiple are listed.
  const preferred =
    def.family.find((f) => f !== 'shared' && f !== 'connectors') ?? def.family[0]
  return preferred ?? null
}

/**
 * Sections for the port right-click menu:
 * - Always: Generic primitives (+ shared)
 * - Flowchart hosts: Flowchart nodes
 * - UML / other family hosts: that family's nodes (Generic still present)
 */
export function buildPortMenuSections(host: FabricObject): PortMenuSection[] {
  const family = familyForHost(host)
  const sections: PortMenuSection[] = [
    { id: 'generic', title: 'Generic', items: GENERIC_ITEMS },
  ]

  if (!family || family === 'flow') {
    sections.push({ id: 'flow', title: 'Flowchart', items: FLOW_ITEMS })
  }

  if (family && family !== 'flow' && family !== 'shared' && family !== 'connectors') {
    const related = componentsForFamily(family)
      .filter(nodeLike)
      .map((c) => ({ id: c.id, label: c.label }))
    if (related.length) {
      const title =
        UML_FAMILIES.has(family)
          ? `UML · ${FAMILY_LABELS[family] ?? family}`
          : FAMILY_LABELS[family] ?? family
      sections.push({
        id: family,
        title,
        items: related,
      })
    }
  }

  return sections
}

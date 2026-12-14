import type { HeadKind } from '@/components/fabric-helper/connectors/elbow-connector'
import {
  DIAGRAMWIZ_COMPONENTS,
  componentsForFamily,
  type ComponentDef,
  type FamilyId,
} from '@/components/fabric-helper/diagramwiz/registry'
import { getEdgeStyle } from '@/components/fabric-helper/diagramwiz/edge-styles'

export type DiagramLanguage = 'uml' | 'c4' | 'erd'
export type DiagramPanelMode = 'palette' | 'templates'

export const DIAGRAM_LANGUAGES: { id: DiagramLanguage; label: string }[] = [
  { id: 'uml', label: 'UML' },
  { id: 'c4', label: 'C4' },
  { id: 'erd', label: 'ERD' },
]

/** Families shown for each modelling language (shared always available). */
export const LANGUAGE_FAMILIES: Record<DiagramLanguage, FamilyId[]> = {
  uml: ['shared', 'flow', 'cls', 'seq', 'st', 'uc', 'cmpnt_dply'],
  c4: ['shared', 'flow', 'c4'],
  erd: ['shared', 'flow', 'erd'],
}

export const UML_SPECIFIC_TABS: { id: FamilyId; label: string }[] = [
  { id: 'cls', label: 'Class' },
  { id: 'seq', label: 'Sequence' },
  { id: 'st', label: 'State / Activity' },
  { id: 'uc', label: 'Use Case' },
  { id: 'cmpnt_dply', label: 'Component / Deployment' },
]

/** Flowchart / curated shapes for the bottom toolbar strip. */
export const TOOLBAR_SHAPES: { id: string; label: string }[] = [
  { id: 'flow.process', label: 'Process' },
  { id: 'flow.decision', label: 'Decision' },
  { id: 'flow.terminator', label: 'Terminator' },
  { id: 'flow.io', label: 'Input / Output' },
  { id: 'shared.cylinder', label: 'Cylinder' },
  { id: 'shared.actor', label: 'Actor' },
  { id: 'shared.note', label: 'Note' },
  { id: 'shared.pill', label: 'Pill' },
  { id: 'shared.cloud', label: 'Cloud' },
]

/** Basic geometric shapes for a separate toolbar dropup. */
export const TOOLBAR_BASIC_SHAPES: { id: string; label: string }[] = [
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'circle', label: 'Circle' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'textbox', label: 'Text box' },
]

export const DEFAULT_BASIC_SHAPE_ID = TOOLBAR_BASIC_SHAPES[0].id

/** Structure containers — language-agnostic bottom strip. */
export const TOOLBAR_CONTAINERS: { id: string; label: string }[] = [
  { id: 'shared.swimlane_v', label: 'Vertical Swimlane' },
  { id: 'shared.swimlane_h', label: 'Horizontal Swimlane' },
  { id: 'shared.swimlane_grid', label: 'Grid Swimlane' },
  { id: 'shared.container_rect', label: 'Container' },
  { id: 'shared.fragment', label: 'Fragment' },
  { id: 'shared.fragment_split', label: 'Fragment split' },
]

export const DEFAULT_SHAPE_ID = TOOLBAR_SHAPES[0].id
export const DEFAULT_CONTAINER_ID = TOOLBAR_CONTAINERS[0].id

export const ARROW_HEADS: { id: HeadKind; glyph: string; label: string }[] = [
  { id: 'none', glyph: '—', label: 'No head' },
  { id: 'open', glyph: '←', label: 'Open arrow' },
  { id: 'filled', glyph: '◀', label: 'Filled arrow' },
  { id: 'hollow_triangle', glyph: '◁', label: 'Hollow triangle' },
  { id: 'hollow_diamond', glyph: '◇', label: 'Hollow diamond' },
  { id: 'filled_diamond', glyph: '◆', label: 'Filled diamond' },
  { id: 'circle', glyph: '○', label: 'Circle' },
  { id: 'dot', glyph: '●', label: 'Dot' },
  { id: 'crow_one', glyph: '|', label: "Crow's foot one" },
  { id: 'crow_many', glyph: '<', label: "Crow's foot many" },
  { id: 'cf_one', glyph: '||', label: 'Exactly one' },
  { id: 'cf_zero_one', glyph: 'o|', label: 'Zero or one' },
  { id: 'cf_one_many', glyph: '|<', label: 'One or many' },
  { id: 'cf_zero_many', glyph: 'o<', label: 'Zero or many' },
]

export const DEFAULT_END_HEAD: HeadKind = 'filled'

export function languageLabel(lang: DiagramLanguage): string {
  return DIAGRAM_LANGUAGES.find((l) => l.id === lang)?.label ?? lang.toUpperCase()
}

const CONTAINER_IDS = new Set([
  'shared.swimlane_v',
  'shared.swimlane_h',
  'shared.swimlane_grid',
  'shared.container_rect',
  'shared.fragment',
  'shared.fragment_split',
  'shared.swimlane',
  'shared.frame',
])

export function sharedPaletteItems(): ComponentDef[] {
  return componentsForFamily('shared').filter((c) => !CONTAINER_IDS.has(c.id))
}

export function specificPaletteItems(family: FamilyId): ComponentDef[] {
  return componentsForFamily(family).filter((c) => c.kind !== 'K')
}

export function connectorsForLanguage(lang: DiagramLanguage): ComponentDef[] {
  const families = new Set(LANGUAGE_FAMILIES[lang])
  const seen = new Set<string>()
  const out: ComponentDef[] = []
  for (const def of Object.values(DIAGRAMWIZ_COMPONENTS)) {
    if (def.kind !== 'K') continue
    if (!def.family.some((f) => families.has(f) || f === 'connectors')) continue
    if (seen.has(def.id)) continue
    seen.add(def.id)
    out.push(def)
  }
  // Prefer language-specific first, then flow generics.
  out.sort((a, b) => {
    const aLang = a.family.some((f) => f !== 'shared' && f !== 'flow' && f !== 'connectors')
    const bLang = b.family.some((f) => f !== 'shared' && f !== 'flow' && f !== 'connectors')
    if (aLang !== bLang) return aLang ? -1 : 1
    return a.label.localeCompare(b.label)
  })
  return out
}

/** Connectors for one Specific diagram family (e.g. cls / seq), with flow fallback. */
export function connectorsForFamily(family: FamilyId): ComponentDef[] {
  const seen = new Set<string>()
  const out: ComponentDef[] = []
  for (const def of Object.values(DIAGRAMWIZ_COMPONENTS)) {
    if (def.kind !== 'K') continue
    if (!def.family.includes(family)) continue
    if (seen.has(def.id)) continue
    seen.add(def.id)
    out.push(def)
  }
  out.sort((a, b) => a.label.localeCompare(b.label))
  if (out.length > 0) return out

  // Fallback: generic flow arrows when the family has no dedicated edges.
  for (const def of Object.values(DIAGRAMWIZ_COMPONENTS)) {
    if (def.kind !== 'K') continue
    if (!def.family.includes('flow')) continue
    if (seen.has(def.id)) continue
    seen.add(def.id)
    out.push(def)
  }
  out.sort((a, b) => a.label.localeCompare(b.label))
  return out
}

export function defaultConnectorIdForFamily(family: FamilyId): string {
  const list = connectorsForFamily(family)
  if (family === 'cls') {
    return list.find((c) => c.id === 'cls.directed_association')?.id ?? list[0]?.id ?? 'flow.arrow'
  }
  if (family === 'c4') {
    return list.find((c) => c.id === 'c4.relationship')?.id ?? list[0]?.id ?? 'flow.arrow'
  }
  if (family === 'erd') {
    return list.find((c) => c.id === 'erd.relationship_line')?.id ?? list[0]?.id ?? 'flow.arrow'
  }
  if (family === 'seq') {
    return list.find((c) => c.id === 'seq.msg_sync')?.id ?? list[0]?.id ?? 'flow.arrow'
  }
  return list[0]?.id ?? 'flow.arrow'
}

export function headsFromConnector(connectorId: string): {
  startHead: HeadKind
  endHead: HeadKind
} {
  const style = getEdgeStyle(connectorId)
  return {
    startHead: style?.startHead ?? 'none',
    endHead: style?.endHead ?? DEFAULT_END_HEAD,
  }
}

export function specificTabsForLanguage(
  lang: DiagramLanguage,
): { id: FamilyId; label: string }[] {
  if (lang === 'uml') return UML_SPECIFIC_TABS
  if (lang === 'c4') return [{ id: 'c4', label: 'C4' }]
  return [{ id: 'erd', label: 'ERD' }]
}

export function defaultConnectorId(lang: DiagramLanguage): string {
  const tabs = specificTabsForLanguage(lang)
  const family = tabs[0]?.id
  if (family) return defaultConnectorIdForFamily(family)
  const list = connectorsForLanguage(lang)
  return list[0]?.id ?? 'flow.arrow'
}

/** Sidebar library categories (draw.io-style accordion). */
export type DiagramLibraryCategory = {
  id: FamilyId
  label: string
  defaultEnabled: boolean
}

export const DIAGRAM_LIBRARY_CATALOG: DiagramLibraryCategory[] = [
  { id: 'erd', label: 'Entity Relation', defaultEnabled: true },
  { id: 'flow', label: 'Flowchart', defaultEnabled: true },
  { id: 'st', label: 'State / Activity', defaultEnabled: true },
  { id: 'uc', label: 'Use Case', defaultEnabled: true },
  { id: 'cls', label: 'Class', defaultEnabled: false },
  { id: 'seq', label: 'Sequence', defaultEnabled: false },
  { id: 'cmpnt_dply', label: 'Component / Deployment', defaultEnabled: false },
  { id: 'c4', label: 'C4', defaultEnabled: false },
]

export const DEFAULT_ENABLED_LIBRARIES: FamilyId[] = DIAGRAM_LIBRARY_CATALOG.filter(
  (c) => c.defaultEnabled,
).map((c) => c.id)

export const ENABLED_LIBRARIES_KEY = 'diagram.enabledLibraries'

export function languageFromFamily(family: FamilyId): DiagramLanguage {
  if (family === 'erd') return 'erd'
  if (family === 'c4') return 'c4'
  return 'uml'
}

export function readEnabledLibraries(): FamilyId[] {
  if (typeof window === 'undefined') return [...DEFAULT_ENABLED_LIBRARIES]
  try {
    const raw = localStorage.getItem(ENABLED_LIBRARIES_KEY)
    if (!raw) return [...DEFAULT_ENABLED_LIBRARIES]
    const parsed = JSON.parse(raw) as string[]
    const allowed = new Set(DIAGRAM_LIBRARY_CATALOG.map((c) => c.id))
    const next = parsed.filter((id): id is FamilyId => allowed.has(id as FamilyId))
    return next.length > 0 ? next : [...DEFAULT_ENABLED_LIBRARIES]
  } catch {
    return [...DEFAULT_ENABLED_LIBRARIES]
  }
}

export function writeEnabledLibraries(ids: FamilyId[]) {
  if (typeof window === 'undefined') return
  const allowed = new Set(DIAGRAM_LIBRARY_CATALOG.map((c) => c.id))
  const next = ids.filter((id) => allowed.has(id))
  if (next.length === 0) return
  localStorage.setItem(ENABLED_LIBRARIES_KEY, JSON.stringify(next))
}

export function libraryLabel(id: FamilyId): string {
  return DIAGRAM_LIBRARY_CATALOG.find((c) => c.id === id)?.label ?? id
}

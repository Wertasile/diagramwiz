import {
  Canvas,
  FabricImage,
  FabricObject,
  Group,
  Path,
  Polyline,
  Textbox,
  type TMat2D,
} from 'fabric'
import { applyVectorObjectChrome } from './vector/vector-chrome'
import { isVectorObject } from './vector/vector-network'
import { isEphemeralId, isExportExcluded } from './export-utils'
import {
  attachFlowchartScaleBehavior,
  isFlowchartNode,
  layoutFlowchartLabels,
} from './flowchart-node'
import {
  attachUmlClassBehavior,
  createUmlClassNode,
  isLegacyUmlClassGroup,
  isUmlClassNode,
  lockUmlClassChildren,
  reflowUmlClassNode,
  type UmlClassNode,
} from './diagramwiz/families/uml/structural/class/uml-class-node'
import { freezeSubtreeOffsets } from './nesting'
import { applyPartialLayout } from '@/components/playground/modes/design/design-layout'
import { enableLineVertexEditing, type ConnectorLine } from './add-shapes'
import { ensureLineHeadRendering } from './line-heads'
import { bindPlaceholderHandlers } from './text-placeholder'
import './text-sizing'
import './note-object'
import { ElbowConnector } from './connectors/elbow-connector'
import { addObjectToCanvas, centerObjectInViewport, ensureObjectId } from './object-utils'
import {
  attachERDTableBehavior,
  createErdTableNode,
  isERDTable,
  isLegacyErdTableGroup,
  lockErdTableChildren,
  reflowErdTableNode,
  type ErdTableNode,
  type ERDTableRow,
} from './diagramwiz/erd-table'
import { attachActorBehavior, reflowActorNode } from './diagramwiz/node-factory'
import { sanitizeVariables } from '@/components/playground/variables/store'
import { bindShapeFill } from '@/components/fabric/sidebar/shape-gradient'
import type { DesignVariable } from '@/components/playground/variables/types'
import { sanitizeComponents } from '@/components/playground/components/store'
import type { DesignComponent } from '@/components/playground/components/types'
import {
  sanitizePrototypeFlows,
  type PrototypeFlow,
} from '@/components/playground/prototype/types'

/** Custom fields we stamp on objects — must round-trip through JSON. */
export const CANVAS_CUSTOM_PROPERTIES = [
  'vectorNetwork',
  'id',
  'objectId',
  'shapeKind',
  'name',
  'zIndex',
  'isCropFrame',
  'isConnector',
  'connectorKind',
  'manualSegments',
  'routeType',
  'startHead',
  'endHead',
  'waypoints',
  'curveBend',
  'endpointConnections',
  'labelObjectId',
  'startLabelObjectId',
  'endLabelObjectId',
  'isConnectorLabel',
  'connectorLabelSlot',
  'connectorId',
  'flowchartNode',
  'isOpenPolygon',
  'placeholderText',
  'isPlaceholder',
  'placeholderFill',
  'contentFill',
  'erdTable',
  'erdTableVariant',
  'erdTableHeightLimit',
  'erdTableTypeWidth',
  'erdTableKeyWidth',
  'erdTableHeaderHeight',
  'erdTablePaddingY',
  'erdRows',
  'erdTableRole',
  'erdCellKind',
  'erdRowIndex',
  'erdTablePart',
  'erdLocalX',
  'erdLocalY',
  'structuredColumnId',
  'structuredRowIndex',
  'structuredHeaderText',
  'structuredAddRow',
  'structuredAddRowBar',
  'structuredControlGlyph',
  'compositionRole',
  'compoundNode',
  'actorNode',
  'actorBodyWidth',
  'actorBodyHeight',
  'actorLaidOut',
  'actorPart',
  'themeLocked',
  'themeSynced',
  'themePair',
  'themeRole',
  'themeFamily',
  'themeSlot',
  'labelLayout',
  'labelPlacement',
  'showPlaceholder',
  'allowText',
  'labelFontSize',
  'labelPosition',
  'labelSlots',
  'stackAnchor',
  'heightMode',
  'labelMinHeight',
  'userHeight',
  'labelGap',
  'labelGaps',
  'shapeBody',
  'chromeFixed',
  'chromeTrackWidth',
  'chromeStretch',
  'chromePin',
  'labelPadding',
  'labelInsetTop',
  'labelInsetBottom',
  'c4UiChrome',
  'c4Chrome',
  'umlClassNode',
  'umlClassSlot',
  'umlClassCompartments',
  'umlClassStereotype',
  'umlClassName',
  'umlClassAbstract',
  'umlClassAttributes',
  'umlClassOperations',
  'umlClassHeightLimit',
  'umlClassRole',
  'umlRowIndex',
  'umlClassChrome',
  'umlChrome',
  'umlOpDividerY',
  'umlClassPart',
  'umlControlKind',
  'diagramContainer',
  'containerKind',
  'containerLabelAnchor',
  'containerTitleFontSize',
  'fragmentOperator',
  'fragmentVariant',
  'swimlaneLaneCount',
  'swimlaneRows',
  'swimlaneCols',
  'containerRole',
  'containerPart',
  'laneIndex',
  'compositionRole',
  'lineStartHead',
  'lineEndHead',
  'innerShadow',
  'parentId',
  'nestOffset',
  'isContainer',
  'userGroup',
  'layout',
  'clipContent',
  'propertyBindings',
  'componentInstance',
  'componentNodeId',
  'noteDate',
  'strokeStyle',
  'sloppiness',
  'link',
  'textSizing',
  'verticalAlign',
  'axisSize',
  'gridCol',
  'gridRow',
  'devicePresetId',
  'deviceApparatus',
  'prototypeInteractions',
  'prototypeOverflow',
] as const

let customPropsRegistered = false

export function registerCanvasCustomProperties() {
  if (customPropsRegistered) return
  FabricObject.customProperties = [
    ...new Set([...FabricObject.customProperties, ...CANVAS_CUSTOM_PROPERTIES]),
  ]
  customPropsRegistered = true
}

export type PlaygroundDocumentV1 = {
  version: 1
  app: 'fabric-playground'
  exportedAt: string
  canvas: Record<string, unknown>
}

export type PlaygroundDocumentPage = {
  id: string
  name: string
  canvas: Record<string, unknown>
}

export type PlaygroundDocumentV2 = {
  version: 2
  app: 'fabric-playground'
  exportedAt: string
  activePageId: string
  pages: PlaygroundDocumentPage[]
  /** Document-level design variables (shared across pages). */
  variables?: DesignVariable[]
  /** Document-level components (shared across pages). */
  components?: DesignComponent[]
  /** Prototype flow starting points (shared across pages). */
  prototypeFlows?: PrototypeFlow[]
}

/** @deprecated Prefer V2 multi-page — still accepted on import. */
export type PlaygroundDocument = PlaygroundDocumentV1 | PlaygroundDocumentV2

function isPlaygroundDocumentV1(value: unknown): value is PlaygroundDocumentV1 {
  if (!value || typeof value !== 'object') return false
  const doc = value as Record<string, unknown>
  return doc.version === 1 && typeof doc.canvas === 'object' && doc.canvas !== null
}

function isPlaygroundDocumentV2(value: unknown): value is PlaygroundDocumentV2 {
  if (!value || typeof value !== 'object') return false
  const doc = value as Record<string, unknown>
  return (
    doc.version === 2 &&
    typeof doc.activePageId === 'string' &&
    Array.isArray(doc.pages) &&
    doc.pages.length > 0
  )
}

function isPlaygroundDocument(value: unknown): value is PlaygroundDocument {
  return isPlaygroundDocumentV1(value) || isPlaygroundDocumentV2(value)
}

function sanitizeFilename(name: string) {
  return name.replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'export'
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function walkObjects(objects: FabricObject[], visit: (object: FabricObject) => void) {
  for (const object of objects) {
    visit(object)
    if (object instanceof Group) {
      walkObjects(object.getObjects(), visit)
    }
  }
}

function isExcludedSerialized(serialized: Record<string, unknown>) {
  return isEphemeralId(serialized.id)
}

export type RehydrateOptions = {
  onEndpointDrag?: (line: Polyline, pointIndex: number) => void
}

/** Restore behaviors that don't survive Fabric JSON (controls, listeners). */
export function rehydrateCanvasObjects(canvas: Canvas, options: RehydrateOptions = {}) {
  registerCanvasCustomProperties()
  walkObjects(canvas.getObjects(), bindShapeFill)

  const topLevel = canvas.getObjects()

  const elbows: ElbowConnector[] = []

  for (const object of topLevel) {
    ensureObjectId(object)

    if (isERDTable(object)) {
      const table = object as ErdTableNode
      if (isLegacyErdTableGroup(object)) {
        const left = object.left ?? 80
        const top = object.top ?? 80
        const rows = (table.erdRows ?? []) as ERDTableRow[]
        const header = object instanceof Group
          ? object
              .getObjects()
              .find((o) => (o as FabricObject & { erdTableRole?: string }).erdTableRole === 'header')
          : null
        const name =
          header && 'text' in header ? String((header as { text?: string }).text ?? 'Table') : 'Table'
        canvas.remove(object)
        createErdTableNode(canvas, {
          label: name,
          left,
          top,
          props: {
            rows,
            variant: table.erdTableVariant ?? 'key-name-type',
          },
        })
        continue
      }
      attachERDTableBehavior(object)
      lockErdTableChildren(object)
      applyPartialLayout(canvas, object)
      freezeSubtreeOffsets(canvas, object)
      reflowErdTableNode(object)
      continue
    }

    if (isUmlClassNode(object)) {
      const node = object as UmlClassNode
      const slot = node.umlClassSlot
      const isSimple = slot === 'simple' || slot === 'primitive'
      // Migrate legacy FixedLayout Group shells to design-frame trees.
      if (isLegacyUmlClassGroup(object) && !isSimple) {
        const left = object.left ?? 80
        const top = object.top ?? 80
        const shapeKind = String(node.shapeKind ?? 'cls.class')
        const attrs = node.umlClassAttributes?.length
          ? node.umlClassAttributes
          : ['+ id: string']
        const ops = node.umlClassOperations?.length
          ? node.umlClassOperations
          : node.umlClassCompartments === 2
            ? []
            : ['+ save(): void']
        canvas.remove(object)
        createUmlClassNode(canvas, {
          name: node.umlClassName ?? 'ClassName',
          stereotype: node.umlClassStereotype,
          abstract: node.umlClassAbstract,
          attributes: attrs,
          operations: ops,
          compartments: node.umlClassCompartments === 2 ? 2 : 3,
          themeSlot: (slot ?? 'class') as NonNullable<UmlClassNode['umlClassSlot']>,
          shapeKind,
          left,
          top,
        })
        continue
      }
      attachUmlClassBehavior(object)
      lockUmlClassChildren(object)
      if (!isLegacyUmlClassGroup(object)) {
        applyPartialLayout(canvas, object)
        freezeSubtreeOffsets(canvas, object)
      }
      reflowUmlClassNode(object)
      continue
    }

    // Auto-routed connectors own their controls; just re-glue them after the loop.
    if (object instanceof ElbowConnector) {
      object.rebuildControls()
      elbows.push(object)
      continue
    }

    const connector = object as ConnectorLine & {
      shapeKind?: string
      isOpenPolygon?: boolean
    }
    const isAttachablePolyline =
      connector.isConnector ||
      connector.shapeKind === 'line' ||
      connector.isOpenPolygon === true ||
      (connector.shapeKind === 'polygon' && object instanceof Polyline)

    if (isAttachablePolyline) {
      if (!(object instanceof Polyline)) continue
      connector.isConnector = true
      if (!connector.endpointConnections) {
        const connections: Record<number, null> = {}
        const pointCount = object.points?.length ?? 2
        for (let i = 0; i < pointCount; i++) {
          connections[i] = null
        }
        connector.endpointConnections = connections
      }
      if (connector.shapeKind === 'line') {
        ensureLineHeadRendering(object)
      }
      enableLineVertexEditing(canvas, object, options.onEndpointDrag)
      object.off('selected')
      object.on('selected', () => {
        enableLineVertexEditing(canvas, object, options.onEndpointDrag)
      })
    }

    if (isFlowchartNode(object) && !object.compoundNode) {
      attachFlowchartScaleBehavior(object)
      layoutFlowchartLabels(object)
    }

    if (object instanceof Path && isVectorObject(object)) {
      applyVectorObjectChrome(object)
    }

    const actor = object as Group & { actorNode?: boolean }
    if (actor.actorNode) {
      attachActorBehavior(actor)
      reflowActorNode(actor)
    }
  }

  walkObjects(topLevel, (object) => {
    if (object instanceof Textbox) {
      bindPlaceholderHandlers(object)
    }
  })

  for (const elbow of elbows) elbow.reroute(canvas)

  canvas.requestRenderAll()
}

/** Serialize live canvas object graph (no viewport). */
export function canvasToFabricJson(canvas: Canvas): Record<string, unknown> {
  registerCanvasCustomProperties()

  const raw = canvas.toObject([...CANVAS_CUSTOM_PROPERTIES]) as Record<string, unknown>
  const objects = Array.isArray(raw.objects) ? raw.objects : []
  raw.objects = objects.filter(
    (entry): entry is Record<string, unknown> =>
      Boolean(entry) && typeof entry === 'object' && !isExcludedSerialized(entry as Record<string, unknown>)
  )

  delete raw.width
  delete raw.height
  delete raw.viewportTransform
  return raw
}

/** Build a serializable playground document from the live canvas (single-page V1). */
export function canvasToDocument(canvas: Canvas): PlaygroundDocumentV1 {
  return {
    version: 1,
    app: 'fabric-playground',
    exportedAt: new Date().toISOString(),
    canvas: canvasToFabricJson(canvas),
  }
}

/** Multi-page export. */
export function pagesToDocument(
  pages: { id: string; name: string; fabricJson: Record<string, unknown> }[],
  activePageId: string,
  variables: DesignVariable[] = [],
  components: DesignComponent[] = [],
  prototypeFlows: PrototypeFlow[] = []
): PlaygroundDocumentV2 {
  return {
    version: 2,
    app: 'fabric-playground',
    exportedAt: new Date().toISOString(),
    activePageId,
    pages: pages.map((p) => ({
      id: p.id,
      name: p.name,
      canvas: p.fabricJson,
    })),
    variables: sanitizeVariables(variables),
    components: sanitizeComponents(components),
    prototypeFlows: sanitizePrototypeFlows(prototypeFlows),
  }
}

export function exportCanvasAsJson(canvas: Canvas, filename = 'canvas') {
  const document = canvasToDocument(canvas)
  const blob = new Blob([JSON.stringify(document, null, 2)], {
    type: 'application/json',
  })
  downloadBlob(blob, `${sanitizeFilename(filename)}.json`)
  return document
}

function extractFabricJson(parsed: unknown): Record<string, unknown> {
  if (isPlaygroundDocumentV2(parsed)) {
    const active =
      parsed.pages.find((p) => p.id === parsed.activePageId) ?? parsed.pages[0]
    return active.canvas
  }
  if (isPlaygroundDocumentV1(parsed)) {
    return parsed.canvas
  }
  if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { objects?: unknown }).objects)) {
    return parsed as Record<string, unknown>
  }
  throw new Error('Unrecognized JSON — expected a Fabric canvas or playground export.')
}

/** Normalize any supported export into pages for the shell. */
export function documentToPages(parsed: unknown): {
  pages: { id: string; name: string; fabricJson: Record<string, unknown> }[]
  activePageId: string
  variables: DesignVariable[]
  components: DesignComponent[]
  prototypeFlows: PrototypeFlow[]
} {
  if (isPlaygroundDocumentV2(parsed)) {
    return {
      pages: parsed.pages.map((p) => ({
        id: p.id,
        name: p.name,
        fabricJson: p.canvas,
      })),
      activePageId: parsed.activePageId,
      variables: sanitizeVariables(parsed.variables),
      components: sanitizeComponents(parsed.components),
      prototypeFlows: sanitizePrototypeFlows(parsed.prototypeFlows),
    }
  }
  if (isPlaygroundDocumentV1(parsed)) {
    const id = `page_${Math.random().toString(36).slice(2, 10)}`
    return {
      pages: [{ id, name: 'Page 1', fabricJson: parsed.canvas }],
      activePageId: id,
      variables: [],
      components: [],
      prototypeFlows: [],
    }
  }
  if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { objects?: unknown }).objects)) {
    const id = `page_${Math.random().toString(36).slice(2, 10)}`
    return {
      pages: [
        {
          id,
          name: 'Page 1',
          fabricJson: parsed as Record<string, unknown>,
        },
      ],
      activePageId: id,
      variables: [],
      components: [],
      prototypeFlows: [],
    }
  }
  throw new Error('Unrecognized JSON — expected a Fabric canvas or playground export.')
}

export async function importCanvasFromJson(
  canvas: Canvas,
  json: string | Record<string, unknown>,
  options: RehydrateOptions = {}
) {
  registerCanvasCustomProperties()

  const parsed = typeof json === 'string' ? (JSON.parse(json) as unknown) : json
  const fabricJson = extractFabricJson(parsed)

  const previousVpt = [...canvas.viewportTransform] as TMat2D
  const width = canvas.getWidth()
  const height = canvas.getHeight()

  // Drop ephemeral objects before load so they don't linger if load fails mid-way
  for (const object of [...canvas.getObjects()]) {
    if (isExportExcluded(object)) {
      canvas.remove(object)
    }
  }

  await canvas.loadFromJSON(fabricJson)
  canvas.setDimensions({ width, height })
  canvas.setViewportTransform(previousVpt)
  rehydrateCanvasObjects(canvas, options)
  canvas.discardActiveObject()
  canvas.requestRenderAll()
}

export async function importCanvasFromJsonFile(
  canvas: Canvas,
  file: File,
  options: RehydrateOptions = {}
) {
  const text = await file.text()
  await importCanvasFromJson(canvas, text, options)
}

/** Place a PNG/JPG as a Fabric image at the viewport center. */
export async function importImageFile(canvas: Canvas, file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('File is not an image.')
  }

  const url = URL.createObjectURL(file)
  try {
    const image = await FabricImage.fromURL(url)
    const tagged = image as FabricImage & { shapeKind?: string; name?: string }
    tagged.shapeKind = 'image'
    tagged.name = file.name.replace(/\.[^.]+$/, '') || 'Image'

    // Keep huge images manageable on the stage
    const maxEdge = Math.max(canvas.getWidth(), canvas.getHeight()) * 0.65
    const iw = image.getScaledWidth()
    const ih = image.getScaledHeight()
    const longest = Math.max(iw, ih)
    if (longest > maxEdge && longest > 0) {
      const scale = maxEdge / longest
      image.scale(scale)
    }

    centerObjectInViewport(canvas, image)
    addObjectToCanvas(canvas, image, { centerInViewport: false })
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Remove all editable content (keeps pan/zoom). */
export function clearCanvasContent(canvas: Canvas) {
  canvas.discardActiveObject()
  const toRemove = canvas.getObjects().filter((object) => !isExportExcluded(object))
  for (const object of toRemove) {
    canvas.remove(object)
  }
  canvas.requestRenderAll()
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.style.display = 'none'
    document.body.appendChild(input)

    const cleanup = () => {
      input.remove()
    }

    input.addEventListener(
      'change',
      () => {
        const file = input.files?.[0] ?? null
        cleanup()
        resolve(file)
      },
      { once: true }
    )

    // If the user cancels, some browsers never fire change — best-effort cleanup
    window.addEventListener(
      'focus',
      () => {
        setTimeout(() => {
          if (document.body.contains(input) && !input.files?.length) {
            cleanup()
            resolve(null)
          }
        }, 400)
      },
      { once: true }
    )

    input.click()
  })
}

/**
 * ERD table entity as a Design-mode frame composition (header + multi-column body).
 */
import {
  Canvas,
  FabricObject,
  Group,
  Point,
  Textbox,
  type TPointerEventInfo,
} from 'fabric'
import { THEME } from '../../theme'
import { markConnectable } from '../../node-factory'
import type { CreateOptions } from '../../types'
import {
  appendCompositionChild,
  buildDesignComposition,
} from '@/components/fabric-helper/design-composition'
import {
  applyPartialLayout,
  frameContentBox,
  getFrameLayout,
  parentFrame,
  readAxisSize,
  setFrameLayout,
  writeAxisSize,
} from '@/components/playground/modes/design/design-layout'
import {
  freezeSubtreeOffsets,
  getNestChildren,
  setNestParent,
  syncSubtreePositions,
  writeNestOffset,
  type NestedObject,
} from '@/components/fabric-helper/nesting'
import { applyTextSizing, bindTextSizing } from '@/components/fabric-helper/text-sizing'
import {
  bindPlaceholderHandlers,
  clearPlaceholderOnEdit,
  withPlaceholder,
  type PlaceholderTextbox,
} from '@/components/fabric-helper/text-placeholder'
import { getConnectableRoot } from '@/components/fabric-helper/flowchart-node'
import { isCapturingObjects } from '@/components/fabric-helper/object-utils'
import { updateConnectedLines } from '@/components/fabric-helper/connectors/ports'
import { snapObjectPositionToGrid } from '@/components/fabric-helper/grid-snap'
import {
  makeAddRowControlSpec,
  makeStructuredRowSpec,
  structuredNodeToCompSpec,
  type StructuredColumn,
  type StructuredNodeDef,
  type StructuredRowData,
} from '@/components/fabric-helper/structured-node'
import { centerObjectInViewport } from '@/components/fabric-helper/object-utils'

export type ERDTableCellKind = 'key' | 'name' | 'type' | 'len'
export type ERDTableKey = 'PK' | 'FK' | ''
export type ERDTableRow = {
  key?: ERDTableKey | string
  name: string
  type?: string
  len?: string
}

export type ErdTableVariantId = 'key-name' | 'key-name-type' | 'key-name-type-len'

export const ERD_TABLE_VARIANTS: Array<{ id: ErdTableVariantId; label: string }> = [
  { id: 'key-name', label: 'Key · Name' },
  { id: 'key-name-type', label: 'Key · Name · Type' },
  { id: 'key-name-type-len', label: 'Key · Name · Type · Len' },
]

export const ERD_TABLE_DEFAULT_VARIANT: ErdTableVariantId = 'key-name-type'

/** Keep on the 20px diagram grid (220 = 11×20). */
const MIN_WIDTH = 220
const MAX_WIDTH = 560
const MIN_HEIGHT = 40
const KEY_WIDTH = 48
const TYPE_WIDTH = 72
const LEN_WIDTH = 48
const ROW_MIN_HEIGHT = 28
const BODY_INK = '#1B2B48'
const ADD_SIZE = 18
/** Gap below the table stroke — mirrors connector-port inset outside the box. */
const ADD_OUTSET = 10
/** Extra hover/select falloff around the table so the outside + stays reachable. */
const HOVER_PAD = 32
const HOVER_PAD_BOTTOM = ADD_OUTSET + ADD_SIZE + 28
const ADD_HIT_PAD = 14

type Tagged = FabricObject & {
  erdTableRole?: string
  erdCellKind?: ERDTableCellKind
  erdRowIndex?: number
  erdTablePart?: boolean
  structuredColumnId?: string
  structuredRowIndex?: number
  structuredHeaderText?: boolean
  structuredAddRow?: boolean
  structuredControlGlyph?: boolean
  compositionRole?: string
}

export type ErdTableNode = FabricObject & {
  flowchartNode?: true
  compoundNode?: boolean
  shapeKind?: string
  erdTable?: boolean
  erdTableVariant?: ErdTableVariantId
  erdRows?: ERDTableRow[]
  erdTableHeightLimit?: number | null
  __erdTableBehaviorAttached?: boolean
  __erdPlusVisible?: boolean
  /** Skip bake-on-modified while we intentionally fire `object:modified` to refresh ports. */
  __erdSkipBake?: boolean
}

export const isERDTable = (object: FabricObject | null | undefined): object is ErdTableNode =>
  Boolean(object && (object as ErdTableNode).erdTable)

export const isLegacyErdTableGroup = (object: FabricObject | null | undefined): boolean =>
  Boolean(isERDTable(object) && object instanceof Group)

function columnsForVariant(variant: ErdTableVariantId): StructuredColumn[] {
  const key: StructuredColumn = {
    id: 'key',
    width: { mode: 'fixed', px: KEY_WIDTH },
    textSizing: 'fixed',
    align: 'center',
    meta: { erdCellKind: 'key' },
  }
  const name: StructuredColumn = {
    id: 'name',
    width: { mode: 'fill' },
    textSizing: 'grow-height',
    align: 'left',
    seedWidth: 120,
    meta: { erdCellKind: 'name' },
  }
  const type: StructuredColumn = {
    id: 'type',
    width: { mode: 'fixed', px: TYPE_WIDTH },
    textSizing: 'fixed',
    align: 'center',
    meta: { erdCellKind: 'type' },
  }
  const len: StructuredColumn = {
    id: 'len',
    width: { mode: 'fixed', px: LEN_WIDTH },
    textSizing: 'grow-height',
    align: 'center',
    meta: { erdCellKind: 'len' },
  }
  if (variant === 'key-name') return [key, name]
  if (variant === 'key-name-type-len') return [key, name, type, len]
  return [key, name, type]
}

function buildErdStructuredDef(variant: ErdTableVariantId): StructuredNodeDef {
  return {
    name: 'ERD Table',
    role: 'erdRoot',
    minWidth: MIN_WIDTH,
    maxWidth: MAX_WIDTH,
    style: {
      fill: '#FFFFFF',
      stroke: THEME.blue.stroke,
      strokeWidth: THEME.strokeWidth,
    },
    meta: { erdTable: true },
    sections: [
      {
        id: 'header',
        role: 'header',
        name: 'Header',
        kind: 'header',
        style: { fill: '#d6e4f7' },
        meta: { erdTableRole: 'header' },
      },
      {
        id: 'body',
        role: 'body',
        name: 'Fields',
        kind: 'rows',
        columns: columnsForVariant(variant),
        // Add control is a floating skipAutoLayout child outside the stroke.
        showAddRow: false,
        meta: { erdTableRole: 'body' },
      },
    ],
  }
}

function normalizeRow(row: ERDTableRow): ERDTableRow {
  const key = row.key === 'PK' || row.key === 'FK' ? row.key : row.key ? String(row.key) : ''
  return {
    key,
    name: row.name ?? '',
    type: row.type ?? '',
    len: row.len ?? '',
  }
}

function readRows(options: CreateOptions): ERDTableRow[] {
  type LegacyRow = [string, string, string?, string?]
  const raw = (options.props?.rows as Array<ERDTableRow | LegacyRow> | undefined) ?? [
    { key: 'PK', name: 'id', type: 'int', len: '' },
    { key: '', name: 'name', type: 'text', len: '' },
  ]
  return raw.map((item) =>
    normalizeRow(
      Array.isArray(item)
        ? {
            key: item[0] === 'PK' || item[0] === 'FK' ? item[0] : '',
            name: item[1] ?? '',
            type: item[2] ?? '',
            len: item[3] ?? '',
          }
        : item
    )
  )
}

function rowToData(row: ERDTableRow): StructuredRowData {
  return {
    key: row.key ?? '',
    name: row.name ?? '',
    type: row.type ?? '',
    len: row.len ?? '',
  }
}

function nestDescendants(canvas: Canvas, root: FabricObject): FabricObject[] {
  const rootId = (root as NestedObject).objectId
  if (!rootId) return []
  const out: FabricObject[] = []
  const walk = (parentId: string) => {
    for (const child of getNestChildren(canvas, parentId)) {
      out.push(child)
      const id = (child as NestedObject).objectId
      if (id) walk(id)
    }
  }
  walk(rootId)
  return out
}

function findByRole(canvas: Canvas, root: FabricObject, role: string): FabricObject | null {
  return (
    nestDescendants(canvas, root).find(
      (obj) =>
        (obj as Tagged).compositionRole === role ||
        (obj as Tagged).erdTableRole === role
    ) ?? null
  )
}

function stampErdPart(object: FabricObject) {
  const tagged = object as Tagged & NestedObject
  tagged.erdTablePart = true
  if (tagged.structuredColumnId && tagged.structuredColumnId in { key: 1, name: 1, type: 1, len: 1 }) {
    tagged.erdCellKind = tagged.structuredColumnId as ERDTableCellKind
  }
  if (typeof tagged.structuredRowIndex === 'number') {
    tagged.erdRowIndex = tagged.structuredRowIndex
  }
  if (tagged.structuredHeaderText) {
    tagged.erdTableRole = 'header'
  }
  if (tagged.compositionRole === 'header') {
    tagged.erdTableRole = 'header'
  }
  if (tagged.compositionRole === 'body') {
    tagged.erdTableRole = 'body'
  }
  if (tagged.structuredAddRow) {
    tagged.erdTableRole = 'addRow'
    ;(tagged as Tagged & { skipAutoLayout?: boolean }).skipAutoLayout = true
  }
}

function syncSerializedRows(canvas: Canvas, root: ErdTableNode) {
  const variant = root.erdTableVariant ?? ERD_TABLE_DEFAULT_VARIANT
  const cols = columnsForVariant(variant)
  const rowIndexes = new Set<number>()
  for (const obj of nestDescendants(canvas, root)) {
    const tag = obj as Tagged
    if (typeof tag.erdRowIndex === 'number') rowIndexes.add(tag.erdRowIndex)
  }
  const sorted = [...rowIndexes].sort((a, b) => a - b)
  const rows: ERDTableRow[] = sorted.map((index) => {
    const cells = nestDescendants(canvas, root).filter(
      (obj) => (obj as Tagged).erdRowIndex === index && obj instanceof Textbox
    ) as Textbox[]
    const value = (kind: ERDTableCellKind) => {
      const cell = cells.find((c) => (c as Tagged).erdCellKind === kind)
      if (!cell) return ''
      if ((cell as PlaceholderTextbox).isPlaceholder) return ''
      return cell.text ?? ''
    }
    const row: ERDTableRow = { name: value('name') }
    if (cols.some((c) => c.id === 'key')) row.key = value('key')
    if (cols.some((c) => c.id === 'type')) row.type = value('type')
    if (cols.some((c) => c.id === 'len')) row.len = value('len')
    return normalizeRow(row)
  })
  root.erdRows = rows
  const header = nestDescendants(canvas, root).find(
    (obj) => (obj as Tagged).structuredHeaderText
  )
  if (header instanceof Textbox) {
    ;(root as ErdTableNode & { erdTableName?: string }).erdTableName = header.text ?? 'Table'
  }
}

function bakeFrameScale(frame: FabricObject) {
  const sx = frame.scaleX || 1
  const sy = frame.scaleY || 1
  if (Math.abs(sx - 1) < 0.001 && Math.abs(sy - 1) < 0.001) return
  frame.set({
    width: Math.max(1, (frame.width || 1) * sx),
    height: Math.max(1, (frame.height || 1) * sy),
    scaleX: 1,
    scaleY: 1,
  })
  frame.setCoords()
}

/** Hard 20px grid — ignore active design 1px grid for ERD extents. */
const ERD_GRID = 20

function snapErdExtent(n: number, min: number, mode: 'round' | 'ceil' = 'round') {
  const raw = Math.max(min, n)
  if (mode === 'ceil') {
    return Math.max(min, Math.ceil(raw / ERD_GRID) * ERD_GRID)
  }
  return Math.max(min, Math.round(raw / ERD_GRID) * ERD_GRID)
}

function commitErdRootSize(root: FabricObject, options?: { pinWidth?: boolean }) {
  const sx = root.scaleX || 1
  const sy = root.scaleY || 1
  // Width must stay on 20px multiples (priority). Height ceils up so content is not clipped.
  let width = snapErdExtent(Math.max(MIN_WIDTH, (root.width || MIN_WIDTH) * sx), MIN_WIDTH, 'round')
  let height = snapErdExtent(
    Math.max(MIN_HEIGHT, (root.height || MIN_HEIGHT) * sy),
    MIN_HEIGHT,
    'ceil'
  )
  width = Math.min(MAX_WIDTH, width)
  // Keep left on-grid so left+width (right edge) also lands on the grid.
  snapObjectPositionToGrid(root, ERD_GRID)
  root.set({ width, height, scaleX: 1, scaleY: 1, strokeUniform: true })
  const layout = getFrameLayout(root)
  // Always pin width so row `fill` columns get a real remaining-width share.
  void options
  writeAxisSize(root, {
    widthMode: 'fixed',
    heightMode: 'hug',
    minWidth: MIN_WIDTH,
    maxWidth: Math.max(MAX_WIDTH, width),
    minHeight: MIN_HEIGHT,
    maxHeight: null,
  })
  setFrameLayout(root, {
    ...layout,
    widthMode: 'fixed',
    heightMode: 'hug',
    minWidth: MIN_WIDTH,
    maxWidth: Math.max(MAX_WIDTH, width),
    minHeight: MIN_HEIGHT,
  })
  root.setCoords()
}

/** Drop legacy blue horizontal dividers left over from older builds. */
function stripErdHorizontalDividers(canvas: Canvas, root: FabricObject) {
  const doomed: FabricObject[] = []
  for (const obj of nestDescendants(canvas, root)) {
    const tag = obj as Tagged & {
      structuredRowDivider?: boolean
      structuredSectionDivider?: boolean
    }
    const role = tag.compositionRole ?? ''
    if (
      tag.structuredRowDivider ||
      tag.structuredSectionDivider ||
      role === 'sectionDivider' ||
      role.startsWith('divider-')
    ) {
      doomed.push(obj)
    }
  }
  for (const obj of doomed) canvas.remove(obj)
}

function ensureErdPartHugSizing(canvas: Canvas, root: FabricObject) {
  writeAxisSize(root, {
    widthMode: 'fixed',
    heightMode: 'hug',
    minWidth: MIN_WIDTH,
    maxWidth: MAX_WIDTH,
    minHeight: null,
    maxHeight: null,
  })
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    const tag = child as Tagged & { skipAutoLayout?: boolean }
    if (tag.structuredAddRow || tag.erdTableRole === 'addRow' || tag.skipAutoLayout) {
      writeAxisSize(child, {
        widthMode: 'fixed',
        heightMode: 'fixed',
        minWidth: ADD_SIZE,
        maxWidth: ADD_SIZE,
        minHeight: ADD_SIZE,
        maxHeight: ADD_SIZE,
      })
      bakeFrameScale(child)
      continue
    }
    writeAxisSize(child, {
      widthMode: 'fill',
      heightMode: 'hug',
      minHeight: tag.erdTableRole === 'header' ? 32 : ROW_MIN_HEIGHT,
      maxHeight: null,
    })
    bakeFrameScale(child)
  }
}

function findErdAddButton(canvas: Canvas, root: FabricObject): FabricObject | null {
  return (
    nestDescendants(canvas, root).find(
      (obj) => (obj as Tagged).structuredAddRow || (obj as Tagged).erdTableRole === 'addRow'
    ) ?? null
  )
}

/** Create/migrate the + control as a floating child parked outside the table stroke. */
function ensureFloatingAddButton(canvas: Canvas, root: ErdTableNode) {
  // Drop legacy in-body add bars (from earlier revisions).
  const bars = nestDescendants(canvas, root).filter((obj) => {
    const tag = obj as Tagged & { structuredAddRowBar?: boolean }
    return tag.structuredAddRowBar || tag.compositionRole === 'erdAddRowBar'
  })
  let button = findErdAddButton(canvas, root)
  for (const bar of bars) {
    if (button && nestDescendants(canvas, bar).includes(button)) {
      setNestParent(button, root, { explicit: true })
    }
    for (const child of nestDescendants(canvas, bar)) {
      if (child === button) continue
      canvas.remove(child)
    }
    canvas.remove(bar)
  }
  button = findErdAddButton(canvas, root)
  if (!button) {
    const stroke =
      typeof root.stroke === 'string' ? root.stroke : THEME.blue.stroke
    button = appendCompositionChild(
      canvas,
      root,
      makeAddRowControlSpec('erdAddRow', { erdTableRole: 'addRow', erdTablePart: true }, stroke),
      { stamp: stampErdPart }
    )
  }
  setNestParent(button, root, { explicit: true })
  const host = button as NestedObject & Tagged & { skipAutoLayout?: boolean }
  host.skipAutoLayout = true
  host.structuredAddRow = true
  host.erdTableRole = 'addRow'
  host.erdTablePart = true
  host.explicitParent = true
  for (const child of nestDescendants(canvas, button)) {
    ;(child as NestedObject).explicitParent = true
  }
  settleErdAddButton(canvas, root)
  return button
}

/** Park the + just outside the bottom-right corner (connector-port style). */
function settleErdAddButton(canvas: Canvas, root: FabricObject) {
  const button = findErdAddButton(canvas, root)
  if (!button) return
  ;(button as NestedObject & { skipAutoLayout?: boolean }).skipAutoLayout = true
  button.set({
    width: ADD_SIZE,
    height: ADD_SIZE,
    scaleX: 1,
    scaleY: 1,
    rx: ADD_SIZE / 2,
    ry: ADD_SIZE / 2,
    originX: 'left',
    originY: 'top',
  })
  writeAxisSize(button, {
    widthMode: 'fixed',
    heightMode: 'fixed',
    minWidth: ADD_SIZE,
    maxWidth: ADD_SIZE,
    minHeight: ADD_SIZE,
    maxHeight: ADD_SIZE,
  })
  const br = root.getPointByOrigin('right', 'bottom')
  // Bottom-right outside: circle sits under the right edge.
  button.setPositionByOrigin(
    new Point(br.x - ADD_SIZE, br.y + ADD_OUTSET),
    'left',
    'top'
  )
  button.setCoords()
  writeNestOffset(button, root)

  // Park the "+" glyph inside the button (left/top origins match nest sync).
  // Writing nest offsets while the glyph still sat at the table origin left it in the header.
  const btnTl = button.getPointByOrigin('left', 'top')
  const glyphPad = 2
  const glyphSize = ADD_SIZE - glyphPad * 2
  for (const child of nestDescendants(canvas, button)) {
    if (!(child instanceof Textbox)) continue
    child.set({
      text: '+',
      width: glyphSize,
      height: glyphSize,
      scaleX: 1,
      scaleY: 1,
      textAlign: 'center',
      originX: 'left',
      originY: 'top',
      selectable: false,
      evented: false,
      editable: false,
    })
    const withInit = child as Textbox & { initDimensions?: () => void }
    withInit.initDimensions?.()
    child.setPositionByOrigin(
      new Point(btnTl.x + glyphPad, btnTl.y + glyphPad),
      'left',
      'top'
    )
    child.setCoords()
    writeNestOffset(child, button)
    ;(child as Tagged).structuredControlGlyph = true
  }
}

function ensureErdTextMeasured(canvas: Canvas, root: FabricObject) {
  for (const obj of nestDescendants(canvas, root)) {
    if (!(obj instanceof Textbox)) continue
    const tag = obj as Tagged
    if (tag.structuredControlGlyph) continue
    const kind = tag.erdCellKind
    const isHeader = tag.structuredHeaderText || tag.erdTableRole === 'header'
    if (!isHeader && kind !== 'name' && kind !== 'len' && kind !== 'key' && kind !== 'type') {
      continue
    }
    bindTextSizing(obj)
    const axis = readAxisSize(obj)
    const parent = parentFrame(canvas, obj)
    let assignedWidth: number | undefined
    if (parent && (axis.widthMode === 'fill' || axis.widthMode === 'fixed')) {
      if (axis.widthMode === 'fixed') {
        assignedWidth = axis.minWidth ?? axis.maxWidth ?? obj.width ?? 40
      } else {
        const box = frameContentBox(parent)
        const parentLayout = getFrameLayout(parent)
        const gapX = parentLayout.gapX ?? 0
        const parentId = (parent as NestedObject).objectId
        const siblings = parentId ? getNestChildren(canvas, parentId) : []
        let fixed = 0
        let gapCount = 0
        for (const sib of siblings) {
          if (sib === obj) continue
          const sa = readAxisSize(sib)
          if (sa.widthMode === 'fixed') {
            fixed += sa.minWidth ?? sa.maxWidth ?? sib.getScaledWidth()
            gapCount += 1
          } else if ((sib as Tagged & { structuredColumnDivider?: boolean }).structuredColumnDivider) {
            fixed += sib.getScaledWidth()
            gapCount += 1
          }
        }
        assignedWidth = Math.max(24, box.width - fixed - gapCount * gapX)
      }
    }
    // Name/len must wrap inside the column (break long tokens) and never spill.
    if (kind === 'name' || kind === 'len') {
      const host = obj as Textbox & { textSizing?: string; clipContent?: boolean }
      host.textSizing = 'grow-height'
      host.clipContent = true
      obj.set({ splitByGrapheme: true })
    }
    applyTextSizing(obj, assignedWidth != null ? { width: assignedWidth } : undefined)
    if (assignedWidth != null && (kind === 'name' || kind === 'len' || axis.widthMode === 'fill')) {
      obj.set({ width: assignedWidth, scaleX: 1 })
      const withInit = obj as Textbox & { initDimensions?: () => void }
      withInit.initDimensions?.()
      obj.set({ width: assignedWidth, scaleX: 1 })
    }
    const withInit = obj as Textbox & { initDimensions?: () => void }
    withInit.initDimensions?.()
    obj.setCoords()
  }
}

function lockErdChrome(canvas: Canvas, root: FabricObject) {
  for (const obj of nestDescendants(canvas, root)) {
    ;(obj as NestedObject).explicitParent = true
    const tag = obj as Tagged
    const kind = tag.erdCellKind
    const isHeaderText = Boolean(tag.structuredHeaderText)
    const editableText =
      obj instanceof Textbox &&
      (isHeaderText ||
        kind === 'name' ||
        kind === 'len' ||
        kind === 'key' ||
        kind === 'type')

    if (editableText) {
      const host = obj as PlaceholderTextbox
      obj.set({
        selectable: false,
        evented: false,
        editable: true,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
        fill: host.isPlaceholder ? (host.placeholderFill ?? BODY_INK) : BODY_INK,
      })
      if (!host.isPlaceholder) host.contentFill = BODY_INK
      bindTextSizing(obj)
      continue
    }

    if (tag.structuredAddRow || tag.erdTableRole === 'addRow') {
      obj.set({
        selectable: false,
        evented: true,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
        hoverCursor: 'pointer',
      })
      continue
    }

    if (tag.structuredControlGlyph) {
      obj.set({
        selectable: false,
        evented: false,
        editable: false,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
      })
      continue
    }

    obj.set({
      selectable: false,
      evented: false,
      hasControls: false,
      hasBorders: false,
      lockMovementX: true,
      lockMovementY: true,
    })
  }
  root.set({
    selectable: true,
    evented: true,
    hasControls: true,
    hasBorders: true,
    lockMovementX: false,
    lockMovementY: false,
  })
}

export function setErdPlusVisible(root: FabricObject, visible: boolean) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isERDTable(root)) return
  const show = Boolean(visible)
  root.__erdPlusVisible = show
  const button = findErdAddButton(canvas, root)
  if (!button) {
    canvas.requestRenderAll()
    return
  }
  button.set({
    visible: show,
    evented: show,
    selectable: false,
  })
  for (const child of nestDescendants(canvas, button)) {
    child.set({
      visible: show,
      evented: false,
      selectable: false,
    })
    if (child instanceof Textbox) {
      child.set({ editable: false })
    }
  }
  if (show) settleErdAddButton(canvas, root)
  canvas.requestRenderAll()
}

function notifyErdGeometryChanged(canvas: Canvas, root: FabricObject) {
  // Re-glue connectors and refresh port markers (hover/select circles).
  updateConnectedLines({ canvas, obj: root })
  const node = root as ErdTableNode
  node.__erdSkipBake = true
  try {
    canvas.fire('object:modified', { target: root })
  } finally {
    node.__erdSkipBake = false
  }
}

export function reflowErdTableNode(root: FabricObject) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isERDTable(root)) return

  stripErdHorizontalDividers(canvas, root)
  ensureFloatingAddButton(canvas, root as ErdTableNode)
  wireErdCellPlaceholders(canvas, root)
  ensureErdTextMeasured(canvas, root)
  ensureErdPartHugSizing(canvas, root)
  applyPartialLayout(canvas, root)
  commitErdRootSize(root)
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    if ((child as NestedObject & { skipAutoLayout?: boolean }).skipAutoLayout) continue
    bakeFrameScale(child)
  }
  ensureErdPartHugSizing(canvas, root)
  ensureErdTextMeasured(canvas, root)
  applyPartialLayout(canvas, root)
  commitErdRootSize(root)
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    if ((child as NestedObject & { skipAutoLayout?: boolean }).skipAutoLayout) continue
    bakeFrameScale(child)
  }
  ensureErdTextMeasured(canvas, root)
  applyPartialLayout(canvas, root)
  commitErdRootSize(root)
  // Final hug: bake scale, then force width/height onto the 20px grid again.
  bakeFrameScale(root)
  commitErdRootSize(root)
  writeAxisSize(root, {
    widthMode: 'fixed',
    heightMode: 'hug',
    minWidth: MIN_WIDTH,
    maxWidth: Math.max(MAX_WIDTH, root.width || MIN_WIDTH),
    minHeight: MIN_HEIGHT,
  })
  freezeSubtreeOffsets(canvas, root)
  syncSubtreePositions(canvas, root)
  // After nest sync, re-park + so the glyph cannot drift into the header.
  settleErdAddButton(canvas, root)
  syncSerializedRows(canvas, root)
  lockErdChrome(canvas, root)
  setErdPlusVisible(root, Boolean((root as ErdTableNode).__erdPlusVisible))
  notifyErdGeometryChanged(canvas, root)
  canvas.requestRenderAll()
}

/** Reflow now and once more next frame (capture flush / font metrics settle). */
export function reflowErdTableNodeDeferred(root: FabricObject) {
  reflowErdTableNode(root)
  const show = Boolean((root as ErdTableNode).__erdPlusVisible)
  requestAnimationFrame(() => {
    if (!root.canvas || !isERDTable(root)) return
    reflowErdTableNode(root)
    setErdPlusVisible(root, show)
  })
}

/** @deprecated Alias for callers of the old Group API. */
export function reflowERDTable(root: FabricObject) {
  if (root instanceof Group && isERDTable(root)) {
    // Legacy path no longer layouts FixedLayout groups; migrate callers should recreate.
    return
  }
  reflowErdTableNode(root)
}

export function bakeErdTableScale(root: FabricObject) {
  if (!isERDTable(root)) return
  const sx = root.scaleX || 1
  const sy = root.scaleY || 1
  if (Math.abs(sx - 1) < 0.001 && Math.abs(sy - 1) < 0.001) {
    writeAxisSize(root, { heightMode: 'hug', minWidth: MIN_WIDTH, maxWidth: MAX_WIDTH })
    return
  }
  commitErdRootSize(root, { pinWidth: true })
  reflowErdTableNode(root)
}

export function attachERDTableBehavior(root: FabricObject) {
  const node = root as ErdTableNode
  if (!node.erdTable || node.__erdTableBehaviorAttached) return
  node.__erdTableBehaviorAttached = true
  root.on('modified', () => {
    if ((root as ErdTableNode).__erdSkipBake) return
    bakeErdTableScale(root)
  })
}

export function lockErdTableChildren(root: FabricObject) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isERDTable(root)) return
  lockErdChrome(canvas, root)
}

function exitErdTextEditing(textbox: Textbox) {
  if (!textbox.isEditing) return
  textbox.exitEditing()
  const hidden = (textbox as Textbox & { hiddenTextarea?: HTMLTextAreaElement | null })
    .hiddenTextarea
  hidden?.blur()
}

const CELL_PLACEHOLDERS: Record<ERDTableCellKind, string> = {
  key: 'key',
  name: 'name',
  type: 'type',
  len: 'len',
}

function wireErdCellPlaceholders(canvas: Canvas, root: FabricObject) {
  for (const obj of nestDescendants(canvas, root)) {
    if (!(obj instanceof Textbox)) continue
    const tag = obj as Tagged
    const kind = tag.erdCellKind
    if (!kind) continue
    const host = obj as PlaceholderTextbox
    const placeholder = CELL_PLACEHOLDERS[kind]
    host.contentFill = BODY_INK
    host.placeholderFill = 'rgba(107, 114, 128, 0.75)'
    // Already wired — don't treat placeholder glyph as real cell content.
    if (host.placeholderText) {
      if (host.isPlaceholder) {
        obj.set({ text: placeholder, fill: host.placeholderFill })
        bindTextSizing(obj)
        continue
      }
      if (!(obj.text ?? '').trim()) {
        withPlaceholder(obj, placeholder, {
          contentFill: BODY_INK,
          placeholderFill: host.placeholderFill,
        })
      }
      bindTextSizing(obj)
      continue
    }
    const text = (obj.text ?? '').trim()
    if (!text) {
      withPlaceholder(obj, placeholder, {
        contentFill: BODY_INK,
        placeholderFill: host.placeholderFill,
      })
    } else {
      host.placeholderText = placeholder
      host.isPlaceholder = false
      host.__hadUserContent = true
      obj.set({ text, fill: BODY_INK })
      bindPlaceholderHandlers(obj)
    }
    // Placeholders call off('changed'); re-attach grow-height live reflow.
    bindTextSizing(obj)
  }
}

/**
 * Live hug while typing. Do NOT freeze/sync nest offsets here — Fabric's active
 * editor moves the textbox; freezing mid-edit captures bad offsets and leaves
 * the cell shifted until a later reflow (hover/select).
 */
function liveErdTextReflow(canvas: Canvas, root: ErdTableNode, textbox: Textbox) {
  const width = textbox.width ?? undefined
  applyTextSizing(textbox, width != null ? { width } : undefined)
  const withInit = textbox as Textbox & { initDimensions?: () => void }
  withInit.initDimensions?.()
  applyPartialLayout(canvas, root)
  commitErdRootSize(root)
  bakeFrameScale(root)
  settleErdAddButton(canvas, root)
  canvas.requestRenderAll()
}

/** After edit: layout now, then once more next frame after Fabric finishes exit. */
function settleErdAfterTextEdit(canvas: Canvas, root: ErdTableNode, textbox: Textbox) {
  const width = textbox.width ?? undefined
  applyTextSizing(textbox, width != null ? { width } : undefined)
  const withInit = textbox as Textbox & { initDimensions?: () => void }
  withInit.initDimensions?.()
  textbox.setCoords()
  syncSerializedRows(canvas, root)
  reflowErdTableNode(root)
  // Fabric often mutates the textbox one more time after `editing:exited`.
  // Second pass freezes nest offsets against final geometry (UML left-shift fix).
  requestAnimationFrame(() => {
    if (!root.canvas || !isERDTable(root)) return
    applyTextSizing(textbox, width != null ? { width: textbox.width ?? width } : undefined)
    withInit.initDimensions?.()
    reflowErdTableNode(root)
    if (root.canvas) {
      canvas.setActiveObject(root)
      setErdPlusVisible(root, true)
      canvas.requestRenderAll()
    }
  })
}

export function enterErdTableTextEdit(canvas: Canvas, root: ErdTableNode, textbox: Textbox) {
  if (textbox.isEditing) return
  for (const obj of canvas.getObjects()) {
    if (obj instanceof Textbox && obj.isEditing && obj !== textbox) exitErdTextEditing(obj)
  }
  clearPlaceholderOnEdit(textbox as PlaceholderTextbox)
  bindTextSizing(textbox)
  textbox.set({
    selectable: true,
    evented: true,
    editable: true,
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    hasBorders: false,
    splitByGrapheme: true,
  })
  const keyed = textbox as Textbox & {
    keysMap?: Record<number, string>
    keysMapRtl?: Record<number, string>
  }
  keyed.keysMap = { ...(keyed.keysMap ?? {}), 13: 'exitEditing' }
  keyed.keysMapRtl = { ...(keyed.keysMapRtl ?? {}), 13: 'exitEditing' }

  canvas.discardActiveObject()
  canvas.setActiveObject(textbox)
  canvas.requestRenderAll()

  requestAnimationFrame(() => {
    if (!textbox.canvas) return
    const handlePointerDown = (e: PointerEvent) => {
      if (!textbox.isEditing) return
      const hidden = (textbox as Textbox & { hiddenTextarea?: HTMLTextAreaElement | null })
        .hiddenTextarea
      const target = e.target as Node | null
      if (hidden && target && (target === hidden || hidden.contains(target))) return
      exitErdTextEditing(textbox)
    }
    const handleChange = () => {
      if (!textbox.isEditing || !root.canvas) return
      liveErdTextReflow(canvas, root, textbox)
    }
    const handleExit = () => {
      textbox.off('changed', handleChange)
      textbox.off('editing:exited', handleExit)
      document.removeEventListener('pointerdown', handlePointerDown, true)
      settleErdAfterTextEdit(canvas, root, textbox)
      if (root.canvas) {
        canvas.setActiveObject(root)
        setErdPlusVisible(root, true)
        canvas.requestRenderAll()
      }
    }
    textbox.on('changed', handleChange)
    textbox.on('editing:exited', handleExit)
    document.addEventListener('pointerdown', handlePointerDown, true)
    textbox.enterEditing()
    textbox.selectAll()
    canvas.requestRenderAll()
  })
}

export function addErdTableRow(root: FabricObject, prefill?: ERDTableRow): FabricObject | null {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isERDTable(root)) return null
  const body = findByRole(canvas, root, 'body')
  if (!body) return null
  const variant = root.erdTableVariant ?? ERD_TABLE_DEFAULT_VARIANT
  const cols = columnsForVariant(variant)
  const index = (root.erdRows ?? []).length
  const row = normalizeRow(prefill ?? { key: '', name: '', type: '', len: '' })
  const spec = makeStructuredRowSpec(cols, rowToData(row), index, {
    role: `row-body-${index}`,
    name: `Row ${index + 1}`,
    meta: { erdTableRole: 'row', erdTablePart: true },
  })
  const created = appendCompositionChild(canvas, body, spec, {
    stamp: stampErdPart,
  })
  reflowErdTableNode(root)
  setErdPlusVisible(root, true)
  return created
}

export function removeErdTableRow(root: FabricObject, index: number): boolean {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isERDTable(root)) return false
  const rows = nestDescendants(canvas, root).filter(
    (obj) =>
      (obj as NestedObject).shapeKind === 'frame' &&
      (obj as Tagged).erdRowIndex === index &&
      ((obj as Tagged).compositionRole?.startsWith('row-') ||
        (obj as Tagged).erdTableRole === 'row')
  )
  // Prefer row chrome frame that contains cells with this index
  let chrome: FabricObject | null = null
  for (const obj of nestDescendants(canvas, root)) {
    if ((obj as NestedObject).shapeKind !== 'frame') continue
    const role = (obj as Tagged).compositionRole
    if (role === `row-body-${index}` || role === `row-${index}`) {
      chrome = obj
      break
    }
  }
  if (!chrome) {
    const cell = nestDescendants(canvas, root).find(
      (o) => (o as Tagged).erdRowIndex === index && (o as Tagged).erdCellKind
    )
    if (cell) {
      const pid = (cell as NestedObject).parentId
      chrome =
        canvas.getObjects().find((o) => (o as NestedObject).objectId === pid) ?? null
    }
  }
  if (!chrome) return false
  const removeSet = new Set<FabricObject>([chrome, ...nestDescendants(canvas, chrome)])
  for (const obj of removeSet) canvas.remove(obj)

  // Reindex
  const remaining = nestDescendants(canvas, root).filter(
    (o) => typeof (o as Tagged).erdRowIndex === 'number'
  )
  const indexes = [...new Set(remaining.map((o) => (o as Tagged).erdRowIndex as number))].sort(
    (a, b) => a - b
  )
  indexes.forEach((oldIndex, newIndex) => {
    for (const obj of remaining) {
      if ((obj as Tagged).erdRowIndex === oldIndex) {
        ;(obj as Tagged).erdRowIndex = newIndex
        ;(obj as Tagged).structuredRowIndex = newIndex
      }
    }
  })
  void rows
  reflowErdTableNode(root)
  setErdPlusVisible(root, true)
  return true
}

export function setErdTableVariant(root: FabricObject, variant: ErdTableVariantId) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isERDTable(root)) return
  const node = root as ErdTableNode
  const left = root.left ?? 80
  const top = root.top ?? 80
  const width = root.width
  const nameBox = nestDescendants(canvas, root).find(
    (o) => (o as Tagged).structuredHeaderText
  ) as Textbox | undefined
  const name = nameBox?.text ?? 'Table'
  syncSerializedRows(canvas, node)
  const rows = [...(node.erdRows ?? [])]

  // Remove old tree
  const doomed = nestDescendants(canvas, root)
  for (const obj of doomed) canvas.remove(obj)
  canvas.remove(root)

  const created = createErdTableNode(canvas, {
    label: name,
    left,
    top,
    width,
    props: { rows, variant },
  })
  canvas.setActiveObject(created)
  canvas.requestRenderAll()
}

export type CreateErdTableOptions = CreateOptions & {
  variant?: ErdTableVariantId
}

export function createErdTableNode(
  canvas: Canvas,
  options: CreateErdTableOptions = {},
  explicit?: string
): ErdTableNode {
  const variant =
    (options.props?.variant as ErdTableVariantId | undefined) ??
    options.variant ??
    ERD_TABLE_DEFAULT_VARIANT
  const rows = readRows(options)
  const headerText = explicit ?? options.label ?? 'Table'
  const def = buildErdStructuredDef(variant)
  const spec = structuredNodeToCompSpec(def, {
    headerText,
    rows: rows.map(rowToData),
  })

  const left = typeof options.left === 'number' ? options.left : 80
  const top = typeof options.top === 'number' ? options.top : 80
  const { root } = buildDesignComposition(canvas, spec, {
    left,
    top,
    selectRoot: true,
    stamp: stampErdPart,
  })

  markConnectable(root, 'erd.table_entity')
  const node = root as ErdTableNode
  node.erdTable = true
  node.compoundNode = true
  node.erdTableVariant = variant
  node.erdRows = rows
  ;(root as FabricObject & { name?: string }).name = headerText
  // Root is connectable, not an authored part.
  delete (root as Tagged).erdTablePart
  delete (root as Tagged & { umlClassPart?: boolean }).umlClassPart

  for (const obj of nestDescendants(canvas, root)) stampErdPart(obj)

  attachERDTableBehavior(root)
  // Capture/build-for-placement has no canvas on the root yet — flushPendingComposition
  // finishes layout when the node is actually added.
  if (!isCapturingObjects() && root.canvas) {
    wireErdCellPlaceholders(canvas, root)
    reflowErdTableNodeDeferred(root)
    setErdPlusVisible(root, false)

    if (typeof options.left !== 'number') {
      centerObjectInViewport(canvas, root)
      reflowErdTableNode(root)
    }
  } else {
    ;(node as ErdTableNode & { __erdNeedsReflow?: boolean }).__erdNeedsReflow = true
    setErdPlusVisible(root, false)
  }

  return node
}

/** Palette / factory entry — matches old createERDTable signature. */
export function createERDTable(
  canvas: Canvas,
  options: CreateOptions = {},
  explicit?: string
) {
  return createErdTableNode(canvas, options, explicit)
}

export function getERDCell(object: FabricObject | undefined) {
  const tag = object as Tagged | undefined
  if (!tag?.erdCellKind) return null
  if (!(object instanceof Textbox)) return null
  return {
    kind: tag.erdCellKind,
    rowIndex: tag.erdRowIndex ?? 0,
    textbox: object as Textbox,
  }
}

export function updateERDTableCell(cell: Textbox, value: string) {
  const canvas = cell.canvas as Canvas | undefined
  if (!canvas) return
  const root = getConnectableRoot(canvas, cell)
  if (!root || !isERDTable(root)) return
  cell.set('text', value)
  const withInit = cell as Textbox & { initDimensions?: () => void }
  withInit.initDimensions?.()
  reflowErdTableNode(root)
  canvas.fire('object:modified', { target: root })
  canvas.requestRenderAll()
}

export function getERDTableCellAnchor(canvas: Canvas, cell: Textbox) {
  const rect = cell.getBoundingRect()
  const vpt = canvas.viewportTransform
  if (!vpt) {
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
  }
  const p1 = {
    x: rect.left * vpt[0] + rect.top * vpt[2] + vpt[4],
    y: rect.left * vpt[1] + rect.top * vpt[3] + vpt[5],
  }
  const p2 = {
    x: (rect.left + rect.width) * vpt[0] + (rect.top + rect.height) * vpt[2] + vpt[4],
    y: (rect.left + rect.width) * vpt[1] + (rect.top + rect.height) * vpt[3] + vpt[5],
  }
  const dom = canvas.getElement().getBoundingClientRect()
  return {
    left: dom.left + Math.min(p1.x, p2.x),
    top: dom.top + Math.min(p1.y, p2.y),
    width: Math.abs(p2.x - p1.x),
    height: Math.abs(p2.y - p1.y),
  }
}

function resolveErdRoot(
  canvas: Canvas,
  target: FabricObject | null | undefined
): ErdTableNode | null {
  if (!target) return null
  if (isERDTable(target) && !(target instanceof Group)) return target
  const root = getConnectableRoot(canvas, target)
  if (root && isERDTable(root) && !(root instanceof Group)) return root
  return null
}

function pointInSceneRect(
  pointer: { x: number; y: number },
  rect: { left: number; top: number; width: number; height: number }
) {
  return (
    pointer.x >= rect.left &&
    pointer.x <= rect.left + rect.width &&
    pointer.y >= rect.top &&
    pointer.y <= rect.top + rect.height
  )
}

/** Inflated root bounds so the outside + (and approach path) still count as hover. */
function erdHoverBounds(root: FabricObject) {
  const rect = root.getBoundingRect()
  return {
    left: rect.left - HOVER_PAD,
    top: rect.top - HOVER_PAD,
    width: rect.width + HOVER_PAD * 2,
    height: rect.height + HOVER_PAD + HOVER_PAD_BOTTOM,
  }
}

function erdAddButtonHitBounds(button: FabricObject) {
  const rect = button.getBoundingRect()
  return {
    left: rect.left - ADD_HIT_PAD,
    top: rect.top - ADD_HIT_PAD,
    width: rect.width + ADD_HIT_PAD * 2,
    height: rect.height + ADD_HIT_PAD * 2,
  }
}

function pointerNearErdAddButton(
  canvas: Canvas,
  root: FabricObject,
  pointer: { x: number; y: number }
) {
  const button = findErdAddButton(canvas, root)
  if (!button || button.visible === false) return false
  button.setCoords()
  return pointInSceneRect(pointer, erdAddButtonHitBounds(button))
}

/**
 * Resolve ERD root from Fabric hit target, or from pointer proximity when the
 * cursor is in the falloff zone / over the outside + (empty canvas gap).
 */
function resolveErdRootFromPointer(
  canvas: Canvas,
  target: FabricObject | null | undefined,
  pointer: { x: number; y: number } | null
): ErdTableNode | null {
  const fromTarget = resolveErdRoot(canvas, target)
  if (fromTarget) return fromTarget
  if (!pointer) return null

  let best: ErdTableNode | null = null
  let bestDist = Infinity
  for (const object of canvas.getObjects()) {
    if (!isERDTable(object) || object instanceof Group) continue
    const inHover = pointInSceneRect(pointer, erdHoverBounds(object))
    const nearAdd = pointerNearErdAddButton(canvas, object, pointer)
    if (!inHover && !nearAdd) continue
    const rect = object.getBoundingRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dist = (pointer.x - cx) ** 2 + (pointer.y - cy) ** 2
    if (dist < bestDist) {
      bestDist = dist
      best = object as ErdTableNode
    }
  }
  return best
}

function findErdAddButtonAtPointer(
  canvas: Canvas,
  root: ErdTableNode,
  pointer: { x: number; y: number }
): FabricObject | null {
  const button = findErdAddButton(canvas, root)
  if (!button || button.visible === false || !button.evented) return null
  button.setCoords()
  if (pointInSceneRect(pointer, erdAddButtonHitBounds(button))) return button
  return null
}

/** Editing + hover +/− for design-frame ERD tables. */
export function setupErdTableEditing(canvas: Canvas) {
  let hovered: ErdTableNode | null = null

  const syncPlus = () => {
    const active = canvas.getActiveObject()
    for (const object of canvas.getObjects()) {
      if (!isERDTable(object) || object instanceof Group) continue
      const related =
        object === active ||
        object === hovered ||
        (active != null && getConnectableRoot(canvas, active) === object)
      setErdPlusVisible(object, Boolean(related))
    }
  }

  const redirect = () => {
    const active = canvas.getActiveObject()
    if (!active || isERDTable(active)) return
    const root = getConnectableRoot(canvas, active)
    if (!root || !isERDTable(root) || root instanceof Group) return
    if (active instanceof Textbox && active.isEditing) return
    canvas.setActiveObject(root)
    canvas.requestRenderAll()
  }

  const onSel = () => {
    const editing = canvas.getObjects().find(
      (o) => o instanceof Textbox && o.isEditing && resolveErdRoot(canvas, o)
    ) as Textbox | undefined
    const active = canvas.getActiveObject()
    if (editing && active !== editing) exitErdTextEditing(editing)
    redirect()
    syncPlus()
  }

  const onMove = (opt: TPointerEventInfo) => {
    const pointer = canvas.getScenePoint(opt.e)
    const next = resolveErdRootFromPointer(
      canvas,
      opt.target as FabricObject | undefined,
      pointer
    )
    if (next === hovered) return
    hovered = next
    syncPlus()
  }

  const onDbl = (opt: TPointerEventInfo) => {
    const pointer = canvas.getScenePoint(opt.e)
    const root = resolveErdRootFromPointer(
      canvas,
      opt.target as FabricObject | undefined,
      pointer
    )
    if (!root) return
    const textbox =
      nestDescendants(canvas, root).find((obj): obj is Textbox => {
        if (!(obj instanceof Textbox)) return false
        const tag = obj as Tagged
        const editable =
          tag.structuredHeaderText ||
          tag.erdCellKind === 'key' ||
          tag.erdCellKind === 'name' ||
          tag.erdCellKind === 'type' ||
          tag.erdCellKind === 'len'
        if (!editable) return false
        obj.setCoords()
        return obj.containsPoint(pointer)
      }) ?? null
    if (!textbox) return
    enterErdTableTextEdit(canvas, root, textbox)
  }

  const onDown = (opt: TPointerEventInfo) => {
    const pointer = canvas.getScenePoint(opt.e)
    const target = opt.target as FabricObject | undefined
    const editing = canvas.getObjects().find(
      (o) => o instanceof Textbox && o.isEditing && resolveErdRoot(canvas, o)
    ) as Textbox | undefined
    if (editing && target !== editing) exitErdTextEditing(editing)

    let root = resolveErdRootFromPointer(canvas, target, pointer)
    if (!root) {
      const active = canvas.getActiveObject()
      if (active && isERDTable(active) && !(active instanceof Group)) root = active
      else return
    }

    // Add row — padded hit so the outside control is easy to click.
    const addBtn = findErdAddButtonAtPointer(canvas, root, pointer)
    if (addBtn) {
      opt.e?.preventDefault?.()
      hovered = root
      addErdTableRow(root)
      canvas.setActiveObject(root)
      setErdPlusVisible(root, true)
      return
    }
  }

  canvas.on('selection:created', onSel)
  canvas.on('selection:updated', onSel)
  canvas.on('selection:cleared', onSel)
  canvas.on('mouse:move', onMove)
  canvas.on('mouse:dblclick', onDbl)
  canvas.on('mouse:down', onDown)

  return () => {
    canvas.off('selection:created', onSel)
    canvas.off('selection:updated', onSel)
    canvas.off('selection:cleared', onSel)
    canvas.off('mouse:move', onMove)
    canvas.off('mouse:dblclick', onDbl)
    canvas.off('mouse:down', onDown)
  }
}

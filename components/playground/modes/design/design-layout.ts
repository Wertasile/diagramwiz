import { FabricObject, Point, Rect, type Canvas, type Textbox } from 'fabric'
import {
  ensureChildAboveParent,
  getNestChildren,
  getNestDescendants,
  placeTopLeft,
  syncSubtreePositions,
  writeNestOffset,
  type NestedObject,
} from '@/components/fabric-helper/nesting'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import {
  applyTextSizing,
  installTextBoxClip,
  isDesignTextbox,
  registerTextSizingLayoutHook,
  textSceneClip,
} from '@/components/fabric-helper/text-sizing'
import { getSelectedGridCell, setSelectedGridCell } from './grid-selection'

/** free = no auto-layout; column/row = flex (+ optional wrap); grid = tracks */
export type FrameLayoutMode = 'free' | 'column' | 'row' | 'grid'

export type SizeMode = 'fixed' | 'hug' | 'fill'

export type TrackSizing = 'fr' | 'percent' | 'fixed' | 'hug'

export type GridTrack = {
  sizing: TrackSizing
  /** fr count, percent 0–100, or px for fixed. Ignored for hug. */
  value: number
}

export type AxisSize = {
  widthMode: SizeMode
  heightMode: SizeMode
  minWidth: number | null
  maxWidth: number | null
  minHeight: number | null
  maxHeight: number | null
}

export type FrameLayout = {
  mode: FrameLayoutMode
  /** Wrap flex lines (column/row only). */
  wrap: boolean
  columns: number
  rows: number
  columnTracks: GridTrack[]
  rowTracks: GridTrack[]
  /** Show subtle column/row guides on the frame. */
  showGridLines: boolean
  gapX: number
  gapY: number
  /** Horizontal pair convenience (mirrors left/right when uniform). */
  paddingX: number
  /** Vertical pair convenience (mirrors top/bottom when uniform). */
  paddingY: number
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  align: 'start' | 'center' | 'end' | 'stretch'
  justify: 'start' | 'center' | 'end' | 'space-between'
  widthMode: SizeMode
  heightMode: SizeMode
  minWidth: number | null
  maxWidth: number | null
  minHeight: number | null
  maxHeight: number | null
  clipContent: boolean
}

export function defaultTrack(sizing: TrackSizing = 'fr', value = 1): GridTrack {
  return { sizing, value }
}

export function ensureTracks(count: number, existing?: GridTrack[] | null): GridTrack[] {
  const next = (existing ?? []).map((track) => ({
    sizing: (['fr', 'percent', 'fixed', 'hug'] as TrackSizing[]).includes(track.sizing)
      ? track.sizing
      : ('fr' as TrackSizing),
    value: typeof track.value === 'number' && Number.isFinite(track.value) ? track.value : 1,
  }))
  while (next.length < count) next.push(defaultTrack())
  return next.slice(0, Math.max(1, count))
}

export const DEFAULT_FRAME_LAYOUT: FrameLayout = {
  mode: 'free',
  wrap: false,
  columns: 2,
  rows: 2,
  columnTracks: [defaultTrack(), defaultTrack()],
  rowTracks: [defaultTrack(), defaultTrack()],
  showGridLines: true,
  gapX: 10,
  gapY: 10,
  paddingX: 0,
  paddingY: 0,
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  align: 'start',
  justify: 'start',
  widthMode: 'fixed',
  heightMode: 'fixed',
  minWidth: null,
  maxWidth: null,
  minHeight: null,
  maxHeight: null,
  clipContent: true,
}

const AXIS_PROPS = ['axisSize'] as const

function registerAxisProperties() {
  const current = FabricObject.customProperties ?? []
  FabricObject.customProperties = Array.from(new Set([...current, ...AXIS_PROPS]))
}

registerAxisProperties()

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function emptyAxisSize(): AxisSize {
  return {
    widthMode: 'fixed',
    heightMode: 'fixed',
    minWidth: null,
    maxWidth: null,
    minHeight: null,
    maxHeight: null,
  }
}

function axisFromLayout(layout: FrameLayout): AxisSize {
  return {
    widthMode: layout.widthMode,
    heightMode: layout.heightMode,
    minWidth: layout.minWidth,
    maxWidth: layout.maxWidth,
    minHeight: layout.minHeight,
    maxHeight: layout.maxHeight,
  }
}

type AxisHost = FabricObject & {
  axisSize?: Partial<AxisSize>
  shapeKind?: string
  textSizing?: 'fixed' | 'grow-width' | 'grow-height'
  gridCol?: number
  gridRow?: number
  layout?: FrameLayout
  isContainer?: boolean
  umlClassNode?: boolean
  diagramContainer?: boolean
  erdTable?: boolean
}

/** Design frames, plus diagram roots that keep a FrameLayout (e.g. UML class / ERD / containers). */
export function isLayoutFrame(object: FabricObject | null | undefined): boolean {
  if (!object) return false
  const host = object as AxisHost
  if (host.shapeKind === 'frame') return true
  if (host.umlClassNode && host.layout) return true
  if (host.erdTable && host.layout) return true
  if (host.diagramContainer && host.layout) return true
  if (host.isContainer && host.layout && typeof host.shapeKind === 'string' && host.shapeKind.startsWith('cls.')) {
    return true
  }
  return false
}

export function readGridCell(object: FabricObject): { col: number; row: number } | null {
  const host = object as AxisHost
  if (
    typeof host.gridCol !== 'number' ||
    !Number.isFinite(host.gridCol) ||
    typeof host.gridRow !== 'number' ||
    !Number.isFinite(host.gridRow)
  ) {
    return null
  }
  return {
    col: Math.max(0, Math.round(host.gridCol)),
    row: Math.max(0, Math.round(host.gridRow)),
  }
}

export function writeGridCell(object: FabricObject, col: number, row: number) {
  const host = object as AxisHost
  host.gridCol = Math.max(0, Math.round(col))
  host.gridRow = Math.max(0, Math.round(row))
}

export function clearGridCell(object: FabricObject) {
  const host = object as AxisHost
  delete host.gridCol
  delete host.gridRow
}

function impliedTextAxis(object: AxisHost): AxisSize {
  const base = emptyAxisSize()
  if (object.textSizing === 'grow-width') {
    base.widthMode = 'hug'
    base.heightMode = 'hug'
  } else if (object.textSizing === 'fixed') {
    base.widthMode = 'fixed'
    base.heightMode = 'fixed'
  } else if (object.shapeKind === 'textbox') {
    base.widthMode = 'fixed'
    base.heightMode = 'hug'
  }
  return base
}

/** Per-axis sizing. Frames read `layout`. Everything else reads `axisSize`. */
export function readAxisSize(object: FabricObject): AxisSize {
  if (isLayoutFrame(object)) {
    return axisFromLayout(getFrameLayout(object))
  }
  const stored = (object as AxisHost).axisSize
  if (!stored) return impliedTextAxis(object as AxisHost)
  const implied = impliedTextAxis(object as AxisHost)
  return {
    widthMode: stored.widthMode ?? implied.widthMode,
    heightMode: stored.heightMode ?? implied.heightMode,
    minWidth: finiteOrNull(stored.minWidth),
    maxWidth: finiteOrNull(stored.maxWidth),
    minHeight: finiteOrNull(stored.minHeight),
    maxHeight: finiteOrNull(stored.maxHeight),
  }
}

export function writeAxisSize(object: FabricObject, patch: Partial<AxisSize>) {
  if (isLayoutFrame(object)) {
    setFrameLayout(object, patch)
    return
  }
  const current = readAxisSize(object)
  ;(object as AxisHost).axisSize = { ...current, ...patch }
}

export function isAutoLayoutMode(mode: FrameLayoutMode) {
  return mode !== 'free'
}

export function parentFrame(canvas: Canvas, object: FabricObject): FabricObject | null {
  const parentId = (object as NestedObject).parentId
  if (!parentId) return null
  const parent = canvas.getObjects().find((item) => (item as NestedObject).objectId === parentId)
  if (!parent || !isLayoutFrame(parent)) return null
  return parent
}

export function parentIsAutoLayout(canvas: Canvas, object: FabricObject) {
  const parent = parentFrame(canvas, object)
  if (!parent) return false
  return isAutoLayoutMode(getFrameLayout(parent).mode)
}

export function clampAxis(value: number, min: number | null, max: number | null) {
  let next = value
  if (min != null) next = Math.max(next, min)
  if (max != null) next = Math.min(next, max)
  return Math.max(1, next)
}

export type FrameObject = NestedObject & {
  layout?: FrameLayout
  name?: string
}

export function getFrameLayout(frame: FabricObject): FrameLayout {
  const raw = (frame as FrameObject).layout
  return normalizeFrameLayout(raw)
}

export function normalizeFrameLayout(
  layout?: Partial<FrameLayout> | null,
  patch?: Partial<FrameLayout> | null,
): FrameLayout {
  const merged = { ...DEFAULT_FRAME_LAYOUT, ...(layout ?? {}) }
  const raw = (layout ?? {}) as Record<string, unknown>
  const legacyMode = typeof raw.mode === 'string' ? raw.mode : undefined
  const legacyDirection = raw.direction === 'row' || raw.direction === 'column' ? raw.direction : undefined
  // Migrate legacy shape { mode: 'flex', direction }
  if (legacyMode === 'flex') {
    merged.mode = legacyDirection === 'row' ? 'row' : 'column'
  }
  // Migrate former wrap mode → row + wrap
  if (legacyMode === 'wrap') {
    merged.mode = 'row'
    merged.wrap = true
  }
  if (merged.mode !== 'free' && merged.mode !== 'column' && merged.mode !== 'row' && merged.mode !== 'grid') {
    merged.mode = 'free'
  }
  merged.wrap = Boolean(merged.wrap) && (merged.mode === 'column' || merged.mode === 'row')
  if (merged.mode === 'grid') {
    // Explicit Eye toggle wins; otherwise keep stored flag (default true for new grids).
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'showGridLines')) {
      merged.showGridLines = Boolean(patch.showGridLines)
    } else {
      merged.showGridLines = merged.showGridLines !== false
    }
  } else {
    merged.showGridLines = false
  }
  merged.columns = Math.max(1, Math.round(Number(merged.columns) || 2))
  merged.rows = Math.max(1, Math.round(Number(merged.rows) || 2))
  merged.columnTracks = ensureTracks(merged.columns, merged.columnTracks)
  merged.rowTracks = ensureTracks(merged.rows, merged.rowTracks)
  if (typeof (layout as { gap?: number } | null | undefined)?.gap === 'number') {
    const g = (layout as { gap: number }).gap
    if (merged.gapX === DEFAULT_FRAME_LAYOUT.gapX) merged.gapX = g
    if (merged.gapY === DEFAULT_FRAME_LAYOUT.gapY) merged.gapY = g
  }
  if (typeof (layout as { padding?: number } | null | undefined)?.padding === 'number') {
    const p = (layout as { padding: number }).padding
    if (merged.paddingX === 0) merged.paddingX = p
    if (merged.paddingY === 0) merged.paddingY = p
  }
  return syncPaddingFields(merged, patch ?? layout ?? undefined)
}

/** Keep paddingX/Y and per-side paddings consistent after merges/patches. */
export function syncPaddingFields(
  layout: FrameLayout,
  patch?: Partial<FrameLayout> | null,
): FrameLayout {
  const next = { ...layout }
  const finite = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback

  const raw = (patch ?? {}) as Partial<FrameLayout>
  const hasPairX = raw.paddingX != null
  const hasPairY = raw.paddingY != null
  const hasSide =
    raw.paddingTop != null ||
    raw.paddingRight != null ||
    raw.paddingBottom != null ||
    raw.paddingLeft != null

  next.paddingTop = finite(next.paddingTop, 0)
  next.paddingRight = finite(next.paddingRight, 0)
  next.paddingBottom = finite(next.paddingBottom, 0)
  next.paddingLeft = finite(next.paddingLeft, 0)
  next.paddingX = finite(next.paddingX, next.paddingLeft)
  next.paddingY = finite(next.paddingY, next.paddingTop)

  // Legacy layouts only had paddingX/Y — seed sides once when all sides are still 0.
  const sidesUnset =
    next.paddingTop === 0 &&
    next.paddingRight === 0 &&
    next.paddingBottom === 0 &&
    next.paddingLeft === 0
  if (!hasSide && sidesUnset && (next.paddingX > 0 || next.paddingY > 0)) {
    next.paddingLeft = next.paddingRight = next.paddingX
    next.paddingTop = next.paddingBottom = next.paddingY
  }

  // Pair edits drive both sides unless an explicit side was also patched.
  if (hasPairX && raw.paddingLeft == null && raw.paddingRight == null) {
    next.paddingLeft = next.paddingX
    next.paddingRight = next.paddingX
  }
  if (hasPairY && raw.paddingTop == null && raw.paddingBottom == null) {
    next.paddingTop = next.paddingY
    next.paddingBottom = next.paddingY
  }

  // Side edits refresh pair convenience values (H/V fields show the start-edge value when mixed).
  if (hasSide || !hasPairX) next.paddingX = next.paddingLeft
  if (hasSide || !hasPairY) next.paddingY = next.paddingTop
  return next
}

export function paddingAxis(layout: FrameLayout) {
  return {
    x: layout.paddingLeft + layout.paddingRight,
    y: layout.paddingTop + layout.paddingBottom,
  }
}

export function setFrameLayout(frame: FabricObject, patch: Partial<FrameLayout>) {
  const current = getFrameLayout(frame)
  const incoming =
    patch.mode === 'grid' && current.mode !== 'grid' && patch.showGridLines == null
      ? { ...patch, showGridLines: true }
      : patch
  const next = normalizeFrameLayout({ ...current, ...incoming }, incoming)
  if (patch.columns != null || patch.columnTracks != null) {
    next.columnTracks = ensureTracks(next.columns, patch.columnTracks ?? current.columnTracks)
  }
  if (patch.rows != null || patch.rowTracks != null) {
    next.rowTracks = ensureTracks(next.rows, patch.rowTracks ?? current.rowTracks)
  }
  ;(frame as FrameObject).layout = next
}

export function frameContentBox(frame: FabricObject, layout?: FrameLayout) {
  const L = layout ?? getFrameLayout(frame)
  const tl = frame.getPointByOrigin('left', 'top')
  const w = Math.max(0, frame.getScaledWidth())
  const h = Math.max(0, frame.getScaledHeight())
  const pad = paddingAxis(L)
  return {
    left: tl.x + L.paddingLeft,
    top: tl.y + L.paddingTop,
    width: Math.max(0, w - pad.x),
    height: Math.max(0, h - pad.y),
  }
}

/** Scene-space grid track lines for guides (content box only). */
export type GridCellRect = {
  col: number
  row: number
  left: number
  top: number
  width: number
  height: number
}

export type GridGutterRect = {
  index: number
  axis: 'x' | 'y'
  left: number
  top: number
  width: number
  height: number
  value: number
}

export type GridGuideGeometry = {
  box: { left: number; top: number; width: number; height: number }
  colW: number[]
  rowH: number[]
  /** Midpoints of gutters (legacy line guides). */
  vertical: number[]
  horizontal: number[]
  cells: GridCellRect[]
  guttersX: GridGutterRect[]
  guttersY: GridGutterRect[]
  gapX: number
  gapY: number
}

export function getGridGuideGeometry(
  canvas: Canvas,
  frame: FabricObject,
  layout?: FrameLayout
): GridGuideGeometry | null {
  const L = layout ?? getFrameLayout(frame)
  if (L.mode !== 'grid') return null
  const cols = Math.max(1, Math.round(L.columns || 2))
  const rows = Math.max(1, Math.round(L.rows || 1))
  const columnTracks = ensureTracks(cols, L.columnTracks)
  const rowTracks = ensureTracks(rows, L.rowTracks)
  const children = frameChildren(canvas, frame)
  const contentCol = Array.from({ length: cols }, () => 1)
  const contentRow = Array.from({ length: rows }, () => 1)
  children.forEach((child, index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    if (row >= rows) return
    contentCol[col] = Math.max(contentCol[col], Math.max(1, child.getScaledWidth()))
    contentRow[row] = Math.max(contentRow[row], Math.max(1, child.getScaledHeight()))
  })
  const box = frameContentBox(frame, L)
  const gapX = Math.max(0, L.gapX)
  const gapY = Math.max(0, L.gapY)
  const gapXTotal = gapX * Math.max(0, cols - 1)
  const gapYTotal = gapY * Math.max(0, rows - 1)
  const colW = resolveTrackSizes(columnTracks, box.width, gapXTotal, contentCol, L.widthMode === 'hug')
  const rowH = resolveTrackSizes(rowTracks, box.height, gapYTotal, contentRow, L.heightMode === 'hug')

  const colLeft: number[] = []
  let x = box.left
  for (let c = 0; c < cols; c++) {
    colLeft.push(x)
    x += colW[c] + (c < cols - 1 ? gapX : 0)
  }
  const rowTop: number[] = []
  let y = box.top
  for (let r = 0; r < rows; r++) {
    rowTop.push(y)
    y += rowH[r] + (r < rows - 1 ? gapY : 0)
  }

  const cells: GridCellRect[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        col: c,
        row: r,
        left: colLeft[c],
        top: rowTop[r],
        width: colW[c],
        height: rowH[r],
      })
    }
  }

  const guttersX: GridGutterRect[] = []
  const vertical: number[] = []
  for (let i = 0; i < cols - 1; i++) {
    const left = colLeft[i] + colW[i]
    guttersX.push({
      index: i,
      axis: 'x',
      left,
      top: box.top,
      width: gapX,
      height: box.height,
      value: gapX,
    })
    vertical.push(left + gapX / 2)
  }

  const guttersY: GridGutterRect[] = []
  const horizontal: number[] = []
  for (let i = 0; i < rows - 1; i++) {
    const top = rowTop[i] + rowH[i]
    guttersY.push({
      index: i,
      axis: 'y',
      left: box.left,
      top,
      width: box.width,
      height: gapY,
      value: gapY,
    })
    horizontal.push(top + gapY / 2)
  }

  return { box, colW, rowH, vertical, horizontal, cells, guttersX, guttersY, gapX, gapY }
}

function placeChildTopLeft(child: FabricObject, x: number, y: number) {
  placeTopLeft(child, x, y)
}

function syncNestOffset(child: FabricObject, frame: FabricObject) {
  writeNestOffset(child, frame)
}

function sizeChildTo(child: FabricObject, targetW?: number, targetH?: number) {
  const cw = Math.max(1, child.getScaledWidth())
  const ch = Math.max(1, child.getScaledHeight())
  if (typeof targetW === 'number' && targetW > 0) {
    child.set({ scaleX: (child.scaleX || 1) * (targetW / cw) })
  }
  if (typeof targetH === 'number' && targetH > 0) {
    child.set({ scaleY: (child.scaleY || 1) * (targetH / ch) })
  }
  child.setCoords()
}

/**
 * Keep each direct child above its frame without sending the frame to canvas-back
 * (that was yanking nested frames out of their parents).
 */
export function stackFrameBehindChildren(canvas: Canvas, frame: FabricObject) {
  const parentId = (frame as NestedObject).objectId
  if (!parentId) return
  const children = getNestChildren(canvas, parentId)
  const ordered = [...children].sort(
    (a, b) => canvas.getObjects().indexOf(a) - canvas.getObjects().indexOf(b)
  )
  for (const child of ordered) {
    ensureChildAboveParent(canvas, frame, child)
  }
}

type ClipRect = Rect & { absolutePositioned?: boolean }

type SceneRect = { left: number; top: number; width: number; height: number }

/** Integer-expand clip so AA at the mask edge does not soft-mask glyph interiors. */
function snapClipRect(left: number, top: number, width: number, height: number) {
  const l = Math.floor(left)
  const t = Math.floor(top)
  const r = Math.ceil(left + width)
  const b = Math.ceil(top + height)
  return {
    left: l,
    top: t,
    width: Math.max(1, r - l),
    height: Math.max(1, b - t),
  }
}

function sceneBounds(object: FabricObject): SceneRect {
  const tl = object.getPointByOrigin('left', 'top')
  return {
    left: tl.x,
    top: tl.y,
    width: Math.max(1, object.getScaledWidth()),
    height: Math.max(1, object.getScaledHeight()),
  }
}

/**
 * Absolute frame clips force Fabric through a clipped paint path that softens
 * canvas text even when the object sits well inside the frame. Skip the frame
 * clip while the child is contained (ε for float noise); keep clipping on overflow.
 */
function isFullyInsideFrame(inner: SceneRect, outer: SceneRect, epsilon = 1) {
  return (
    inner.left >= outer.left - epsilon &&
    inner.top >= outer.top - epsilon &&
    inner.left + inner.width <= outer.left + outer.width + epsilon &&
    inner.top + inner.height <= outer.top + outer.height + epsilon
  )
}

function applyClipToObject(child: FabricObject, left: number, top: number, width: number, height: number) {
  // Fabric defaults origin to center; clip left/top are the frame's top-left, so force left/top.
  const snapped = snapClipRect(left, top, width, height)
  const clipProps = {
    left: snapped.left,
    top: snapped.top,
    width: snapped.width,
    height: snapped.height,
    originX: 'left' as const,
    originY: 'top' as const,
    absolutePositioned: true,
    strokeWidth: 0,
  }
  const existing = child.clipPath as ClipRect | undefined
  if (existing && existing instanceof Rect && existing.absolutePositioned) {
    existing.set(clipProps)
    existing.setCoords()
  } else {
    child.clipPath = new Rect({
      ...clipProps,
      inverted: false,
      evented: false,
      selectable: false,
    })
  }
  child.dirty = true
  child.setCoords()
}

function clearClip(child: FabricObject) {
  if (child.clipPath) {
    child.clipPath = undefined
    child.dirty = true
    child.setCoords()
  }
}

function intersectScene(a: SceneRect | null, b: SceneRect | null): SceneRect | null {
  if (!a) return b
  if (!b) return a
  const left = Math.max(a.left, b.left)
  const top = Math.max(a.top, b.top)
  const right = Math.min(a.left + a.width, b.left + b.width)
  const bottom = Math.min(a.top + a.height, b.top + b.height)
  return {
    left,
    top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  }
}

/** Frame clip, text-box clip, or their intersection. A text-only clip stays local so it follows the object. */
function setResolvedClip(child: FabricObject, frameClip: SceneRect | null) {
  // Prefer no absolute clip while fully inside — keeps idle text sharp; overflow still clips.
  let effectiveFrame = frameClip
  if (frameClip && isFullyInsideFrame(sceneBounds(child), frameClip)) {
    effectiveFrame = null
  }

  const own = textSceneClip(child)
  const hit = intersectScene(effectiveFrame, own)
  if (!hit || hit.width <= 0 || hit.height <= 0) {
    clearClip(child)
    installTextBoxClip(child)
    return
  }
  if (effectiveFrame) {
    applyClipToObject(child, hit.left, hit.top, hit.width, hit.height)
    return
  }
  clearClip(child)
  installTextBoxClip(child)
}

/**
 * Clip every descendant to the intersection of ancestor frames that have clipContent.
 * Updates clip rects in place so drag stays smooth.
 */
export function syncFrameClips(canvas: Canvas, frame: FabricObject) {
  const parentId = (frame as NestedObject).objectId
  if (!parentId) return

  const syncOne = (host: FabricObject) => {
    const layout = getFrameLayout(host)
    const hostId = (host as NestedObject).objectId
    if (!hostId) return
    const tl = host.getPointByOrigin('left', 'top')
    const w = host.getScaledWidth()
    const h = host.getScaledHeight()
    const children = getNestChildren(canvas, hostId)

    for (const child of children) {
      if ((child as NestedObject).shapeKind === 'frame') {
        // Frame chrome stays unclipped; recurse so grandchildren still clip.
        setResolvedClip(child, null)
        syncOne(child)
        continue
      }
      if (!layout.clipContent) {
        // Still may be clipped by an ancestor — clear only this host's responsibility
        // by re-applying deepest clipping host below.
        setResolvedClip(child, null)
      } else {
        setResolvedClip(child, { left: tl.x, top: tl.y, width: w, height: h })
      }
    }
  }

  syncOne(frame)

  // Re-apply deepest clip for each descendant (innermost clipping ancestor wins visually
  // when we set clip to the deepest frame that has clipContent).
  const descendants = getNestDescendants(canvas, parentId)
  for (const child of descendants) {
    // Nested frames keep their own fill/stroke unclipped; they clip their content instead.
    if ((child as NestedObject).shapeKind === 'frame') {
      setResolvedClip(child, null)
      continue
    }
    // Floating controls (e.g. ERD add-row outside the stroke) must not be clipped.
    if (hasSkipAutoLayoutAncestor(canvas, child)) {
      setResolvedClip(child, null)
      continue
    }
    const clipHost = findDeepestClipHost(canvas, child)
    if (!clipHost) {
      setResolvedClip(child, null)
      continue
    }
    const tl = clipHost.getPointByOrigin('left', 'top')
    setResolvedClip(child, {
      left: tl.x,
      top: tl.y,
      width: clipHost.getScaledWidth(),
      height: clipHost.getScaledHeight(),
    })
  }
}

function hasSkipAutoLayoutAncestor(canvas: Canvas, child: FabricObject): boolean {
  let current: NestedObject | undefined = child as NestedObject
  const guard = new Set<string>()
  while (current) {
    if ((current as FabricObject & { skipAutoLayout?: boolean }).skipAutoLayout) return true
    const pid = current.parentId
    if (!pid || guard.has(pid)) break
    guard.add(pid)
    current = canvas.getObjects().find((o) => (o as NestedObject).objectId === pid) as
      | NestedObject
      | undefined
  }
  return false
}

function findDeepestClipHost(canvas: Canvas, child: FabricObject): FabricObject | null {
  let deepest: FabricObject | null = null
  let current: NestedObject | undefined = child as NestedObject
  const guard = new Set<string>()
  while (current?.parentId) {
    if (guard.has(current.parentId)) break
    guard.add(current.parentId)
    const parent = canvas.getObjects().find((o) => (o as NestedObject).objectId === current!.parentId)
    if (!parent) break
    if ((parent as NestedObject).shapeKind === 'frame' && getFrameLayout(parent).clipContent) {
      deepest = parent
    }
    current = parent as NestedObject
  }
  return deepest
}

/** Live update while dragging a frame: positions already synced; refresh clips only. */
export function syncClipsForMovedFrame(canvas: Canvas, frame: FabricObject) {
  const id = (frame as NestedObject).objectId
  if (!id) return
  // Nested frame chrome (fill/stroke) must paint fully — never clip the frame itself
  // to an ancestor. Content inside the frame is clipped via syncFrameClips.
  if ((frame as NestedObject).shapeKind === 'frame') {
    frame.set({ objectCaching: false })
  }
  setResolvedClip(frame, null)
  syncFrameClips(canvas, frame)
}

function frameChildren(canvas: Canvas, frame: FabricObject) {
  const parentId = (frame as NestedObject).objectId
  if (!parentId) return [] as FabricObject[]
  const children = getNestChildren(canvas, parentId).filter(
    (child) => !(child as FabricObject & { skipAutoLayout?: boolean }).skipAutoLayout
  )
  children.sort((a, b) => canvas.getObjects().indexOf(a) - canvas.getObjects().indexOf(b))
  return children
}

function dropEmptyHug(canvas: Canvas, frame: FabricObject, layout: FrameLayout) {
  const children = frameChildren(canvas, frame)
  if (children.length > 0) return layout
  if (layout.widthMode !== 'hug' && layout.heightMode !== 'hug') return layout
  setFrameLayout(frame, {
    widthMode: layout.widthMode === 'hug' ? 'fixed' : layout.widthMode,
    heightMode: layout.heightMode === 'hug' ? 'fixed' : layout.heightMode,
  })
  return getFrameLayout(frame)
}

function setFrameBox(frame: FabricObject, layout: FrameLayout, width?: number, height?: number) {
  const tl = frame.getPointByOrigin('left', 'top')
  const curW = Math.max(1, frame.getScaledWidth())
  const curH = Math.max(1, frame.getScaledHeight())
  if (typeof width === 'number') {
    const next = clampAxis(width, layout.minWidth, layout.maxWidth)
    frame.set({ scaleX: (frame.scaleX || 1) * (next / curW) })
  }
  if (typeof height === 'number') {
    const next = clampAxis(height, layout.minHeight, layout.maxHeight)
    frame.set({ scaleY: (frame.scaleY || 1) * (next / curH) })
  }
  frame.setPositionByOrigin(new Point(tl.x, tl.y), 'left', 'top')
  frame.setCoords()
}

function hugFree(frame: FabricObject, children: FabricObject[], layout: FrameLayout) {
  if (children.length === 0) return
  if (layout.widthMode !== 'hug' && layout.heightMode !== 'hug') return
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const child of children) {
    const ctl = child.getPointByOrigin('left', 'top')
    minX = Math.min(minX, ctl.x)
    minY = Math.min(minY, ctl.y)
    maxX = Math.max(maxX, ctl.x + child.getScaledWidth())
    maxY = Math.max(maxY, ctl.y + child.getScaledHeight())
  }
  const pad = paddingAxis(layout)
  const nextW = clampAxis(maxX - minX + pad.x, layout.minWidth, layout.maxWidth)
  const nextH = clampAxis(maxY - minY + pad.y, layout.minHeight, layout.maxHeight)
  const curW = Math.max(1, frame.getScaledWidth())
  const curH = Math.max(1, frame.getScaledHeight())
  const nextLeft = minX - layout.paddingLeft
  const nextTop = minY - layout.paddingTop
  if (layout.widthMode === 'hug') {
    frame.set({ left: nextLeft, scaleX: (frame.scaleX || 1) * (nextW / curW) })
  }
  if (layout.heightMode === 'hug') {
    frame.set({ top: nextTop, scaleY: (frame.scaleY || 1) * (nextH / curH) })
  }
  frame.setCoords()
}

type FlowItem = {
  child: FabricObject
  w: number
  h: number
  axis: AxisSize
}

function flowItems(children: FabricObject[]): FlowItem[] {
  return children.map((child) => ({
    child,
    w: Math.max(1, child.getScaledWidth()),
    h: Math.max(1, child.getScaledHeight()),
    axis: readAxisSize(child),
  }))
}

function modeOnAxis(mode: SizeMode, parentHugs: boolean): SizeMode {
  if (mode === 'fill' && parentHugs) return 'hug'
  return mode
}

function commitFlowItem(canvas: Canvas, item: FlowItem, stack: Set<string>) {
  const { child, axis } = item
  const w = clampAxis(item.w, axis.minWidth, axis.maxWidth)
  const h = clampAxis(item.h, axis.minHeight, axis.maxHeight)
  item.w = w
  item.h = h
  if (isDesignTextbox(child)) {
    const text = child as Textbox
    const sizing = (text as AxisHost).textSizing ?? 'grow-height'
    const widthConstrained = axis.widthMode === 'fill' || axis.widthMode === 'fixed'
    // Fill/fixed width always wraps at the layout-assigned width (never grow-width unwrap).
    if (sizing === 'grow-width' && !widthConstrained) {
      applyTextSizing(text)
    } else if (sizing === 'grow-height' || (axis.heightMode === 'hug' && widthConstrained)) {
      applyTextSizing(text, { width: w })
      if (axis.heightMode !== 'hug') {
        text.set({ height: h })
        installTextBoxClip(text)
      }
    } else {
      applyTextSizing(text, { width: w, height: h })
    }
    // Trust layout width for fill/fixed so Fabric dynamicMinWidth cannot overflow the frame.
    if (widthConstrained) {
      item.w = w
      item.h = Math.max(1, text.getScaledHeight())
    } else {
      item.w = Math.max(1, text.getScaledWidth())
      item.h = Math.max(1, text.getScaledHeight())
    }
    text.setCoords()
    return
  }
  const beforeW = child.getScaledWidth()
  const beforeH = child.getScaledHeight()
  sizeChildTo(child, w, h)
  if ((child as AxisHost).shapeKind === 'frame') {
    if (Math.abs(beforeW - child.getScaledWidth()) > 0.5 || Math.abs(beforeH - child.getScaledHeight()) > 0.5) {
      layoutFrame(canvas, child, stack)
      item.w = Math.max(1, child.getScaledWidth())
      item.h = Math.max(1, child.getScaledHeight())
    }
  }
}

function linesOf(items: FlowItem[], isRow: boolean, wrap: boolean, limit: number, gapMain: number) {
  const lines: FlowItem[][] = []
  if (!wrap) {
    lines.push(items)
    return lines
  }
  let line: FlowItem[] = []
  let used = 0
  for (const item of items) {
    const span = isRow ? item.w : item.h
    if (line.length && used + gapMain + span > limit + 0.5) {
      lines.push(line)
      line = [item]
      used = span
    } else {
      if (line.length) used += gapMain
      used += span
      line.push(item)
    }
  }
  if (line.length) lines.push(line)
  return lines
}

function resolveLine(line: FlowItem[], isRow: boolean, innerMain: number, innerCross: number, gapMain: number, parentHugsMain: boolean, parentHugsCross: boolean, stretch: boolean) {
  let reserved = Math.max(0, line.length - 1) * gapMain
  const fills: FlowItem[] = []
  for (const item of line) {
    const mode = modeOnAxis(isRow ? item.axis.widthMode : item.axis.heightMode, parentHugsMain)
    if (mode === 'fill') fills.push(item)
    else reserved += isRow ? item.w : item.h
  }
  const share = fills.length ? Math.max(0, innerMain - reserved) / fills.length : 0
  for (const item of fills) {
    const next = clampAxis(share, isRow ? item.axis.minWidth : item.axis.minHeight, isRow ? item.axis.maxWidth : item.axis.maxHeight)
    if (isRow) item.w = next
    else item.h = next
  }
  let crossMax = 0
  for (const item of line) {
    crossMax = Math.max(crossMax, isRow ? item.h : item.w)
  }
  // Fixed parent: fill/stretch to the content-box cross size (padding already subtracted).
  // Do NOT max() with prior child sizes — a previous fill width would prevent shrinking when padding grows.
  // Hug parent: fill demotes to hug; stretch sizes to the tallest sibling.
  const crossTarget = parentHugsCross ? Math.max(1, crossMax) : innerCross
  for (const item of line) {
    const mode = modeOnAxis(isRow ? item.axis.heightMode : item.axis.widthMode, parentHugsCross)
    if (mode === 'fill' || stretch) {
      const next = clampAxis(crossTarget, isRow ? item.axis.minHeight : item.axis.minWidth, isRow ? item.axis.maxHeight : item.axis.maxWidth)
      if (isRow) item.h = next
      else item.w = next
    }
  }
}

function placeLines(
  canvas: Canvas,
  frame: FabricObject,
  lines: FlowItem[][],
  layout: FrameLayout,
  box: { left: number; top: number; width: number; height: number },
  isRow: boolean
) {
  const gapMain = isRow ? layout.gapX : layout.gapY
  const gapCross = isRow ? layout.gapY : layout.gapX
  const innerMain = isRow ? box.width : box.height
  const boxCross = isRow ? box.height : box.width
  // One line (typical non-wrap): align against the full content box.
  // Multiple wrap lines: align within each line's cross size so columns stay packed.
  const useBoxCross = lines.length <= 1
  let crossCursor = 0
  for (const line of lines) {
    let mainSpan = 0
    let crossMax = 0
    for (let i = 0; i < line.length; i++) {
      mainSpan += isRow ? line[i].w : line[i].h
      if (i < line.length - 1) mainSpan += gapMain
      crossMax = Math.max(crossMax, isRow ? line[i].h : line[i].w)
    }
    const alignCross = useBoxCross ? boxCross : crossMax
    const free = Math.max(0, innerMain - mainSpan)
    let justifyOffset = 0
    let betweenExtra = 0
    if (layout.justify === 'center') justifyOffset = free / 2
    else if (layout.justify === 'end') justifyOffset = free
    else if (layout.justify === 'space-between' && line.length > 1) betweenExtra = free / (line.length - 1)

    let mainCursor = justifyOffset
    for (const item of line) {
      let x = box.left
      let y = box.top
      if (isRow) {
        x += mainCursor
        y += crossCursor
        if (layout.align === 'center') y += (alignCross - item.h) / 2
        else if (layout.align === 'end') y += Math.max(0, alignCross - item.h)
        mainCursor += item.w + gapMain + betweenExtra
      } else {
        y += mainCursor
        x += crossCursor
        if (layout.align === 'center') x += (alignCross - item.w) / 2
        else if (layout.align === 'end') x += Math.max(0, alignCross - item.w)
        mainCursor += item.h + gapMain + betweenExtra
      }
      const before = item.child.getPointByOrigin('left', 'top')
      placeChildTopLeft(item.child, x, y)
      syncNestOffset(item.child, frame)
      if ((item.child as AxisHost).shapeKind === 'frame' && (Math.abs(before.x - x) > 0.5 || Math.abs(before.y - y) > 0.5)) {
        syncSubtreePositions(canvas, item.child)
      }
    }
    crossCursor += crossMax + gapCross
  }
}

function flowContentSize(lines: FlowItem[][], isRow: boolean, gapMain: number, gapCross: number) {
  let main = 0
  let cross = 0
  lines.forEach((line, index) => {
    let lineMain = 0
    let lineCross = 0
    line.forEach((item, i) => {
      lineMain += isRow ? item.w : item.h
      if (i < line.length - 1) lineMain += gapMain
      lineCross = Math.max(lineCross, isRow ? item.h : item.w)
    })
    main = Math.max(main, lineMain)
    cross += lineCross
    if (index < lines.length - 1) cross += gapCross
  })
  return {
    width: isRow ? main : cross,
    height: isRow ? cross : main,
  }
}

function layoutFlow(
  canvas: Canvas,
  frame: FabricObject,
  children: FabricObject[],
  layout: FrameLayout,
  stack: Set<string>
) {
  const isRow = layout.mode === 'row'
  const wrap = Boolean(layout.wrap)
  const gapMain = isRow ? layout.gapX : layout.gapY
  const gapCross = isRow ? layout.gapY : layout.gapX
  const items = flowItems(children)
  const hugsMain = isRow ? layout.widthMode === 'hug' : layout.heightMode === 'hug'
  const hugsCross = isRow ? layout.heightMode === 'hug' : layout.widthMode === 'hug'

  const wrapLimit = () => {
    const box = frameContentBox(frame, layout)
    const inner = Math.max(1, isRow ? box.width : box.height)
    if (!hugsMain) return inner
    const max = isRow ? layout.maxWidth : layout.maxHeight
    const pad = isRow ? paddingAxis(layout).x : paddingAxis(layout).y
    return max != null ? Math.max(1, max - pad) : Number.POSITIVE_INFINITY
  }

  if (hugsMain || hugsCross) {
    const preview = linesOf(items, isRow, wrap, wrapLimit(), gapMain)
    const size = flowContentSize(preview, isRow, gapMain, gapCross)
    const pad = paddingAxis(layout)
    setFrameBox(
      frame,
      layout,
      layout.widthMode === 'hug' ? size.width + pad.x : undefined,
      layout.heightMode === 'hug' ? size.height + pad.y : undefined
    )
  }

  const resolveAndCommit = () => {
    const box = frameContentBox(frame, layout)
    const innerMain = Math.max(1, isRow ? box.width : box.height)
    const innerCross = Math.max(1, isRow ? box.height : box.width)
    const lines = linesOf(flowItems(children), isRow, wrap, wrap ? wrapLimit() : Number.POSITIVE_INFINITY, gapMain)
    for (const line of lines) {
      resolveLine(line, isRow, innerMain, innerCross, gapMain, hugsMain, hugsCross, layout.align === 'stretch')
    }
    for (const line of lines) {
      for (const item of line) commitFlowItem(canvas, item, stack)
    }
    return lines
  }

  let lines = resolveAndCommit()

  if (hugsMain || hugsCross) {
    const size = flowContentSize(lines, isRow, gapMain, gapCross)
    const pad = paddingAxis(layout)
    setFrameBox(
      frame,
      layout,
      layout.widthMode === 'hug' ? size.width + pad.x : undefined,
      layout.heightMode === 'hug' ? size.height + pad.y : undefined
    )
    // Content box may have changed — re-resolve fill sizes against the settled frame.
    lines = resolveAndCommit()
  }

  placeLines(canvas, frame, lines, layout, frameContentBox(frame, layout), isRow)
}

/** Resolve track pixel sizes: fixed/% first, hug from content, fr share remainder. */
function resolveTrackSizes(
  tracks: GridTrack[],
  available: number,
  gaps: number,
  contentSizes: number[],
  parentHugs: boolean
) {
  const count = tracks.length
  const sizes = Array.from({ length: count }, () => 1)
  const freeSpace = Math.max(0, available - gaps)
  let reserved = 0
  let frTotal = 0

  for (let i = 0; i < count; i++) {
    const track = tracks[i] ?? defaultTrack()
    const content = contentSizes[i] ?? 1
    if (track.sizing === 'fixed') {
      sizes[i] = Math.max(1, track.value)
      reserved += sizes[i]
    } else if (track.sizing === 'percent') {
      sizes[i] = Math.max(1, (freeSpace * Math.max(0, track.value)) / 100)
      reserved += sizes[i]
    } else if (track.sizing === 'hug' || parentHugs) {
      sizes[i] = Math.max(1, content)
      reserved += sizes[i]
    } else {
      frTotal += Math.max(0.0001, track.value)
    }
  }

  const leftover = Math.max(0, freeSpace - reserved)
  for (let i = 0; i < count; i++) {
    const track = tracks[i] ?? defaultTrack()
    if (track.sizing === 'fr' && !parentHugs) {
      const share = frTotal > 0 ? leftover * (Math.max(0.0001, track.value) / frTotal) : leftover / count
      sizes[i] = Math.max(1, share)
    }
  }
  return sizes
}

function occupancyKey(col: number, row: number) {
  return `${col},${row}`
}

/** Assign missing gridCol/gridRow in row-major order into free cells; grow rows as needed. */
export function ensureGridCellAssignments(
  canvas: Canvas,
  frame: FabricObject,
  children: FabricObject[],
  layout: FrameLayout
) {
  const cols = Math.max(1, Math.round(layout.columns || 2))
  let rows = Math.max(1, Math.round(layout.rows || 1))
  const taken = new Set<string>()
  const unassigned: FabricObject[] = []

  for (const child of children) {
    const cell = readGridCell(child)
    if (!cell || cell.col >= cols || cell.row < 0 || cell.col < 0) {
      unassigned.push(child)
      continue
    }
    const key = occupancyKey(cell.col, cell.row)
    if (taken.has(key)) {
      unassigned.push(child)
      continue
    }
    taken.add(key)
    rows = Math.max(rows, cell.row + 1)
  }

  for (const child of unassigned) {
    let placed = false
    for (let row = 0; !placed; row++) {
      for (let col = 0; col < cols; col++) {
        const key = occupancyKey(col, row)
        if (taken.has(key)) continue
        writeGridCell(child, col, row)
        taken.add(key)
        rows = Math.max(rows, row + 1)
        placed = true
        break
      }
      if (row > children.length + rows + 8) break
    }
  }

  if (rows !== layout.rows) {
    setFrameLayout(frame, {
      rows,
      columns: cols,
      columnTracks: ensureTracks(cols, layout.columnTracks),
      rowTracks: ensureTracks(rows, layout.rowTracks),
    })
  }
  return getFrameLayout(frame)
}

/** Resolve which grid cell a new child should occupy. */
export function resolveGridCellForChild(
  canvas: Canvas,
  frame: FabricObject,
  child: FabricObject,
  preferred?: { col: number; row: number } | null
): { col: number; row: number } {
  const layout = getFrameLayout(frame)
  const cols = Math.max(1, Math.round(layout.columns || 2))
  let rows = Math.max(1, Math.round(layout.rows || 1))
  const frameId = (frame as NestedObject).objectId
  const siblings = (frameId ? getNestChildren(canvas, frameId) : []).filter((c) => c !== child)
  const taken = new Set<string>()
  for (const sibling of siblings) {
    const cell = readGridCell(sibling)
    if (cell && cell.col >= 0 && cell.col < cols && cell.row >= 0) {
      taken.add(occupancyKey(cell.col, cell.row))
      rows = Math.max(rows, cell.row + 1)
    }
  }

  if (
    preferred &&
    preferred.col >= 0 &&
    preferred.col < cols &&
    preferred.row >= 0 &&
    !taken.has(occupancyKey(preferred.col, preferred.row))
  ) {
    return preferred
  }

  // Prefer cell under the child's center.
  const geo = getGridGuideGeometry(canvas, frame, layout)
  if (geo) {
    const center = child.getCenterPoint()
    for (const cell of geo.cells) {
      if (
        center.x >= cell.left &&
        center.x <= cell.left + cell.width &&
        center.y >= cell.top &&
        center.y <= cell.top + cell.height &&
        !taken.has(occupancyKey(cell.col, cell.row))
      ) {
        return { col: cell.col, row: cell.row }
      }
    }
  }

  for (let row = 0; ; row++) {
    for (let col = 0; col < cols; col++) {
      if (!taken.has(occupancyKey(col, row))) return { col, row }
    }
    if (row > siblings.length + rows + 8) return { col: 0, row: rows }
  }
}

function layoutGrid(
  canvas: Canvas,
  frame: FabricObject,
  children: FabricObject[],
  layout: FrameLayout,
  stack: Set<string>
) {
  layout = ensureGridCellAssignments(canvas, frame, children, layout)
  const cols = Math.max(1, Math.round(layout.columns || 2))
  const rows = Math.max(1, Math.round(layout.rows || 1))
  const columnTracks = ensureTracks(cols, layout.columnTracks)
  const rowTracks = ensureTracks(rows, layout.rowTracks)
  if (layout.columnTracks.length !== cols || layout.rowTracks.length !== rows) {
    setFrameLayout(frame, { rows, columns: cols, columnTracks, rowTracks })
    layout = getFrameLayout(frame)
  }

  const items = flowItems(children)
  const contentCol = Array.from({ length: cols }, () => 1)
  const contentRow = Array.from({ length: rows }, () => 1)
  items.forEach((item) => {
    const cell = readGridCell(item.child)
    if (!cell || cell.col >= cols || cell.row >= rows) return
    contentCol[cell.col] = Math.max(contentCol[cell.col], item.w)
    contentRow[cell.row] = Math.max(contentRow[cell.row], item.h)
  })

  const box = frameContentBox(frame, layout)
  const gapXTotal = layout.gapX * Math.max(0, cols - 1)
  const gapYTotal = layout.gapY * Math.max(0, rows - 1)

  if (layout.widthMode === 'hug' || layout.heightMode === 'hug') {
    const hugCols = resolveTrackSizes(columnTracks, box.width, gapXTotal, contentCol, true)
    const hugRows = resolveTrackSizes(rowTracks, box.height, gapYTotal, contentRow, true)
    const pad = paddingAxis(layout)
    const width = hugCols.reduce((sum, value) => sum + value, 0) + gapXTotal + pad.x
    const height = hugRows.reduce((sum, value) => sum + value, 0) + gapYTotal + pad.y
    setFrameBox(
      frame,
      layout,
      layout.widthMode === 'hug' ? width : undefined,
      layout.heightMode === 'hug' ? height : undefined
    )
  }

  const live = frameContentBox(frame, layout)
  const colW = resolveTrackSizes(
    columnTracks,
    live.width,
    gapXTotal,
    contentCol,
    layout.widthMode === 'hug'
  )
  const rowH = resolveTrackSizes(
    rowTracks,
    live.height,
    gapYTotal,
    contentRow,
    layout.heightMode === 'hug'
  )

  items.forEach((item) => {
    const cell = readGridCell(item.child)
    if (!cell || cell.col >= cols || cell.row >= rows) return
    const stretch = layout.align === 'stretch'
    if (stretch || (item.axis.widthMode === 'fill' && layout.widthMode !== 'hug')) {
      item.w = colW[cell.col]
    }
    if (stretch || (item.axis.heightMode === 'fill' && layout.heightMode !== 'hug')) {
      item.h = rowH[cell.row]
    }
    commitFlowItem(canvas, item, stack)
  })

  const cellLeft = (col: number) => {
    let x = 0
    for (let i = 0; i < col; i++) x += colW[i] + layout.gapX
    return frameContentBox(frame, layout).left + x
  }
  const cellTop = (row: number) => {
    let y = 0
    for (let i = 0; i < row; i++) y += rowH[i] + layout.gapY
    return frameContentBox(frame, layout).top + y
  }
  items.forEach((item) => {
    const cell = readGridCell(item.child)
    if (!cell || cell.col >= cols || cell.row >= rows) return
    const col = cell.col
    const row = cell.row
    let x = cellLeft(col)
    let y = cellTop(row)
    if (layout.align === 'center') {
      x += (colW[col] - item.w) / 2
      y += (rowH[row] - item.h) / 2
    } else if (layout.align === 'end') {
      x += Math.max(0, colW[col] - item.w)
      y += Math.max(0, rowH[row] - item.h)
    }
    const before = item.child.getPointByOrigin('left', 'top')
    placeChildTopLeft(item.child, x, y)
    syncNestOffset(item.child, frame)
    if (
      (item.child as AxisHost).shapeKind === 'frame' &&
      (Math.abs(before.x - x) > 0.5 || Math.abs(before.y - y) > 0.5)
    ) {
      syncSubtreePositions(canvas, item.child)
    }
  })
}

function layoutFrame(canvas: Canvas, frame: FabricObject, stack: Set<string>) {
  const id = ensureObjectId(frame)
  if (stack.has(id)) return
  stack.add(id)
  let layout = getFrameLayout(frame)
  ;(frame as FrameObject).layout = layout
  layout = dropEmptyHug(canvas, frame, layout)
  const children = frameChildren(canvas, frame)

  for (const child of children) {
    if ((child as AxisHost).shapeKind === 'frame') layoutFrame(canvas, child, stack)
    else if (isDesignTextbox(child)) {
      const axis = readAxisSize(child)
      // Don't pre-measure fill/fixed texts without an assigned width — that lets
      // Fabric expand to the longest word and fight the upcoming fill pass.
      if (axis.widthMode === 'fill' || axis.widthMode === 'fixed') continue
      applyTextSizing(child as Textbox)
    }
  }

  if (layout.mode === 'free') {
    hugFree(frame, children, layout)
    for (const child of children) syncNestOffset(child, frame)
  } else if (children.length > 0 && layout.mode === 'grid') {
    layoutGrid(canvas, frame, children, layout, stack)
  } else if (children.length > 0) {
    layoutFlow(canvas, frame, children, layout, stack)
  }

  stackFrameBehindChildren(canvas, frame)
  syncFrameClips(canvas, frame)
  stack.delete(id)
}

function layoutRoot(canvas: Canvas, frame: FabricObject) {
  let root = frame
  const seen = new Set<string>()
  while (true) {
    const id = (root as NestedObject).objectId
    if (!id || seen.has(id)) break
    seen.add(id)
    const parent = parentFrame(canvas, root)
    if (!parent || !isAutoLayoutMode(getFrameLayout(parent).mode)) break
    root = parent
  }
  layoutFrame(canvas, root, new Set())
}

/**
 * Apply frame sizing (hug/fill), auto-layout (if not free), z-order, and clip.
 * Starts at the highest auto-layout ancestor so a hug parent follows its children.
 */
export function applyPartialLayout(canvas: Canvas, frame: FabricObject) {
  if (!isLayoutFrame(frame)) {
    const parent = parentFrame(canvas, frame)
    if (parent) layoutRoot(canvas, parent)
    canvas.requestRenderAll()
    return
  }
  layoutRoot(canvas, frame)
  canvas.requestRenderAll()
}

/** After nesting a child into a frame: stack above + layout/clip. */
export function finalizeChildInFrame(canvas: Canvas, frame: FabricObject, child: FabricObject) {
  ensureObjectId(frame)
  ensureChildAboveParent(canvas, frame, child)
  writeNestOffset(child, frame)

  const layout = getFrameLayout(frame)
  if (layout.mode === 'grid') {
    // New grid children fill their cell by default.
    writeAxisSize(child, { widthMode: 'fill', heightMode: 'fill' })
    const selected = getSelectedGridCell()
    const frameId = (frame as NestedObject).objectId
    const preferred =
      selected && frameId && selected.frameId === frameId
        ? { col: selected.col, row: selected.row }
        : null
    const cell = resolveGridCellForChild(canvas, frame, child, preferred)
    writeGridCell(child, cell.col, cell.row)
    // Advance selection to the next empty cell for sequential placement.
    if (frameId) {
      const cols = Math.max(1, getFrameLayout(frame).columns)
      const siblingCount = getNestChildren(canvas, frameId).length
      const taken = new Set<string>()
      for (const sibling of getNestChildren(canvas, frameId)) {
        const assigned = readGridCell(sibling)
        if (assigned) taken.add(`${assigned.col},${assigned.row}`)
      }
      let next: { col: number; row: number } | null = null
      for (let row = 0; row < cols * 2 + siblingCount && !next; row++) {
        for (let col = 0; col < cols; col++) {
          if (!taken.has(`${col},${row}`)) {
            next = { col, row }
            break
          }
        }
      }
      setSelectedGridCell(next ? { frameId, col: next.col, row: next.row } : null)
    }
  }

  applyPartialLayout(canvas, frame)
}

/** Live text edits reflow the parent so Fill width + Hug height stick while typing. */
let textLayoutBusy = false
registerTextSizingLayoutHook((textbox) => {
  if (textLayoutBusy) return
  const canvas = textbox.canvas as Canvas | undefined
  if (!canvas) return
  textLayoutBusy = true
  try {
    applyPartialLayout(canvas, textbox)
  } finally {
    textLayoutBusy = false
  }
})

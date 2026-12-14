import { ActiveSelection, Point, type Canvas, type FabricObject } from 'fabric'
import { Polyline } from 'fabric'
import { getCanvasAccent } from '@/components/playground/shared/mode-accent'
import { isEphemeralId, isExportExcluded } from './export-utils'
import { isPortMarker } from './connectors/ports'
import { ensureObjectId } from './object-utils'

export type NestedObject = FabricObject & {
  objectId?: string
  parentId?: string | null
  /** Child top-left minus parent top-left (scene space). */
  nestOffset?: { x: number; y: number } | null
  isContainer?: boolean
  shapeKind?: string
  flowchartNode?: boolean
  compoundNode?: boolean
  userGroup?: boolean
  /** Layer-panel parent. Stays put until the object is dragged on the canvas. */
  explicitParent?: boolean
}

const CONTAINER_KINDS = new Set([
  'swimlane',
  'subgraph',
  'frame',
  'flow.swimlane',
  'flow.subgraph',
  'shared.frame',
  'shared.swimlane',
  'shared.swimlane_v',
  'shared.swimlane_h',
  'shared.swimlane_grid',
  'shared.container_rect',
  'shared.fragment',
  'shared.fragment_split',
])

/** Frames and explicit containers can hold children. Ordinary shapes cannot. */
export function isFrameHost(obj: FabricObject): boolean {
  const o = obj as NestedObject
  if (o.userGroup) return false
  if (o.shapeKind === 'frame') return true
  if (o.isContainer) return true
  if (o.shapeKind && CONTAINER_KINDS.has(o.shapeKind)) return true
  return false
}

export function isContainerObject(obj: FabricObject): boolean {
  return isFrameHost(obj)
}

export function topLeftOf(obj: FabricObject) {
  const p = obj.getPointByOrigin('left', 'top')
  return { x: p.x, y: p.y }
}

function areaOf(obj: FabricObject) {
  return Math.max(1, obj.getScaledWidth()) * Math.max(1, obj.getScaledHeight())
}

function centerOf(obj: FabricObject) {
  const c = obj.getCenterPoint()
  return { x: c.x, y: c.y }
}

function containsPoint(host: FabricObject, point: { x: number; y: number }) {
  const tl = topLeftOf(host)
  const w = host.getScaledWidth()
  const h = host.getScaledHeight()
  return (
    point.x >= tl.x &&
    point.x <= tl.x + w &&
    point.y >= tl.y &&
    point.y <= tl.y + h
  )
}

function isNestCandidate(obj: FabricObject) {
  if (isPortMarker(obj) || isExportExcluded(obj)) return false
  if (obj instanceof Polyline) return false
  // UML / ERD authored parts are programmatically nested only — no interactive reparent.
  const part = obj as NestedObject & { umlClassPart?: boolean; erdTablePart?: boolean }
  if (part.umlClassPart || part.erdTablePart) return false
  const id = (obj as FabricObject & { id?: string }).id
  if (isEphemeralId(id)) return false
  if (typeof id === 'string' && id.startsWith('__ghost-place')) return false
  return true
}

export function canReparent(
  canvas: Canvas,
  child: FabricObject,
  host: FabricObject | null
): boolean {
  if (!host) return true
  if (host === child) return false
  if (!isFrameHost(host)) return false
  const childId = (child as NestedObject).objectId
  const hostId = (host as NestedObject).objectId
  if (childId && hostId && childId === hostId) return false
  if (childId && isAncestorOf(canvas, childId, host)) return false
  return true
}

/**
 * Innermost frame whose bounds contain the child's center.
 * Leaving every frame returns null so the object can be dragged back to the canvas.
 */
export function findNestHost(canvas: Canvas, child: FabricObject): FabricObject | null {
  if (!isNestCandidate(child)) return null
  const center = centerOf(child)
  const childId = (child as NestedObject).objectId

  const hosts = canvas.getObjects().filter((obj) => {
    if (obj === child) return false
    if (!isFrameHost(obj)) return false
    // Block interactive drops into UML / ERD shells / authored parts.
    const hostTag = obj as NestedObject & {
      umlClassNode?: boolean
      umlClassPart?: boolean
      erdTable?: boolean
      erdTablePart?: boolean
    }
    if (hostTag.umlClassNode || hostTag.umlClassPart || hostTag.erdTable || hostTag.erdTablePart) {
      return false
    }
    if (!isNestCandidate(obj)) return false
    if ((obj as NestedObject).objectId && (obj as NestedObject).objectId === childId) return false
    if (!containsPoint(obj, center)) return false
    if (!canReparent(canvas, child, obj)) return false
    return true
  })

  if (!hosts.length) return null
  hosts.sort((a, b) => {
    const areaDelta = areaOf(a) - areaOf(b)
    if (areaDelta !== 0) return areaDelta
    return canvas.getObjects().indexOf(b) - canvas.getObjects().indexOf(a)
  })
  return hosts[0]
}

export function placeTopLeft(obj: FabricObject, x: number, y: number) {
  obj.setPositionByOrigin(new Point(x, y), 'left', 'top')
  obj.setCoords()
}

/** Record child position relative to parent top-left. */
export function writeNestOffset(child: FabricObject, host: FabricObject) {
  const c = child as NestedObject
  const ctl = topLeftOf(child)
  const htl = topLeftOf(host)
  c.nestOffset = { x: ctl.x - htl.x, y: ctl.y - htl.y }
}

export function setNestParent(
  child: FabricObject,
  host: FabricObject | null,
  options?: { explicit?: boolean }
) {
  const c = child as NestedObject
  if (options?.explicit) c.explicitParent = true
  else if (options?.explicit === false) c.explicitParent = false
  if (!host) {
    c.parentId = null
    c.nestOffset = null
    if (c.clipPath) {
      c.clipPath = undefined
      c.dirty = true
    }
    return
  }
  c.parentId = ensureObjectId(host)
  writeNestOffset(child, host)
}

export function clearExplicitParent(obj: FabricObject) {
  ;(obj as NestedObject).explicitParent = false
}

function isAncestorOf(canvas: Canvas, ancestorId: string, node: FabricObject): boolean {
  let current: NestedObject | undefined = node as NestedObject
  const guard = new Set<string>()
  while (current?.parentId) {
    if (guard.has(current.parentId)) break
    guard.add(current.parentId)
    if (current.parentId === ancestorId) return true
    current = canvas.getObjects().find((o) => (o as NestedObject).objectId === current!.parentId) as
      | NestedObject
      | undefined
  }
  return false
}

/** Place child immediately above parent without removing it from an active selection. */
export function ensureChildAboveParent(canvas: Canvas, parent: FabricObject, child: FabricObject) {
  if (parent === child) return
  const objs = canvas.getObjects()
  const pi = objs.indexOf(parent)
  const ci = objs.indexOf(child)
  if (pi < 0 || ci < 0) return
  if (ci > pi) return
  // After removal inside moveObjectTo, splicing at the old parent index lands just above it.
  canvas.moveObjectTo(child, pi)
}

/** Stack `child` as the top-most sibling inside `parent`. */
export function stackAsLastChild(canvas: Canvas, parent: FabricObject, child: FabricObject) {
  const parentId = (parent as NestedObject).objectId
  const siblings = parentId
    ? getNestChildren(canvas, parentId).filter((obj) => obj !== child)
    : []
  const topIndex = siblings.reduce(
    (max, obj) => Math.max(max, canvas.getObjects().indexOf(obj)),
    canvas.getObjects().indexOf(parent)
  )
  const childIndex = canvas.getObjects().indexOf(child)
  if (topIndex < 0 || childIndex < 0) return
  // moveObjectTo removes first, so an index above the child shifts down by one.
  const destination = childIndex < topIndex ? topIndex : topIndex + 1
  canvas.moveObjectTo(
    child,
    Math.max(0, Math.min(destination, canvas.getObjects().length - 1))
  )
}

/**
 * Snapshot nestOffsets for the whole subtree from current geometry.
 * Call once at drag-start before the parent moves further.
 */
export function freezeSubtreeOffsets(canvas: Canvas, parent: FabricObject) {
  const parentId = (parent as NestedObject).objectId
  if (!parentId) return
  for (const child of getNestChildren(canvas, parentId)) {
    writeNestOffset(child, parent)
    freezeSubtreeOffsets(canvas, child)
  }
}

/**
 * Reposition all descendants from stored nestOffsets (parent top-left + offset).
 * Call while dragging a parent so children move in lockstep.
 */
export function syncSubtreePositions(canvas: Canvas, parent: FabricObject) {
  const parentId = (parent as NestedObject).objectId
  if (!parentId) return
  const ptl = topLeftOf(parent)

  for (const child of getNestChildren(canvas, parentId)) {
    const offset = (child as NestedObject).nestOffset
    if (offset) {
      placeTopLeft(child, ptl.x + offset.x, ptl.y + offset.y)
    }
    if ((child as NestedObject).shapeKind === 'frame' || isContainerObject(child)) {
      syncSubtreePositions(canvas, child)
    }
  }
}

function objectById(canvas: Canvas, id: string | null | undefined) {
  if (!id) return null
  return (
    canvas.getObjects().find((obj) => (obj as NestedObject).objectId === id) ?? null
  )
}

export function parentObject(canvas: Canvas, obj: FabricObject): FabricObject | null {
  return objectById(canvas, (obj as NestedObject).parentId)
}

function boundsOf(obj: FabricObject) {
  const tl = topLeftOf(obj)
  const width = Math.max(1, obj.getScaledWidth())
  const height = Math.max(1, obj.getScaledHeight())
  return { left: tl.x, top: tl.y, right: tl.x + width, bottom: tl.y + height, width, height }
}

/** Share of `child` that still sits inside `host`. Below 0.5 counts as dragged out. */
function insideRatio(child: FabricObject, host: FabricObject) {
  const a = boundsOf(child)
  const b = boundsOf(host)
  const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
  const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  return (width * height) / (a.width * a.height)
}

/** Paint `object` just above `anchor` and everything nested in it. */
export function stackAbove(canvas: Canvas, anchor: FabricObject, object: FabricObject) {
  const anchorId = (anchor as NestedObject).objectId
  let top = canvas.getObjects().indexOf(anchor)
  if (anchorId) {
    for (const descendant of getNestDescendants(canvas, anchorId)) {
      top = Math.max(top, canvas.getObjects().indexOf(descendant))
    }
  }
  const objectIndex = canvas.getObjects().indexOf(object)
  if (top < 0 || objectIndex < 0 || objectIndex === top + 1) return
  const destination = objectIndex <= top ? top : top + 1
  canvas.moveObjectTo(object, Math.max(0, Math.min(destination, canvas.getObjects().length - 1)))
}

/**
 * Leave the current frame and attach to its parent (one level up).
 * The object is stacked above the frame it left so it stays visible.
 */
export function promoteOneLevel(canvas: Canvas, obj: FabricObject) {
  const previous = parentObject(canvas, obj)
  if (!previous) return null
  const host = parentObject(canvas, previous)
  setNestParent(obj, host)
  stackAbove(canvas, previous, obj)
  if (host) ensureChildAboveParent(canvas, host, obj)
  return host
}

/** After move/release: nest into a frame, or step up one level when dragged out. */
export function updateNestingForObject(canvas: Canvas, obj: FabricObject): FabricObject | null {
  if (!isNestCandidate(obj)) return null
  if ((obj as NestedObject).userGroup) return null
  if ((obj as NestedObject).explicitParent) return parentObject(canvas, obj)

  const previous = parentObject(canvas, obj)
  let host = findNestHost(canvas, obj)
  const childId = ensureObjectId(obj)

  if (host) {
    const hostId = ensureObjectId(host)
    if (hostId === childId || isAncestorOf(canvas, childId, host)) {
      host = null
    }
  }

  if (previous) {
    const previousId = (previous as NestedObject).objectId
    const leftFrame =
      !containsPoint(previous, centerOf(obj)) || insideRatio(obj, previous) < 0.5
    if (leftFrame) {
      const hostId = host ? (host as NestedObject).objectId : null
      const divingDeeper = Boolean(
        host && previousId && host !== previous && isAncestorOf(canvas, previousId, host)
      )
      const intoOther = Boolean(
        host &&
          host !== previous &&
          hostId &&
          previousId &&
          !isAncestorOf(canvas, previousId, host) &&
          !isAncestorOf(canvas, hostId, previous)
      )
      if (!divingDeeper && !intoOther) {
        host = parentObject(canvas, previous)
      }
    }
  }

  setNestParent(obj, host)
  if (previous && host !== previous) {
    const previousParent = parentObject(canvas, previous)
    if (host && host !== previousParent) {
      stackAsLastChild(canvas, host, obj)
    } else {
      stackAbove(canvas, previous, obj)
      if (host) ensureChildAboveParent(canvas, host, obj)
    }
  } else if (host) {
    ensureChildAboveParent(canvas, host, obj)
  }
  return host
}

/**
 * @deprecated Prefer syncSubtreePositions — kept for callers that only have a delta.
 * Converts delta into a full subtree sync from the parent's current position.
 */
export function moveNestedChildren(canvas: Canvas, parent: FabricObject, _dx?: number, _dy?: number) {
  syncSubtreePositions(canvas, parent)
}

export function getNestChildren(canvas: Canvas, parentId: string): FabricObject[] {
  return canvas.getObjects().filter((o) => (o as NestedObject).parentId === parentId)
}

/** All descendants (depth-first). */
export function getNestDescendants(canvas: Canvas, parentId: string): FabricObject[] {
  const result: FabricObject[] = []
  const walk = (id: string) => {
    for (const child of getNestChildren(canvas, id)) {
      result.push(child)
      const cid = (child as NestedObject).objectId
      if (cid) walk(cid)
    }
  }
  walk(parentId)
  return result
}

/**
 * Objects to remove for a delete action: selected targets plus every nest
 * descendant of a frame/container so children are not left orphaned.
 */
export function collectRemovalSet(canvas: Canvas, targets: FabricObject[]): FabricObject[] {
  const set = new Set<FabricObject>()
  const add = (object: FabricObject) => {
    if (set.has(object)) return
    set.add(object)
    if (!isFrameHost(object)) return
    const id = (object as NestedObject).objectId
    if (!id) return
    for (const child of getNestDescendants(canvas, id)) add(child)
  }
  for (const target of targets) add(target)
  return [...set]
}

/** Remove targets (and nested frame contents) from the canvas. */
export function removeCanvasObjects(canvas: Canvas, targets: FabricObject[]) {
  const doomed = collectRemovalSet(canvas, targets)
  canvas.discardActiveObject()
  for (const object of doomed) {
    if (canvas.getObjects().includes(object)) canvas.remove(object)
  }
  canvas.requestRenderAll()
  return doomed
}

export function buildNestTree(objects: FabricObject[]): {
  roots: FabricObject[]
  childrenOf: Map<string, FabricObject[]>
} {
  const byId = new Map<string, FabricObject>()
  for (const obj of objects) {
    const id = (obj as NestedObject).objectId
    if (id) byId.set(id, obj)
  }
  const childrenOf = new Map<string, FabricObject[]>()
  const roots: FabricObject[] = []
  for (const obj of objects) {
    const parentId = (obj as NestedObject).parentId
    if (parentId && byId.has(parentId)) {
      const list = childrenOf.get(parentId) ?? []
      list.push(obj)
      childrenOf.set(parentId, list)
    } else {
      roots.push(obj)
    }
  }
  return { roots, childrenOf }
}

type DropHighlight = FabricObject & {
  __dropPrevStroke?: string | null
  __dropPrevStrokeWidth?: number
}

function movingObjects(target: FabricObject): FabricObject[] {
  if (target instanceof ActiveSelection) return target.getObjects().slice()
  return [target]
}

/** Frame the object will belong to if dropped now. */
export function previewDropHost(canvas: Canvas, target: FabricObject): FabricObject | null {
  const moving = movingObjects(target).filter((obj) => !(obj instanceof Polyline))
  if (!moving.length) return null
  const movingIds = new Set(
    moving.map((obj) => (obj as NestedObject).objectId).filter((id): id is string => Boolean(id))
  )
  let host: FabricObject | null = null
  for (const obj of moving) {
    const parentId = (obj as NestedObject).parentId
    if (parentId && movingIds.has(parentId)) continue
    const next = findNestHost(canvas, obj)
    if (next) host = next
  }
  return host
}

/** Blue stroke on the frame that will receive the drag. Pass null to clear. */
export function highlightDropHost(canvas: Canvas, host: FabricObject | null) {
  for (const obj of canvas.getObjects()) {
    const marked = obj as DropHighlight
    if (marked.__dropPrevStrokeWidth == null) continue
    if (obj === host) continue
    obj.set({
      stroke: marked.__dropPrevStroke ?? obj.stroke,
      strokeWidth: marked.__dropPrevStrokeWidth,
    })
    delete marked.__dropPrevStroke
    delete marked.__dropPrevStrokeWidth
    obj.dirty = true
  }
  if (!host) {
    canvas.requestRenderAll()
    return
  }
  const marked = host as DropHighlight
  if (marked.__dropPrevStrokeWidth == null) {
    marked.__dropPrevStroke = typeof host.stroke === 'string' ? host.stroke : null
    marked.__dropPrevStrokeWidth = host.strokeWidth ?? 1
    host.set({
      stroke: getCanvasAccent(),
      strokeWidth: Math.max(2, marked.__dropPrevStrokeWidth),
    })
    host.dirty = true
  }
  canvas.requestRenderAll()
}

export type NestCommit = {
  object: FabricObject
  host: FabricObject | null
  prevParentId: string | null
}

/**
 * Reparent every object in a move (including multi-select).
 * Children travelling with a parent that is also moving stay attached.
 */
export function commitMoveNesting(canvas: Canvas, target: FabricObject): NestCommit[] {
  const moving = movingObjects(target).filter(
    (obj) => isNestCandidate(obj) && !(obj instanceof Polyline)
  )
  const movingIds = new Set(
    moving.map((obj) => (obj as NestedObject).objectId).filter((id): id is string => Boolean(id))
  )
  const commits: NestCommit[] = []
  for (const obj of moving) {
    if ((obj as NestedObject).userGroup) continue
    const prevParentId = (obj as NestedObject).parentId ?? null
    if (prevParentId && movingIds.has(prevParentId)) {
      const parent = canvas.getObjects().find((o) => (o as NestedObject).objectId === prevParentId)
      if (parent) writeNestOffset(obj, parent)
      continue
    }
    const host = updateNestingForObject(canvas, obj)
    commits.push({ object: obj, host, prevParentId })
  }
  highlightDropHost(canvas, null)
  return commits
}

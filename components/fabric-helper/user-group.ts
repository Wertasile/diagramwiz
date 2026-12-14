import {
  ActiveSelection,
  Canvas,
  FabricObject,
  Group,
  util,
} from 'fabric'
import { ensureObjectId } from './object-utils'
import { createDesignFrame } from '@/components/playground/modes/design/design-frames'
import {
  canReparent,
  ensureChildAboveParent,
  promoteOneLevel,
  setNestParent,
  type NestedObject,
} from './nesting'

export function isUserGroup(obj: FabricObject | null | undefined): boolean {
  return Boolean(obj && (obj as NestedObject).userGroup === true && obj instanceof Group)
}

function getSelectionObjects(canvas: Canvas): FabricObject[] {
  const active = canvas.getActiveObject()
  if (active instanceof ActiveSelection) return active.getObjects().slice()
  const many = canvas.getActiveObjects()
  if (many.length > 1) return many.slice()
  return []
}

/** Group current multi-selection into a Fabric Group. */
export function groupActiveSelection(canvas: Canvas): Group | null {
  const objects = getSelectionObjects(canvas).filter(
    (o) => !(o as FabricObject & { excludeFromExport?: boolean }).excludeFromExport
  )
  if (objects.length < 2) return null

  canvas.discardActiveObject()

  for (const obj of objects) {
    setNestParent(obj, null)
    if (canvas.getObjects().includes(obj)) canvas.remove(obj)
  }

  // Default fit-content layout converts scene positions into group-local ones.
  const group = new Group(objects, {
    subTargetCheck: false,
    interactive: false,
  })

  const tagged = group as NestedObject & Group
  tagged.userGroup = true
  tagged.shapeKind = 'group'
  ensureObjectId(group)

  canvas.add(group)
  canvas.setActiveObject(group)
  canvas.requestRenderAll()
  canvas.fire('object:modified', { target: group })
  return group
}

/** Ungroup a user group back onto the canvas. */
export function ungroupUserGroup(canvas: Canvas, group?: FabricObject | null): FabricObject[] {
  const target = group ?? canvas.getActiveObject()
  if (!isUserGroup(target) || !(target instanceof Group)) return []

  const children = target.getObjects().slice()
  const groupMatrix = target.calcTransformMatrix()

  canvas.discardActiveObject()
  canvas.remove(target)

  for (const child of children) {
    const local = child.calcOwnMatrix()
    const world = util.multiplyTransformMatrices(groupMatrix, local)
    const options = util.qrDecompose(world)
    child.set({
      left: options.translateX,
      top: options.translateY,
      angle: options.angle,
      scaleX: options.scaleX,
      scaleY: options.scaleY,
      skewX: options.skewX,
      skewY: options.skewY,
      flipX: false,
      flipY: false,
    })
    child.setCoords()
    canvas.add(child)
  }

  if (children.length > 1) {
    const selection = new ActiveSelection(children, { canvas })
    canvas.setActiveObject(selection)
  } else if (children[0]) {
    canvas.setActiveObject(children[0])
  }

  canvas.requestRenderAll()
  canvas.fire('object:modified', { target: children[0] })
  return children
}

/** Wrap the selection in a real frame, the way Figma's Frame selection does. */
export function frameSelection(canvas: Canvas): FabricObject | null {
  const objects = canvas.getActiveObjects().filter(
    (obj) => !(obj as FabricObject & { excludeFromExport?: boolean }).excludeFromExport
  )
  if (objects.length === 0) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const obj of objects) {
    obj.setCoords()
    const bounds = obj.getBoundingRect()
    minX = Math.min(minX, bounds.left)
    minY = Math.min(minY, bounds.top)
    maxX = Math.max(maxX, bounds.left + bounds.width)
    maxY = Math.max(maxY, bounds.top + bounds.height)
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null

  const pad = 16
  const lowest = objects.reduce((min, obj) => {
    const index = canvas.getObjects().indexOf(obj)
    return index >= 0 && index < min ? index : min
  }, canvas.getObjects().length)

  const frame = createDesignFrame(canvas, {
    left: minX - pad,
    top: minY - pad,
    width: Math.max(32, maxX - minX + pad * 2),
    height: Math.max(32, maxY - minY + pad * 2),
    sendToBack: false,
  })

  if (lowest < canvas.getObjects().length) {
    canvas.moveObjectTo(frame, lowest)
  }

  for (const obj of objects) {
    if (obj === frame || !canReparent(canvas, obj, frame)) continue
    setNestParent(obj, frame)
    ensureChildAboveParent(canvas, frame, obj)
  }

  canvas.setActiveObject(frame)
  canvas.requestRenderAll()
  canvas.fire('object:modified', { target: frame })
  return frame
}

/** Pull objects out of their parent frame and back onto the canvas. */
export function removeFromFrame(canvas: Canvas, objects?: FabricObject[]) {
  const targets = objects ?? canvas.getActiveObjects()
  for (const obj of targets) {
    promoteOneLevel(canvas, obj)
  }
  canvas.requestRenderAll()
  if (targets[0]) canvas.fire('object:modified', { target: targets[0] })
}

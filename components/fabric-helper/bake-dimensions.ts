import {
  Circle,
  Ellipse,
  FabricObject,
  Group,
  Polyline,
  Rect,
  Triangle,
} from 'fabric'
import {
  bakeFlowchartScale,
  isFlowchartNode,
} from './flowchart-node'
import { isElbowConnector } from './connectors/ports'
import {
  bakeUmlClassScale,
  isUmlClassNode,
} from './diagramwiz/families/uml/structural/class/uml-class-node'
import { bakeErdTableScale, isERDTable } from './diagramwiz/erd-table'

const EPS = 0.001

/**
 * Convert Fabric scale transforms into real width/height/radius and reset scale to 1.
 * Flowchart groups use bakeFlowchartScale so labels widen with the shape.
 */
export function bakeObjectDimensions(obj: FabricObject): boolean {
  if (!obj) return false
  if ((obj as FabricObject & { isPortMarker?: boolean }).isPortMarker) return false
  if ((obj as FabricObject & { excludeFromExport?: boolean }).excludeFromExport) return false
  if (isElbowConnector(obj)) return false
  if (obj instanceof Polyline) return false

  // Compound / table nodes bake via their own `modified` handlers — never the
  // single-shape flowchart bake (that re-stacks labels and stretches rows).
  if (isUmlClassNode(obj)) {
    bakeUmlClassScale(obj)
    return true
  }
  if (isERDTable(obj)) {
    bakeErdTableScale(obj)
    return true
  }
  if (isFlowchartNode(obj)) {
    if (obj.compoundNode) return false
    bakeFlowchartScale(obj)
    return true
  }

  const sx = obj.scaleX || 1
  const sy = obj.scaleY || 1
  if (Math.abs(sx - 1) < EPS && Math.abs(sy - 1) < EPS) return false

  if (obj instanceof Circle) {
    const r = (obj.radius || 0) * Math.max(sx, sy)
    obj.set({ radius: Math.max(1, r), scaleX: 1, scaleY: 1 })
    obj.setCoords()
    return true
  }

  if (obj instanceof Ellipse) {
    obj.set({
      rx: Math.max(1, (obj.rx || 0) * sx),
      ry: Math.max(1, (obj.ry || 0) * sy),
      scaleX: 1,
      scaleY: 1,
    })
    obj.setCoords()
    return true
  }

  if (obj instanceof Rect || obj instanceof Triangle) {
    const width = Math.max(1, (obj.width || 0) * sx)
    const height = Math.max(1, (obj.height || 0) * sy)
    obj.set({ width, height, scaleX: 1, scaleY: 1 })
    obj.setCoords()
    return true
  }

  // Groups / paths: reset group scale by baking into children when possible
  if (obj instanceof Group && !isFlowchartNode(obj)) {
    const beforeLeft = obj.left ?? 0
    const beforeTop = obj.top ?? 0
    for (const child of obj.getObjects()) {
      child.set({
        scaleX: (child.scaleX || 1) * sx,
        scaleY: (child.scaleY || 1) * sy,
      })
      bakeObjectDimensions(child)
    }
    obj.set({ scaleX: 1, scaleY: 1, left: beforeLeft, top: beforeTop })
    obj.setCoords()
    return true
  }

  // Fallback: leave scale on object only if we can't convert (Path etc.)
  // Prefer resetting scale into width/height when those props exist.
  const width = (obj as FabricObject & { width?: number }).width
  const height = (obj as FabricObject & { height?: number }).height
  if (typeof width === 'number' && typeof height === 'number') {
    obj.set({
      width: Math.max(1, width * sx),
      height: Math.max(1, height * sy),
      scaleX: 1,
      scaleY: 1,
    })
    obj.setCoords()
    return true
  }

  return false
}

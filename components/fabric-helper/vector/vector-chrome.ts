import { Point, type FabricObject, type Path } from 'fabric'
import { getCanvasAccent } from '@/components/playground/shared/mode-accent'

type Vec2 = { x: number; y: number }

/** Soft design-system default; prefer getCanvasAccent() when painting live chrome. */
const SELECT_STROKE = '#2563eb'
const BASE_STROKE_KEY = '__vectorStrokeBase'
/** Scene-space pick radius around the stroke (screen px ≈ this / zoom is applied by caller via padding too). */
export const VECTOR_HIT_PADDING = 22

type StrokeCarrier = Path & {
  shapeKind?: string
  vectorNetwork?: unknown
  [BASE_STROKE_KEY]?: string
  __vectorHitInstalled?: boolean
}

function isVectorLike(obj: FabricObject): obj is StrokeCarrier {
  const v = obj as StrokeCarrier
  return v.shapeKind === 'vector' || Boolean(v.vectorNetwork)
}

function distToSegment(p: Vec2, a: Vec2, b: Vec2) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  if (len2 < 1e-8) return Math.hypot(p.x - a.x, p.y - a.y)
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** Distance from scene point to path stroke (path-command space + object transform). */
function distanceToVectorStroke(path: Path, scene: Vec2): number {
  const cmds = (path.path ?? []) as unknown as Array<unknown[]>
  if (!cmds.length) {
    // Fall back to bbox
    const br = path.getBoundingRect()
    const cx = Math.max(br.left, Math.min(scene.x, br.left + br.width))
    const cy = Math.max(br.top, Math.min(scene.y, br.top + br.height))
    return Math.hypot(scene.x - cx, scene.y - cy)
  }

  const m = path.calcTransformMatrix()
  const ox = path.pathOffset?.x ?? 0
  const oy = path.pathOffset?.y ?? 0
  const toScene = (x: number, y: number): Vec2 => {
    const lx = x - ox
    const ly = y - oy
    return {
      x: m[0] * lx + m[2] * ly + m[4],
      y: m[1] * lx + m[3] * ly + m[5],
    }
  }

  let min = Infinity
  let cursor: Vec2 | null = null
  let start: Vec2 | null = null

  for (const cmd of cmds) {
    if (!cmd?.length) continue
    const op = String(cmd[0])
    if (op === 'M') {
      cursor = toScene(Number(cmd[1]), Number(cmd[2]))
      start = cursor
    } else if (op === 'L' && cursor) {
      const next = toScene(Number(cmd[1]), Number(cmd[2]))
      min = Math.min(min, distToSegment(scene, cursor, next))
      cursor = next
    } else if (op === 'C' && cursor) {
      const c1 = toScene(Number(cmd[1]), Number(cmd[2]))
      const c2 = toScene(Number(cmd[3]), Number(cmd[4]))
      const end = toScene(Number(cmd[5]), Number(cmd[6]))
      // Sample cubic
      let prev = cursor
      for (let s = 1; s <= 12; s++) {
        const t = s / 12
        const u = 1 - t
        const pt = {
          x:
            u * u * u * cursor.x +
            3 * u * u * t * c1.x +
            3 * u * t * t * c2.x +
            t * t * t * end.x,
          y:
            u * u * u * cursor.y +
            3 * u * u * t * c1.y +
            3 * u * t * t * c2.y +
            t * t * t * end.y,
        }
        min = Math.min(min, distToSegment(scene, prev, pt))
        prev = pt
      }
      cursor = end
    } else if ((op === 'Z' || op === 'z') && cursor && start) {
      min = Math.min(min, distToSegment(scene, cursor, start))
      cursor = start
    }
  }

  return min
}

/**
 * No bounding-box chrome — stroke highlight on select.
 * Fat stroke hit-test so thin vectors are easy to pick / double-click.
 */
export function applyVectorObjectChrome(path: Path & { shapeKind?: string; vectorNetwork?: unknown }) {
  path.set({
    hasBorders: false,
    hasControls: false,
    lockScalingX: true,
    lockScalingY: true,
    lockRotation: true,
    // Bbox + padding first; containsPoint does precise fat-stroke test
    perPixelTargetFind: false,
    padding: VECTOR_HIT_PADDING,
    strokeUniform: true,
    objectCaching: false,
  })

  const carrier = path as StrokeCarrier
  if (!carrier[BASE_STROKE_KEY] && typeof path.stroke === 'string') {
    carrier[BASE_STROKE_KEY] = path.stroke
  }

  if (!carrier.__vectorHitInstalled) {
    carrier.__vectorHitInstalled = true
    path.containsPoint = (point: Point) => {
      const br = path.getBoundingRect()
      const pad = VECTOR_HIT_PADDING
      if (
        point.x < br.left - pad ||
        point.x > br.left + br.width + pad ||
        point.y < br.top - pad ||
        point.y > br.top + br.height + pad
      ) {
        return false
      }
      const zoom = path.canvas?.getZoom?.() ?? 1
      const thresh = VECTOR_HIT_PADDING / zoom
      return distanceToVectorStroke(path, { x: point.x, y: point.y }) <= thresh
    }
  }

  path.off('selected', onVectorSelected as never)
  path.off('deselected', onVectorDeselected as never)
  path.on('selected', onVectorSelected)
  path.on('deselected', onVectorDeselected)
}

function onVectorSelected(this: FabricObject) {
  if (!isVectorLike(this)) return
  const carrier = this as StrokeCarrier
  if (typeof this.stroke === 'string' && !carrier[BASE_STROKE_KEY]) {
    carrier[BASE_STROKE_KEY] = this.stroke
  }
  this.set({ stroke: getCanvasAccent() })
  this.canvas?.requestRenderAll()
}

function onVectorDeselected(this: FabricObject) {
  if (!isVectorLike(this)) return
  const carrier = this as StrokeCarrier
  const base = carrier[BASE_STROKE_KEY]
  if (typeof base === 'string') {
    this.set({ stroke: base })
    this.canvas?.requestRenderAll()
  }
}

export function restoreVectorStroke(path: Path & { shapeKind?: string; vectorNetwork?: unknown }) {
  const carrier = path as StrokeCarrier
  const base = carrier[BASE_STROKE_KEY]
  if (typeof base === 'string') path.set({ stroke: base })
}

export { SELECT_STROKE, distanceToVectorStroke }

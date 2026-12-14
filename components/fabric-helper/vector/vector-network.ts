import { Path, Polygon, Polyline, type FabricObject, type TSimplePathData } from 'fabric'
import { ensureObjectId } from '../object-utils'
import { applyVectorObjectChrome } from './vector-chrome'

export type Vec2 = { x: number; y: number }

/** Corner = no continuous curvature; Smooth = mirrored handles; Asymmetric = free handles. */
export type VectorNodeType = 'corner' | 'smooth' | 'asymmetric'

export type VectorNode = {
  id: string
  point: Vec2
  handleIn: Vec2 | null
  handleOut: Vec2 | null
  type: VectorNodeType
}

export type VectorNetwork = {
  nodes: VectorNode[]
  closed: boolean
}

export type VectorObject = Path & {
  shapeKind?: string
  vectorNetwork?: VectorNetwork
  objectId?: string
  name?: string
}

const EPS = 1e-6

function nid() {
  return `vn_${Math.random().toString(36).slice(2, 9)}`
}

export function isVectorObject(obj: FabricObject | null | undefined): obj is VectorObject {
  if (!obj) return false
  return (obj as VectorObject).shapeKind === 'vector' || Boolean((obj as VectorObject).vectorNetwork)
}

export function cloneVec(v: Vec2): Vec2 {
  return { x: v.x, y: v.y }
}

export function addVec(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function subVec(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function scaleVec(a: Vec2, s: number): Vec2 {
  return { x: a.x * s, y: a.y * s }
}

export function distVec(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Absolute cubic path data from a network (scene/local path coords). */
export function networkToPathData(net: VectorNetwork): TSimplePathData {
  const { nodes, closed } = net
  if (nodes.length === 0) return []
  const data: TSimplePathData = [['M', nodes[0].point.x, nodes[0].point.y]]

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1]
    const cur = nodes[i]
    const c1 = prev.handleOut ? addVec(prev.point, prev.handleOut) : cloneVec(prev.point)
    const c2 = cur.handleIn ? addVec(cur.point, cur.handleIn) : cloneVec(cur.point)
    data.push(['C', c1.x, c1.y, c2.x, c2.y, cur.point.x, cur.point.y])
  }

  if (closed && nodes.length >= 2) {
    const last = nodes[nodes.length - 1]
    const first = nodes[0]
    const c1 = last.handleOut ? addVec(last.point, last.handleOut) : cloneVec(last.point)
    const c2 = first.handleIn ? addVec(first.point, first.handleIn) : cloneVec(first.point)
    data.push(['C', c1.x, c1.y, c2.x, c2.y, first.point.x, first.point.y])
    data.push(['Z'])
  }

  return data
}

/** Parse Fabric simple absolute path into a network (supports M/L/C/Q/Z). */
export function pathDataToNetwork(path: TSimplePathData | unknown[]): VectorNetwork {
  const nodes: VectorNode[] = []
  let closed = false
  let cursor: Vec2 = { x: 0, y: 0 }
  let start: Vec2 = { x: 0, y: 0 }

  const pushNode = (point: Vec2, handleIn: Vec2 | null, handleOut: Vec2 | null = null) => {
    const last = nodes[nodes.length - 1]
    if (last && distVec(last.point, point) < EPS) {
      if (handleIn) last.handleIn = handleIn
      if (handleOut) last.handleOut = handleOut
      return last
    }
    const node: VectorNode = {
      id: nid(),
      point: cloneVec(point),
      handleIn,
      handleOut,
      type: handleIn || handleOut ? 'asymmetric' : 'corner',
    }
    nodes.push(node)
    return node
  }

  for (const cmd of path as Array<unknown[]>) {
    if (!cmd || !cmd.length) continue
    const op = String(cmd[0])
    if (op === 'M') {
      cursor = { x: Number(cmd[1]), y: Number(cmd[2]) }
      start = cloneVec(cursor)
      pushNode(cursor, null, null)
    } else if (op === 'L') {
      cursor = { x: Number(cmd[1]), y: Number(cmd[2]) }
      pushNode(cursor, null, null)
    } else if (op === 'Q') {
      const qx = Number(cmd[1])
      const qy = Number(cmd[2])
      const x = Number(cmd[3])
      const y = Number(cmd[4])
      // Elevate quadratic to cubic: CP1 = P0 + 2/3 (Q-P0), CP2 = P1 + 2/3 (Q-P1)
      const p0 = cursor
      const q = { x: qx, y: qy }
      const p1 = { x, y }
      const c1 = {
        x: p0.x + (2 / 3) * (q.x - p0.x),
        y: p0.y + (2 / 3) * (q.y - p0.y),
      }
      const c2 = {
        x: p1.x + (2 / 3) * (q.x - p1.x),
        y: p1.y + (2 / 3) * (q.y - p1.y),
      }
      const prev = nodes[nodes.length - 1]
      if (prev) prev.handleOut = subVec(c1, prev.point)
      cursor = p1
      pushNode(cursor, subVec(c2, cursor), null)
    } else if (op === 'C') {
      const c1 = { x: Number(cmd[1]), y: Number(cmd[2]) }
      const c2 = { x: Number(cmd[3]), y: Number(cmd[4]) }
      const end = { x: Number(cmd[5]), y: Number(cmd[6]) }
      const prev = nodes[nodes.length - 1]
      if (prev) prev.handleOut = subVec(c1, prev.point)
      cursor = end
      pushNode(cursor, subVec(c2, cursor), null)
    } else if (op === 'Z' || op === 'z') {
      closed = true
      cursor = cloneVec(start)
    }
  }

  // If closed and first/last coincide, merge last into first handles
  if (closed && nodes.length > 1 && distVec(nodes[0].point, nodes[nodes.length - 1].point) < EPS) {
    const first = nodes[0]
    const last = nodes.pop()!
    if (last.handleIn) first.handleIn = last.handleIn
  }

  return { nodes, closed }
}

export function pointsToNetwork(points: Vec2[], closed: boolean): VectorNetwork {
  return {
    closed,
    nodes: points.map((p) => ({
      id: nid(),
      point: cloneVec(p),
      handleIn: null,
      handleOut: null,
      type: 'corner' as const,
    })),
  }
}

/** Sample cubic Bezier at t. */
export function cubicAt(p0: Vec2, c1: Vec2, c2: Vec2, p1: Vec2, t: number): Vec2 {
  const u = 1 - t
  return {
    x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x,
    y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y,
  }
}

export function segmentControls(net: VectorNetwork, index: number): {
  p0: Vec2
  c1: Vec2
  c2: Vec2
  p1: Vec2
  a: VectorNode
  b: VectorNode
} | null {
  const { nodes, closed } = net
  if (nodes.length < 2) return null
  if (index < 0) return null
  if (!closed && index >= nodes.length - 1) return null
  if (closed && index >= nodes.length) return null
  const a = nodes[index]
  const b = nodes[(index + 1) % nodes.length]
  const c1 = a.handleOut ? addVec(a.point, a.handleOut) : cloneVec(a.point)
  const c2 = b.handleIn ? addVec(b.point, b.handleIn) : cloneVec(b.point)
  return { p0: a.point, c1, c2, p1: b.point, a, b }
}

/** Bend a segment by pulling the midpoint toward `pull` (scene coords). */
export function bendSegment(net: VectorNetwork, segmentIndex: number, pull: Vec2): VectorNetwork {
  const seg = segmentControls(net, segmentIndex)
  if (!seg) return net
  const mid = cubicAt(seg.p0, seg.c1, seg.c2, seg.p1, 0.5)
  const delta = subVec(pull, mid)
  const next = structuredClone(net) as VectorNetwork
  const a = next.nodes[segmentIndex]
  const b = next.nodes[(segmentIndex + 1) % next.nodes.length]
  const baseOut = a.handleOut ?? scaleVec(subVec(b.point, a.point), 1 / 3)
  const baseIn = b.handleIn ?? scaleVec(subVec(a.point, b.point), 1 / 3)
  a.handleOut = addVec(baseOut, delta)
  b.handleIn = addVec(baseIn, delta)
  if (a.type === 'corner') a.type = 'asymmetric'
  if (b.type === 'corner') b.type = 'asymmetric'
  return next
}

export function applyNetworkToPath(path: VectorObject, net: VectorNetwork) {
  path.vectorNetwork = net
  path.shapeKind = 'vector'
  const data = networkToPathData(net)
  path.set({ path: data as never, dirty: true, objectCaching: false })
  // Path.set path via _setPath when available
  const anyPath = path as Path & { _setPath?: (p: unknown, skip?: boolean) => void }
  if (typeof anyPath._setPath === 'function') {
    anyPath._setPath(data, false)
  }
  path.setCoords()
}

export function readNetworkFromObject(obj: FabricObject): VectorNetwork | null {
  const v = obj as VectorObject
  if (v.vectorNetwork?.nodes?.length) {
    return structuredClone(v.vectorNetwork) as VectorNetwork
  }
  if (obj instanceof Path && Array.isArray(obj.path)) {
    return pathDataToNetwork(obj.path as TSimplePathData)
  }
  if (obj instanceof Polygon || obj instanceof Polyline) {
    const pts = (obj.points ?? []).map((p) => ({ x: p.x, y: p.y }))
    // Points are relative to pathOffset; convert to scene via object transform of local points
    const scenePts = pts.map((p) => {
      const tl = obj.getPointByOrigin('left', 'top')
      // Fabric polygon points are relative to center/pathOffset — use calcTransformMatrix
      const m = obj.calcTransformMatrix()
      const x = m[0] * p.x + m[2] * p.y + m[4]
      const y = m[1] * p.x + m[3] * p.y + m[5]
      // Prefer getCenterPoint offset approach when pathOffset exists
      void tl
      return { x, y }
    })
    return pointsToNetwork(scenePts, obj instanceof Polygon)
  }
  return null
}

export function createVectorPath(
  net: VectorNetwork,
  style: { stroke?: string; fill?: string; strokeWidth?: number; name?: string } = {}
): VectorObject {
  const data = networkToPathData(net)
  // Let Fabric own left/top/pathOffset from the path commands — do not force left/top origin
  // or re-apply absolute scene path data afterward (that pushed strokes off-canvas).
  const path = new Path(data, {
    fill: style.fill ?? (net.closed ? 'rgba(23,23,23,0.04)' : ''),
    stroke: style.stroke ?? '#171717',
    strokeWidth: Math.max(1, style.strokeWidth ?? 2),
    strokeUniform: true,
    objectCaching: false,
    selectable: true,
    evented: true,
    visible: true,
  }) as VectorObject
  path.shapeKind = 'vector'
  path.vectorNetwork = structuredClone(net) as VectorNetwork
  path.name = style.name ?? 'Vector'
  ensureObjectId(path)
  applyVectorObjectChrome(path)
  path.setCoords()
  path.dirty = true
  return path
}

/** Tag a freehand Path as an editable vector. */
export function promotePathToVector(path: Path, name = 'Vector'): VectorObject {
  const v = path as VectorObject
  v.shapeKind = 'vector'
  v.name = v.name ?? name
  ensureObjectId(v)
  const net = pathDataToNetwork((path.path ?? []) as TSimplePathData)
  // Paths from PencilBrush are often relative to path offset — keep as-is for editing in local space
  v.vectorNetwork = net
  v.set({ objectCaching: false })
  applyVectorObjectChrome(v)
  return v
}

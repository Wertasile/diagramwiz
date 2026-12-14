import {
  Canvas,
  Circle,
  Line,
  Path,
  Point,
  util,
  type FabricObject,
  type TPointerEvent,
} from 'fabric'
import { getCanvasAccent } from '@/components/playground/shared/mode-accent'
import {
  bendSegment,
  cloneVec,
  createVectorPath,
  cubicAt,
  distVec,
  isVectorObject,
  networkToPathData,
  pathDataToNetwork,
  promotePathToVector,
  readNetworkFromObject,
  segmentControls,
  subVec,
  type Vec2,
  type VectorNetwork,
  type VectorObject,
} from './vector-network'
import { addObjectToCanvas } from '../object-utils'
import { applyVectorObjectChrome, restoreVectorStroke } from './vector-chrome'

export type VectorTool = 'move' | 'lasso' | 'paint' | 'bend' | 'cut' | 'erase'

export type VectorEditCleanup = () => void

type OverlayKind = 'anchor' | 'handleIn' | 'handleOut' | 'handleLine'

type Overlay = Circle | Line & { __kind?: OverlayKind; __nodeIndex?: number }

const PREVIEW = '__vector-edit-'

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  )
}

function scenePoint(canvas: Canvas, e: TPointerEvent): Vec2 {
  const p = canvas.getScenePoint(e)
  return { x: p.x, y: p.y }
}

/** Path-command space → scene (accounts for pathOffset + object transform). */
function pathSpaceToScene(path: Path, x: number, y: number): Vec2 {
  const local = new Point(x - path.pathOffset.x, y - path.pathOffset.y)
  const t = util.transformPoint(local, path.calcTransformMatrix())
  return { x: t.x, y: t.y }
}

/** Build editable scene-space network from the live Fabric path commands. */
export function readSceneNetwork(path: VectorObject): VectorNetwork {
  const raw = pathDataToNetwork((path.path ?? []) as never)
  return {
    closed: raw.closed,
    nodes: raw.nodes.map((n) => {
      const point = pathSpaceToScene(path, n.point.x, n.point.y)
      const handleIn = n.handleIn
        ? subVec(
            pathSpaceToScene(path, n.point.x + n.handleIn.x, n.point.y + n.handleIn.y),
            point
          )
        : null
      const handleOut = n.handleOut
        ? subVec(
            pathSpaceToScene(path, n.point.x + n.handleOut.x, n.point.y + n.handleOut.y),
            point
          )
        : null
      return { ...n, point, handleIn, handleOut }
    }),
  }
}

/**
 * Rebuild path from scene-space network. Always construct a fresh Path so Fabric
 * recomputes left/top/pathOffset — never treat scene nets as path-local.
 */
function commitSceneNetwork(path: VectorObject, sceneNet: VectorNetwork) {
  const data = networkToPathData(sceneNet)
  const fresh = new Path(data, {
    fill: path.fill,
    stroke: path.stroke,
    strokeWidth: path.strokeWidth,
    strokeUniform: true,
    objectCaching: false,
  })
  const anyPath = path as Path & { _setPath?: (p: unknown, adjust?: boolean) => void }
  path.set({
    scaleX: 1,
    scaleY: 1,
    angle: 0,
    flipX: false,
    flipY: false,
    skewX: 0,
    skewY: 0,
  })
  anyPath._setPath?.(fresh.path, true)
  path.set({
    left: fresh.left,
    top: fresh.top,
    width: fresh.width,
    height: fresh.height,
    pathOffset: fresh.pathOffset,
  })
  path.vectorNetwork = pathDataToNetwork((path.path ?? []) as never)
  path.shapeKind = 'vector'
  applyVectorObjectChrome(path)
  // Stay in point-edit chrome while session is open
  path.set({
    hasBorders: false,
    hasControls: false,
    lockMovementX: true,
    lockMovementY: true,
  })
  path.setCoords()
  path.dirty = true
}

function nearestSegment(net: VectorNetwork, p: Vec2, threshold: number) {
  let best = -1
  let bestDist = threshold
  let bestT = 0.5
  const count = net.closed ? net.nodes.length : Math.max(0, net.nodes.length - 1)
  for (let i = 0; i < count; i++) {
    const seg = segmentControls(net, i)
    if (!seg) continue
    for (let s = 1; s < 20; s++) {
      const t = s / 20
      const pt = cubicAt(seg.p0, seg.c1, seg.c2, seg.p1, t)
      const d = distVec(pt, p)
      if (d < bestDist) {
        bestDist = d
        best = i
        bestT = t
      }
    }
  }
  return best >= 0 ? { index: best, t: bestT, dist: bestDist } : null
}

function nearestNode(net: VectorNetwork, p: Vec2, threshold: number) {
  let best = -1
  let bestDist = threshold
  net.nodes.forEach((n, i) => {
    const d = distVec(n.point, p)
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  })
  return best
}

export type VectorEditOptions = {
  getTool: () => VectorTool
  getFill?: () => string
  onNetworkChanged?: (path: VectorObject) => void
  onRequestExit?: () => void
  /** Continue / branch drawing from an anchor (pen tool). */
  onExtendFrom?: (path: VectorObject, nodeIndex: number, sceneNet: VectorNetwork) => void
  /** P while editing — arm pen to add from this vector. */
  onRequestPen?: (path: VectorObject) => void
}

/**
 * Enter Bezier edit mode for a vector Path. Overlays anchors + handles.
 * Uses skipTargetFind so handles outside the path bbox stay hittable.
 */
export function activateVectorEditSession(
  canvas: Canvas,
  target: FabricObject,
  options: VectorEditOptions
): VectorEditCleanup | null {
  let path: VectorObject
  if (isVectorObject(target) && target instanceof Path) {
    path = target
    if (!path.vectorNetwork) {
      path.vectorNetwork = pathDataToNetwork((path.path ?? []) as never)
    }
  } else if (target instanceof Path) {
    path = promotePathToVector(target)
  } else {
    const net = readNetworkFromObject(target)
    if (!net || net.nodes.length < 2) return null
    const style = {
      stroke: typeof target.stroke === 'string' ? target.stroke : '#171717',
      fill: typeof target.fill === 'string' ? target.fill : '',
      strokeWidth: target.strokeWidth ?? 2,
      name: (target as { name?: string }).name ?? 'Vector',
    }
    const replacement = createVectorPath(net, style)
    canvas.remove(target)
    addObjectToCanvas(canvas, replacement, { centerInViewport: false })
    canvas.setActiveObject(replacement)
    path = replacement
  }

  const prevSelection = canvas.selection
  const prevSkip = canvas.skipTargetFind
  const prevLockX = path.lockMovementX
  const prevLockY = path.lockMovementY

  // Custom hit-testing only — Fabric bbox would eat clicks outside the stroke
  canvas.selection = false
  canvas.skipTargetFind = true
  path.set({
    hasBorders: false,
    hasControls: false,
    lockMovementX: true,
    lockMovementY: true,
  })
  canvas.setActiveObject(path)

  let sceneNet = readSceneNetwork(path)

  const overlays: Overlay[] = []
  let drag:
    | { kind: 'anchor' | 'handleIn' | 'handleOut'; index: number; start: Vec2 }
    | { kind: 'bend'; segment: number }
    | null = null
  let selected = new Set<number>()

  const clearOverlays = () => {
    for (const o of overlays) canvas.remove(o)
    overlays.length = 0
  }

  const makeAnchor = (p: Vec2, index: number, active: boolean) => {
    const c = new Circle({
      left: p.x,
      top: p.y,
      originX: 'center',
      originY: 'center',
      radius: active ? 7 : 6,
      fill: '#ffffff',
      stroke: active ? getCanvasAccent() : '#111111',
      strokeWidth: 2,
      selectable: false,
      evented: false,
      excludeFromExport: true,
      objectCaching: false,
    }) as Circle & { __kind: OverlayKind; __nodeIndex: number; id?: string }
    c.__kind = 'anchor'
    c.__nodeIndex = index
    c.id = `${PREVIEW}anchor-${index}`
    return c
  }

  const makeHandle = (p: Vec2, index: number, kind: 'handleIn' | 'handleOut') => {
    const c = new Circle({
      left: p.x,
      top: p.y,
      originX: 'center',
      originY: 'center',
      radius: 6,
      fill: getCanvasAccent(),
      stroke: '#ffffff',
      strokeWidth: 1,
      selectable: false,
      evented: false,
      excludeFromExport: true,
      objectCaching: false,
    }) as Circle & { __kind: OverlayKind; __nodeIndex: number; id?: string }
    c.__kind = kind
    c.__nodeIndex = index
    c.id = `${PREVIEW}${kind}-${index}`
    return c
  }

  const makeHandleLine = (a: Vec2, b: Vec2) => {
    const line = new Line([a.x, a.y, b.x, b.y], {
      stroke: getCanvasAccent(),
      strokeWidth: 1,
      selectable: false,
      evented: false,
      excludeFromExport: true,
      objectCaching: false,
    }) as Line & { id?: string }
    line.id = `${PREVIEW}hline`
    return line
  }

  const rebuildOverlays = () => {
    clearOverlays()
    sceneNet.nodes.forEach((n, i) => {
      if (n.handleIn) {
        const hp = { x: n.point.x + n.handleIn.x, y: n.point.y + n.handleIn.y }
        overlays.push(makeHandleLine(n.point, hp))
        overlays.push(makeHandle(hp, i, 'handleIn'))
      }
      if (n.handleOut) {
        const hp = { x: n.point.x + n.handleOut.x, y: n.point.y + n.handleOut.y }
        overlays.push(makeHandleLine(n.point, hp))
        overlays.push(makeHandle(hp, i, 'handleOut'))
      }
      overlays.push(makeAnchor(n.point, i, selected.has(i)))
    })
    for (const o of overlays) {
      canvas.add(o)
      canvas.bringObjectToFront(o)
    }
    canvas.requestRenderAll()
  }

  const persist = () => {
    commitSceneNetwork(path, sceneNet)
    sceneNet = readSceneNetwork(path)
    rebuildOverlays()
    options.onNetworkChanged?.(path)
    canvas.fire('object:modified', { target: path })
  }

  rebuildOverlays()

  const hitOverlay = (p: Vec2) => {
    const zoom = canvas.getZoom()
    // Generous threshold so handles past the stroke bbox stay usable
    const thresh = 18 / zoom
    for (let i = overlays.length - 1; i >= 0; i--) {
      const o = overlays[i] as Circle & { __kind?: OverlayKind; __nodeIndex?: number }
      if (!(o instanceof Circle) || o.__nodeIndex === undefined || !o.__kind) continue
      if (o.__kind === 'handleLine') continue
      const d = distVec(p, { x: o.left ?? 0, y: o.top ?? 0 })
      if (d <= thresh) return { kind: o.__kind, index: o.__nodeIndex }
    }
    return null
  }

  const onDown = (opt: { e: TPointerEvent }) => {
    const e = opt.e as MouseEvent
    if (e.button !== 0) return
    const p = scenePoint(canvas, opt.e)
    const tool = options.getTool()
    const zoom = canvas.getZoom()
    const thresh = 16 / zoom

    if (tool === 'paint') {
      if (sceneNet.closed) {
        const fill = options.getFill?.() ?? '#d0d7de'
        path.set({ fill })
        canvas.requestRenderAll()
        options.onNetworkChanged?.(path)
      }
      return
    }

    if (tool === 'erase') {
      const ni = nearestNode(sceneNet, p, thresh)
      if (ni >= 0 && sceneNet.nodes.length > 2) {
        sceneNet.nodes.splice(ni, 1)
        selected.clear()
        persist()
      }
      return
    }

    if (tool === 'cut') {
      const hit = nearestSegment(sceneNet, p, thresh)
      if (!hit) return
      const seg = segmentControls(sceneNet, hit.index)
      if (!seg) return
      const splitPt = cubicAt(seg.p0, seg.c1, seg.c2, seg.p1, hit.t)
      const leftNodes = sceneNet.nodes.slice(0, hit.index + 1).map((n) => structuredClone(n))
      const rightNodes = sceneNet.nodes.slice(hit.index + 1).map((n) => structuredClone(n))
      leftNodes.push({
        id: `vn_cut_l`,
        point: cloneVec(splitPt),
        handleIn: null,
        handleOut: null,
        type: 'corner',
      })
      rightNodes.unshift({
        id: `vn_cut_r`,
        point: cloneVec(splitPt),
        handleIn: null,
        handleOut: null,
        type: 'corner',
      })
      if (sceneNet.closed) {
        const joined = [...rightNodes, ...leftNodes.slice(0, -1)]
        sceneNet = { closed: false, nodes: joined }
        persist()
      } else {
        const leftNet: VectorNetwork = { closed: false, nodes: leftNodes }
        const rightNet: VectorNetwork = { closed: false, nodes: rightNodes }
        commitSceneNetwork(path, leftNet)
        const other = createVectorPath(rightNet, {
          stroke: typeof path.stroke === 'string' ? path.stroke : '#171717',
          fill: '',
          strokeWidth: path.strokeWidth ?? 2,
        })
        addObjectToCanvas(canvas, other, { centerInViewport: false })
        sceneNet = readSceneNetwork(path)
        rebuildOverlays()
        options.onNetworkChanged?.(path)
      }
      return
    }

    // Figma: hold Ctrl/Cmd for temporary Bend regardless of tool
    const bendMod = e.metaKey || e.ctrlKey
    const effectiveBend = tool === 'bend' || bendMod

    if (effectiveBend) {
      const overBend = hitOverlay(p)
      if (overBend && (overBend.kind === 'handleIn' || overBend.kind === 'handleOut' || overBend.kind === 'anchor')) {
        if (overBend.kind === 'anchor') {
          selected = new Set([overBend.index])
          rebuildOverlays()
        }
        drag = { kind: overBend.kind, index: overBend.index, start: p }
        return
      }
      const hit = nearestSegment(sceneNet, p, thresh * 1.5)
      if (hit) {
        drag = { kind: 'bend', segment: hit.index }
      }
      return
    }

    const over = hitOverlay(p)
    if (over && (over.kind === 'anchor' || over.kind === 'handleIn' || over.kind === 'handleOut')) {
      if (over.kind === 'anchor') {
        if (!e.shiftKey) selected = new Set([over.index])
        else if (selected.has(over.index)) selected.delete(over.index)
        else selected.add(over.index)
        rebuildOverlays()
      }
      drag = { kind: over.kind, index: over.index, start: p }
      return
    }

    if (tool === 'move' || tool === 'lasso') {
      const ni = nearestNode(sceneNet, p, thresh)
      if (ni >= 0) {
        selected = new Set([ni])
        drag = { kind: 'anchor', index: ni, start: p }
        rebuildOverlays()
      } else {
        // Drag mid-segment = bend (Figma move tool convenience)
        const onStroke = nearestSegment(sceneNet, p, thresh * 2)
        if (onStroke) {
          drag = { kind: 'bend', segment: onStroke.index }
          return
        }
        // Only exit when clearly away from the path
        const far = nearestSegment(sceneNet, p, thresh * 4) || nearestNode(sceneNet, p, thresh * 4) >= 0
        if (!far) options.onRequestExit?.()
        else {
          selected.clear()
          rebuildOverlays()
        }
      }
    }
  }

  const onMove = (opt: { e: TPointerEvent }) => {
    if (!drag) return
    const p = scenePoint(canvas, opt.e)
    if (drag.kind === 'bend') {
      sceneNet = bendSegment(sceneNet, drag.segment, p)
      commitSceneNetwork(path, sceneNet)
      sceneNet = readSceneNetwork(path)
      rebuildOverlays()
      return
    }
    const node = sceneNet.nodes[drag.index]
    if (!node) return
    if (drag.kind === 'anchor') {
      const dx = p.x - node.point.x
      const dy = p.y - node.point.y
      const indices = selected.size ? [...selected] : [drag.index]
      for (const i of indices) {
        const n = sceneNet.nodes[i]
        if (!n) continue
        n.point = { x: n.point.x + dx, y: n.point.y + dy }
      }
      drag = { ...drag, start: p }
      if (indices.length === 1) {
        node.point = cloneVec(p)
      }
    } else if (drag.kind === 'handleIn') {
      node.handleIn = subVec(p, node.point)
      // Alt = break mirror (Figma); otherwise keep smooth opposite handle
      const e = opt.e as MouseEvent
      if (!e.altKey && (node.type === 'smooth' || node.type === 'asymmetric') && node.handleOut) {
        if (node.type === 'smooth') {
          const len = Math.hypot(node.handleOut.x, node.handleOut.y)
          const hin = node.handleIn
          const nlen = Math.hypot(hin.x, hin.y) || 1
          node.handleOut = { x: (-hin.x / nlen) * len, y: (-hin.y / nlen) * len }
        }
      } else if (e.altKey) {
        node.type = 'asymmetric'
      } else if (node.type === 'corner') {
        node.type = 'asymmetric'
      }
    } else if (drag.kind === 'handleOut') {
      node.handleOut = subVec(p, node.point)
      const e = opt.e as MouseEvent
      if (!e.altKey && (node.type === 'smooth' || node.type === 'asymmetric') && node.handleIn) {
        if (node.type === 'smooth') {
          const len = Math.hypot(node.handleIn.x, node.handleIn.y)
          const hout = node.handleOut
          const nlen = Math.hypot(hout.x, hout.y) || 1
          node.handleIn = { x: (-hout.x / nlen) * len, y: (-hout.y / nlen) * len }
        }
      } else if (e.altKey) {
        node.type = 'asymmetric'
      } else if (node.type === 'corner') {
        node.type = 'asymmetric'
      }
    }
    commitSceneNetwork(path, sceneNet)
    sceneNet = readSceneNetwork(path)
    rebuildOverlays()
  }

  const onUp = () => {
    if (drag) {
      drag = null
      persist()
      options.onNetworkChanged?.(path)
    }
  }

  const onDbl = (opt: { e: TPointerEvent }) => {
    const p = scenePoint(canvas, opt.e)
    const zoom = canvas.getZoom()
    const ni = nearestNode(sceneNet, p, 14 / zoom)
    if (ni < 0) return
    // Commit current geometry, then hand off to pen extend mode
    persist()
    options.onExtendFrom?.(path, ni, sceneNet)
  }

  const onKey = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return
    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      options.onRequestExit?.()
      return
    }
    // P in vector edit → add points with pen (Figma)
    if (e.key.toLowerCase() === 'p' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      e.stopPropagation()
      persist()
      options.onRequestPen?.(path)
      return
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected.size) {
      e.preventDefault()
      e.stopPropagation()
      if (sceneNet.nodes.length - selected.size < 2) return
      sceneNet.nodes = sceneNet.nodes.filter((_, i) => !selected.has(i))
      selected.clear()
      persist()
    }
  }

  canvas.on('mouse:down', onDown)
  canvas.on('mouse:move', onMove)
  canvas.on('mouse:up', onUp)
  canvas.on('mouse:dblclick', onDbl)
  window.addEventListener('keydown', onKey, true)

  return () => {
    clearOverlays()
    canvas.off('mouse:down', onDown)
    canvas.off('mouse:move', onMove)
    canvas.off('mouse:up', onUp)
    canvas.off('mouse:dblclick', onDbl)
    window.removeEventListener('keydown', onKey, true)
    canvas.selection = prevSelection
    canvas.skipTargetFind = prevSkip
    path.set({
      lockMovementX: prevLockX,
      lockMovementY: prevLockY,
      hasBorders: false,
      hasControls: false,
    })
    applyVectorObjectChrome(path)
    // Keep selection highlight if still active
    if (canvas.getActiveObject() === path) {
      path.set({ stroke: getCanvasAccent() })
    } else {
      restoreVectorStroke(path)
    }
    canvas.requestRenderAll()
  }
}

export function isVectorEditOverlay(obj: FabricObject) {
  const id = (obj as FabricObject & { id?: string }).id ?? ''
  return id.startsWith(PREVIEW)
}

export { promotePathToVector, isVectorObject, createVectorPath }

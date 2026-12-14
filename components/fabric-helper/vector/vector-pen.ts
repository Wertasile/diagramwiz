import { Canvas, Circle, Path, type FabricObject, type TPointerEvent } from 'fabric'
import { getCanvasAccent } from '@/components/playground/shared/mode-accent'
import { addObjectToCanvas } from '../object-utils'
import { getThemeLineStroke, LINE_CORNER_COLOR, LINE_CORNER_STROKE } from '../theme-lines'
import {
  cloneVec,
  createVectorPath,
  distVec,
  isVectorObject,
  pathDataToNetwork,
  pointsToNetwork,
  scaleVec,
  subVec,
  type Vec2,
  type VectorNetwork,
  type VectorNode,
  type VectorObject,
} from './vector-network'
import { applyVectorObjectChrome } from './vector-chrome'
import { readSceneNetwork } from './vector-edit-session'

export type VectorPenCleanup = () => void

export type VectorPenSeed = {
  /** Existing anchors to continue from (tip = last node). */
  nodes: VectorNode[]
  /** When set, finalize writes into this path instead of creating a new one. */
  target?: VectorObject
}

export type VectorPenOptions = {
  getStroke?: () => string
  getFill?: () => string
  getStrokeWidth?: () => number
  seed?: VectorPenSeed | null
  onRequestExit?: () => void
  /** Fired after each committed path. */
  onCreated?: (path: Path) => void
  /**
   * When true (default), finishing a path (Esc/Enter/close/dblclick) also exits the pen
   * so the user can select and edit. Press P again to draw more.
   */
  exitAfterCommit?: boolean
}

export type NearbyVectorHit = {
  path: VectorObject
  dist: number
}

const CLOSE_PX = 12
const SNAP_PX = 14
const PRE = '__vpen-'

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  )
}

/** Constrain a point to 45° increments relative to an origin (Figma Shift). */
function constrain45(origin: Vec2, pt: Vec2): Vec2 {
  const dx = pt.x - origin.x
  const dy = pt.y - origin.y
  const dist = Math.hypot(dx, dy)
  if (dist < 1e-6) return cloneVec(pt)
  const angle = Math.atan2(dy, dx)
  const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)
  return {
    x: origin.x + Math.cos(snapped) * dist,
    y: origin.y + Math.sin(snapped) * dist,
  }
}

/** Build seed nodes so `index` becomes the tip we draw from. */
export function seedNodesForExtend(net: VectorNetwork, index: number): VectorNode[] {
  const nodes = net.nodes.map((n) => structuredClone(n) as VectorNode)
  if (!nodes.length) return []
  const i = Math.max(0, Math.min(index, nodes.length - 1))
  if (i === nodes.length - 1) return nodes
  if (i === 0) {
    return nodes
      .slice()
      .reverse()
      .map((n) => ({
        ...n,
        handleIn: n.handleOut ? cloneVec(n.handleOut) : null,
        handleOut: n.handleIn ? cloneVec(n.handleIn) : null,
      }))
  }
  return nodes.slice(0, i + 1)
}

function listVectorPaths(canvas: Canvas): VectorObject[] {
  return canvas.getObjects().filter((o): o is VectorObject => {
    if ((o as FabricObject & { excludeFromExport?: boolean }).excludeFromExport) return false
    const id = (o as FabricObject & { id?: string }).id ?? ''
    if (id.startsWith(PRE) || id.startsWith('__vector-edit-')) return false
    return o instanceof Path && isVectorObject(o)
  })
}

/** Nearest vector under/near a scene point (stroke or node). */
export function findNearbyVectorPath(
  canvas: Canvas,
  pt: Vec2,
  maxDist: number
): NearbyVectorHit | null {
  let best: NearbyVectorHit | null = null
  for (const path of listVectorPaths(canvas)) {
    let net: VectorNetwork
    try {
      net = readSceneNetwork(path)
    } catch {
      continue
    }
    for (const n of net.nodes) {
      const d = distVec(pt, n.point)
      if (d <= maxDist && (!best || d < best.dist)) best = { path, dist: d }
    }
    const count = net.closed ? net.nodes.length : Math.max(0, net.nodes.length - 1)
    for (let i = 0; i < count; i++) {
      const a = net.nodes[i]
      const b = net.nodes[(i + 1) % net.nodes.length]
      if (!a || !b) continue
      for (let s = 1; s < 12; s++) {
        const t = s / 12
        const sample = {
          x: a.point.x + (b.point.x - a.point.x) * t,
          y: a.point.y + (b.point.y - a.point.y) * t,
        }
        const d = distVec(pt, sample)
        if (d <= maxDist && (!best || d < best.dist)) best = { path, dist: d }
      }
    }
  }
  return best
}

export type NearbyAnchorHit = {
  path: VectorObject
  index: number
  point: Vec2
  dist: number
  /** Open-path endpoint — click continues that path (Figma). */
  isOpenEndpoint: boolean
}

export function findNearbyVectorAnchor(
  canvas: Canvas,
  pt: Vec2,
  maxDist: number
): NearbyAnchorHit | null {
  let best: NearbyAnchorHit | null = null
  for (const path of listVectorPaths(canvas)) {
    let net: VectorNetwork
    try {
      net = readSceneNetwork(path)
    } catch {
      continue
    }
    net.nodes.forEach((n, index) => {
      const d = distVec(pt, n.point)
      if (d <= maxDist && (!best || d < best.dist)) {
        const isOpenEndpoint =
          !net.closed && (index === 0 || index === net.nodes.length - 1)
        best = { path, index, point: cloneVec(n.point), dist: d, isOpenEndpoint }
      }
    })
  }
  return best
}

/**
 * Figma-like vector pen:
 * - P tool: click = corner, click-drag = smooth handles
 * - Shift = 45° constrain; Alt while dragging = break handle mirror
 * - Hover/click open endpoint = continue that path
 * - Click any other anchor = branch a new path from that point
 * - Click first point (≥3) = close; Esc/Enter = finish open, stay in pen
 */
export function activateVectorPen(canvas: Canvas, options: VectorPenOptions = {}): VectorPenCleanup {
  const getStroke = options.getStroke ?? (() => getThemeLineStroke())
  const getFill =
    options.getFill ??
    (() =>
      document.documentElement.classList.contains('dark')
        ? 'rgba(255,255,255,0.06)'
        : 'rgba(23,23,23,0.04)')
  const getStrokeWidth = options.getStrokeWidth ?? (() => 2)
  const exitAfterCommit = options.exitAfterCommit !== false

  let nodes: VectorNode[] = (options.seed?.nodes ?? []).map((n) => structuredClone(n) as VectorNode)
  let extendTarget: VectorObject | null = options.seed?.target ?? null
  let cursor: Vec2 | null = null
  let draggingHandle = false
  let breakMirror = false
  let shiftDown = false
  let preview: Path | null = null
  const markers: Circle[] = []
  let closeRing: Circle | null = null
  let hoverHint: Circle | null = null
  let hoverAnchor: NearbyAnchorHit | null = null
  let disposed = false

  const prevSelection = canvas.selection
  const prevSkip = canvas.skipTargetFind
  canvas.selection = false
  canvas.skipTargetFind = true
  canvas.discardActiveObject()
  canvas.defaultCursor = 'crosshair'
  canvas.hoverCursor = 'crosshair'

  if (extendTarget) extendTarget.set({ visible: false })

  const clearHoverHint = () => {
    if (hoverHint) {
      canvas.remove(hoverHint)
      hoverHint = null
    }
  }

  const clearCloseRing = () => {
    if (closeRing) {
      canvas.remove(closeRing)
      closeRing = null
    }
  }

  const clearPreview = () => {
    if (preview) {
      canvas.remove(preview)
      preview = null
    }
    while (markers.length) {
      const m = markers.pop()
      if (m) canvas.remove(m)
    }
    clearCloseRing()
  }

  const clearAllEphemeral = () => {
    clearPreview()
    clearHoverHint()
  }

  const showHoverHint = (pt: Vec2, kind: 'continue' | 'branch') => {
    clearHoverHint()
    hoverHint = new Circle({
      left: pt.x,
      top: pt.y,
      originX: 'center',
      originY: 'center',
      radius: kind === 'continue' ? 8 : 6,
      fill: kind === 'continue' ? 'rgba(13,153,255,0.25)' : '#ffffff',
      stroke: getCanvasAccent(),
      strokeWidth: 2,
      selectable: false,
      evented: false,
      excludeFromExport: true,
    })
    ;(hoverHint as Circle & { id?: string }).id = `${PRE}hint`
    canvas.add(hoverHint)
    canvas.bringObjectToFront(hoverHint)
  }

  const tipPoint = (): Vec2 | null => (nodes.length ? nodes[nodes.length - 1].point : null)

  const resolveCursor = (raw: Vec2): Vec2 => {
    const tip = tipPoint()
    if (shiftDown && tip) return constrain45(tip, raw)
    return raw
  }

  const buildNet = (withCursor: boolean): VectorNetwork => {
    const list = nodes.map((n) => ({
      ...n,
      point: cloneVec(n.point),
      handleIn: n.handleIn ? cloneVec(n.handleIn) : null,
      handleOut: n.handleOut ? cloneVec(n.handleOut) : null,
    }))
    if (withCursor && cursor && list.length) {
      list.push({
        id: 'cursor',
        point: cloneVec(cursor),
        handleIn: null,
        handleOut: null,
        type: 'corner',
      })
    }
    return { nodes: list, closed: false }
  }

  const updatePreview = () => {
    clearPreview()
    if (!nodes.length) return
    const net = buildNet(Boolean(cursor) && !draggingHandle)
    const path = createVectorPath(net, {
      stroke: getStroke(),
      fill: '',
      strokeWidth: getStrokeWidth(),
    })
    path.set({
      selectable: false,
      evented: false,
      excludeFromExport: true,
      strokeDashArray: cursor && !draggingHandle ? [4, 4] : null,
    })
    ;(path as Path & { id?: string }).id = `${PRE}preview`
    preview = path
    canvas.add(path)

    nodes.forEach((n, i) => {
      const isFirst = i === 0
      const m = new Circle({
        left: n.point.x,
        top: n.point.y,
        originX: 'center',
        originY: 'center',
        radius: isFirst ? 5 : 4,
        fill: isFirst ? LINE_CORNER_COLOR : '#fff',
        stroke: isFirst ? LINE_CORNER_STROKE : getCanvasAccent(),
        strokeWidth: 1.5,
        selectable: false,
        evented: false,
        excludeFromExport: true,
      })
      ;(m as Circle & { id?: string }).id = `${PRE}pt`
      markers.push(m)
      canvas.add(m)
    })

    // Figma close affordance: ring on first point when cursor is near
    if (nodes.length >= 3 && cursor) {
      const zoom = canvas.getZoom()
      if (distVec(cursor, nodes[0].point) * zoom <= CLOSE_PX) {
        closeRing = new Circle({
          left: nodes[0].point.x,
          top: nodes[0].point.y,
          originX: 'center',
          originY: 'center',
          radius: 9,
          fill: '',
          stroke: getCanvasAccent(),
          strokeWidth: 2,
          selectable: false,
          evented: false,
          excludeFromExport: true,
        })
        ;(closeRing as Circle & { id?: string }).id = `${PRE}close`
        canvas.add(closeRing)
      }
    }

    // Handle lines while dragging
    if (draggingHandle && nodes.length) {
      const last = nodes[nodes.length - 1]
      if (last.handleOut) {
        const hp = { x: last.point.x + last.handleOut.x, y: last.point.y + last.handleOut.y }
        const h = new Circle({
          left: hp.x,
          top: hp.y,
          originX: 'center',
          originY: 'center',
          radius: 3.5,
          fill: getCanvasAccent(),
          stroke: '#fff',
          strokeWidth: 1,
          selectable: false,
          evented: false,
          excludeFromExport: true,
        })
        ;(h as Circle & { id?: string }).id = `${PRE}handle`
        markers.push(h)
        canvas.add(h)
      }
    }

    canvas.requestRenderAll()
  }

  const beginFreshStroke = () => {
    nodes = []
    extendTarget = null
    cursor = null
    draggingHandle = false
    clearAllEphemeral()
  }

  const finishAndMaybeExit = (path: Path) => {
    options.onCreated?.(path)
    canvas.requestRenderAll()
    if (exitAfterCommit) {
      disposed = true
      options.onRequestExit?.()
    }
  }

  const commitPath = (closed: boolean) => {
    if (nodes.length < 2) {
      if (extendTarget) {
        extendTarget.set({ visible: true })
        canvas.setActiveObject(extendTarget)
      }
      beginFreshStroke()
      return
    }
    const net: VectorNetwork = {
      closed,
      nodes: nodes.map((n) => structuredClone(n)),
    }
    const stroke = getStroke()
    const target = extendTarget
    beginFreshStroke()

    if (target) {
      const fresh = createVectorPath(net, {
        stroke,
        fill: closed
          ? typeof target.fill === 'string' && target.fill
            ? target.fill
            : getFill()
          : '',
        strokeWidth: target.strokeWidth ?? getStrokeWidth(),
        name: target.name ?? 'Vector',
      })
      target.set({
        left: fresh.left,
        top: fresh.top,
        path: fresh.path as never,
        width: fresh.width,
        height: fresh.height,
        pathOffset: fresh.pathOffset,
        scaleX: 1,
        scaleY: 1,
        angle: 0,
        fill: fresh.fill,
        stroke,
        visible: true,
      })
      const anyPath = target as Path & { _setPath?: (p: unknown, a?: boolean) => void }
      anyPath._setPath?.(fresh.path, false)
      target.vectorNetwork = pathDataToNetwork((target.path ?? []) as never)
      applyVectorObjectChrome(target)
      target.setCoords()
      canvas.setActiveObject(target)
      finishAndMaybeExit(target)
      return
    }

    const path = createVectorPath(net, {
      stroke,
      fill: closed ? getFill() : '',
      strokeWidth: getStrokeWidth(),
      name: 'Vector',
    })
    addObjectToCanvas(canvas, path, { centerInViewport: false })
    canvas.bringObjectToFront(path)
    canvas.setActiveObject(path)
    finishAndMaybeExit(path)
  }

  const attachToExisting = (hit: NearbyAnchorHit) => {
    clearHoverHint()
    if (hit.isOpenEndpoint) {
      // Continue the same open path from that endpoint
      const sceneNet = readSceneNetwork(hit.path)
      nodes = seedNodesForExtend(sceneNet, hit.index)
      extendTarget = hit.path
      extendTarget.set({ visible: false })
    } else {
      // Branch: new path starting at this shared point
      nodes = [
        {
          id: `vn_branch_${hit.index}`,
          point: cloneVec(hit.point),
          handleIn: null,
          handleOut: null,
          type: 'corner',
        },
      ]
      extendTarget = null
    }
    draggingHandle = true
    cursor = cloneVec(hit.point)
    updatePreview()
  }

  const onMove = (opt: { e: TPointerEvent }) => {
    const e = opt.e as MouseEvent
    shiftDown = e.shiftKey
    breakMirror = e.altKey
    const raw = canvas.getScenePoint(opt.e)
    cursor = resolveCursor({ x: raw.x, y: raw.y })
    const zoom = canvas.getZoom()

    if (!nodes.length) {
      hoverAnchor = findNearbyVectorAnchor(canvas, cursor, SNAP_PX / zoom)
      if (hoverAnchor) {
        showHoverHint(hoverAnchor.point, hoverAnchor.isOpenEndpoint ? 'continue' : 'branch')
        canvas.defaultCursor = 'pointer'
      } else {
        clearHoverHint()
        canvas.defaultCursor = 'crosshair'
      }
      canvas.hoverCursor = canvas.defaultCursor
      return
    }

    clearHoverHint()

    if (draggingHandle && nodes.length) {
      const last = nodes[nodes.length - 1]
      last.handleOut = subVec(cursor, last.point)
      if (breakMirror) {
        last.type = 'asymmetric'
        // leave handleIn as-is (or null)
      } else {
        last.handleIn = scaleVec(last.handleOut, -1)
        last.type = 'smooth'
      }
      updatePreview()
      return
    }

    updatePreview()
  }

  const onDown = (opt: { e: TPointerEvent }) => {
    const e = opt.e as MouseEvent
    if (e.button !== 0) return
    shiftDown = e.shiftKey
    breakMirror = e.altKey
    const raw = canvas.getScenePoint(opt.e)
    let pt = { x: raw.x, y: raw.y }
    const zoom = canvas.getZoom()

    // Idle: snap to existing anchors (continue / branch)
    if (!nodes.length) {
      const hit =
        findNearbyVectorAnchor(canvas, pt, SNAP_PX / zoom) ?? hoverAnchor
      if (hit) {
        attachToExisting(hit)
        return
      }
      nodes = [
        {
          id: `vn_0_${Math.random().toString(36).slice(2, 6)}`,
          point: cloneVec(pt),
          handleIn: null,
          handleOut: null,
          type: 'corner',
        },
      ]
      draggingHandle = true
      cursor = pt
      updatePreview()
      return
    }

    pt = resolveCursor(pt)

    // Close path
    if (nodes.length >= 3 && distVec(pt, nodes[0].point) * zoom <= CLOSE_PX) {
      commitPath(true)
      return
    }

    nodes.push({
      id: `vn_${nodes.length}_${Math.random().toString(36).slice(2, 6)}`,
      point: cloneVec(pt),
      handleIn: null,
      handleOut: null,
      type: 'corner',
    })
    draggingHandle = true
    cursor = pt
    updatePreview()
  }

  const onUp = () => {
    draggingHandle = false
    if (nodes.length) updatePreview()
  }

  const onDbl = () => {
    if (nodes.length >= 2) commitPath(false)
  }

  const onKey = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return
    if (e.key === 'Shift') shiftDown = e.type === 'keydown'
    if (e.key === 'Alt') breakMirror = e.type === 'keydown'

    if (e.type !== 'keydown') return

    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      if (nodes.length >= 2) {
        commitPath(false)
        // Stay in pen (Figma) — ready for next path
      } else if (nodes.length === 1) {
        if (extendTarget) {
          extendTarget.set({ visible: true })
          canvas.setActiveObject(extendTarget)
        }
        beginFreshStroke()
      } else {
        // Idle Esc exits the tool
        disposed = true
        options.onRequestExit?.()
      }
      return
    }
    if ((e.key === 'Backspace' || e.key === 'Delete') && nodes.length) {
      e.preventDefault()
      e.stopPropagation()
      nodes.pop()
      if (!nodes.length) {
        if (extendTarget) {
          extendTarget.set({ visible: true })
          extendTarget = null
        }
        beginFreshStroke()
      } else updatePreview()
    }
  }

  if (nodes.length) updatePreview()

  canvas.on('mouse:move', onMove)
  canvas.on('mouse:down', onDown)
  canvas.on('mouse:up', onUp)
  canvas.on('mouse:dblclick', onDbl)
  window.addEventListener('keydown', onKey, true)
  window.addEventListener('keyup', onKey, true)

  return () => {
    if (!disposed && nodes.length >= 2) {
      commitPath(false)
    } else {
      if (extendTarget) extendTarget.set({ visible: true })
      clearAllEphemeral()
    }
    canvas.off('mouse:move', onMove)
    canvas.off('mouse:down', onDown)
    canvas.off('mouse:up', onUp)
    canvas.off('mouse:dblclick', onDbl)
    window.removeEventListener('keydown', onKey, true)
    window.removeEventListener('keyup', onKey, true)
    canvas.selection = prevSelection
    canvas.skipTargetFind = prevSkip
    canvas.defaultCursor = 'default'
    canvas.hoverCursor = 'move'
    canvas.requestRenderAll()
  }
}

/** Legacy helper kept for open polyline conversion. */
export function networkFromPoints(points: Vec2[], closed: boolean) {
  return pointsToNetwork(points, closed)
}

import { Canvas, Circle, Polyline, type TPointerEvent } from 'fabric'
import { addObjectToCanvas } from './object-utils'
import { enableLineVertexEditing, type ConnectorLine } from './add-shapes'
import {
  getThemeLineStroke,
  LINE_CORNER_COLOR,
  LINE_CORNER_STROKE,
} from './theme-lines'
import {
  calculateCanvasObjectPoints,
  type PortType,
} from './connectors/ports'
import { snapPointToGrid } from './grid-snap'
import { ensureLineHeadRendering, setLineHeads } from './line-heads'

type XY = { x: number; y: number }

const PREVIEW_ID = '__line-pen-'

export type LinePenCleanup = () => void

export type LinePenOptions = {
  getStroke?: () => string
  getStrokeWidth?: () => number
  getSnapDistance?: () => number
  onRequestExit?: () => void
  onEndpointDrag?: (line: Polyline, pointIndex: number) => void
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  )
}

function snapPlacementPoint(
  canvas: Canvas,
  point: XY,
  snapDistance: number
): { point: XY; connection: { objectId: string; type: PortType } | null } {
  if (snapDistance <= 0) {
    return { point: snapPointToGrid(point), connection: null }
  }

  const objectPoints = calculateCanvasObjectPoints(canvas)
  let best: {
    point: XY
    distance: number
    objectId: string
    type: PortType
  } | null = null

  for (const objPoint of objectPoints) {
    for (const [port, mid] of Object.entries(objPoint.objectPosition) as [PortType, XY][]) {
      const distance = Math.hypot(mid.x - point.x, mid.y - point.y)
      if (distance <= snapDistance && (!best || distance < best.distance)) {
        best = {
          point: mid,
          distance,
          objectId: objPoint.objectId,
          type: port,
        }
      }
    }
  }

  if (best) {
    return {
      point: best.point,
      connection: { objectId: best.objectId, type: best.type },
    }
  }
  return { point: snapPointToGrid(point), connection: null }
}

/**
 * Click-to-place connector line:
 * first click starts, subsequent clicks add vertices,
 * Enter / double-click finishes (≥2 points), Escape cancels.
 */
export function activateLinePen(canvas: Canvas, options: LinePenOptions = {}): LinePenCleanup {
  const getStroke = options.getStroke ?? (() => getThemeLineStroke())
  const getStrokeWidth = options.getStrokeWidth ?? (() => 2)
  const getSnapDistance = options.getSnapDistance ?? (() => 20)
  const onEndpointDrag = options.onEndpointDrag

  const points: XY[] = []
  const attachments: Array<{ objectId: string; type: PortType } | null> = []
  let cursor: XY | null = null
  let preview: Polyline | null = null
  let markers: Circle[] = []

  const prevSelection = canvas.selection
  const prevSkipTargetFind = canvas.skipTargetFind
  const prevDefaultCursor = canvas.defaultCursor
  const prevHoverCursor = canvas.hoverCursor

  canvas.selection = false
  canvas.skipTargetFind = true
  canvas.discardActiveObject()
  canvas.defaultCursor = 'crosshair'
  canvas.hoverCursor = 'crosshair'
  canvas.requestRenderAll()

  const clearPreview = () => {
    if (preview) {
      canvas.remove(preview)
      preview = null
    }
    for (const m of markers) canvas.remove(m)
    markers = []
  }

  const updatePreview = () => {
    clearPreview()
    if (points.length === 0) return
    const stroke = getStroke()
    const previewPoints = cursor ? [...points, cursor] : [...points]
    preview = new Polyline(previewPoints, {
      fill: '',
      stroke,
      strokeWidth: getStrokeWidth(),
      strokeUniform: true,
      selectable: false,
      evented: false,
      objectCaching: false,
      excludeFromExport: true,
      strokeDashArray: cursor ? [6, 4] : undefined,
    })
    ;(preview as Polyline & { id?: string }).id = `${PREVIEW_ID}preview`
    canvas.add(preview)

    markers = points.map((p, i) => {
      const marker = new Circle({
        left: p.x,
        top: p.y,
        originX: 'center',
        originY: 'center',
        radius: i === 0 ? 6 : 4,
        fill: i === 0 ? LINE_CORNER_COLOR : '#ffffff',
        stroke: i === 0 ? LINE_CORNER_STROKE : stroke,
        strokeWidth: 2,
        selectable: false,
        evented: false,
        objectCaching: false,
        excludeFromExport: true,
      })
      ;(marker as Circle & { id?: string }).id = `${PREVIEW_ID}point`
      canvas.add(marker)
      return marker
    })
    canvas.requestRenderAll()
  }

  const resetPath = () => {
    points.length = 0
    attachments.length = 0
    cursor = null
    clearPreview()
    canvas.requestRenderAll()
  }

  const finishLine = () => {
    if (points.length < 2) {
      resetPath()
      return
    }
    const committed = points.map((p) => ({ x: p.x, y: p.y }))
    const committedAttachments = [...attachments]
    resetPath()

    const line = new Polyline(committed, {
      fill: '',
      stroke: getStroke(),
      strokeWidth: getStrokeWidth(),
      strokeUniform: true,
      shapeKind: 'line',
      hasBorders: false,
      lockScalingX: true,
      lockScalingY: true,
      lockRotation: true,
      objectCaching: false,
      cornerStyle: 'circle',
      cornerColor: LINE_CORNER_COLOR,
      cornerStrokeColor: LINE_CORNER_STROKE,
      transparentCorners: false,
      cornerSize: 12,
    })
    const connector = line as ConnectorLine
    connector.isConnector = true
    const endpointConnections: Record<number, { objectId: string; type: PortType } | null> = {}
    for (let i = 0; i < committed.length; i++) {
      endpointConnections[i] = committedAttachments[i] ?? null
    }
    connector.endpointConnections = endpointConnections
    ensureLineHeadRendering(line)
    setLineHeads(line, { start: 'none', end: 'filled' })

    addObjectToCanvas(canvas, line, { centerInViewport: false })
    enableLineVertexEditing(canvas, line, onEndpointDrag)
    line.on('selected', () => enableLineVertexEditing(canvas, line, onEndpointDrag))
  }

  const onMouseMove = (opt: { e: TPointerEvent }) => {
    const e = opt.e as MouseEvent
    if (e.buttons === 4) return
    if (canvas.defaultCursor === 'grab' || canvas.defaultCursor === 'grabbing') return
    cursor = canvas.getScenePoint(opt.e)
    if (points.length > 0) updatePreview()
  }

  const onMouseDown = (opt: { e: TPointerEvent }) => {
    const e = opt.e as MouseEvent
    if (e.button !== 0) return
    if (canvas.defaultCursor === 'grab' || canvas.defaultCursor === 'grabbing') return

    const scenePoint = canvas.getScenePoint(opt.e)
    const snapped = snapPlacementPoint(canvas, scenePoint, getSnapDistance())
    points.push(snapped.point)
    attachments.push(snapped.connection)
    cursor = snapped.point
    updatePreview()
  }

  const onDblClick = () => finishLine()

  const onKeyDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return
    if (e.key === 'Escape') {
      e.preventDefault()
      // Figma-like: Escape saves in-progress arrow (≥2 pts) instead of discarding.
      if (points.length >= 2) {
        finishLine()
        return
      }
      if (points.length === 1) {
        resetPath()
        return
      }
      options.onRequestExit?.()
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      finishLine()
      return
    }
    if ((e.key === 'Backspace' || e.key === 'Delete') && points.length > 0) {
      if (e.key === 'Backspace' && e.shiftKey) return
      e.preventDefault()
      points.pop()
      attachments.pop()
      if (points.length === 0) resetPath()
      else updatePreview()
    }
  }

  canvas.on('mouse:move', onMouseMove)
  canvas.on('mouse:down', onMouseDown)
  canvas.on('mouse:dblclick', onDblClick)
  window.addEventListener('keydown', onKeyDown)

  return () => {
    resetPath()
    canvas.off('mouse:move', onMouseMove)
    canvas.off('mouse:down', onMouseDown)
    canvas.off('mouse:dblclick', onDblClick)
    window.removeEventListener('keydown', onKeyDown)
    canvas.selection = prevSelection
    canvas.skipTargetFind = prevSkipTargetFind
    canvas.defaultCursor = prevDefaultCursor
    canvas.hoverCursor = prevHoverCursor
    canvas.requestRenderAll()
  }
}

/** Alias — arrow tool uses the same click-to-place pen with a filled end head. */
export const activateArrowPen = activateLinePen

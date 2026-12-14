import { Canvas, FabricObject, Point } from 'fabric'
import { isPenPreviewObject } from './polygon-pen'
import { isVectorEditOverlay } from './vector/vector-edit-session'
import { isFrameLabel } from './frame-label'

type GuideSegment = { x1: number; y1: number; x2: number; y2: number }

const guideSegments = new WeakMap<Canvas, GuideSegment[]>()
const GUIDE_COLOR = '#ff3b30'

/** How close an edge/center must be to snap (scene units). */
const DEFAULT_DISTANCE = 6
/** Only consider peers whose boxes are within this padding of the mover. */
const NEIGHBOR_PAD = 120

type Box = { left: number; top: number; right: number; bottom: number; cx: number; cy: number }

function boxOf(obj: FabricObject): Box {
  const tl = obj.getPointByOrigin('left', 'top')
  const w = Math.max(1, obj.getScaledWidth())
  const h = Math.max(1, obj.getScaledHeight())
  return {
    left: tl.x,
    top: tl.y,
    right: tl.x + w,
    bottom: tl.y + h,
    cx: tl.x + w / 2,
    cy: tl.y + h / 2,
  }
}

function isEphemeral(obj: FabricObject) {
  if ((obj as FabricObject & { isGuideline?: boolean }).isGuideline) return true
  if (isFrameLabel(obj)) return true
  if (isPenPreviewObject(obj)) return true
  if (isVectorEditOverlay(obj)) return true
  const id = (obj as FabricObject & { id?: string }).id ?? ''
  return id.startsWith('__')
}

function boxesOverlapPad(a: Box, b: Box, pad: number) {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  )
}

/**
 * Guides are painted in after:render, on top of every object.
 * Fabric draws the active object last, so a Line added to the canvas
 * disappeared under whatever was being dragged on the open canvas.
 * Inside a frame the same line still crossed the frame, so it looked fine there.
 */
function ensureGuideOverlay(canvas: Canvas) {
  const tagged = canvas as Canvas & { __guideOverlay?: boolean }
  if (tagged.__guideOverlay) return
  tagged.__guideOverlay = true
  canvas.on('after:render', () => {
    const segments = guideSegments.get(canvas)
    if (!segments?.length) return
    const ctx = canvas.getContext()
    const vpt = canvas.viewportTransform
    if (!ctx || !vpt) return
    ctx.save()
    ctx.transform(vpt[0], vpt[1], vpt[2], vpt[3], vpt[4], vpt[5])
    ctx.strokeStyle = GUIDE_COLOR
    ctx.lineWidth = 1.5 / Math.max(canvas.getZoom(), 0.001)
    ctx.beginPath()
    for (const segment of segments) {
      ctx.moveTo(segment.x1, segment.y1)
      ctx.lineTo(segment.x2, segment.y2)
    }
    ctx.stroke()
    ctx.restore()
  })
}

export function clearGuidelines(canvas: Canvas) {
  ensureGuideOverlay(canvas)
  const had = (guideSegments.get(canvas)?.length ?? 0) > 0
  guideSegments.set(canvas, [])
  if (had) canvas.requestRenderAll()
}

function pushV(segments: GuideSegment[], x: number, y1: number, y2: number) {
  segments.push({
    x1: x,
    y1: Math.min(y1, y2) - 24,
    x2: x,
    y2: Math.max(y1, y2) + 24,
  })
}

function pushH(segments: GuideSegment[], y: number, x1: number, x2: number) {
  segments.push({
    x1: Math.min(x1, x2) - 24,
    y1: y,
    x2: Math.max(x1, x2) + 24,
    y2: y,
  })
}

type AxisHit = { delta: number; line: number; spanA: number; spanB: number; id: string }

/**
 * Snap moving object to nearby peers: edge-to-edge, edge-to-edge adjacent,
 * and horizontal/vertical centers (including parent frame when nested inside).
 */
export function handleObjectMoving(
  canvas: Canvas,
  obj: FabricObject,
  snapDistance = DEFAULT_DISTANCE
) {
  clearGuidelines(canvas)

  const moving = boxOf(obj)
  const others = canvas.getObjects().filter((o) => {
    if (o === obj || o.visible === false || isEphemeral(o)) return false
    return boxesOverlapPad(moving, boxOf(o), NEIGHBOR_PAD)
  })

  const xHits: AxisHit[] = []
  const yHits: AxisHit[] = []

  const pushX = (delta: number, line: number, yA: number, yB: number, id: string) => {
    if (Math.abs(delta) <= snapDistance) {
      xHits.push({ delta, line, spanA: yA, spanB: yB, id })
    }
  }
  const pushY = (delta: number, line: number, xA: number, xB: number, id: string) => {
    if (Math.abs(delta) <= snapDistance) {
      yHits.push({ delta, line, spanA: xA, spanB: xB, id })
    }
  }

  for (const other of others) {
    const t = boxOf(other)
    const y0 = Math.min(moving.top, t.top)
    const y1 = Math.max(moving.bottom, t.bottom)
    const x0 = Math.min(moving.left, t.left)
    const x1 = Math.max(moving.right, t.right)

    // Align left / right / center-x
    pushX(t.left - moving.left, t.left, y0, y1, `vx-ll`)
    pushX(t.right - moving.right, t.right, y0, y1, `vx-rr`)
    pushX(t.cx - moving.cx, t.cx, y0, y1, `vx-cc`)
    // Adjacent: mover's right → other's left, mover's left → other's right
    pushX(t.left - moving.right, t.left, y0, y1, `vx-adj-rl`)
    pushX(t.right - moving.left, t.right, y0, y1, `vx-adj-lr`)
    // Also align mover left to other's right edge (same as adj) already covered;
    // align mover right to other's right already covered.

    // Align top / bottom / center-y
    pushY(t.top - moving.top, t.top, x0, x1, `hy-tt`)
    pushY(t.bottom - moving.bottom, t.bottom, x0, x1, `hy-bb`)
    pushY(t.cy - moving.cy, t.cy, x0, x1, `hy-cc`)
    // Adjacent vertical
    pushY(t.top - moving.bottom, t.top, x0, x1, `hy-adj-bt`)
    pushY(t.bottom - moving.top, t.bottom, x0, x1, `hy-adj-tb`)
  }

  const bestAxis = (hits: AxisHit[]) => {
    if (!hits.length) return null
    hits.sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))
    const best = hits[0]
    const tied = hits.filter((h) => Math.abs(Math.abs(h.delta) - Math.abs(best.delta)) < 0.51)
    return { delta: best.delta, guides: tied }
  }

  const bx = bestAxis(xHits)
  const by = bestAxis(yHits)

  if (bx || by) {
    const tl = obj.getPointByOrigin('left', 'top')
    const nx = tl.x + (bx ? bx.delta : 0)
    const ny = tl.y + (by ? by.delta : 0)
    obj.setPositionByOrigin(new Point(nx, ny), 'left', 'top')
    obj.setCoords()
  }

  ensureGuideOverlay(canvas)
  const segments: GuideSegment[] = []
  const seen = new Set<string>()
  const draw = (kind: 'v' | 'h', g: AxisHit) => {
    const key = `${kind}:${g.line.toFixed(2)}`
    if (seen.has(key)) return
    seen.add(key)
    if (kind === 'v') pushV(segments, g.line, g.spanA, g.spanB)
    else pushH(segments, g.line, g.spanA, g.spanB)
  }
  if (bx) for (const g of bx.guides) draw('v', g)
  if (by) for (const g of by.guides) draw('h', g)
  guideSegments.set(canvas, segments)

  canvas.requestRenderAll()
}

export function setupAlignmentSnapping(
  canvas: Canvas,
  opts?: { enabled?: () => boolean; distance?: number; neighborPad?: number }
) {
  const distance = opts?.distance ?? DEFAULT_DISTANCE
  const onMoving = (e: { target?: FabricObject }) => {
    if (opts?.enabled && !opts.enabled()) return
    if (!e.target || isEphemeral(e.target)) return
    if (canvas.getActiveObjects().length > 1) {
      clearGuidelines(canvas)
      return
    }
    handleObjectMoving(canvas, e.target, distance)
  }
  const onDone = () => clearGuidelines(canvas)

  canvas.on('object:moving', onMoving)
  canvas.on('mouse:up', onDone)
  canvas.on('selection:cleared', onDone)

  return () => {
    canvas.off('object:moving', onMoving)
    canvas.off('mouse:up', onDone)
    canvas.off('selection:cleared', onDone)
    clearGuidelines(canvas)
  }
}

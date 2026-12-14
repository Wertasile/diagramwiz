import { Canvas, Point, type TMat2D } from 'fabric'
import { getWorkedAreaBounds } from './export-utils'
import { getPlaygroundSettings } from './playground-settings'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 20
const handTool = new WeakSet<Canvas>()

/** Left-drag pans while the draw hand tool is on. Middle-drag always pans. */
export function setHandTool(canvas: Canvas, active: boolean) {
  if (active) handTool.add(canvas)
  else handTool.delete(canvas)
  if (canvas.isDrawingMode) return
  canvas.selection = !active
  canvas.skipTargetFind = active
  canvas.defaultCursor = active ? 'grab' : 'default'
  canvas.hoverCursor = active ? 'grab' : 'move'
  canvas.requestRenderAll()
}

export type ViewportCleanup = () => void

/**
 * Fill the Fabric canvas to match a stage element's client size.
 */
export function resizeCanvasToStage(canvas: Canvas, stage: HTMLElement) {
  const { clientWidth, clientHeight } = stage
  if (clientWidth <= 0 || clientHeight <= 0) return
  canvas.setDimensions({ width: clientWidth, height: clientHeight })
}

/**
 * Wheel pans by default; Ctrl+wheel zooms (when zoomRequiresCtrl is on).
 * Space, hand tool, or middle-button drag the canvas when enabled in settings.
 * Returns a cleanup function that removes listeners.
 */
export function setupPanZoom(canvas: Canvas): ViewportCleanup {
  canvas.fireMiddleClick = true
  let spacePressed = false
  let isPanning = false
  let lastPos = { x: 0, y: 0 }
  let selectionBeforePan = canvas.selection

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code !== 'Space' || e.repeat) return
    if (!getPlaygroundSettings().spacebarPan) return
    // Don't steal Space from text editing
    const tag = (e.target as HTMLElement)?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
      return
    }
    e.preventDefault()
    spacePressed = true
    selectionBeforePan = canvas.selection
    canvas.selection = false
    canvas.defaultCursor = 'grab'
    canvas.hoverCursor = 'grab'
    canvas.requestRenderAll()
  }

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code !== 'Space') return
    spacePressed = false
    if (!isPanning) {
      canvas.defaultCursor = 'default'
      canvas.hoverCursor = 'move'
      canvas.selection = selectionBeforePan
    }
    canvas.requestRenderAll()
  }

  const onWheel = (opt: { e: Event }) => {
    const e = opt.e as WheelEvent
    e.preventDefault()
    e.stopPropagation()

    const requireCtrl = getPlaygroundSettings().zoomRequiresCtrl
    const zoomNow = requireCtrl ? e.ctrlKey : true
    if (zoomNow) {
      const delta = e.deltaY
      let zoom = canvas.getZoom() * (delta > 0 ? 0.9 : 1.1)
      zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
      canvas.zoomToPoint(new Point(e.offsetX, e.offsetY), zoom)
      return
    }

    const current = canvas.viewportTransform
    if (!current) return
    const next = [...current] as TMat2D
    next[4] -= e.deltaX
    next[5] -= e.deltaY
    canvas.setViewportTransform(next)
    canvas.requestRenderAll()
  }

  const onMouseDown = (opt: { e: Event }) => {
    const e = opt.e as MouseEvent
    const settings = getPlaygroundSettings()
    const middleClick = e.button === 1 && settings.middleClickPan
    const spaceDrag = spacePressed && settings.spacebarPan
    const handDrag = handTool.has(canvas) && e.button === 0
    if (!spaceDrag && !middleClick && !handDrag) return

    isPanning = true
    selectionBeforePan = canvas.selection
    canvas.selection = false
    canvas.defaultCursor = 'grabbing'
    canvas.hoverCursor = 'grabbing'
    lastPos = { x: e.clientX, y: e.clientY }
    e.preventDefault()
  }

  const onMouseMove = (opt: { e: Event }) => {
    if (!isPanning) return
    const e = opt.e as MouseEvent
    const dx = e.clientX - lastPos.x
    const dy = e.clientY - lastPos.y
    canvas.relativePan(new Point(dx, dy))
    lastPos = { x: e.clientX, y: e.clientY }
  }

  const onMouseUp = () => {
    if (!isPanning) return
    isPanning = false
    const hand = handTool.has(canvas)
    canvas.selection = hand ? false : selectionBeforePan
    canvas.defaultCursor = spacePressed || hand ? 'grab' : 'default'
    canvas.hoverCursor = spacePressed || hand ? 'grab' : 'move'
  }

  // Prevent browser middle-click autoscroll / Space scroll
  const onContextMenuBlock = (e: MouseEvent) => {
    if (e.button === 1) e.preventDefault()
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  canvas.upperCanvasEl.addEventListener('auxclick', onContextMenuBlock)

  canvas.on('mouse:wheel', onWheel)
  canvas.on('mouse:down', onMouseDown)
  canvas.on('mouse:move', onMouseMove)
  canvas.on('mouse:up', onMouseUp)

  return () => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    canvas.upperCanvasEl?.removeEventListener('auxclick', onContextMenuBlock)
    canvas.off('mouse:wheel', onWheel)
    canvas.off('mouse:down', onMouseDown)
    canvas.off('mouse:move', onMouseMove)
    canvas.off('mouse:up', onMouseUp)
  }
}

/** Visible world rect from the current viewport transform. */
export function getVisibleWorldRect(canvas: Canvas) {
  const vpt = canvas.viewportTransform
  if (!vpt) {
    return { left: 0, top: 0, width: canvas.getWidth(), height: canvas.getHeight() }
  }
  const zoom = vpt[0]
  return {
    left: -vpt[4] / zoom,
    top: -vpt[5] / zoom,
    width: canvas.getWidth() / zoom,
    height: canvas.getHeight() / zoom,
  }
}

/** Figma-like default: zoomed out so the artboard reads as a sheet, not 1:1. */
export const DEFAULT_VIEWPORT_ZOOM = 0.75

/**
 * Multiply create-time world sizes so objects read at a normal on-screen size
 * when the viewport is at {@link DEFAULT_VIEWPORT_ZOOM} (0.75 → ~1.33×).
 */
export const VIEWPORT_SIZE_SCALE = 1 / DEFAULT_VIEWPORT_ZOOM

/** Reset pan/zoom to the app default (75%), not 100%. */
export function resetViewport(canvas: Canvas) {
  applyDefaultViewport(canvas, DEFAULT_VIEWPORT_ZOOM)
}

/** Apply the app's default zoomed-out viewport. */
export function applyDefaultViewport(canvas: Canvas, zoom = DEFAULT_VIEWPORT_ZOOM) {
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
  canvas.setViewportTransform([z, 0, 0, z, 0, 0])
  canvas.requestRenderAll()
  return z
}

export function getZoomPercent(canvas: Canvas) {
  return Math.round((canvas.getZoom() || 1) * 100)
}

/** Zoom toward viewport center by a multiplicative factor. */
export function zoomByFactor(canvas: Canvas, factor: number) {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (canvas.getZoom() || 1) * factor))
  const center = new Point(canvas.getWidth() / 2, canvas.getHeight() / 2)
  canvas.zoomToPoint(center, zoom)
  canvas.requestRenderAll()
  return zoom
}

export function zoomIn(canvas: Canvas) {
  return zoomByFactor(canvas, 1.15)
}

export function zoomOut(canvas: Canvas) {
  return zoomByFactor(canvas, 1 / 1.15)
}

/** Fit worked content in the viewport with a little margin. */
export function zoomToFitContent(canvas: Canvas, margin = 0.9) {
  const bounds = getWorkedAreaBounds(canvas)
  if (!bounds) {
    resetViewport(canvas)
    return
  }

  const zoom = Math.min(
    MAX_ZOOM,
    Math.max(
      MIN_ZOOM,
      Math.min(canvas.getWidth() / bounds.width, canvas.getHeight() / bounds.height) * margin
    )
  )

  const centerX = bounds.left + bounds.width / 2
  const centerY = bounds.top + bounds.height / 2
  canvas.setViewportTransform([
    zoom,
    0,
    0,
    zoom,
    canvas.getWidth() / 2 - centerX * zoom,
    canvas.getHeight() / 2 - centerY * zoom,
  ])
  canvas.requestRenderAll()
}

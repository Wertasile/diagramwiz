import {
  Canvas,
  Circle,
  FabricObject,
  Point,
  Rect,
  Textbox,
  Triangle,
} from 'fabric'
import { NoteObject } from './note-object'
import { addObjectToCanvas } from './object-utils'
import { snapPointToGrid } from './grid-snap'
import { withPlaceholder } from './text-placeholder'
import {
  armPlacementCancel,
  clearPlacementCancel,
  GHOST_PLACE_ID,
} from './connectors/placement'
import { createDesignFrame, isDesignFrame } from '@/components/playground/modes/design/design-frames'
import { finalizeChildInFrame } from '@/components/playground/modes/design/design-layout'
import {
  setNestParent,
  updateNestingForObject,
} from '@/components/fabric-helper/nesting'
import { getThemeInk, tagDrawThemePaint } from '@/components/fabric-helper/draw-theme'
import { VIEWPORT_SIZE_SCALE } from '@/components/fabric-helper/viewport'
import { stampDesignTextboxDefaults } from '@/components/fabric-helper/text-sizing'

export type DragCreateKind =
  | 'frame'
  | 'rectangle'
  | 'circle'
  | 'triangle'
  | 'textbox'
  | 'comment'
  | 'stickyNote'

export type DragCreateOptions = {
  /** Called when the tool exits (Escape, or after create if stayArmed is false). */
  onDone?: () => void
  /** Keep the tool armed after each create (Figma-like). Default true. */
  stayArmed?: boolean
  onCreated?: (object: FabricObject) => void
  /**
   * When set (e.g. user pressed F while a frame was selected), nest the new
   * object into this frame and keep it visually inside its bounds.
   */
  parentFrame?: FabricObject | null
  /** Optional paint defaults (draw mode properties card). */
  paint?: {
    fill?: string
    stroke?: string
    strokeWidth?: number
  }
}

type XY = { x: number; y: number }

const MIN_SIZE = 8
const DEFAULT_CLICK_SIZE = Math.round(100 * VIEWPORT_SIZE_SCALE)
const NEST_INSET = 16

/** Keep `child` fully inside `parent` (with inset). Shrinks if needed. */
function ensureObjectInsideFrame(child: FabricObject, parent: FabricObject) {
  const pad = NEST_INSET
  const ptl = parent.getPointByOrigin('left', 'top')
  const pw = Math.max(1, parent.getScaledWidth())
  const ph = Math.max(1, parent.getScaledHeight())
  let cw = Math.max(1, child.getScaledWidth())
  let ch = Math.max(1, child.getScaledHeight())
  const maxW = Math.max(MIN_SIZE, pw - pad * 2)
  const maxH = Math.max(MIN_SIZE, ph - pad * 2)
  if (cw > maxW || ch > maxH) {
    const sx = child.scaleX || 1
    const sy = child.scaleY || 1
    const nextW = Math.min(cw, maxW)
    const nextH = Math.min(ch, maxH)
    child.set({
      width: Math.max(1, nextW / sx),
      height: Math.max(1, nextH / sy),
    })
    child.setCoords()
    cw = child.getScaledWidth()
    ch = child.getScaledHeight()
  }
  const ctl = child.getPointByOrigin('left', 'top')
  const minX = ptl.x + pad
  const minY = ptl.y + pad
  const maxX = ptl.x + pw - pad - cw
  const maxY = ptl.y + ph - pad - ch
  const x = Math.min(Math.max(ctl.x, minX), Math.max(minX, maxX))
  const y = Math.min(Math.max(ctl.y, minY), Math.max(minY, maxY))
  if (Math.abs(x - ctl.x) > 0.5 || Math.abs(y - ctl.y) > 0.5) {
    child.setPositionByOrigin(new Point(x, y), 'left', 'top')
    child.setCoords()
  }
}

function normalizeRect(a: XY, b: XY) {
  const left = Math.min(a.x, b.x)
  const top = Math.min(a.y, b.y)
  const width = Math.abs(b.x - a.x)
  const height = Math.abs(b.y - a.y)
  return { left, top, width, height }
}

function stylePreview(obj: FabricObject) {
  obj.set({
    opacity: 0.55,
    evented: false,
    selectable: false,
    hasControls: false,
    hasBorders: false,
    excludeFromExport: true,
    objectCaching: false,
  } as never)
  ;(obj as FabricObject & { id?: string }).id = `${GHOST_PLACE_ID}-drag`
}

function createPreview(kind: DragCreateKind): FabricObject {
  switch (kind) {
    case 'frame':
      return new Rect({
        left: 0,
        top: 0,
        width: 1,
        height: 1,
        fill: 'rgba(243, 244, 246, 0.35)',
        stroke: '#64748b',
        strokeWidth: 1.5,
        strokeDashArray: [6, 4],
        rx: 4,
        ry: 4,
        originX: 'left',
        originY: 'top',
      })
    case 'circle':
      return new Circle({
        left: 0,
        top: 0,
        radius: 1,
        originX: 'left',
        originY: 'top',
        fill: 'rgba(59, 130, 246, 0.15)',
        stroke: '#3b82f6',
        strokeWidth: 1.5,
      })
    case 'triangle':
      return new Triangle({
        left: 0,
        top: 0,
        width: 1,
        height: 1,
        originX: 'left',
        originY: 'top',
        fill: 'rgba(59, 130, 246, 0.15)',
        stroke: '#3b82f6',
        strokeWidth: 1.5,
      })
    case 'textbox':
    case 'comment':
      return new Rect({
        left: 0,
        top: 0,
        width: 1,
        height: 1,
        originX: 'left',
        originY: 'top',
        fill: 'rgba(255, 255, 255, 0.5)',
        stroke: '#64748b',
        strokeWidth: 1,
        strokeDashArray: [4, 3],
      })
    case 'stickyNote':
      return new Rect({
        left: 0,
        top: 0,
        width: 1,
        height: 1,
        originX: 'left',
        originY: 'top',
        fill: 'rgba(254, 240, 138, 0.7)',
        stroke: '#1f2937',
        strokeWidth: 1,
        rx: 8,
        ry: 8,
      })
    case 'rectangle':
    default:
      return new Rect({
        left: 0,
        top: 0,
        width: 1,
        height: 1,
        originX: 'left',
        originY: 'top',
        fill: 'rgba(59, 130, 246, 0.15)',
        stroke: '#3b82f6',
        strokeWidth: 1.5,
      })
  }
}

function applyBoxToPreview(
  kind: DragCreateKind,
  preview: FabricObject,
  box: ReturnType<typeof normalizeRect>
) {
  const { left, top, width, height } = box
  if (kind === 'circle') {
    const size = Math.max(width, height, 1)
    preview.set({ left, top, radius: size / 2, scaleX: 1, scaleY: 1 })
  } else {
    preview.set({
      left,
      top,
      width: Math.max(1, width),
      height: Math.max(1, height),
      scaleX: 1,
      scaleY: 1,
    })
  }
  preview.setCoords()
}

function commitObject(
  canvas: Canvas,
  kind: DragCreateKind,
  box: { left: number; top: number; width: number; height: number },
  paint?: DragCreateOptions['paint']
): FabricObject | null {
  let w = box.width
  let h = box.height
  if (w < MIN_SIZE && h < MIN_SIZE) {
    w = DEFAULT_CLICK_SIZE
    h = DEFAULT_CLICK_SIZE
  } else {
    w = Math.max(MIN_SIZE, w)
    h = Math.max(MIN_SIZE, h)
  }
  const { left, top } = box

  if (kind === 'frame') {
    return createDesignFrame(canvas, { left, top, width: w, height: h })
  }

  const ink = paint?.stroke || getThemeInk()
  const fill = paint?.fill ?? 'transparent'
  const strokeWidth = paint?.strokeWidth ?? 1

  if (kind === 'rectangle') {
    const rect = new Rect({
      left,
      top,
      width: w,
      height: h,
      originX: 'left',
      originY: 'top',
      fill,
      stroke: ink,
      strokeWidth,
      shapeKind: 'rectangle',
    })
    tagDrawThemePaint(rect, { stroke: ink, fill })
    return addObjectToCanvas(canvas, rect, { centerInViewport: false })
  }

  if (kind === 'circle') {
    const size = Math.max(w, h)
    const circle = new Circle({
      left,
      top,
      radius: size / 2,
      originX: 'left',
      originY: 'top',
      fill,
      stroke: ink,
      strokeWidth,
      shapeKind: 'circle',
    })
    tagDrawThemePaint(circle, { stroke: ink, fill })
    return addObjectToCanvas(canvas, circle, { centerInViewport: false })
  }

  if (kind === 'triangle') {
    const tri = new Triangle({
      left,
      top,
      width: w,
      height: h,
      originX: 'left',
      originY: 'top',
      fill,
      stroke: ink,
      strokeWidth,
      shapeKind: 'triangle',
    })
    tagDrawThemePaint(tri, { stroke: ink, fill })
    return addObjectToCanvas(canvas, tri, { centerInViewport: false })
  }

  if (kind === 'textbox') {
    const textbox = new Textbox('', {
      left,
      top,
      width: Math.max(Math.round(80 * VIEWPORT_SIZE_SCALE), w),
      fontSize: Math.round(20 * VIEWPORT_SIZE_SCALE),
      fontFamily: 'Arial',
      fontWeight: 'bold',
      textAlign: 'center',
      fill: ink,
      editable: true,
      originX: 'left',
      originY: 'top',
      shapeKind: 'textbox',
      verticalAlign: 'top',
    })
    withPlaceholder(textbox, 'Text', {
      contentFill: ink,
      placeholderFill: 'rgba(107, 114, 128, 0.75)',
    })
    stampDesignTextboxDefaults(textbox)
    tagDrawThemePaint(textbox, { fill: ink })
    const added = addObjectToCanvas(canvas, textbox, { centerInViewport: false })
    queueMicrotask(() => {
      if (!textbox.canvas) return
      canvas.setActiveObject(textbox)
      textbox.enterEditing()
      textbox.selectAll()
      canvas.requestRenderAll()
    })
    return added
  }

  if (kind === 'comment') {
    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark')
    const contentFill = isDark ? '#e5e7eb' : '#374151'
    const comment = new Textbox('', {
      left,
      top,
      width: Math.max(Math.round(120 * VIEWPORT_SIZE_SCALE), w),
      fontSize: Math.round(14 * VIEWPORT_SIZE_SCALE),
      fontFamily: 'Arial',
      fontStyle: 'italic',
      fill: contentFill,
      textAlign: 'left',
      backgroundColor: isDark ? 'rgba(96, 165, 250, 0.16)' : 'rgba(59, 130, 246, 0.10)',
      padding: 12,
      editable: true,
      originX: 'left',
      originY: 'top',
      shapeKind: 'comment',
    })
    withPlaceholder(comment, 'Add a comment…', {
      contentFill,
      placeholderFill: isDark ? 'rgba(209, 213, 219, 0.7)' : 'rgba(107, 114, 128, 0.8)',
    })
    tagDrawThemePaint(comment, { fill: contentFill })
    return addObjectToCanvas(canvas, comment, { centerInViewport: false })
  }

  if (kind === 'stickyNote') {
    const note = new NoteObject('', {
      left,
      top,
      width: Math.max(Math.round(160 * VIEWPORT_SIZE_SCALE), w),
    })
    return addObjectToCanvas(canvas, note, { centerInViewport: false })
  }

  return null
}

/**
 * Click-drag create tool (Figma-like):
 * arm tool → pointer down sets origin → drag expands preview → release commits.
 * Escape cancels in-progress drag, or exits the tool when idle.
 */
export function startDragCreate(
  canvas: Canvas,
  kind: DragCreateKind,
  options: DragCreateOptions = {}
): () => void {
  const stayArmed = options.stayArmed !== false
  const upper = canvas.upperCanvasEl
  const prevSelection = canvas.selection
  const prevSkip = canvas.skipTargetFind
  const prevCursor = canvas.defaultCursor
  const prevHover = canvas.hoverCursor

  let preview: FabricObject | null = null
  let origin: XY | null = null
  let dragging = false
  let disposed = false

  const removePreview = () => {
    if (preview && canvas.getObjects().includes(preview)) canvas.remove(preview)
    preview = null
  }

  const bind = () => {
    upper.addEventListener('pointerdown', onPointerDown, true)
    upper.addEventListener('pointermove', onPointerMove, true)
    upper.addEventListener('pointerup', onPointerUp, true)
    upper.addEventListener('pointercancel', onPointerUp, true)
    window.addEventListener('keydown', onKey)
  }

  const unbind = () => {
    upper.removeEventListener('pointerdown', onPointerDown, true)
    upper.removeEventListener('pointermove', onPointerMove, true)
    upper.removeEventListener('pointerup', onPointerUp, true)
    upper.removeEventListener('pointercancel', onPointerUp, true)
    window.removeEventListener('keydown', onKey)
  }

  const applyToolChrome = () => {
    canvas.selection = false
    canvas.skipTargetFind = true
    canvas.discardActiveObject()
    canvas.defaultCursor = 'crosshair'
    canvas.hoverCursor = 'crosshair'
    canvas.requestRenderAll()
  }

  const teardownSession = (exitTool: boolean) => {
    if (disposed) return
    disposed = true
    unbind()
    removePreview()
    canvas.selection = prevSelection
    canvas.skipTargetFind = prevSkip
    canvas.defaultCursor = prevCursor
    canvas.hoverCursor = prevHover
    canvas.requestRenderAll()
    clearPlacementCancel(cancel)
    if (exitTool) options.onDone?.()
  }

  const cancel = () => {
    origin = null
    dragging = false
    teardownSession(true)
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0) return
    if (canvas.defaultCursor === 'grab' || canvas.defaultCursor === 'grabbing') return
    e.preventDefault()
    e.stopImmediatePropagation()
    const scene = snapPointToGrid(canvas.getScenePoint(e))
    origin = { x: scene.x, y: scene.y }
    dragging = true
    removePreview()
    preview = createPreview(kind)
    stylePreview(preview)
    applyBoxToPreview(kind, preview, { left: origin.x, top: origin.y, width: 1, height: 1 })
    canvas.add(preview)
    try {
      upper.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    canvas.requestRenderAll()
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging || !origin || !preview) return
    const scene = snapPointToGrid(canvas.getScenePoint(e))
    applyBoxToPreview(kind, preview, normalizeRect(origin, scene))
    canvas.requestRenderAll()
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging || !origin) return
    dragging = false
    const scene = snapPointToGrid(canvas.getScenePoint(e))
    const box = normalizeRect(origin, scene)
    origin = null
    removePreview()
    try {
      upper.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }

    const created = commitObject(canvas, kind, box, options.paint)
    if (created) {
      const preferred =
        options.parentFrame &&
        isDesignFrame(options.parentFrame) &&
        canvas.getObjects().includes(options.parentFrame) &&
        options.parentFrame !== created
          ? options.parentFrame
          : null

      if (preferred) {
        // Selected-frame create: force nest into that frame and keep geometry inside.
        ensureObjectInsideFrame(created, preferred)
        setNestParent(created, preferred, { explicit: true })
        finalizeChildInFrame(canvas, preferred, created)
      } else if (!isDesignFrame(created) || kind === 'frame') {
        // Nest into frame under the object's center and bring above the host
        const host = updateNestingForObject(canvas, created)
        if (host && isDesignFrame(host)) {
          finalizeChildInFrame(canvas, host, created)
        }
      }
      options.onCreated?.(created)
    }

    if (!stayArmed) {
      teardownSession(true)
      return
    }

    // Stay in tool: restore crosshair session
    applyToolChrome()
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== 'Escape') return
    e.preventDefault()
    if (dragging) {
      dragging = false
      origin = null
      removePreview()
      canvas.requestRenderAll()
      return
    }
    cancel()
  }

  applyToolChrome()
  bind()
  armPlacementCancel(cancel)

  return cancel
}

/** Kinds that use click-drag create instead of ghost-follow placement. */
export function isDragCreateKind(id: string): id is DragCreateKind {
  return (
    id === 'frame' ||
    id === 'rectangle' ||
    id === 'circle' ||
    id === 'triangle' ||
    id === 'textbox' ||
    id === 'comment' ||
    id === 'stickyNote'
  )
}

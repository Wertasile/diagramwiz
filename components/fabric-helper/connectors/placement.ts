import { Point, type Canvas, type FabricObject } from 'fabric'
import {
  FLOWCHART_ADDERS,
  isFlowchartId,
} from '../add-flowchart'
import {
  SHAPEKIND_TO_SYMBOL_KEY,
  addBySymbolKey,
  isDiagramSymbolId,
} from '../diagram-node-library'
import { getComponent, isDiagramwizId } from '../diagramwiz/registry'
import { getEdgeStyle } from '../diagramwiz/edge-styles'
import {
  getPendingEdgeStyle,
  setPendingEdgeStyle,
  type HeadKind,
} from './elbow-connector'
import { SHAPE_ADDERS } from '../add-shapes'
import { addObjectToCanvas, captureBuiltObject } from '../object-utils'
import { snapObjectPositionToGrid, snapPointToGrid } from '../grid-snap'

const PLACEABLE_SHAPES = new Set(['rectangle', 'circle', 'triangle', 'textbox'])

export const GHOST_PLACE_ID = '__ghost-place'

/** K connector presets — arm pending edge style instead of placing a node. */
export const isConnectorPresetId = (id: string) => {
  const def = getComponent(id)
  return Boolean(def && def.kind === 'K')
}

export const armConnectorPreset = (
  id: string,
  headOverride?: { startHead?: HeadKind; endHead?: HeadKind },
) => {
  const style =
    getEdgeStyle(id) ??
    (getComponent(id)?.edgeStyle ? getEdgeStyle(getComponent(id)!.edgeStyle!) : null)
  if (!style) return false
  setPendingEdgeStyle({
    startHead: headOverride?.startHead ?? style.startHead,
    endHead: headOverride?.endHead ?? style.endHead,
    dash: style.dash,
  })
  return true
}

/** Override arrow heads for the next connector (keeps dash from pending preset if any). */
export const armArrowHeads = (endHead: HeadKind, startHead: HeadKind = 'none') => {
  const current = getPendingEdgeStyle()
  setPendingEdgeStyle({
    startHead: current?.startHead ?? startHead,
    endHead,
    dash: current?.dash ?? null,
  })
  return true
}

/** Sidebar ids that use the "preview follows cursor, click to place" flow. */
export const isPlaceableId = (id: string) => {
  if (isConnectorPresetId(id)) return false
  if (PLACEABLE_SHAPES.has(id)) return true
  if (isDiagramwizId(id) || isDiagramSymbolId(id) || isFlowchartId(id)) {
    const def = getComponent(id)
    if (def?.kind === 'K') return false
    return true
  }
  return false
}

/** Map an existing object back to the sidebar id that created it (if any). */
export const placeableIdForObject = (object: FabricObject): string | null => {
  const kind = (object as FabricObject & { shapeKind?: string }).shapeKind
  if (!kind) return null
  if (PLACEABLE_SHAPES.has(kind)) return kind
  if (SHAPEKIND_TO_SYMBOL_KEY[kind]) return SHAPEKIND_TO_SYMBOL_KEY[kind]
  if (isFlowchartId(kind)) return kind
  return null
}

/** Build a fresh, un-added object for a sidebar id. */
export const buildPlaceable = (canvas: Canvas, id: string): FabricObject | null => {
  if (PLACEABLE_SHAPES.has(id)) {
    return captureBuiltObject(() =>
      SHAPE_ADDERS[id as 'rectangle' | 'circle' | 'triangle' | 'textbox'](canvas)
    )
  }
  if (isDiagramwizId(id) || isDiagramSymbolId(id) || isFlowchartId(id)) {
    return captureBuiltObject(() => {
      try {
        addBySymbolKey(canvas, id)
      } catch {
        if (isFlowchartId(id)) FLOWCHART_ADDERS[id as keyof typeof FLOWCHART_ADDERS](canvas)
      }
    })
  }
  return null
}

/** Turn an object into a non-interactive, translucent preview. */
export const makeGhost = (object: FabricObject, id: string, opacity: number) => {
  object.set({
    id,
    opacity,
    evented: false,
    selectable: false,
    hasControls: false,
    hasBorders: false,
    excludeFromExport: true,
  } as never)
  return object
}

let activeCancel: (() => void) | null = null

export const cancelPlacement = () => activeCancel?.()

/** Register a cancel callback for the active place/drag-create session. */
export function armPlacementCancel(cancel: () => void) {
  cancelPlacement()
  activeCancel = cancel
}

export function clearPlacementCancel(cancel: () => void) {
  if (activeCancel === cancel) activeCancel = null
}

/**
 * Show a translucent preview of `id` under the cursor; the next canvas click
 * drops the real object there. Escape (or starting another placement) cancels.
 */
export const startPlacement = (canvas: Canvas, id: string, onDone?: () => void) => {
  cancelPlacement()
  const ghost = buildPlaceable(canvas, id)
  if (!ghost) return false

  makeGhost(ghost, GHOST_PLACE_ID, 0.4)
  ghost.visible = false
  canvas.add(ghost)

  const upper = canvas.upperCanvasEl
  const previousCursor = canvas.defaultCursor
  const previousHover = canvas.hoverCursor
  canvas.defaultCursor = 'copy'
  canvas.hoverCursor = 'copy'
  canvas.discardActiveObject()

  const moveTo = (e: MouseEvent | PointerEvent) => {
    const p = canvas.getScenePoint(e)
    ghost.visible = true
    ghost.setPositionByOrigin(p, 'center', 'center')
    ghost.setCoords()
    canvas.requestRenderAll()
  }

  const finish = () => {
    upper.removeEventListener('mousemove', onMove)
    upper.removeEventListener('pointerdown', onDown, true)
    upper.removeEventListener('mousedown', onDown, true)
    window.removeEventListener('keydown', onKey)
    canvas.defaultCursor = previousCursor
    canvas.hoverCursor = previousHover
    if (canvas.getObjects().includes(ghost)) canvas.remove(ghost)
    canvas.requestRenderAll()
    if (activeCancel === cancel) activeCancel = null
  }

  const cancel = () => {
    finish()
    onDone?.()
  }

  function onMove(e: MouseEvent) {
    moveTo(e)
  }

  function onDown(e: MouseEvent | PointerEvent) {
    if (e.button !== 0) return
    e.stopImmediatePropagation()
    e.preventDefault()
    const swallowTrailing = (ev: Event) => ev.stopImmediatePropagation()
    upper.addEventListener('mousedown', swallowTrailing, true)
    setTimeout(() => upper.removeEventListener('mousedown', swallowTrailing, true), 150)
    const scene = canvas.getScenePoint(e)
    const snapped = snapPointToGrid(scene)
    const object = buildPlaceable(canvas, id)
    finish()
    if (object) {
      object.setPositionByOrigin(new Point(snapped.x, snapped.y), 'center', 'center')
      snapObjectPositionToGrid(object)
      object.setCoords()
      addObjectToCanvas(canvas, object, { centerInViewport: false })
    }
    onDone?.()
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
    }
  }

  upper.addEventListener('mousemove', onMove)
  upper.addEventListener('pointerdown', onDown, true)
  upper.addEventListener('mousedown', onDown, true)
  window.addEventListener('keydown', onKey)
  activeCancel = cancel
  return true
}

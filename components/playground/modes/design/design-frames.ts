import { Canvas, Rect, FabricObject } from 'fabric'
import { addObjectToCanvas, ensureObjectId } from '@/components/fabric-helper/object-utils'
import {
  DEFAULT_FRAME_LAYOUT,
  finalizeChildInFrame,
  getFrameLayout,
  type FrameLayout,
} from './design-layout'
import { updateNestingForObject, type NestedObject } from '@/components/fabric-helper/nesting'
import { getPlaygroundSettings } from '@/components/fabric-helper/playground-settings'

export type DesignFrame = FabricObject & {
  shapeKind?: string
  isContainer?: boolean
  objectId?: string
  layout?: FrameLayout
  name?: string
  clipContent?: boolean
  devicePresetId?: string
  deviceApparatus?: 'phone' | 'tablet' | 'laptop' | 'desktop'
  prototypeOverflow?:
    | 'noScrolling'
    | 'verticalScrolling'
    | 'horizontalScrolling'
    | 'both'
  prototypeInteractions?: unknown[]
}

const FRAME_NAME_RE = /^Frame\s+(\d+)$/i

/** Next "Frame n" label based on existing frames on the canvas. */
export function nextFrameName(canvas: Canvas): string {
  let max = 0
  for (const obj of canvas.getObjects()) {
    const name = (obj as DesignFrame).name
    if (!name) continue
    const match = FRAME_NAME_RE.exec(String(name).trim())
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `Frame ${max + 1}`
}

/** Create a Design-mode frame (Figma-like container). Free-flow by default. */
export function createDesignFrame(
  canvas: Canvas,
  opts?: {
    left?: number
    top?: number
    width?: number
    height?: number
    name?: string
    /** Frame tool sends new frames behind content. Selection-wrap keeps stack position. */
    sendToBack?: boolean
    devicePresetId?: string
    deviceApparatus?: DesignFrame['deviceApparatus']
  }
) {
  const width = opts?.width ?? 320
  const height = opts?.height ?? 240
  const frame = new Rect({
    left: opts?.left ?? 80,
    top: opts?.top ?? 80,
    width,
    height,
    fill: '#ffffff',
    stroke: '#111111',
    strokeWidth: 1,
    rx: 0,
    ry: 0,
    objectCaching: false,
    originX: 'left',
    originY: 'top',
    selectable: true,
    evented: true,
    hasControls: true,
    hasBorders: true,
  }) as DesignFrame

  frame.shapeKind = 'frame'
  frame.isContainer = true
  frame.name = opts?.name ?? nextFrameName(canvas)
  frame.layout = {
    ...DEFAULT_FRAME_LAYOUT,
    clipContent: getPlaygroundSettings().designDefaultClipContent,
  }
  frame.prototypeOverflow = 'noScrolling'
  if (opts?.devicePresetId) frame.devicePresetId = opts.devicePresetId
  if (opts?.deviceApparatus) frame.deviceApparatus = opts.deviceApparatus
  ensureObjectId(frame)

  addObjectToCanvas(canvas, frame, {
    centerInViewport: opts?.left === undefined && opts?.top === undefined,
  })

  // Nest into a parent frame when drawn inside one
  const host = updateNestingForObject(canvas, frame)
  if (host && (host as NestedObject).shapeKind === 'frame') {
    finalizeChildInFrame(canvas, host, frame)
  } else if (opts?.sendToBack !== false) {
    canvas.sendObjectToBack(frame)
  }

  canvas.setActiveObject(frame)
  canvas.requestRenderAll()
  return frame
}

export function isDesignFrame(obj: FabricObject | null | undefined): obj is DesignFrame {
  if (!obj) return false
  if ((obj as DesignFrame).shapeKind === 'frame') return true
  // Diagram roots keep FrameLayout but use a diagram shapeKind.
  const tagged = obj as DesignFrame & {
    umlClassNode?: boolean
    diagramContainer?: boolean
    erdTable?: boolean
    layout?: FrameLayout
  }
  return Boolean(
    (tagged.umlClassNode || tagged.diagramContainer || tagged.erdTable) && tagged.layout
  )
}

export function flipObject(obj: FabricObject, axis: 'x' | 'y') {
  if (axis === 'x') obj.set({ flipX: !obj.flipX })
  else obj.set({ flipY: !obj.flipY })
  obj.setCoords()
}

export { getFrameLayout }

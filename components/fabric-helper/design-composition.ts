/**
 * Programmatic builder for Design-mode frame trees.
 * Wraps createDesignFrame / setFrameLayout / nest / finalizeChildInFrame — no second layout engine.
 */
import { Canvas, Circle, FabricObject, Line, Polygon, Rect, Textbox } from 'fabric'
import { addObjectToCanvas, ensureObjectId, isCapturingObjects } from '@/components/fabric-helper/object-utils'
import {
  ensureChildAboveParent,
  setNestParent,
  writeNestOffset,
  type NestedObject,
} from '@/components/fabric-helper/nesting'
import {
  applyTextSizing,
  bindTextSizing,
  type TextSizing,
  type VerticalAlign,
} from '@/components/fabric-helper/text-sizing'
import {
  createDesignFrame,
  type DesignFrame,
} from '@/components/playground/modes/design/design-frames'
import {
  applyPartialLayout,
  DEFAULT_FRAME_LAYOUT,
  finalizeChildInFrame,
  setFrameLayout,
  writeAxisSize,
  writeGridCell,
  type AxisSize,
  type FrameLayout,
} from '@/components/playground/modes/design/design-layout'

export type CompStyle = {
  fill?: string
  stroke?: string
  strokeWidth?: number
  rx?: number
  ry?: number
  opacity?: number
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  fontStyle?: string
  textAlign?: string
  width?: number
  height?: number
  radius?: number
  /** Stroke dash for lines. */
  dash?: number[]
}

export type CompMeta = Record<string, unknown>

type CompCommon = {
  role?: string
  /** Layer / inspector label. */
  name?: string
  meta?: CompMeta
  axisSize?: Partial<AxisSize>
  gridCell?: { col: number; row: number }
  /** Mark as UML (or other) authored part — blocks interactive reparent. */
  lockedPart?: boolean
}

export type FrameCompSpec = CompCommon & {
  type: 'frame'
  layout?: Partial<FrameLayout>
  style?: CompStyle
  children?: CompSpec[]
}

export type TextboxCompSpec = CompCommon & {
  type: 'textbox'
  text: string
  sizing?: TextSizing
  verticalAlign?: VerticalAlign
  /** Clip painted text to the box (used by ERD name cells). */
  clipContent?: boolean
  style?: CompStyle
}

export type RectCompSpec = CompCommon & {
  type: 'rect'
  style?: CompStyle
}

export type CircleCompSpec = CompCommon & {
  type: 'circle'
  style?: CompStyle
}

export type PolygonCompSpec = CompCommon & {
  type: 'polygon'
  points: { x: number; y: number }[]
  style?: CompStyle
}

export type LineCompSpec = CompCommon & {
  type: 'line'
  /** End point relative to the line origin. */
  x2: number
  y2: number
  style?: CompStyle
}

export type CompSpec =
  | FrameCompSpec
  | TextboxCompSpec
  | RectCompSpec
  | CircleCompSpec
  | PolygonCompSpec
  | LineCompSpec

export type BuildCompositionOptions = {
  left?: number
  top?: number
  /** Skip selecting the root after build (default true when nesting under a parent). */
  selectRoot?: boolean
  /** Optional stamp applied to every created object. */
  stamp?: (object: FabricObject, spec: CompSpec) => void
}

export type CompositionResult = {
  root: FabricObject
  byRole: Record<string, FabricObject>
  all: FabricObject[]
}

function applyMeta(object: FabricObject, spec: CompSpec) {
  if (spec.role) {
    ;(object as FabricObject & { compositionRole?: string }).compositionRole = spec.role
  }
  if (spec.name) {
    ;(object as FabricObject & { name?: string }).name = spec.name
  }
  if (spec.meta) Object.assign(object, spec.meta)
  if (spec.lockedPart) {
    ;(object as NestedObject & { umlClassPart?: boolean }).umlClassPart = true
  }
}

function createTextbox(spec: TextboxCompSpec, left: number, top: number): Textbox {
  const s = spec.style ?? {}
  const textbox = new Textbox(spec.text, {
    left,
    top,
    width: s.width ?? 120,
    height: s.height ?? 24,
    fontSize: s.fontSize ?? 13,
    fontFamily: s.fontFamily ?? 'Arial, Helvetica, sans-serif',
    fontWeight: s.fontWeight ?? 'normal',
    fontStyle: (s.fontStyle as 'normal' | 'italic' | 'oblique') ?? 'normal',
    textAlign: (s.textAlign as 'left' | 'center' | 'right' | 'justify') ?? 'left',
    fill: s.fill ?? '#1B2B48',
    opacity: s.opacity ?? 1,
    editable: true,
    selectable: true,
    evented: true,
    hasControls: true,
    hasBorders: true,
    lockMovementX: false,
    lockMovementY: false,
    originX: 'left',
    originY: 'top',
    objectCaching: false,
    shapeKind: 'textbox',
    textSizing: spec.sizing ?? 'grow-height',
    verticalAlign: spec.verticalAlign ?? 'top',
    clipContent: Boolean(spec.clipContent),
  }) as Textbox & {
    shapeKind?: string
    textSizing?: TextSizing
    name?: string
    clipContent?: boolean
  }
  if (spec.name) textbox.name = spec.name
  bindTextSizing(textbox)
  applyTextSizing(textbox)
  return textbox
}

function createRect(spec: RectCompSpec, left: number, top: number): Rect {
  const s = spec.style ?? {}
  return new Rect({
    left,
    top,
    width: s.width ?? 24,
    height: s.height ?? 24,
    fill: s.fill ?? '#ffffff',
    stroke: s.stroke ?? '#111111',
    strokeWidth: s.strokeWidth ?? 1,
    rx: s.rx ?? 0,
    ry: s.ry ?? 0,
    opacity: s.opacity ?? 1,
    originX: 'left',
    originY: 'top',
    objectCaching: false,
    shapeKind: 'rectangle',
  }) as Rect & { shapeKind?: string }
}

function createCircle(spec: CircleCompSpec, left: number, top: number): Circle {
  const s = spec.style ?? {}
  return new Circle({
    left,
    top,
    radius: s.radius ?? 8,
    fill: s.fill ?? '#ffffff',
    stroke: s.stroke ?? '#111111',
    strokeWidth: s.strokeWidth ?? 1,
    opacity: s.opacity ?? 1,
    originX: 'left',
    originY: 'top',
    objectCaching: false,
    shapeKind: 'circle',
  }) as Circle & { shapeKind?: string }
}

function createPolygon(spec: PolygonCompSpec, left: number, top: number): Polygon {
  const s = spec.style ?? {}
  return new Polygon(spec.points, {
    left,
    top,
    fill: s.fill ?? '#ffffff',
    stroke: s.stroke ?? '#111111',
    strokeWidth: s.strokeWidth ?? 2,
    opacity: s.opacity ?? 1,
    originX: 'left',
    originY: 'top',
    objectCaching: false,
  })
}

function createLine(spec: LineCompSpec, left: number, top: number): Line {
  const s = spec.style ?? {}
  return new Line([0, 0, spec.x2, spec.y2], {
    left,
    top,
    stroke: s.stroke ?? '#111111',
    strokeWidth: s.strokeWidth ?? 1.5,
    strokeDashArray: s.dash,
    fill: 'transparent',
    opacity: s.opacity ?? 1,
    originX: 'left',
    originY: 'center',
    objectCaching: false,
  })
}

function createFrameNode(
  canvas: Canvas,
  spec: FrameCompSpec,
  left: number,
  top: number,
  isRoot: boolean
): DesignFrame {
  const s = spec.style ?? {}
  const width = s.width ?? 200
  const height = s.height ?? 80

  if (isRoot) {
    const frame = createDesignFrame(canvas, {
      left,
      top,
      width,
      height,
      name: spec.name,
      sendToBack: false,
    })
    // createDesignFrame selects + may auto-nest; clear accidental host for roots we author.
    setNestParent(frame, null)
    if (s.fill != null) frame.set({ fill: s.fill })
    if (s.stroke != null) frame.set({ stroke: s.stroke })
    if (s.strokeWidth != null) frame.set({ strokeWidth: s.strokeWidth })
    if (s.dash != null) frame.set({ strokeDashArray: s.dash })
    if (s.rx != null) frame.set({ rx: s.rx, ry: s.ry ?? s.rx })
    if (s.opacity != null) frame.set({ opacity: s.opacity })
    frame.set({ objectCaching: false })
    if (spec.layout) setFrameLayout(frame, spec.layout)
    else {
      setFrameLayout(frame, {
        ...DEFAULT_FRAME_LAYOUT,
        mode: 'column',
        widthMode: 'hug',
        heightMode: 'hug',
        showGridLines: false,
        clipContent: true,
      })
    }
    return frame
  }

  // Nested frames: add without activating / auto-nesting into unrelated hosts.
  const frame = new Rect({
    left,
    top,
    width,
    height,
    fill: s.fill ?? '#ffffff',
    stroke: s.stroke ?? 'transparent',
    strokeWidth: s.strokeWidth ?? 0,
    strokeDashArray: s.dash,
    rx: s.rx ?? 0,
    ry: s.ry ?? s.rx ?? 0,
    opacity: s.opacity ?? 1,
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
  frame.name = spec.name ?? 'Frame'
  frame.layout = { ...DEFAULT_FRAME_LAYOUT, showGridLines: false, clipContent: true }
  if (spec.layout) setFrameLayout(frame, spec.layout)
  ensureObjectId(frame)
  addObjectToCanvas(canvas, frame, { centerInViewport: false })
  return frame
}

function buildNode(
  canvas: Canvas,
  spec: CompSpec,
  left: number,
  top: number,
  parent: FabricObject | null,
  byRole: Record<string, FabricObject>,
  all: FabricObject[],
  opts: BuildCompositionOptions,
  isRoot: boolean
): FabricObject {
  let object: FabricObject

  if (spec.type === 'frame') {
    object = createFrameNode(canvas, spec, left, top, isRoot)
  } else if (spec.type === 'textbox') {
    object = createTextbox(spec, left, top)
    addObjectToCanvas(canvas, object, { centerInViewport: false })
  } else if (spec.type === 'circle') {
    object = createCircle(spec, left, top)
    addObjectToCanvas(canvas, object, { centerInViewport: false })
  } else if (spec.type === 'polygon') {
    object = createPolygon(spec, left, top)
    addObjectToCanvas(canvas, object, { centerInViewport: false })
  } else if (spec.type === 'line') {
    object = createLine(spec, left, top)
    addObjectToCanvas(canvas, object, { centerInViewport: false })
  } else {
    object = createRect(spec, left, top)
    addObjectToCanvas(canvas, object, { centerInViewport: false })
  }

  applyMeta(object, spec)
  if (spec.axisSize) writeAxisSize(object, spec.axisSize)
  if (spec.gridCell) writeGridCell(object, spec.gridCell.col, spec.gridCell.row)
  opts.stamp?.(object, spec)

  if (spec.role) byRole[spec.role] = object
  all.push(object)

  if (parent) {
    setNestParent(object, parent, { explicit: true })
    const layout = (parent as DesignFrame).layout
    if (spec.gridCell && layout?.mode === 'grid') {
      // Prefer explicit cell over finalize's auto-assign.
      writeGridCell(object, spec.gridCell.col, spec.gridCell.row)
      writeAxisSize(
        object,
        spec.axisSize ?? { widthMode: 'fill', heightMode: 'fill' }
      )
      ensureObjectId(parent)
      ensureChildAboveParent(canvas, parent, object)
      writeNestOffset(object, parent)
    } else {
      finalizeChildInFrame(canvas, parent, object)
      // finalizeChildInFrame may overwrite sizing for grid; re-apply author intent.
      if (spec.gridCell) writeGridCell(object, spec.gridCell.col, spec.gridCell.row)
      if (spec.axisSize) writeAxisSize(object, spec.axisSize)
    }
  }

  if (spec.type === 'frame' && spec.children?.length) {
    for (const child of spec.children) {
      buildNode(canvas, child, left + 4, top + 4, object, byRole, all, opts, false)
    }
    if (!isCapturingObjects()) applyPartialLayout(canvas, object)
  }

  return object
}

/** Build a nested design-frame composition on the canvas. */
export function buildDesignComposition(
  canvas: Canvas,
  spec: CompSpec,
  opts: BuildCompositionOptions = {}
): CompositionResult {
  const left = opts.left ?? 80
  const top = opts.top ?? 80
  const byRole: Record<string, FabricObject> = {}
  const all: FabricObject[] = []

  const root = buildNode(canvas, spec, left, top, null, byRole, all, opts, true)

  if (
    !isCapturingObjects() &&
    (spec.type === 'frame' || (root as DesignFrame).shapeKind === 'frame')
  ) {
    applyPartialLayout(canvas, root)
  }

  if (!isCapturingObjects()) {
    if (opts.selectRoot !== false) {
      canvas.setActiveObject(root)
    }
    canvas.requestRenderAll()
  }

  return { root, byRole, all }
}

/** Append a child spec under an existing frame and reflow. */
export function appendCompositionChild(
  canvas: Canvas,
  parent: FabricObject,
  spec: CompSpec,
  opts?: Omit<BuildCompositionOptions, 'left' | 'top' | 'selectRoot'>
): FabricObject {
  const byRole: Record<string, FabricObject> = {}
  const all: FabricObject[] = []
  const tl = parent.getPointByOrigin('left', 'top')
  const child = buildNode(
    canvas,
    spec,
    tl.x + 4,
    tl.y + 4,
    parent,
    byRole,
    all,
    { stamp: opts?.stamp },
    false
  )
  applyPartialLayout(canvas, parent)
  return child
}

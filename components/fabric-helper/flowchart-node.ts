import {
  Canvas,
  Circle,
  Ellipse,
  FabricObject,
  Group,
  Path,
  Polygon,
  Rect,
  Textbox,
  Triangle,
  type TPointerEventInfo,
} from 'fabric'
import { DEFAULT_SHAPE_OPTIONS, ensureObjectId } from './object-utils'
import {
  clearPlaceholderOnEdit,
  withPlaceholder,
  type PlaceholderTextbox,
} from './text-placeholder'
import { THEME } from './diagramwiz/theme'
import type { C4ThemeSlot, ThemeFamily, UmlClsThemeSlot } from './diagramwiz/geometries/shared'
import type { LabelAnchor } from './diagramwiz/families/containers/container-nodes'
import { updateConnectedLines } from './connectors/ports'

const LABEL_PADDING = 16

export type LabelPosition = LabelAnchor

/** Base text gutter (authored / scale-1). Layout multiplies by the glyph scale. */
export type LabelPadding = {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

export type ResolvedLabelPadding = {
  top: number
  right: number
  bottom: number
  left: number
}

export type LabelSlot = {
  text: string
  fontSize: number
  fontWeight: string
  textAlign: 'left' | 'center' | 'right'
  /** Set when this line is pulled out of the stack. */
  position?: LabelPosition | null
}

export type ChromePin = {
  left?: number
  top?: number
  right?: number
  bottom?: number
  leftRatio?: number
  topRatio?: number
  width?: number
  height?: number
  radius?: number
}

export type ChromeHost = FabricObject & {
  shapeBody?: boolean
  chromeFixed?: boolean
  chromeTrackWidth?: boolean
  chromeStretch?: boolean
  chromePin?: ChromePin
}

export type FlowchartNode = Group & {
  flowchartNode: true
  shapeKind?: string
  /** Multi-part node. Text edits must not run the single-shape scale bake. */
  compoundNode?: boolean
  labelLayout?: 'center' | 'stack'
  /**
   * Where the label lives relative to the glyph.
   * `inside` (default) — text in the shape; overflow scales the glyph.
   * `below` — text under the shape; glyph size is independent of text.
   */
  labelPlacement?: 'inside' | 'below'
  /**
   * When false, the caption starts empty and hidden (no "Text" ghost).
   * Double-click reveals it (respecting labelPlacement); empty exit hides it again.
   */
  showPlaceholder?: boolean
  /**
   * When false, this node never gets a caption — no placeholder, no double-click
   * text edit (e.g. activity/state initial / final markers).
   */
  allowText?: boolean
  /** Preferred caption font size (used when revealing a deferred label). */
  labelFontSize?: number
  /** @deprecated Prefer stackAnchor. Kept so older files still place the stack. */
  labelPosition?: LabelPosition
  labelSlots?: LabelSlot[]
  /** 9-position for slots that are still in the vertical stack. */
  stackAnchor?: LabelPosition
  /**
   * Legacy: hug used to grow height with text; flowchart items now scale the
   * glyph up on overflow instead. fixed still records a manual resize floor.
   */
  heightMode?: 'hug' | 'fixed'
  /** Authored body height (reference floor; overflow scales rather than rewriting). */
  labelMinHeight?: number
  /** Height from the last manual resize. */
  userHeight?: number
  labelGap?: number
  labelGaps?: number[]
  /**
   * Per-shape text gutter at scale 1. Merged over the default LABEL_PADDING
   * and multiplied by the glyph scaleX/scaleY during layout.
   */
  labelPadding?: LabelPadding
  /** Extra chrome clearance (e.g. C4 person head). Scaled like labelPadding. */
  labelInsetTop?: number
  labelInsetBottom?: number
  labelLaidOutWidth?: number
  labelLaidOutHeight?: number
  themeFamily?: ThemeFamily
  themeSlot?: C4ThemeSlot | UmlClsThemeSlot
}

export type FlowchartTextEditHandlers = {
  onEditStart: (group: FlowchartNode, textbox: Textbox) => void
  onEditEnd: () => void
  onEditChange?: (group: FlowchartNode, textbox: Textbox) => void
}

export const isFlowchartNode = (obj: FabricObject | null | undefined): obj is FlowchartNode =>
  Boolean(
    obj &&
      obj instanceof Group &&
      (obj as FabricObject & { flowchartNode?: boolean }).flowchartNode
  )

export const getFlowchartLabels = (group: Group): Textbox[] =>
  group.getObjects().filter((obj): obj is Textbox => obj instanceof Textbox)

export const getFlowchartLabel = (group: Group): Textbox | null =>
  getFlowchartLabels(group)[0] ?? null

export const getFlowchartShape = (group: Group): FabricObject | null =>
  group.getObjects().find((obj) => !(obj instanceof Textbox)) ?? null

export const getParentFlowchartNode = (
  object: FabricObject | null | undefined
): FlowchartNode | null => {
  let parent: FabricObject | undefined =
    object && 'group' in object ? (object.group as FabricObject | undefined) : undefined
  while (parent) {
    if (isFlowchartNode(parent)) return parent
    parent =
      'group' in parent ? (parent.group as FabricObject | undefined) : undefined
  }
  return null
}

type NestWalk = FabricObject & {
  objectId?: string
  parentId?: string | null
  umlClassNode?: boolean
  diagramContainer?: boolean
  flowchartNode?: boolean
}

function isConnectableDiagramRoot(obj: FabricObject | null | undefined): boolean {
  if (!obj) return false
  if (isFlowchartNode(obj)) return true
  const n = obj as NestWalk
  return Boolean(n.umlClassNode || n.diagramContainer || n.flowchartNode)
}

/**
 * Resolve the connectable diagram root for an object.
 * Walks Fabric Group parents, then Design-mode `parentId` nest ancestors.
 */
export const getConnectableRoot = (
  canvas: Canvas | null | undefined,
  object: FabricObject | null | undefined
): FabricObject | null => {
  if (!object) return null

  let current: FabricObject | undefined | null = object
  while (current) {
    if (isConnectableDiagramRoot(current)) return current
    const nextGroup: FabricObject | undefined =
      current && 'group' in current
        ? ((current as FabricObject & { group?: FabricObject }).group as FabricObject | undefined)
        : undefined
    if (nextGroup) {
      current = nextGroup
      continue
    }
    break
  }

  if (!canvas) {
    return isConnectableDiagramRoot(object) ? object : null
  }

  let node: NestWalk | undefined = object as NestWalk
  const guard = new Set<string>()
  while (node) {
    if (isConnectableDiagramRoot(node)) return node
    const pid = node.parentId
    if (!pid || guard.has(pid)) break
    guard.add(pid)
    node = canvas.getObjects().find((o) => (o as NestWalk).objectId === pid) as
      | NestWalk
      | undefined
  }
  return null
}

export const lockFlowchartChildren = (group: Group) => {
  const shape = getFlowchartShape(group)
  const labels = getFlowchartLabels(group)
  shape?.set({ selectable: false, evented: false })
  labels.forEach((label) => {
    const hidden = label.visible === false
    label.set({
      selectable: false,
      // Hidden deferred captions stay inert until double-click reveals them.
      evented: !hidden,
      editable: true,
      lockMovementX: true,
      lockMovementY: true,
      hasControls: false,
    })
  })
  group.set({ interactive: false, subTargetCheck: true })
}

const createLabel = (
  width: number,
  height: number,
  text: string,
  fontSize = 18,
  opts: { showPlaceholder?: boolean } = {},
) => {
  const ink = THEME.ink
  const showPlaceholder = opts.showPlaceholder !== false
  const textbox = new Textbox(showPlaceholder ? '' : text || '', {
    left: width / 2,
    top: height / 2,
    originX: 'center',
    originY: 'center',
    width: Math.max(40, width - LABEL_PADDING),
    fontSize,
    fontFamily: THEME.fontFamily,
    fontWeight: 'normal',
    fill: ink,
    textAlign: 'center',
    splitByGrapheme: true,
    editable: true,
    selectable: false,
    evented: true,
    objectCaching: false,
    themeRole: 'label',
    themeSynced: true,
  } as ConstructorParameters<typeof Textbox>[1])

  if (showPlaceholder) {
    withPlaceholder(textbox, text || 'Text', {
      contentFill: ink,
      placeholderFill: 'rgba(107, 114, 128, 0.75)',
    })
  }

  return textbox
}

const shapeInk = (shape: FabricObject): string => {
  if (typeof shape.stroke === 'string' && shape.stroke && shape.stroke !== 'transparent') {
    return shape.stroke
  }
  if (shape instanceof Group) {
    for (const child of shape.getObjects()) {
      const nested = shapeInk(child)
      if (nested !== THEME.ink) return nested
    }
  }
  return THEME.ink
}

const createC4Label = (
  width: number,
  text: string,
  fontSize: number,
  fontWeight: string,
  fill: string,
) => {
  const textbox = new Textbox('', {
    left: width / 2,
    top: 0,
    originX: 'center',
    originY: 'top',
    width: Math.max(40, width - LABEL_PADDING * 2),
    fontSize,
    fontFamily: THEME.fontFamily,
    fontWeight,
    fill,
    textAlign: 'center',
    lineHeight: 1.1,
    splitByGrapheme: true,
    editable: true,
    selectable: false,
    evented: true,
    objectCaching: false,
    themeRole: 'label',
    themeSynced: true,
  } as ConstructorParameters<typeof Textbox>[1])

  withPlaceholder(textbox, text || 'Text', {
    contentFill: fill,
    placeholderFill: 'rgba(107, 114, 128, 0.75)',
  })

  textbox.initDimensions()
  return textbox
}

/** Merge authored padding with defaults, then scale with the glyph. */
export function resolveLabelPadding(
  group: FlowchartNode,
  shape: FabricObject,
): ResolvedLabelPadding {
  const sx = Math.max(0.001, shape.scaleX || 1)
  const sy = Math.max(0.001, shape.scaleY || 1)
  const authored = group.labelPadding ?? {}
  const top = (authored.top ?? LABEL_PADDING) + (group.labelInsetTop ?? 0)
  const bottom = (authored.bottom ?? LABEL_PADDING) + (group.labelInsetBottom ?? 0)
  const left = authored.left ?? LABEL_PADDING
  const right = authored.right ?? LABEL_PADDING
  return {
    top: top * sy,
    bottom: bottom * sy,
    left: left * sx,
    right: right * sx,
  }
}

function resolveLabelPlacement(
  position: LabelPosition,
  shapeLeft: number,
  shapeTop: number,
  width: number,
  height: number,
  pad: ResolvedLabelPadding,
) {
  const horizontal = position.endsWith('left')
    ? 'left'
    : position.endsWith('right')
      ? 'right'
      : 'center'
  const vertical =
    position === 'center' || position.startsWith('middle')
      ? 'middle'
      : position.startsWith('top')
        ? 'top'
        : 'bottom'

  const originX = horizontal === 'left' ? 'left' : horizontal === 'right' ? 'right' : 'center'
  const originY = vertical === 'top' ? 'top' : vertical === 'bottom' ? 'bottom' : 'center'
  const left =
    horizontal === 'left'
      ? shapeLeft + pad.left
      : horizontal === 'right'
        ? shapeLeft + width - pad.right
        : shapeLeft + pad.left + (width - pad.left - pad.right) / 2
  const top =
    vertical === 'top'
      ? shapeTop + pad.top
      : vertical === 'bottom'
        ? shapeTop + height - pad.bottom
        : shapeTop + pad.top + (height - pad.top - pad.bottom) / 2
  const textAlign: 'left' | 'center' | 'right' =
    horizontal === 'left' ? 'left' : horizontal === 'right' ? 'right' : 'center'

  return { left, top, originX, originY, textAlign } as const
}

export const createFlowchartNode = (
  shape: FabricObject,
  options: {
    label?: string
    left?: number
    top?: number
    fontSize?: number
    shapeKind?: string
    /** Defaults to center. */
    labelPosition?: LabelPosition
    /** `inside` (default) or `below` the glyph. */
    labelPlacement?: 'inside' | 'below'
    /**
     * When false, still attach a caption textbox (for stable below layout) but
     * leave it empty/hidden until the user double-clicks to type.
     */
    showPlaceholder?: boolean
    /** When false, never create or edit a caption. */
    allowText?: boolean
    /** Per-shape text gutter at scale 1 (scaled during layout). */
    labelPadding?: LabelPadding
  } = {}
): FlowchartNode => {
  const {
    label = 'Text',
    left = DEFAULT_SHAPE_OPTIONS.left,
    top = DEFAULT_SHAPE_OPTIONS.top,
    fontSize = 20,
    shapeKind = 'process',
    labelPosition = 'center',
    labelPlacement = 'inside',
    showPlaceholder = true,
    allowText = true,
    labelPadding,
  } = options

  shape.set({
    left: 0,
    top: 0,
    originX: 'left',
    originY: 'top',
    strokeUniform: true,
    selectable: false,
    evented: false,
  })
  shape.setCoords()

  const width = shape.getScaledWidth()
  const height = shape.getScaledHeight()
  const children: FabricObject[] = [shape]
  if (allowText) {
    // Caption object keeps below-placement geometry stable.
    // showPlaceholder:false → empty + hidden until first edit (no "Text" ghost).
    const textbox = createLabel(
      width,
      height,
      showPlaceholder ? label : '',
      fontSize,
      { showPlaceholder },
    )
    if (!showPlaceholder) {
      textbox.set({ visible: false, text: '' })
    }
    children.push(textbox)
  }

  const group = new Group(children, {
    left,
    top,
    subTargetCheck: true,
    interactive: false,
  }) as FlowchartNode

  group.flowchartNode = true
  group.shapeKind = shapeKind
  group.labelLayout = 'center'
  group.labelPlacement = labelPlacement
  group.showPlaceholder = showPlaceholder
  group.allowText = allowText
  group.labelFontSize = fontSize
  group.labelPosition = labelPosition
  group.stackAnchor = labelPosition
  group.heightMode = 'hug'
  group.labelMinHeight = height
  group.labelGap = 4
  if (labelPadding) group.labelPadding = { ...labelPadding }
  if (allowText) {
    group.labelSlots = [
      {
        text: showPlaceholder ? label : '',
        fontSize,
        fontWeight: 'normal',
        textAlign: 'center',
        position: null,
      },
    ]
    layoutFlowchartLabels(group)
  } else {
    group.labelSlots = []
  }
  lockFlowchartChildren(group)
  attachFlowchartScaleBehavior(group)

  return group
}

function slotFromTextbox(textbox: Textbox): LabelSlot {
  const host = textbox as PlaceholderTextbox
  return {
    text: host.isPlaceholder ? host.placeholderText ?? '' : textbox.text ?? '',
    fontSize: textbox.fontSize ?? 14,
    fontWeight: String(textbox.fontWeight ?? 'normal'),
    textAlign: (textbox.textAlign as LabelSlot['textAlign']) || 'center',
    position: null,
  }
}

export function ensureLabelSlots(group: FlowchartNode) {
  const labels = getFlowchartLabels(group)
  if (!group.labelSlots?.length && labels.length) {
    group.labelSlots = labels.map(slotFromTextbox)
  }
  const slots = group.labelSlots ?? []
  while (slots.length < labels.length) slots.push(slotFromTextbox(labels[slots.length]))
  if (slots.length > labels.length) slots.length = labels.length
  group.labelSlots = slots
  if (!group.stackAnchor) group.stackAnchor = group.labelPosition ?? 'center'
  if (!group.heightMode) group.heightMode = 'hug'
  if (group.labelMinHeight == null) {
    group.labelMinHeight = getFlowchartShape(group)?.getScaledHeight()
  }
  return slots
}

function hasChromeTags(group: Group) {
  return group.getObjects().some((child) => {
    const tagged = child as ChromeHost
    return Boolean(
      tagged.shapeBody || tagged.chromeFixed || tagged.chromeTrackWidth || tagged.chromeStretch,
    )
  })
}

function applySized(shape: FabricObject, width: number, height: number, pin?: ChromePin) {
  const w = Math.max(1, width)
  const h = Math.max(1, height)
  if (shape instanceof Circle) {
    const r = pin?.radius ?? Math.min(w, h) / 2
    shape.set({ radius: Math.max(1, r), scaleX: 1, scaleY: 1 })
    return
  }
  if (shape instanceof Ellipse) {
    shape.set({ rx: w / 2, ry: h / 2, scaleX: 1, scaleY: 1 })
    return
  }
  shape.set({ width: w, height: h, scaleX: 1, scaleY: 1 })
}

/** Resize a hand-built geometry group without scaling pinned chrome. */
export function resizeChromeGroup(group: Group, newW: number, newH: number) {
  const w = Math.max(8, newW)
  const h = Math.max(8, newH)
  for (const child of group.getObjects()) {
    const tagged = child as ChromeHost
    const pin = tagged.chromePin ?? {}
    if (tagged.shapeBody || tagged.chromeStretch) {
      const left = pin.left ?? 0
      const top = pin.top ?? 0
      const right = pin.right ?? 0
      const bottom = pin.bottom ?? 0
      applySized(child, w - left - right, h - top - bottom, pin)
      child.set({ left, top, originX: 'left', originY: 'top' })
    } else if (tagged.chromeTrackWidth) {
      const left = pin.left ?? 0
      const right = pin.right ?? 0
      const height = pin.height ?? child.height ?? 22
      applySized(child, w - left - right, height, pin)
      child.set({ left, top: pin.top ?? 0, originX: 'left', originY: 'top' })
    } else if (tagged.chromeFixed) {
      const fw =
        pin.width ??
        (child instanceof Circle ? (child.radius || 0) * 2 : child.getScaledWidth() || 10)
      const fh =
        pin.height ??
        (child instanceof Circle ? (child.radius || 0) * 2 : child.getScaledHeight() || 10)
      applySized(child, fw, fh, pin)
      const left = pin.leftRatio != null ? pin.leftRatio * w - fw / 2 : (pin.left ?? child.left ?? 0)
      const top = pin.topRatio != null ? pin.topRatio * h : (pin.top ?? child.top ?? 0)
      child.set({ left, top, originX: 'left', originY: 'top' })
    }
    child.setCoords()
  }
  group.set({ width: w, height: h, scaleX: 1, scaleY: 1 })
  if (typeof group.triggerLayout === 'function') group.triggerLayout()
  group.setCoords()
}

/** True when width/height props do not reshape the glyph (paths, polygons, nested glyphs). */
function isScaleBasedShape(shape: FabricObject) {
  if (shape instanceof Path || shape instanceof Polygon) return true
  if (shape instanceof Group && !hasChromeTags(shape)) return true
  return false
}

function shapeBaseSize(shape: FabricObject) {
  const sx = Math.max(0.001, shape.scaleX || 1)
  const sy = Math.max(0.001, shape.scaleY || 1)
  return {
    width: Math.max(1, shape.getScaledWidth() / sx),
    height: Math.max(1, shape.getScaledHeight() / sy),
  }
}

/** Grow/shrink the body visually. Awkward glyphs use scale; boxes bake into width/height. */
function setBodySize(shape: FabricObject, width: number, height: number) {
  const w = Math.max(1, width)
  const h = Math.max(1, height)
  if (shape instanceof Group && hasChromeTags(shape)) {
    resizeChromeGroup(shape, w, h)
    return
  }
  if (shape instanceof Circle) {
    const r = Math.max(1, Math.min(w, h) / 2)
    shape.set({ radius: r, scaleX: 1, scaleY: 1 })
    shape.setCoords()
    return
  }
  if (shape instanceof Ellipse) {
    shape.set({ rx: w / 2, ry: h / 2, scaleX: 1, scaleY: 1 })
    shape.setCoords()
    return
  }
  if (isScaleBasedShape(shape)) {
    const base = shapeBaseSize(shape)
    shape.set({
      scaleX: w / base.width,
      scaleY: h / base.height,
    })
    shape.setCoords()
    return
  }
  shape.set({
    width: w,
    height: h,
    scaleX: 1,
    scaleY: 1,
  })
  shape.setCoords()
}

/** Uniform scale-up so content fits; never shrinks (manual resize handles that). */
function scaleBodyToFitContent(shape: FabricObject, needed: number, current: number) {
  if (needed <= current + 0.5 || current < 1) return false
  const factor = needed / current
  if (shape instanceof Group && hasChromeTags(shape)) {
    const w = shape.getScaledWidth() * factor
    const h = shape.getScaledHeight() * factor
    resizeChromeGroup(shape, w, h)
    return true
  }
  if (shape instanceof Circle) {
    const r = Math.max(1, (shape.radius || 0) * factor)
    shape.set({ radius: r, scaleX: 1, scaleY: 1 })
    shape.setCoords()
    return true
  }
  if (shape instanceof Ellipse) {
    shape.set({
      rx: Math.max(1, (shape.rx || 0) * factor),
      ry: Math.max(1, (shape.ry || 0) * factor),
      scaleX: 1,
      scaleY: 1,
    })
    shape.setCoords()
    return true
  }
  // Awkward flowchart glyphs + plain rects: scale only (no width/height rewrite).
  shape.set({
    scaleX: (shape.scaleX || 1) * factor,
    scaleY: (shape.scaleY || 1) * factor,
  })
  shape.setCoords()
  return true
}

function contentMinimum(
  group: FlowchartNode,
  labels: Textbox[],
  slots: LabelSlot[],
  pad: ResolvedLabelPadding,
) {
  const gap = group.labelGap ?? 4
  const stacked = labels
    .map((label, index) => ({ label, index }))
    .filter(({ index }) => !slots[index]?.position)
  let stackBlock = 0
  stacked.forEach(({ label }, index) => {
    stackBlock += label.height || 0
    if (index < stacked.length - 1) stackBlock += gap
  })
  let min = pad.top + pad.bottom + stackBlock
  labels.forEach((label, index) => {
    const pos = slots[index]?.position
    if (!pos) return
    const h = label.height || 0
    const middle = pos === 'center' || pos.startsWith('middle')
    const need = middle
      ? h + pad.top + pad.bottom
      : h + (pos.startsWith('top') ? pad.top : pad.bottom) + Math.min(pad.top, pad.bottom)
    if (need > min) min = need
  })
  return Math.max(min, 24)
}

export const setFlowchartLabelPosition = (
  group: FlowchartNode,
  position: LabelPosition,
) => {
  group.stackAnchor = position
  group.labelPosition = position
  layoutFlowchartLabels(group)
  group.setCoords()
  group.dirty = true
  group.canvas?.requestRenderAll()
}

export const setLabelSlotPosition = (
  group: FlowchartNode,
  index: number,
  position: LabelPosition | null,
) => {
  const slots = ensureLabelSlots(group)
  const slot = slots[index]
  if (!slot) return
  slot.position = position
  layoutFlowchartLabels(group)
  group.setCoords()
  group.dirty = true
  group.canvas?.requestRenderAll()
}

export const setLabelSlotText = (group: FlowchartNode, index: number, text: string) => {
  const slots = ensureLabelSlots(group)
  const label = getFlowchartLabels(group)[index]
  if (!slots[index] || !label) return
  slots[index].text = text
  const host = label as PlaceholderTextbox
  if (host.isPlaceholder && text) {
    host.isPlaceholder = false
    label.set({ text, fill: host.contentFill ?? label.fill })
  } else {
    label.set({ text })
  }
  layoutFlowchartLabels(group)
  group.dirty = true
  group.canvas?.requestRenderAll()
}

/** Connectable flowchart node with a single shape and no textbox. */
export const createFlowchartShapeNode = (
  shape: FabricObject,
  options: {
    left?: number
    top?: number
    shapeKind?: string
    /** When false, double-click will not attach a caption. Default true. */
    allowText?: boolean
  } = {},
): FlowchartNode => {
  const {
    left = DEFAULT_SHAPE_OPTIONS.left,
    top = DEFAULT_SHAPE_OPTIONS.top,
    shapeKind = 'process',
    allowText = true,
  } = options

  shape.set({
    left: 0,
    top: 0,
    originX: 'left',
    originY: 'top',
    strokeUniform: true,
    selectable: false,
    evented: false,
  })
  shape.setCoords()

  const group = new Group([shape], {
    left,
    top,
    subTargetCheck: true,
    interactive: false,
  }) as FlowchartNode

  group.flowchartNode = true
  group.shapeKind = shapeKind
  group.allowText = allowText
  lockFlowchartChildren(group)
  attachFlowchartScaleBehavior(group)

  return group
}

const BELOW_LABEL_GAP = 6

export const layoutFlowchartLabels = (group: FlowchartNode) => {
  const shape = getFlowchartShape(group)
  const labels = getFlowchartLabels(group)
  if (!shape || labels.length === 0) return

  const slots = ensureLabelSlots(group)
  const gap = group.labelGap ?? 4
  const placement = group.labelPlacement ?? 'inside'
  const groupLeft = group.left ?? 0
  const groupTop = group.top ?? 0

  const width = shape.getScaledWidth()
  const height = shape.getScaledHeight()
  const shapeLeft = shape.left ?? 0
  const shapeTop = shape.top ?? 0

  // --- Caption under the glyph (small connectors / junctions) ---
  if (placement === 'below') {
    const captionW = Math.max(48, width * 1.35)
    let cursor = shapeTop + height + BELOW_LABEL_GAP
    labels.forEach((label, index) => {
      const slot = slots[index]
      const host = label as PlaceholderTextbox
      if (slot && !host.isPlaceholder) slot.text = label.text ?? ''
      label.set({
        width: captionW,
        scaleX: 1,
        scaleY: 1,
        fontSize: slot?.fontSize ?? label.fontSize,
        fontWeight: slot?.fontWeight ?? label.fontWeight,
        textAlign: 'center',
        originX: 'center',
        originY: 'top',
        left: shapeLeft + width / 2,
        top: cursor,
      })
      label.initDimensions()
      label.setCoords()
      cursor += (label.height || 0) + gap
    })
    group.triggerLayout()
    group.set({ left: groupLeft, top: groupTop, scaleX: group.scaleX || 1, scaleY: group.scaleY || 1 })
    group.labelLaidOutWidth = shape.getScaledWidth()
    group.labelLaidOutHeight = shape.getScaledHeight()
    group.setCoords()
    group.dirty = true
    // Bottom ports track the caption — re-glue any attached connectors.
    if (group.canvas) {
      updateConnectedLines({ canvas: group.canvas, obj: group })
    }
    return
  }

  // --- Default: text inside the glyph ---
  const anchor = group.stackAnchor ?? 'center'
  let pad = resolveLabelPadding(group, shape)
  let layoutW = width
  let layoutH = height
  const innerW = Math.max(24, layoutW - pad.left - pad.right)

  labels.forEach((label, index) => {
    const slot = slots[index]
    const host = label as PlaceholderTextbox
    if (slot && !host.isPlaceholder) slot.text = label.text ?? ''
    const align = slot?.position
      ? undefined
      : (slot?.textAlign ?? 'center')
    label.set({
      width: innerW,
      scaleX: 1,
      scaleY: 1,
      fontSize: slot?.fontSize ?? label.fontSize,
      fontWeight: slot?.fontWeight ?? label.fontWeight,
      ...(align ? { textAlign: align } : {}),
    })
    label.initDimensions()
  })

  const needed = contentMinimum(group, labels, slots, pad)
  // Text overflow scales the glyph up uniformly — never rewrite width/height.
  if (scaleBodyToFitContent(shape, needed, layoutH)) {
    layoutH = shape.getScaledHeight()
    layoutW = shape.getScaledWidth()
    pad = resolveLabelPadding(group, shape)
    const nextInner = Math.max(24, layoutW - pad.left - pad.right)
    labels.forEach((label, index) => {
      const slot = slots[index]
      label.set({
        width: nextInner,
        scaleX: 1,
        scaleY: 1,
        fontSize: slot?.fontSize ?? label.fontSize,
      })
      label.initDimensions()
    })
  }

  const boxLeft = shapeLeft + pad.left
  const boxTop = shapeTop + pad.top
  const boxW = Math.max(1, layoutW - pad.left - pad.right)
  const boxH = Math.max(1, layoutH - pad.top - pad.bottom)

  const stacked = labels
    .map((label, index) => ({ label, index }))
    .filter(({ index }) => !slots[index]?.position)
  let stackBlock = 0
  stacked.forEach(({ label }, index) => {
    stackBlock += label.height || 0
    if (index < stacked.length - 1) stackBlock += gap
  })

  const vertical =
    anchor === 'center' || anchor.startsWith('middle')
      ? 'middle'
      : anchor.startsWith('top')
        ? 'top'
        : 'bottom'
  let cursor =
    vertical === 'top'
      ? boxTop
      : vertical === 'bottom'
        ? boxTop + boxH - stackBlock
        : boxTop + (boxH - stackBlock) / 2

  stacked.forEach(({ label, index }) => {
    const align = slots[index]?.textAlign ?? 'center'
    const originX = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'
    const left =
      align === 'left'
        ? boxLeft
        : align === 'right'
          ? boxLeft + boxW
          : boxLeft + boxW / 2
    label.set({ left, top: cursor, originX, originY: 'top' })
    label.setCoords()
    cursor += (label.height || 0) + gap
  })

  labels.forEach((label, index) => {
    const pos = slots[index]?.position
    if (!pos) return
    const place = resolveLabelPlacement(pos, shapeLeft, shapeTop, layoutW, layoutH, pad)
    label.set({
      left: place.left,
      top: place.top,
      originX: place.originX,
      originY: place.originY,
      textAlign: place.textAlign,
    })
    label.setCoords()
  })

  group.triggerLayout()
  group.set({ left: groupLeft, top: groupTop, scaleX: group.scaleX || 1, scaleY: group.scaleY || 1 })
  group.labelLaidOutWidth = shape.getScaledWidth()
  group.labelLaidOutHeight = shape.getScaledHeight()
  group.setCoords()
  group.dirty = true
}

const syncLabelCounterScale = (group: Group) => {
  const labels = getFlowchartLabels(group)
  if (labels.length === 0) return
  const sx = group.scaleX || 1
  const sy = group.scaleY || 1
  labels.forEach((label) => {
    label.set({ scaleX: 1 / sx, scaleY: 1 / sy })
  })
}

const bakeShapeChildDimensions = (shape: FabricObject, sx: number, sy: number) => {
  const childSx = (shape.scaleX || 1) * sx
  const childSy = (shape.scaleY || 1) * sy

  if (shape instanceof Group) {
    const nextW = Math.max(1, shape.getScaledWidth() * sx)
    const nextH = Math.max(1, shape.getScaledHeight() * sy)
    if (hasChromeTags(shape)) {
      resizeChromeGroup(shape, nextW, nextH)
      return
    }
    // Nested flowchart glyphs (multi-doc, sort, junctions): keep scale.
    shape.set({ scaleX: childSx, scaleY: childSy })
    return
  }

  if (shape instanceof Circle) {
    const r = (shape.radius || 0) * Math.max(childSx, childSy)
    shape.set({ radius: Math.max(1, r), scaleX: 1, scaleY: 1 })
    return
  }
  if (shape instanceof Ellipse) {
    shape.set({
      rx: Math.max(1, (shape.rx || 0) * childSx),
      ry: Math.max(1, (shape.ry || 0) * childSy),
      scaleX: 1,
      scaleY: 1,
    })
    return
  }
  if (shape instanceof Rect || shape instanceof Triangle) {
    // Prefer keeping scale so text-overflow scale-ups and manual scales share one model.
    shape.set({ scaleX: childSx, scaleY: childSy })
    return
  }

  // Path / Polygon / anything awkward: scale is the source of truth.
  if (shape instanceof Path || shape instanceof Polygon || isScaleBasedShape(shape)) {
    shape.set({ scaleX: childSx, scaleY: childSy })
    return
  }

  shape.set({ scaleX: childSx, scaleY: childSy })
}

export const bakeFlowchartScale = (group: Group) => {
  const shape = getFlowchartShape(group)
  const labels = getFlowchartLabels(group)
  // Shape-only nodes still bake scale into the glyph.
  if (!shape) return

  const sx = group.scaleX || 1
  const sy = group.scaleY || 1
  const beforeLeft = group.left ?? 0
  const beforeTop = group.top ?? 0

  if (Math.abs(sx - 1) > 0.001 || Math.abs(sy - 1) > 0.001) {
    bakeShapeChildDimensions(shape, sx, sy)
    group.set({ scaleX: 1, scaleY: 1 })
  } else if (
    Math.abs((shape.scaleX || 1) - 1) > 0.001 ||
    Math.abs((shape.scaleY || 1) - 1) > 0.001
  ) {
    bakeShapeChildDimensions(shape, 1, 1)
  }

  // Text keeps a constant on-canvas size: drop any live counter-scale.
  labels.forEach((label) => label.set({ scaleX: 1, scaleY: 1 }))
  const node = group as FlowchartNode
  const bakedH = shape.getScaledHeight()
  const prevH = node.labelLaidOutHeight
  if (prevH != null && Math.abs(bakedH - prevH) > 1) {
    node.heightMode = 'fixed'
    node.userHeight = bakedH
  }
  if (labels.length > 0) {
    layoutFlowchartLabels(node)
  } else {
    group.triggerLayout()
    node.labelLaidOutWidth = shape.getScaledWidth()
    node.labelLaidOutHeight = shape.getScaledHeight()
  }
  group.set({ left: beforeLeft, top: beforeTop, scaleX: 1, scaleY: 1 })
  group.setCoords()
}

export const attachFlowchartScaleBehavior = (group: Group) => {
  lockFlowchartChildren(group)

  group.on('scaling', () => {
    syncLabelCounterScale(group)
  })

  group.on('modified', () => {
    bakeFlowchartScale(group)
    lockFlowchartChildren(group)
  })
}

export const createC4Node = (
  shape: FabricObject,
  options: {
    title?: string
    subtitle?: string
    description?: string
    label?: string
    left?: number
    top?: number
    fontSize?: number
    titleFontSize?: number
    subtitleFontSize?: number
    descriptionFontSize?: number
    titleGap?: number
    descriptionGap?: number
    shapeKind?: string
    themeFamily?: ThemeFamily
    themeSlot?: C4ThemeSlot
  } = {},
): FlowchartNode => {
  const {
    title,
    subtitle = '[Software System]',
    description,
    label,
    left = DEFAULT_SHAPE_OPTIONS.left,
    top = DEFAULT_SHAPE_OPTIONS.top,
    fontSize,
    titleFontSize = fontSize ?? 16,
    subtitleFontSize = 13,
    descriptionFontSize = 13,
    titleGap = 2,
    descriptionGap = 6,
    shapeKind = 'c4',
  } = options

  shape.set({
    left: 0,
    top: 0,
    originX: 'left',
    originY: 'top',
    strokeUniform: true,
    
    selectable: false,
    evented: false,
  })
  shape.setCoords()

  const width = shape.getScaledWidth()
  const height = shape.getScaledHeight()
  
  const ink = shapeInk(shape)
  const tagged = shape as FabricObject & { themeFamily?: ThemeFamily; themeSlot?: C4ThemeSlot }
  const themeFamily = options.themeFamily ?? tagged.themeFamily
  const themeSlot = options.themeSlot ?? tagged.themeSlot

  const slotDefs: { text: string; fontSize: number; fontWeight: string }[] = [
    { text: title ?? label ?? 'Title', fontSize: titleFontSize, fontWeight: 'bold' },
    { text: subtitle, fontSize: subtitleFontSize, fontWeight: 'normal' },
  ]
  if (description) {
    slotDefs.push({ text: description, fontSize: descriptionFontSize, fontWeight: 'normal' })
  }
  const slotLabels = slotDefs.map((slot) =>
    createC4Label(width, slot.text, slot.fontSize, slot.fontWeight, ink),
  )

  if (themeFamily && themeSlot) {
    for (const slotLabel of slotLabels) {
      Object.assign(slotLabel, { themeFamily, themeSlot })
    }
  }

  const group = new Group([shape, ...slotLabels], {
    left,
    top,
    subTargetCheck: true,
    interactive: false,
  }) as FlowchartNode

  group.flowchartNode = true
  group.shapeKind = shapeKind
  group.labelLayout = 'stack'
  group.labelGaps = [titleGap, descriptionGap]
  group.labelGap = titleGap
  group.stackAnchor = 'center'
  group.heightMode = 'hug'
  group.labelMinHeight = height
  group.labelSlots = slotDefs.map((slot) => ({
    text: slot.text,
    fontSize: slot.fontSize,
    fontWeight: slot.fontWeight,
    textAlign: 'center' as const,
    position: null,
  }))
  if (shapeKind === 'c4.ui') group.labelInsetTop = 26
  if (shapeKind === 'c4.person') group.labelInsetTop = 48
  if (themeFamily && themeSlot) {
    group.themeFamily = themeFamily
    group.themeSlot = themeSlot
  }

  layoutFlowchartLabels(group)
  lockFlowchartChildren(group)
  attachFlowchartScaleBehavior(group)

  return group
}

export const enterFlowchartTextEdit = (
  canvas: Canvas,
  group: FlowchartNode,
  handlers?: Partial<FlowchartTextEditHandlers>,
  explicitTextbox?: Textbox | null,
) => {
  if (group.allowText === false) return
  const textbox = explicitTextbox ?? getFlowchartLabel(group)
  if (!textbox || textbox.isEditing) return
  const compound = Boolean(group.compoundNode)

  group.set({ interactive: true, subTargetCheck: true })
  // Reveal deferred captions before editing so Fabric can focus the textarea.
  textbox.set({
    selectable: true,
    evented: true,
    editable: true,
    visible: true,
  })
  layoutFlowchartLabels(group)
  group.setCoords()

  canvas.discardActiveObject()
  canvas.setActiveObject(textbox)
  canvas.requestRenderAll()

  requestAnimationFrame(() => {
    if (!textbox.canvas) {
      // Nested object may not expose canvas until the group is active.
      if (!group.canvas) return
    }

    const wasPlaceholder = Boolean((textbox as PlaceholderTextbox).isPlaceholder)
    clearPlaceholderOnEdit(textbox as PlaceholderTextbox)
    textbox.enterEditing()
    if (!wasPlaceholder && (textbox.text ?? '').length > 0) {
      textbox.selectAll()
    }
    canvas.requestRenderAll()
    handlers?.onEditStart?.(group, textbox)

    // Ignore spurious exit from the enter/selection handoff.
    let armed = false
    requestAnimationFrame(() => {
      armed = true
    })

    const handleChange = () => {
      if (!compound) {
        const slots = ensureLabelSlots(group)
        const index = getFlowchartLabels(group).indexOf(textbox)
        const host = textbox as PlaceholderTextbox
        if (index >= 0 && slots[index] && !host.isPlaceholder) {
          slots[index].text = textbox.text ?? ''
        }
        layoutFlowchartLabels(group)
        group.setCoords()
        canvas.requestRenderAll()
      }
      handlers?.onEditChange?.(group, textbox)
    }

    const handleExit = () => {
      if (!armed) {
        // Re-enter if selection churn aborted the first edit attempt.
        requestAnimationFrame(() => {
          if (!textbox.isEditing && textbox.visible) {
            textbox.enterEditing()
            canvas.requestRenderAll()
          }
        })
        return
      }

      textbox.off('changed', handleChange)
      textbox.off('editing:exited', handleExit)

      // No-placeholder nodes: hide an empty caption (keep it for next dblclick).
      if (
        group.showPlaceholder === false &&
        !(textbox.text ?? '').trim() &&
        !compound
      ) {
        textbox.set({
          text: '',
          visible: false,
          selectable: false,
          evented: false,
        })
        const slots = ensureLabelSlots(group)
        if (slots[0]) slots[0].text = ''
        layoutFlowchartLabels(group)
        lockFlowchartChildren(group)
        group.setCoords()
        handlers?.onEditEnd?.()
        canvas.setActiveObject(group)
        canvas.requestRenderAll()
        return
      }

      if (compound) {
        group.set({ interactive: false, subTargetCheck: true })
        group.getObjects().forEach((object) => {
          const isText = object instanceof Textbox
          object.set({
            selectable: false,
            evented: isText,
            lockMovementX: true,
            lockMovementY: true,
            hasControls: false,
          })
        })
      } else {
        lockFlowchartChildren(group)
        bakeFlowchartScale(group)
      }
      handlers?.onEditEnd?.()

      canvas.setActiveObject(group)
      canvas.requestRenderAll()
    }

    textbox.on('changed', handleChange)
    textbox.on('editing:exited', handleExit)
  })
}

const redirectFlowchartChildSelection = (canvas: Canvas) => {
  const active = canvas.getActiveObject()
  if (!active || isFlowchartNode(active)) return

  const parent = getConnectableRoot(canvas, active) ?? getParentFlowchartNode(active)
  if (!parent || !isFlowchartNode(parent)) return

  if (active instanceof Textbox && (active.isEditing || (parent as FlowchartNode & { interactive?: boolean }).interactive)) {
    return
  }

  canvas.setActiveObject(parent)
  canvas.requestRenderAll()
}

/** Plain draw shapes that can gain a centered label via double-click. */
export const isPromotableBasicShape = (
  obj: FabricObject | null | undefined,
): obj is FabricObject => {
  if (!obj || isFlowchartNode(obj)) return false
  if (obj instanceof Textbox) return false
  if (obj instanceof Group) return false
  const tagged = obj as FabricObject & {
    umlClassNode?: boolean
    diagramContainer?: boolean
    shapeKind?: string
  }
  if (tagged.umlClassNode || tagged.diagramContainer) return false
  if (
    obj instanceof Rect ||
    obj instanceof Circle ||
    obj instanceof Ellipse ||
    obj instanceof Triangle
  ) {
    return true
  }
  const kind = tagged.shapeKind
  return kind === 'rectangle' || kind === 'circle' || kind === 'triangle'
}

/**
 * Wrap a freeform shape in a labeled flowchart node (keeps objectId for connectors)
 * and enter text editing.
 */
export const promoteShapeToLabeledFlowchart = (
  canvas: Canvas,
  shape: FabricObject,
  handlers?: Partial<FlowchartTextEditHandlers>,
): FlowchartNode | null => {
  if (!isPromotableBasicShape(shape)) return null

  const tagged = shape as FabricObject & { objectId?: string; shapeKind?: string }
  const prevId = tagged.objectId
  const left = shape.left ?? 0
  const top = shape.top ?? 0
  const angle = shape.angle ?? 0
  const shapeKind = tagged.shapeKind || shape.type || 'process'

  canvas.remove(shape)

  const node = createFlowchartNode(shape, {
    label: '',
    left,
    top,
    shapeKind: String(shapeKind),
  })
  node.set({ angle })
  if (prevId) {
    ;(node as FabricObject & { objectId?: string }).objectId = prevId
    delete tagged.objectId
  } else {
    ensureObjectId(node)
  }

  canvas.add(node)
  canvas.setActiveObject(node)
  canvas.requestRenderAll()
  enterFlowchartTextEdit(canvas, node, handlers)
  return node
}

export const setupFlowchartTextEditing = (
  canvas: Canvas,
  handlers: FlowchartTextEditHandlers
) => {
  const onDblClick = (opt: TPointerEventInfo) => {
    const target = opt.target
    if (!target) return
    if ((target as (FabricObject & { shapeKind?: string }) | undefined)?.shapeKind === 'erd.table_entity') return
    if ((target as FabricObject & { umlClassNode?: boolean })?.umlClassNode) return
    if (isFlowchartNode(target)) {
      if (target.allowText === false) return
      // Shape-only nodes (no caption object yet): attach one on first double-click.
      if (!getFlowchartLabel(target)) {
        const body = getFlowchartShape(target)
        if (!body) return
        const width = body.getScaledWidth()
        const height = body.getScaledHeight()
        const fontSize = target.labelFontSize ?? 20
        const withPh = target.showPlaceholder !== false
        const label = createLabel(width, height, '', fontSize, { showPlaceholder: withPh })
        target.add(label)
        target.labelLayout = target.labelLayout ?? 'center'
        target.labelPlacement = target.labelPlacement ?? 'inside'
        target.stackAnchor = target.stackAnchor ?? target.labelPosition ?? 'center'
        target.heightMode = target.heightMode ?? 'hug'
        target.labelMinHeight = target.labelMinHeight ?? height
        target.labelSlots = [
          {
            text: '',
            fontSize,
            fontWeight: 'normal',
            textAlign: 'center',
            position: null,
          },
        ]
        layoutFlowchartLabels(target)
        lockFlowchartChildren(target)
        target.setCoords()
        canvas.requestRenderAll()
        enterFlowchartTextEdit(canvas, target, handlers, label)
        return
      }
      // Deferred captions (showPlaceholder:false) are often hidden — reveal via edit.
      const hit = opt.subTargets?.find((object) => object instanceof Textbox)
      const label = hit instanceof Textbox ? hit : getFlowchartLabel(target)
      enterFlowchartTextEdit(canvas, target, handlers, label)
      return
    }
    if (isPromotableBasicShape(target)) {
      promoteShapeToLabeledFlowchart(canvas, target, handlers)
    }
  }

  const onSelectionCreated = () => redirectFlowchartChildSelection(canvas)
  const onSelectionUpdated = () => redirectFlowchartChildSelection(canvas)

  canvas.on('mouse:dblclick', onDblClick)
  canvas.on('selection:created', onSelectionCreated)
  canvas.on('selection:updated', onSelectionUpdated)

  return () => {
    canvas.off('mouse:dblclick', onDblClick)
    canvas.off('selection:created', onSelectionCreated)
    canvas.off('selection:updated', onSelectionUpdated)
  }
}

export const getFlowchartAnchorScreenRect = (
  canvas: Canvas,
  group: Group
): { left: number; top: number; width: number; height: number; centerX: number } => {
  const bound = group.getBoundingRect()
  const el = canvas.getElement()
  const domRect = el.getBoundingClientRect()
  const cssScaleX = domRect.width / (canvas.getWidth() || 1)
  const cssScaleY = domRect.height / (canvas.getHeight() || 1)

  const left = domRect.left + bound.left * cssScaleX
  const top = domRect.top + bound.top * cssScaleY
  const width = bound.width * cssScaleX
  const height = bound.height * cssScaleY

  return {
    left,
    top,
    width,
    height,
    centerX: left + width / 2,
  }
}

/**
 * Diagram-mode structure containers: labeled rect, fragment, V/H/grid swimlanes.
 * Built via design-composition so resize bakes size and text never stretches.
 */
import { Canvas, FabricObject, Line, Polygon, Textbox, type TPointerEventInfo } from 'fabric'
import {
  appendCompositionChild,
  buildDesignComposition,
  type CompSpec,
} from '@/components/fabric-helper/design-composition'
import {
  applyPartialLayout,
  setFrameLayout,
  writeAxisSize,
} from '@/components/playground/modes/design/design-layout'
import {
  getNestChildren,
  getNestDescendants,
  type NestedObject,
} from '@/components/fabric-helper/nesting'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import { markConnectable } from '../../node-factory'
import { THEME } from '../../theme'
import type { CreateOptions } from '../../types'
import {
  applyTextSizing,
  bindTextSizing,
  isDesignTextbox,
} from '@/components/fabric-helper/text-sizing'
import { withPlaceholder, type PlaceholderTextbox } from '@/components/fabric-helper/text-placeholder'

export type ContainerKind =
  | 'swimlane_v'
  | 'swimlane_h'
  | 'swimlane_grid'
  | 'rect'
  | 'fragment'

export type LabelAnchor =
  | 'top-left'
  | 'top-middle'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-middle'
  | 'bottom-right'

export type FragmentOperator =
  | 'alt'
  | 'opt'
  | 'loop'
  | 'par'
  | 'ref'
  | 'break'
  | 'critical'

/** plain = tab + optional condition. split = same, with a dashed divider. */
export type FragmentVariant = 'plain' | 'split'

/** 3×3 text/label positions (row-major). */
export const LABEL_ANCHORS: LabelAnchor[] = [
  'top-left',
  'top-middle',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-middle',
  'bottom-right',
]

export const FRAGMENT_OPERATORS: FragmentOperator[] = [
  'alt',
  'opt',
  'loop',
  'par',
  'ref',
  'break',
  'critical',
]

export type DiagramContainerNode = FabricObject & {
  diagramContainer?: boolean
  containerKind?: ContainerKind
  compoundNode?: boolean
  flowchartNode?: boolean
  shapeKind?: string
  isContainer?: boolean
  containerLabelAnchor?: LabelAnchor
  containerTitleFontSize?: number
  fragmentOperator?: string
  fragmentVariant?: FragmentVariant
  swimlaneLaneCount?: number
  swimlaneRows?: number
  swimlaneCols?: number
  __containerBehaviorAttached?: boolean
}

type Tagged = NestedObject & {
  containerRole?: string
  containerPart?: boolean
  laneIndex?: number
  gridCol?: number
  gridRow?: number
}

const INK = THEME.ink
const STROKE = THEME.grey.stroke
const BODY_FILL = 'rgba(255,255,255,0.92)'
const HEADER_FILL = THEME.blue.fill
const MIN_LANES = 1
const MAX_LANES = 12

function nestAll(canvas: Canvas, root: FabricObject): FabricObject[] {
  const id = (root as NestedObject).objectId
  if (!id) return []
  return getNestDescendants(canvas, id)
}

function findByRole(canvas: Canvas, root: FabricObject, role: string): FabricObject | null {
  for (const obj of nestAll(canvas, root)) {
    if ((obj as Tagged).containerRole === role) return obj
  }
  return null
}

function findAllByRole(canvas: Canvas, root: FabricObject, role: string): FabricObject[] {
  return nestAll(canvas, root).filter((obj) => (obj as Tagged).containerRole === role)
}

function stampPart(object: FabricObject, spec: CompSpec) {
  if (spec.role) (object as Tagged).containerRole = spec.role
  ;(object as Tagged).containerPart = true
  if (spec.meta) Object.assign(object, spec.meta)
}

export function isDiagramContainer(object: FabricObject | null | undefined): object is DiagramContainerNode {
  if (!object) return false
  return Boolean((object as DiagramContainerNode).diagramContainer)
}

export function getContainerKind(object: FabricObject | null | undefined): ContainerKind | null {
  if (!isDiagramContainer(object)) return null
  return object.containerKind ?? null
}

function bakeRootSize(root: FabricObject) {
  const sx = root.scaleX || 1
  const sy = root.scaleY || 1
  if (Math.abs(sx - 1) < 0.001 && Math.abs(sy - 1) < 0.001) return
  root.set({
    width: Math.max(40, (root.width || 40) * sx),
    height: Math.max(40, (root.height || 40) * sy),
    scaleX: 1,
    scaleY: 1,
  })
  root.setCoords()
}

function lockParts(canvas: Canvas, root: FabricObject) {
  for (const obj of nestAll(canvas, root)) {
    const role = (obj as Tagged).containerRole
    const isTitle =
      role === 'title' || role === 'operator' || role === 'laneTitle' || role === 'condition'
    if (obj instanceof Textbox && isTitle) {
      obj.set({
        selectable: true,
        evented: true,
        editable: true,
        hasControls: false,
        lockMovementX: true,
        lockMovementY: true,
        lockScalingX: true,
        lockScalingY: true,
      })
      if (isDesignTextbox(obj)) bindTextSizing(obj)
      continue
    }
    obj.set({
      selectable: false,
      evented: false,
      hasControls: false,
      lockMovementX: true,
      lockMovementY: true,
    })
  }
  root.set({
    selectable: true,
    evented: true,
    hasControls: true,
    lockUniScaling: false,
  })
}

export function reflowDiagramContainer(root: FabricObject) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isDiagramContainer(root)) return
  bakeRootSize(root)
  const kind = root.containerKind
  if (kind === 'rect') applyLabelAnchor(canvas, root)
  applyPartialLayout(canvas, root)
  if (kind === 'fragment') applyFragmentLayout(canvas, root)
  lockParts(canvas, root)
  canvas.requestRenderAll()
}

export function bakeDiagramContainerScale(root: FabricObject) {
  if (!isDiagramContainer(root)) return
  bakeRootSize(root)
  reflowDiagramContainer(root)
}

function attachContainerBehavior(root: FabricObject) {
  const node = root as DiagramContainerNode
  if (node.__containerBehaviorAttached) return
  node.__containerBehaviorAttached = true
  root.on('modified', () => {
    bakeDiagramContainerScale(root)
  })
}

function finalizeContainer(
  canvas: Canvas,
  root: FabricObject,
  shapeKind: string,
  kind: ContainerKind,
  extra?: Partial<DiagramContainerNode>
) {
  markConnectable(root, shapeKind)
  const node = root as DiagramContainerNode
  node.diagramContainer = true
  node.containerKind = kind
  node.compoundNode = true
  node.isContainer = true
  node.shapeKind = shapeKind
  Object.assign(node, extra)
  if (kind === 'rect' && !root.strokeDashArray?.length) {
    root.set({ strokeDashArray: [8, 6] })
  }
  attachContainerBehavior(root)
  reflowDiagramContainer(root)
  return node
}

// ---------------------------------------------------------------------------
// Labeled rectangle
// ---------------------------------------------------------------------------

function anchorPadding(anchor: LabelAnchor): {
  paddingTop: number
  paddingBottom: number
  paddingLeft: number
  paddingRight: number
  justify: 'start' | 'center' | 'end'
  align: 'start' | 'center' | 'end'
  textAlign: 'left' | 'center' | 'right'
} {
  if (anchor === 'center') {
    return {
      paddingTop: 8,
      paddingBottom: 8,
      paddingLeft: 8,
      paddingRight: 8,
      justify: 'center',
      align: 'center',
      textAlign: 'center',
    }
  }
  const top = anchor.startsWith('top')
  const bottom = anchor.startsWith('bottom')
  const left = anchor.endsWith('left')
  const right = anchor.endsWith('right')
  const midY = anchor.startsWith('middle')
  const midX = anchor.includes('middle') && (top || bottom)
  return {
    paddingTop: top ? 8 : midY ? 0 : 8,
    paddingBottom: bottom ? 8 : midY ? 0 : 8,
    paddingLeft: left ? 10 : 8,
    paddingRight: right ? 10 : 8,
    justify: midY ? 'center' : top ? 'start' : 'end',
    align: midX ? 'center' : left ? 'start' : right ? 'end' : 'center',
    textAlign: left ? 'left' : right ? 'right' : 'center',
  }
}

function buildLabeledRectSpec(
  title: string,
  anchor: LabelAnchor,
  w: number,
  h: number,
  fontSize: number,
  fill: string,
  stroke: string
): CompSpec {
  const pad = anchorPadding(anchor)
  return {
    type: 'frame',
    role: 'containerRoot',
    name: title || 'Container',
    layout: {
      mode: 'free',
      widthMode: 'fixed',
      heightMode: 'fixed',
      // Allow the title to sit above the stroke (Figma-style name).
      clipContent: false,
      showGridLines: false,
    },
    style: {
      width: w,
      height: h,
      fill,
      stroke,
      strokeWidth: 2,
      dash: [8, 6],
      rx: 4,
    },
    children: [
      {
        type: 'textbox',
        role: 'title',
        name: 'Title',
        text: title,
        sizing: 'grow-height',
        lockedPart: true,
        style: {
          fontSize,
          fontWeight: 'bold',
          fill: INK,
          textAlign: pad.textAlign,
          width: Math.max(40, w - 24),
          height: Math.max(18, fontSize + 6),
        },
        axisSize: {
          widthMode: 'fixed',
          heightMode: 'hug',
          minHeight: fontSize + 4,
        },
        meta: { containerRole: 'title', containerPart: true },
      },
    ],
  }
}

function applyLabelAnchor(canvas: Canvas, root: DiagramContainerNode) {
  const title = findByRole(canvas, root, 'title') as Textbox | null
  if (!title) return
  const anchor = root.containerLabelAnchor ?? 'top-left'
  const pad = anchorPadding(anchor)
  const rw = root.getScaledWidth() || root.width || 200
  const rh = root.getScaledHeight() || root.height || 160
  const tw = Math.min(rw - 16, Math.max(40, title.width || 80))
  const th = Math.max(16, title.height || 20)
  const tl = root.getPointByOrigin('left', 'top')

  let x = tl.x + 8
  let y = tl.y + 8
  if (pad.align === 'center') x = tl.x + (rw - tw) / 2
  else if (pad.align === 'end') x = tl.x + rw - tw - 8
  if (pad.justify === 'center') y = tl.y + (rh - th) / 2
  else if (pad.justify === 'end') y = tl.y + rh - th - 8
  // Top-row anchors sit just above the dashed stroke (name plate).
  if (pad.justify === 'start') y = tl.y - th - 2

  title.set({
    left: x,
    top: y,
    width: tw,
    textAlign: pad.textAlign,
    fontSize: root.containerTitleFontSize ?? title.fontSize ?? 13,
    fontWeight: (title as PlaceholderTextbox).isPlaceholder ? 'normal' : 'bold',
    scaleX: 1,
    scaleY: 1,
  })
  if (isDesignTextbox(title)) applyTextSizing(title, { width: tw })
  title.setCoords()
  const nest = title as NestedObject
  nest.nestOffset = { x: x - tl.x, y: y - tl.y }
}

export function createLabeledContainer(
  canvas: Canvas,
  options: CreateOptions & { anchor?: LabelAnchor } = {}
): DiagramContainerNode {
  const title = options.label ?? 'Container'
  const anchor = options.anchor ?? 'top-left'
  const w = options.width ?? 240
  const h = options.height ?? 160
  const fontSize = options.fontSize ?? 13
  const fill = (options.fill as string) ?? BODY_FILL
  const stroke = (options.stroke as string) ?? STROKE
  const { root } = buildDesignComposition(
    canvas,
    buildLabeledRectSpec(title, anchor, w, h, fontSize, fill, stroke),
    {
      left: options.left ?? 80,
      top: options.top ?? 80,
      selectRoot: true,
      stamp: stampPart,
    }
  )
  const titleBox = findByRole(canvas, root, 'title') as Textbox | null
  if (titleBox) {
    withPlaceholder(titleBox as PlaceholderTextbox, 'Container', {
      contentFill: INK,
      placeholderFill: 'rgba(107, 114, 128, 0.45)',
    })
    // Placeholder starts hidden until select/hover (synced in setupDiagramContainerEditing).
    syncContainerTitleVisibility(root, titleBox as PlaceholderTextbox, {
      selected: true,
      hovered: false,
    })
  }
  return finalizeContainer(canvas, root, 'shared.container_rect', 'rect', {
    containerLabelAnchor: anchor,
    containerTitleFontSize: fontSize,
  })
}

/** Placeholder titles stay hidden unless the container is selected or hovered. */
export function syncContainerTitleVisibility(
  root: FabricObject,
  title: PlaceholderTextbox,
  state: { selected: boolean; hovered: boolean },
) {
  const showPlaceholder = state.selected || state.hovered
  if (title.isPlaceholder) {
    title.set({
      opacity: showPlaceholder ? 1 : 0,
      evented: true,
      selectable: true,
    })
  } else {
    title.set({ opacity: 1, evented: true, selectable: true })
  }
  title.dirty = true
  root.canvas?.requestRenderAll()
}

export function setContainerLabelAnchor(root: FabricObject, anchor: LabelAnchor) {
  if (!isDiagramContainer(root) || root.containerKind !== 'rect') return
  root.containerLabelAnchor = anchor
  reflowDiagramContainer(root)
}

export function setContainerTitleFontSize(root: FabricObject, fontSize: number) {
  if (!isDiagramContainer(root)) return
  const canvas = root.canvas as Canvas | undefined
  if (!canvas) return
  root.containerTitleFontSize = Math.max(8, Math.round(fontSize))
  for (const obj of nestAll(canvas, root)) {
    const role = (obj as Tagged).containerRole
    if (
      obj instanceof Textbox &&
      (role === 'title' || role === 'operator' || role === 'laneTitle')
    ) {
      obj.set({ fontSize: root.containerTitleFontSize, scaleX: 1, scaleY: 1 })
      if (isDesignTextbox(obj)) applyTextSizing(obj, { width: obj.width ?? 80 })
    }
  }
  reflowDiagramContainer(root)
}

export function setContainerBoxSize(root: FabricObject, width: number, height: number) {
  if (!isDiagramContainer(root)) return
  root.set({
    width: Math.max(80, width),
    height: Math.max(60, height),
    scaleX: 1,
    scaleY: 1,
  })
  root.setCoords()
  reflowDiagramContainer(root)
}

export function setContainerColors(
  root: FabricObject,
  patch: { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }
) {
  if (!isDiagramContainer(root)) return
  root.set(patch)
  root.setCoords()
  root.canvas?.requestRenderAll()
}

// ---------------------------------------------------------------------------
// Fragment
// ---------------------------------------------------------------------------

const TAB_CUT = 14
const TAB_H = 28

function tabPoints(width: number, height: number, cut: number) {
  const c = Math.min(cut, height - 4, width - 8)
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: Math.max(4, height - c) },
    { x: Math.max(8, width - c), y: height },
    { x: 0, y: height },
  ]
}

function buildFragmentSpec(
  op: string,
  variant: FragmentVariant,
  w: number,
  h: number,
  fontSize: number,
  fill: string,
  stroke: string
): CompSpec {
  const tabW = Math.max(64, Math.min(140, op.length * (fontSize * 0.7) + 36))
  const children: CompSpec[] = [
    {
      type: 'polygon',
      role: 'tab',
      name: 'Operator tab',
      lockedPart: true,
      points: tabPoints(tabW, TAB_H, TAB_CUT),
      style: { fill, stroke, strokeWidth: 2 },
      meta: { containerRole: 'tab', containerPart: true },
    },
    {
      type: 'textbox',
      role: 'operator',
      name: 'Operator',
      text: op,
      sizing: 'grow-height',
      lockedPart: true,
      style: {
        fontSize,
        fontWeight: 'bold',
        fill: INK,
        textAlign: 'center',
        width: Math.max(36, tabW - TAB_CUT - 12),
        height: fontSize + 6,
      },
      axisSize: { widthMode: 'fixed', heightMode: 'hug', minHeight: fontSize + 4 },
      meta: { containerRole: 'operator', containerPart: true },
    },
    {
      type: 'textbox',
      role: 'condition',
      name: 'Condition',
      text: '',
      sizing: 'grow-height',
      lockedPart: true,
      style: {
        fontSize: Math.max(11, fontSize - 1),
        fill: INK,
        textAlign: 'left',
        width: Math.max(80, w - 20),
        height: 18,
      },
      axisSize: { widthMode: 'fixed', heightMode: 'hug', minHeight: 16 },
      meta: { containerRole: 'condition', containerPart: true },
    },
  ]
  if (variant === 'split') {
    children.push({
      type: 'line',
      role: 'divider',
      name: 'Operand divider',
      lockedPart: true,
      x2: Math.max(40, w - 16),
      y2: 0,
      style: { stroke, strokeWidth: 1.5, dash: [7, 5] },
      meta: { containerRole: 'divider', containerPart: true },
    })
  }
  return {
    type: 'frame',
    role: 'containerRoot',
    name: `Fragment ${op}`,
    layout: {
      mode: 'free',
      widthMode: 'fixed',
      heightMode: 'fixed',
      clipContent: false,
      showGridLines: false,
    },
    style: {
      width: w,
      height: h,
      fill,
      stroke,
      strokeWidth: 2,
      rx: 0,
    },
    children,
  }
}

function placePart(obj: FabricObject, root: FabricObject, x: number, y: number) {
  const tl = root.getPointByOrigin('left', 'top')
  obj.set({ left: tl.x + x, top: tl.y + y, scaleX: 1, scaleY: 1 })
  obj.setCoords()
  ;(obj as NestedObject).nestOffset = { x, y }
}

function applyFragmentLayout(canvas: Canvas, root: DiagramContainerNode) {
  const tab = findByRole(canvas, root, 'tab') as Polygon | null
  const opBox = findByRole(canvas, root, 'operator') as Textbox | null
  const divider = findByRole(canvas, root, 'divider') as Line | null
  const condition = findByRole(canvas, root, 'condition') as Textbox | null
  const rw = root.width || 280
  const rh = root.height || 160
  const fontSize = root.containerTitleFontSize ?? 13
  const fill = typeof root.fill === 'string' ? root.fill : THEME.blue.fill
  const stroke = typeof root.stroke === 'string' ? root.stroke : THEME.blue.stroke

  let tabW = 72
  if (opBox) {
    opBox.set({ fontSize, fontWeight: 'bold', textAlign: 'center', scaleX: 1, scaleY: 1 })
    opBox.initDimensions()
    const textW = typeof opBox.calcTextWidth === 'function' ? opBox.calcTextWidth() : 40
    tabW = Math.max(56, Math.min(rw * 0.6, textW + 36))
    const innerW = Math.max(28, tabW - TAB_CUT - 16)
    opBox.set({ width: innerW })
    if (isDesignTextbox(opBox)) applyTextSizing(opBox, { width: innerW })
    const textH = opBox.height || fontSize + 4
    placePart(opBox, root, 6, Math.max(2, (TAB_H - textH) / 2))
  }

  if (tab) {
    tab.set({
      points: tabPoints(tabW, TAB_H, TAB_CUT),
      fill,
      stroke,
      strokeWidth: 2,
      strokeUniform: true,
    })
    tab.setDimensions()
    placePart(tab, root, 0, 0)
    tab.set({ dirty: true })
  }

  if (condition) {
    const condW = Math.max(40, rw - 16)
    condition.set({
      width: condW,
      fontSize: Math.max(11, fontSize - 1),
      textAlign: 'left',
      scaleX: 1,
      scaleY: 1,
    })
    if (isDesignTextbox(condition)) applyTextSizing(condition, { width: condW })
    placePart(condition, root, 8, TAB_H + 6)
  }

  const split = root.fragmentVariant === 'split'
  if (divider) {
    const span = Math.max(24, rw - 16)
    divider.set({
      visible: split,
      x1: 0,
      y1: 0,
      x2: span,
      y2: 0,
      stroke,
      strokeWidth: 1.5,
      strokeDashArray: [7, 5],
      strokeUniform: true,
    })
    placePart(divider, root, 8, rh / 2)
  }
}

export function createFragmentContainer(
  canvas: Canvas,
  options: CreateOptions & { operator?: string; variant?: FragmentVariant } = {}
): DiagramContainerNode {
  const op = options.operator ?? 'opt'
  const variant = options.variant ?? 'plain'
  const w = options.width ?? 280
  const h = options.height ?? 150
  const fontSize = options.fontSize ?? 13
  const fill = (options.fill as string) ?? THEME.blue.fill
  const stroke = (options.stroke as string) ?? THEME.blue.stroke
  const { root } = buildDesignComposition(
    canvas,
    buildFragmentSpec(op, variant, w, h, fontSize, fill, stroke),
    {
      left: options.left ?? 80,
      top: options.top ?? 80,
      selectRoot: true,
      stamp: stampPart,
    }
  )
  const condition = findByRole(canvas, root, 'condition') as Textbox | null
  if (condition) {
    withPlaceholder(condition as PlaceholderTextbox, '[condition]', {
      contentFill: INK,
      placeholderFill: 'rgba(27, 43, 72, 0.45)',
    })
  }
  return finalizeContainer(canvas, root, 'shared.fragment', 'fragment', {
    fragmentOperator: op,
    fragmentVariant: variant,
    containerTitleFontSize: fontSize,
  })
}

export function setFragmentOperator(root: FabricObject, operator: string) {
  if (!isDiagramContainer(root) || root.containerKind !== 'fragment') return
  const canvas = root.canvas as Canvas | undefined
  if (!canvas) return
  root.fragmentOperator = operator
  const opBox = findByRole(canvas, root, 'operator') as Textbox | null
  if (opBox) {
    const host = opBox as PlaceholderTextbox
    host.isPlaceholder = false
    opBox.set({ text: operator })
  }
  reflowDiagramContainer(root)
}

export function setFragmentVariant(root: FabricObject, variant: FragmentVariant) {
  if (!isDiagramContainer(root) || root.containerKind !== 'fragment') return
  const canvas = root.canvas as Canvas | undefined
  if (!canvas) return
  root.fragmentVariant = variant
  let divider = findByRole(canvas, root, 'divider')
  if (variant === 'split' && !divider) {
    const stroke = typeof root.stroke === 'string' ? root.stroke : THEME.blue.stroke
    appendCompositionChild(canvas, root, {
      type: 'line',
      role: 'divider',
      name: 'Operand divider',
      lockedPart: true,
      x2: Math.max(40, (root.width || 280) - 16),
      y2: 0,
      style: { stroke, strokeWidth: 1.5, dash: [7, 5] },
      meta: { containerRole: 'divider', containerPart: true },
    })
    divider = findByRole(canvas, root, 'divider')
  }
  if (divider) divider.visible = variant === 'split'
  reflowDiagramContainer(root)
}

// ---------------------------------------------------------------------------
// Swimlanes
// ---------------------------------------------------------------------------

function laneTitleSpec(text: string, index: number, fontSize: number): CompSpec {
  return {
    type: 'textbox',
    role: 'laneTitle',
    name: `Lane ${index + 1} title`,
    text,
    sizing: 'grow-height',
    lockedPart: true,
    style: {
      fontSize,
      fontWeight: 'bold',
      fill: INK,
      textAlign: 'center',
      width: 80,
      height: fontSize + 8,
    },
    axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: fontSize + 4 },
    meta: { containerRole: 'laneTitle', containerPart: true, laneIndex: index },
  }
}

function laneFrameSpec(
  index: number,
  orientation: 'v' | 'h',
  fontSize: number,
  label?: string
): CompSpec {
  const title = label ?? `Lane ${index + 1}`
  return {
    type: 'frame',
    role: `lane-${index}`,
    name: title,
    lockedPart: true,
    layout: {
      mode: orientation === 'v' ? 'column' : 'row',
      gapY: 4,
      gapX: 4,
      paddingTop: 6,
      paddingBottom: 6,
      paddingLeft: 6,
      paddingRight: 6,
      widthMode: 'fill',
      heightMode: 'fill',
      align: 'stretch',
      justify: 'start',
      clipContent: true,
      showGridLines: false,
    },
    style: {
      fill: BODY_FILL,
      stroke: STROKE,
      strokeWidth: 1,
      width: 120,
      height: 100,
    },
    axisSize: { widthMode: 'fill', heightMode: 'fill', minWidth: 60, minHeight: 48 },
    meta: { containerRole: 'lane', containerPart: true, laneIndex: index },
    children: [laneTitleSpec(title, index, fontSize)],
  }
}

function buildSwimlaneVHSpec(
  orientation: 'v' | 'h',
  laneCount: number,
  w: number,
  h: number,
  fontSize: number,
  fill: string,
  stroke: string
): CompSpec {
  const lanes = Array.from({ length: laneCount }, (_, i) =>
    laneFrameSpec(i, orientation, fontSize)
  )
  return {
    type: 'frame',
    role: 'containerRoot',
    name: orientation === 'v' ? 'Vertical Swimlane' : 'Horizontal Swimlane',
    layout: {
      mode: orientation === 'v' ? 'row' : 'column',
      gapX: 0,
      gapY: 0,
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      paddingRight: 0,
      widthMode: 'fixed',
      heightMode: 'fixed',
      align: 'stretch',
      justify: 'start',
      clipContent: true,
      showGridLines: false,
    },
    style: {
      width: w,
      height: h,
      fill,
      stroke,
      strokeWidth: 2,
      rx: 2,
    },
    children: lanes,
  }
}

function buildSwimlaneGridSpec(
  rows: number,
  cols: number,
  w: number,
  h: number,
  fontSize: number,
  fill: string,
  stroke: string
): CompSpec {
  const cells: CompSpec[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const index = r * cols + c
      cells.push({
        ...laneFrameSpec(index, 'v', fontSize, `Lane ${r + 1},${c + 1}`),
        role: `lane-${r}-${c}`,
        gridCell: { col: c, row: r },
        meta: {
          containerRole: 'lane',
          containerPart: true,
          laneIndex: index,
          gridCol: c,
          gridRow: r,
        },
      })
    }
  }
  return {
    type: 'frame',
    role: 'containerRoot',
    name: 'Grid Swimlane',
    layout: {
      mode: 'grid',
      columns: cols,
      rows,
      gapX: 0,
      gapY: 0,
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      paddingRight: 0,
      widthMode: 'fixed',
      heightMode: 'fixed',
      align: 'stretch',
      clipContent: true,
      showGridLines: true,
    },
    style: {
      width: w,
      height: h,
      fill,
      stroke,
      strokeWidth: 2,
      rx: 2,
    },
    children: cells,
  }
}

function createSwimlaneVH(
  canvas: Canvas,
  orientation: 'v' | 'h',
  shapeKind: string,
  kind: ContainerKind,
  options: CreateOptions = {}
): DiagramContainerNode {
  const laneCount = 2
  const w = options.width ?? (orientation === 'v' ? 420 : 360)
  const h = options.height ?? (orientation === 'v' ? 260 : 320)
  const fontSize = options.fontSize ?? 12
  const fill = (options.fill as string) ?? HEADER_FILL
  const stroke = (options.stroke as string) ?? STROKE
  const { root } = buildDesignComposition(
    canvas,
    buildSwimlaneVHSpec(orientation, laneCount, w, h, fontSize, fill, stroke),
    {
      left: options.left ?? 80,
      top: options.top ?? 80,
      selectRoot: true,
      stamp: stampPart,
    }
  )
  return finalizeContainer(canvas, root, shapeKind, kind, {
    swimlaneLaneCount: laneCount,
    containerTitleFontSize: fontSize,
  })
}

export function createVerticalSwimlane(canvas: Canvas, options: CreateOptions = {}) {
  return createSwimlaneVH(canvas, 'v', 'shared.swimlane_v', 'swimlane_v', options)
}

export function createHorizontalSwimlane(canvas: Canvas, options: CreateOptions = {}) {
  return createSwimlaneVH(canvas, 'h', 'shared.swimlane_h', 'swimlane_h', options)
}

export function createGridSwimlane(
  canvas: Canvas,
  options: CreateOptions & { rows?: number; cols?: number } = {}
) {
  const rows = Math.max(1, options.rows ?? 2)
  const cols = Math.max(1, options.cols ?? 2)
  const w = options.width ?? 420
  const h = options.height ?? 320
  const fontSize = options.fontSize ?? 12
  const fill = (options.fill as string) ?? HEADER_FILL
  const stroke = (options.stroke as string) ?? STROKE
  const { root } = buildDesignComposition(
    canvas,
    buildSwimlaneGridSpec(rows, cols, w, h, fontSize, fill, stroke),
    {
      left: options.left ?? 80,
      top: options.top ?? 80,
      selectRoot: true,
      stamp: stampPart,
    }
  )
  return finalizeContainer(canvas, root, 'shared.swimlane_grid', 'swimlane_grid', {
    swimlaneRows: rows,
    swimlaneCols: cols,
    swimlaneLaneCount: rows * cols,
    containerTitleFontSize: fontSize,
  })
}

function rebuildSwimlaneFromState(root: DiagramContainerNode) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas) return
  const kind = root.containerKind
  const left = root.left ?? 80
  const top = root.top ?? 80
  const w = root.width || 400
  const h = root.height || 280
  const fontSize = root.containerTitleFontSize ?? 12
  const fill = typeof root.fill === 'string' ? root.fill : HEADER_FILL
  const stroke = typeof root.stroke === 'string' ? root.stroke : STROKE

  // Collect old lane titles before destroy
  const oldTitles = findAllByRole(canvas, root, 'laneTitle').map((t) =>
    t instanceof Textbox ? t.text || '' : ''
  )

  // Remove old children
  const id = ensureObjectId(root)
  for (const child of [...getNestChildren(canvas, id)]) {
    canvas.remove(child)
  }

  let spec: CompSpec
  if (kind === 'swimlane_grid') {
    const rows = root.swimlaneRows ?? 2
    const cols = root.swimlaneCols ?? 2
    spec = buildSwimlaneGridSpec(rows, cols, w, h, fontSize, fill, stroke)
  } else {
    const orientation = kind === 'swimlane_v' ? 'v' : 'h'
    const count = root.swimlaneLaneCount ?? 2
    spec = buildSwimlaneVHSpec(orientation, count, w, h, fontSize, fill, stroke)
  }

  // Re-apply children onto existing root via append
  if (spec.type === 'frame' && spec.children) {
    if (spec.layout) setFrameLayout(root, spec.layout)
    root.set({ width: w, height: h, left, top, fill, stroke, scaleX: 1, scaleY: 1 })
    for (const childSpec of spec.children) {
      appendCompositionChild(canvas, root, childSpec, { stamp: stampPart })
    }
  }

  const titles = findAllByRole(canvas, root, 'laneTitle')
  titles.forEach((t, i) => {
    if (t instanceof Textbox && oldTitles[i]) t.set({ text: oldTitles[i] })
  })

  reflowDiagramContainer(root)
}

export function addSwimlaneLane(root: FabricObject) {
  if (!isDiagramContainer(root)) return
  if (root.containerKind !== 'swimlane_v' && root.containerKind !== 'swimlane_h') return
  const count = root.swimlaneLaneCount ?? 2
  if (count >= MAX_LANES) return
  root.swimlaneLaneCount = count + 1
  rebuildSwimlaneFromState(root)
}

export function removeSwimlaneLane(root: FabricObject) {
  if (!isDiagramContainer(root)) return
  if (root.containerKind !== 'swimlane_v' && root.containerKind !== 'swimlane_h') return
  const count = root.swimlaneLaneCount ?? 2
  if (count <= MIN_LANES) return
  root.swimlaneLaneCount = count - 1
  rebuildSwimlaneFromState(root)
}

export function addSwimlaneRow(root: FabricObject) {
  if (!isDiagramContainer(root) || root.containerKind !== 'swimlane_grid') return
  const rows = root.swimlaneRows ?? 2
  if (rows >= MAX_LANES) return
  root.swimlaneRows = rows + 1
  root.swimlaneLaneCount = root.swimlaneRows * (root.swimlaneCols ?? 2)
  rebuildSwimlaneFromState(root)
}

export function removeSwimlaneRow(root: FabricObject) {
  if (!isDiagramContainer(root) || root.containerKind !== 'swimlane_grid') return
  const rows = root.swimlaneRows ?? 2
  if (rows <= MIN_LANES) return
  root.swimlaneRows = rows - 1
  root.swimlaneLaneCount = root.swimlaneRows * (root.swimlaneCols ?? 2)
  rebuildSwimlaneFromState(root)
}

export function addSwimlaneColumn(root: FabricObject) {
  if (!isDiagramContainer(root) || root.containerKind !== 'swimlane_grid') return
  const cols = root.swimlaneCols ?? 2
  if (cols >= MAX_LANES) return
  root.swimlaneCols = cols + 1
  root.swimlaneLaneCount = (root.swimlaneRows ?? 2) * root.swimlaneCols
  rebuildSwimlaneFromState(root)
}

export function removeSwimlaneColumn(root: FabricObject) {
  if (!isDiagramContainer(root) || root.containerKind !== 'swimlane_grid') return
  const cols = root.swimlaneCols ?? 2
  if (cols <= MIN_LANES) return
  root.swimlaneCols = cols - 1
  root.swimlaneLaneCount = (root.swimlaneRows ?? 2) * root.swimlaneCols
  rebuildSwimlaneFromState(root)
}

/** Registry entry helpers. */
export function addVerticalSwimlaneShape(canvas: Canvas, options: CreateOptions = {}) {
  return createVerticalSwimlane(canvas, options)
}
export function addHorizontalSwimlaneShape(canvas: Canvas, options: CreateOptions = {}) {
  return createHorizontalSwimlane(canvas, options)
}
export function addGridSwimlaneShape(canvas: Canvas, options: CreateOptions = {}) {
  return createGridSwimlane(canvas, options)
}
export function addLabeledContainerShape(canvas: Canvas, options: CreateOptions = {}) {
  return createLabeledContainer(canvas, options)
}
export function addFragmentShape(
  canvas: Canvas,
  options: CreateOptions = {},
  operator?: string,
  variant: FragmentVariant = 'plain'
) {
  return createFragmentContainer(canvas, {
    ...options,
    operator: operator ?? (variant === 'split' ? 'par' : 'opt'),
    variant,
  })
}

function resolveContainerRoot(
  canvas: Canvas,
  target: FabricObject | null | undefined,
): DiagramContainerNode | null {
  if (!target) return null
  if (isDiagramContainer(target)) return target
  const parentId = (target as NestedObject).parentId
  if (!parentId) return null
  const parent = canvas.getObjects().find((o) => (o as NestedObject).objectId === parentId)
  return isDiagramContainer(parent) ? parent : null
}

function containerTitleBox(canvas: Canvas, root: DiagramContainerNode) {
  return findByRole(canvas, root, 'title') as PlaceholderTextbox | null
}

function isActiveOnContainer(canvas: Canvas, root: DiagramContainerNode) {
  const active = canvas.getActiveObject()
  if (!active) return false
  if (active === root) return true
  if ((active as NestedObject).parentId === (root as NestedObject).objectId) return true
  return false
}

export function setupDiagramContainerEditing(canvas: Canvas) {
  let hoveredRoot: DiagramContainerNode | null = null
  let hoverClearTimer: number | null = null

  const syncAll = () => {
    for (const obj of canvas.getObjects()) {
      if (!isDiagramContainer(obj) || obj.containerKind !== 'rect') continue
      if (!obj.strokeDashArray?.length) {
        obj.set({ strokeDashArray: [8, 6] })
      }
      const title = containerTitleBox(canvas, obj)
      if (!title) continue
      // Ensure placeholder titles have the low-opacity gray fill.
      if (title.isPlaceholder && title.placeholderFill) {
        title.set({ fill: title.placeholderFill })
      }
      syncContainerTitleVisibility(obj, title, {
        selected: isActiveOnContainer(canvas, obj),
        hovered: hoveredRoot === obj,
      })
    }
  }

  const onDblClick = (opt: TPointerEventInfo) => {
    const target = opt.target as FabricObject | undefined
    if (!target) return
    const root = resolveContainerRoot(canvas, target)
    if (!root) return
    const role = (target as Tagged).containerRole
    if (
      target instanceof Textbox &&
      (role === 'title' || role === 'operator' || role === 'laneTitle' || role === 'condition')
    ) {
      // Reveal placeholder while editing.
      if (role === 'title') {
        syncContainerTitleVisibility(root, target as PlaceholderTextbox, {
          selected: true,
          hovered: true,
        })
      }
      canvas.setActiveObject(target)
      target.enterEditing()
      target.selectAll()
      canvas.requestRenderAll()
      const handleExit = () => {
        target.off('editing:exited', handleExit)
        if (role === 'operator' && target.text) {
          root.fragmentOperator = target.text
        }
        reflowDiagramContainer(root)
        canvas.setActiveObject(root)
        syncAll()
        canvas.requestRenderAll()
      }
      target.on('editing:exited', handleExit)
    }
  }

  const onSelection = () => syncAll()
  const onOver = (opt: TPointerEventInfo) => {
    if (hoverClearTimer != null) {
      window.clearTimeout(hoverClearTimer)
      hoverClearTimer = null
    }
    const next = resolveContainerRoot(canvas, opt.target as FabricObject | undefined)
    if (hoveredRoot === next) return
    hoveredRoot = next
    syncAll()
  }
  const onOut = (opt: TPointerEventInfo) => {
    const leaving = resolveContainerRoot(canvas, opt.target as FabricObject | undefined)
    if (!leaving || hoveredRoot !== leaving) return
    // Defer clear so moving onto a child title still counts as hover.
    hoverClearTimer = window.setTimeout(() => {
      hoverClearTimer = null
      hoveredRoot = null
      syncAll()
    }, 0)
  }

  canvas.on('mouse:dblclick', onDblClick)
  canvas.on('selection:created', onSelection)
  canvas.on('selection:updated', onSelection)
  canvas.on('selection:cleared', onSelection)
  canvas.on('mouse:over', onOver)
  canvas.on('mouse:out', onOut)
  syncAll()

  return () => {
    if (hoverClearTimer != null) window.clearTimeout(hoverClearTimer)
    canvas.off('mouse:dblclick', onDblClick)
    canvas.off('selection:created', onSelection)
    canvas.off('selection:updated', onSelection)
    canvas.off('selection:cleared', onSelection)
    canvas.off('mouse:over', onOver)
    canvas.off('mouse:out', onOut)
  }
}

import {
  Canvas,
  Circle,
  FabricObject,
  FixedLayout,
  Group,
  LayoutManager,
  Line,
  Point,
  Rect,
  Textbox,
} from 'fabric'
import { addObjectToCanvas, centerObjectInViewport } from '../object-utils'
import {
  createC4Node,
  createFlowchartNode,
  createFlowchartShapeNode,
  type FlowchartNode,
} from '../flowchart-node'
import { THEME } from './theme'
import type { C4ThemeSlot, ThemeFamily } from './geometries/shared'
import type { CreateOptions } from './types'
import {
  createUmlClassNode,
  createUmlSimpleClassNode,
  reflowUmlClassNode,
  type CreateUmlClassOptions,
} from './families/uml/structural/class/uml-class-node'

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Mark an object as a connectable flowchart / diagram node (Group or design frame). */
export function markConnectable(
  object: FabricObject,
  shapeKind: string
): FabricObject & {
  flowchartNode: true
  shapeKind?: string
  compoundNode?: boolean
} {
  const node = object as FabricObject & {
    flowchartNode: true
    shapeKind?: string
    compoundNode?: boolean
  }
  node.flowchartNode = true
  node.shapeKind = shapeKind
  return node
}

// ---------------------------------------------------------------------------
// Standard nodes — one shape ± one textbox
// ---------------------------------------------------------------------------

/** Standard path: one shape + one textbox. */
export function addLabeledShape(
  canvas: Canvas,
  shape: FabricObject,
  options: CreateOptions = {},
  defaultLabel = '',
  shapeKind = 'node',
  fontSize: number = THEME.fontSize,
) {
  const node = createFlowchartNode(shape, {
    label: options.label ?? defaultLabel,
    left: typeof options.left === 'number' ? options.left : 80,
    top: typeof options.top === 'number' ? options.top : 80,
    fontSize: options.fontSize ?? fontSize,
    shapeKind,
    labelPadding: options.labelPadding,
    labelPlacement: options.labelPlacement,
    showPlaceholder: options.showPlaceholder,
    allowText: options.allowText,
  })
  // applyStyleOverrides(node, options)
  return addObjectToCanvas(canvas, node, {
    centerInViewport: typeof options.left !== 'number',
  })
}

/** Standard path: one shape, no textbox. */
export function addShape(
  canvas: Canvas,
  shape: FabricObject,
  options: CreateOptions = {},
  shapeKind = 'node',
): FabricObject {
  const node = createFlowchartShapeNode(shape, {
    left: typeof options.left === 'number' ? options.left : 80,
    top: typeof options.top === 'number' ? options.top : 80,
    shapeKind,
    allowText: options.allowText,
  })
  return addObjectToCanvas(canvas, node, {
    centerInViewport: typeof options.left !== 'number',
  })
}

// ---------------------------------------------------------------------------
// Specialized nodes — model-type / diagram-specific layouts
// ---------------------------------------------------------------------------

/** C4 model-type node (title + stereotype + description). */
export function addC4Shape(
  canvas: Canvas,
  shape: FabricObject,
  options: CreateOptions = {},
  copy: {
    title: string
    subtitle: string
    description?: string
    shapeKind: string
    themeFamily?: ThemeFamily
    themeSlot?: C4ThemeSlot
    fontSize?: number
  },
) {
  const node = createC4Node(shape, {
    title: options.label ?? copy.title,
    subtitle: copy.subtitle,
    left: typeof options.left === 'number' ? options.left : 80,
    top: typeof options.top === 'number' ? options.top : 80,
    description: copy.description,
    fontSize: options.fontSize ?? copy.fontSize ?? 16,
    shapeKind: copy.shapeKind,
    themeFamily: copy.themeFamily,
    themeSlot: copy.themeSlot,
  })
  return addObjectToCanvas(canvas, node, {
    centerInViewport: typeof options.left !== 'number',
  })
}

/** UML class compartment node (design-frame composition; already on canvas). */
export function addUmlClassShape(
  canvas: Canvas,
  options: CreateOptions = {},
  spec: Omit<CreateUmlClassOptions, 'left' | 'top' | 'width' | 'height' | 'name'> & {
    name?: string
  },
) {
  const left = typeof options.left === 'number' ? options.left : undefined
  const top = typeof options.top === 'number' ? options.top : undefined
  const node = createUmlClassNode(canvas, {
    ...spec,
    name: options.label ?? spec.name ?? 'ClassName',
    left: left ?? 80,
    top: top ?? 80,
    width: options.width,
    height: options.height,
    attributes: (options.props?.attrs as string[] | undefined) ?? spec.attributes,
    operations: (options.props?.ops as string[] | undefined) ?? spec.operations,
  })
  // Composition already added the tree; center root when position was implicit.
  if (typeof left !== 'number') {
    centerObjectInViewport(canvas, node)
    reflowUmlClassNode(node)
    canvas.requestRenderAll()
  }
  return node
}

// ---------------------------------------------------------------------------
// Multi-part primitive — specialized / structure builders (not a standard path)
// Prefer addLabeledShape / addShape when the node is one shape ± one label.
// ---------------------------------------------------------------------------

export function addCompoundNode(
  canvas: Canvas,
  objects: FabricObject[],
  options: CreateOptions = {},
  shapeKind = 'compound',
): FabricObject {
  const left = typeof options.left === 'number' ? options.left : 80
  const top = typeof options.top === 'number' ? options.top : 80
  const group = new Group(objects, {
    left,
    top,
    subTargetCheck: true,
    interactive: false,
    layoutManager: new LayoutManager(new FixedLayout()),
  })
  const node = markConnectable(group, shapeKind)
  node.compoundNode = true
  const containerKinds = new Set([
    'shared.frame',
    'shared.swimlane',
    'shared.swimlane_v',
    'shared.swimlane_h',
    'shared.swimlane_grid',
    'shared.container_rect',
    'shared.fragment',
    'flow.swimlane',
    'flow.subgraph',
    'swimlane',
    'subgraph',
    'frame',
  ])
  if (containerKinds.has(shapeKind)) {
    ;(node as FabricObject & { isContainer?: boolean }).isContainer = true
  }
  // Children stay put while text is edited. Fit-content layout would shift them
  // on every keystroke, and the single-shape bake would recenter the label.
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
  return addObjectToCanvas(canvas, group, {
    centerInViewport: typeof options.left !== 'number',
  })
}

// ---------------------------------------------------------------------------
// Shared helpers (continued)
// ---------------------------------------------------------------------------

/** Create a textbox for node labels and compound children. */
export function makeText(
  text: string,
  left: number,
  top: number,
  width: number,
  height: number,
  opts: {
    fill?: string
    fontSize?: number
    fontWeight?: string | number
    textAlign?: 'left' | 'center' | 'right'
    fontStyle?: string
    underline?: boolean
    draggable?: boolean
    selectable?: boolean
  } = {},
) {
  const draggable = opts.draggable ?? true
  return new Textbox(text, {
    left,
    top,
    width,
    height,
    fontSize: opts.fontSize ?? THEME.fontSize,
    fontFamily: THEME.fontFamily,
    fontWeight: opts.fontWeight ?? 'normal',
    textAlign: opts.textAlign ?? 'left',
    fill: opts.fill ?? THEME.ink,
    underline: opts.underline ?? false,
    fontStyle: (opts.fontStyle ?? 'normal') as 'normal' | 'italic' | 'oblique',
    originX: 'left',
    originY: 'top',
    splitByGrapheme: false,
    editable: true,
    selectable: opts.selectable ?? true,
    evented: true,
    lockMovementX: !draggable,
    lockMovementY: !draggable,
    hasControls: false,
    hasBorders: false,
    objectCaching: false,
    themeRole: 'label',
    themeSynced: true,
  } as ConstructorParameters<typeof Textbox>[1])
}

function applyStyleOverrides(node: FabricObject, options: CreateOptions) {
  const style: Record<string, unknown> = {}
  if (options.fill) style.fill = options.fill
  if (options.stroke) style.stroke = options.stroke
  if (typeof options.strokeWidth === 'number') style.strokeWidth = options.strokeWidth
  if (Object.keys(style).length) {
    // Prefer styling the shape child when present.
    const group = node as Group
    const kids = typeof group.getObjects === 'function' ? group.getObjects() : []
    const shape = kids.find((o) => !(o instanceof Textbox))
    if (shape) shape.set(style)
    else node.set(style)
  }
}

// ---------------------------------------------------------------------------
// Specialized: actor (stick-figure + label)
// ---------------------------------------------------------------------------

/** Stick-figure actor parts (shared.actor). */
export function buildActorFigure(width = 48, height = 72, stroke = THEME.ink, strokeWidth = 1.75) {
  const headR = Math.min(11, width * 0.22)
  const cx = width / 2
  return [
    new Circle({
      left: cx - headR,
      top: 2,
      radius: headR,
      fill: 'transparent',
      stroke,
      strokeWidth,
      originX: 'left',
      originY: 'top',
    }),
    new Line([cx, 2 + headR * 2, cx, height * 0.55], { stroke, strokeWidth }),
    new Line([cx - width * 0.35, height * 0.38, cx + width * 0.35, height * 0.38], {
      stroke,
      strokeWidth,
    }),
    new Line([cx, height * 0.55, cx - width * 0.32, height * 0.85], { stroke, strokeWidth }),
    new Line([cx, height * 0.55, cx + width * 0.32, height * 0.85], { stroke, strokeWidth }),
  ] as FabricObject[]
}

type ActorPartRole = 'head' | 'spine' | 'arms' | 'legL' | 'legR' | 'label'
type ActorTagged = FabricObject & { actorPart?: ActorPartRole }
type ActorNode = Group & {
  actorNode?: boolean
  actorBodyWidth?: number
  actorBodyHeight?: number
  actorLaidOut?: boolean
  __actorBehaviorAttached?: boolean
}

const placeActorFigure = (group: Group, originX: number, originY: number, width: number, height: number) => {
  const headR = Math.min(11, width * 0.22)
  const cx = originX + width / 2
  const byRole = new Map(group.getObjects().map((object) => [(object as ActorTagged).actorPart, object] as const))
  byRole.get('head')?.set({
    left: cx - headR,
    top: originY + 2,
    originX: 'left',
    originY: 'top',
    radius: headR,
  })
  const setLine = (role: ActorPartRole, x1: number, y1: number, x2: number, y2: number) => {
    const line = byRole.get(role)
    if (line instanceof Line) line.set({ x1, y1, x2, y2 })
  }
  setLine('spine', cx, originY + 2 + headR * 2, cx, originY + height * 0.55)
  setLine('arms', cx - width * 0.35, originY + height * 0.38, cx + width * 0.35, originY + height * 0.38)
  setLine('legL', cx, originY + height * 0.55, cx - width * 0.32, originY + height * 0.85)
  setLine('legR', cx, originY + height * 0.55, cx + width * 0.32, originY + height * 0.85)
}

/** Keep the actor label centered under the figure and grow the node downward as it wraps. */
export function reflowActorNode(group: Group) {
  const node = group as Group & ActorNode
  if (!node.actorNode) return
  const w = node.actorBodyWidth ?? 56
  const bodyH = node.actorBodyHeight ?? 72
  const label = group.getObjects().find((object) => (object as ActorTagged).actorPart === 'label')
  if (!(label instanceof Textbox)) return

  label.set({
    width: w,
    originX: 'center',
    originY: 'top',
    textAlign: 'center',
    splitByGrapheme: true,
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    hasBorders: false,
    objectCaching: false,
    editable: true,
    selectable: false,
    evented: true,
  })
  label.initDimensions()
  if ((label.width ?? 0) > w + 0.5) {
    label.set({ width: w })
    label.initDimensions()
  }

  const gap = 4
  const labelH = Math.max(16, label.height ?? 16)
  // Legs end at 85% of the figure box; keep the label just under the feet.
  const feet = bodyH * 0.85
  const totalH = feet + gap + labelH
  const anchorTop = Boolean(node.actorLaidOut)
  if (anchorTop) group.setCoords()
  const previous = anchorTop ? group.getBoundingRect() : null
  placeActorFigure(group, -w / 2, -totalH / 2, w, bodyH)
  label.set({
    left: 0,
    top: -totalH / 2 + feet + gap,
    originX: 'center',
    originY: 'top',
  })

  const sx = group.scaleX || 1
  const sy = group.scaleY || 1
  const oldLeft = group.left ?? 0
  const oldTop = group.top ?? 0
  group.set({ width: w, height: totalH, dirty: true })
  if (previous) {
    group.setPositionByOrigin(
      new Point(previous.left + (w * sx) / 2, previous.top + (totalH * sy) / 2),
      'center',
      'center',
    )
  }
  if (!Number.isFinite(group.left) || !Number.isFinite(group.top)) group.set({ left: oldLeft, top: oldTop })
  node.actorLaidOut = true
  group.setCoords()
  group.dirty = true
  group.canvas?.requestRenderAll()
}

export function attachActorBehavior(group: Group) {
  const node = group as Group & ActorNode
  if (!node.actorNode || node.__actorBehaviorAttached) return
  node.__actorBehaviorAttached = true
  const label = group.getObjects().find((object) => (object as ActorTagged).actorPart === 'label')
  if (!(label instanceof Textbox)) return
  label.on('changed', () => reflowActorNode(group))
  label.on('editing:exited', () => {
    reflowActorNode(group)
    group.canvas?.fire('object:modified', { target: group })
  })
}

/** Specialized diagram node: stick-figure actor with reflowing label. */
export function addActorNode(
  canvas: Canvas,
  label: string,
  options: CreateOptions = {},
  shapeKind = 'shared.actor',
) {
  const w = options.width ?? 56
  const bodyH = options.height ?? 72
  const stroke = String(options.stroke ?? THEME.ink)
  const roles: ActorPartRole[] = ['head', 'spine', 'arms', 'legL', 'legR']
  const figure = buildActorFigure(w, bodyH, stroke)
  figure.forEach((part, index) => {
    ;(part as ActorTagged).actorPart = roles[index]
  })
  const text = makeText(options.label ?? label, 0, bodyH + 6, w, 22, {
    textAlign: 'center',
    fontSize: options.fontSize ?? 12,
    fill: THEME.ink,
    draggable: false,
    selectable: false,
  })
  ;(text as ActorTagged).actorPart = 'label'
  text.set({ splitByGrapheme: true })
  const node = addCompoundNode(canvas, [...figure, text], options, shapeKind) as Group & ActorNode
  node.actorNode = true
  node.actorBodyWidth = w
  node.actorBodyHeight = bodyH
  reflowActorNode(node)
  attachActorBehavior(node)
  return node
}

// ---------------------------------------------------------------------------
// Structure hosts (deferred) — frames / swimlanes; future row-column APIs
// ---------------------------------------------------------------------------

/** Frame / boundary with title. Structure track — custom helpers later. */
export function addFrameNode(
  canvas: Canvas,
  title: string,
  options: CreateOptions = {},
  shapeKind = 'shared.frame',
  dashed = true,
) {
  const w = options.width ?? 260
  const h = options.height ?? 180
  const stroke = (options.stroke as string) ?? THEME.grey.stroke
  const fill = (options.fill as string) ?? 'rgba(243,244,246,0.12)'
  const rect = new Rect({
    left: 0,
    top: 0,
    width: w,
    height: h,
    rx: 8,
    ry: 8,
    fill,
    stroke,
    strokeWidth: THEME.strokeWidth,
    strokeDashArray: dashed ? [8, 5] : undefined,
    originX: 'left',
    originY: 'top',
  })
  const label = makeText(options.label ?? title, 10, 8, w - 20, 22, {
    fontSize: 12,
    fontWeight: 'bold',
    fill: THEME.ink,
  })
  return addCompoundNode(canvas, [rect, label], options, shapeKind)
}

/** Simple swimlane with 2 lane headers. Structure track — custom helpers later. */
export function addSwimlaneNode(
  canvas: Canvas,
  options: CreateOptions = {},
  shapeKind = 'shared.swimlane',
) {
  const w = options.width ?? 420
  const h = options.height ?? 260
  const headerW = 50
  const laneH = h / 2
  const stroke = THEME.grey.stroke
  const outer = new Rect({
    left: 0,
    top: 0,
    width: w,
    height: h,
    fill: THEME.grey.fill,
    stroke,
    strokeWidth: THEME.strokeWidth,
    originX: 'left',
    originY: 'top',
  })
  const mid = new Line([headerW, laneH, w, laneH], { stroke, strokeWidth: THEME.strokeWidth })
  const header = new Rect({
    left: 0,
    top: 0,
    width: headerW,
    height: h,
    fill: THEME.blue.fill,
    stroke,
    strokeWidth: THEME.strokeWidth,
    originX: 'left',
    originY: 'top',
  })
  const lane1 = makeText('Lane A', 4, laneH / 2 - 40, 28, 80, {
    fontSize: 11,
    textAlign: 'center',
  })
  const lane2 = makeText('Lane B', 4, laneH + laneH / 2 - 40, 28, 80, {
    fontSize: 11,
    textAlign: 'center',
  })
  return addCompoundNode(canvas, [outer, header, mid, lane1, lane2], options, shapeKind)
}



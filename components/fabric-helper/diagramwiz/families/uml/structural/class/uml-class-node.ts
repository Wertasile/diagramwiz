/**
 * UML class / interface / enumeration as a Design-mode frame composition.
 * Size comes from hug + min/max width + grow-height rows — no FixedLayout height manager.
 */
import {
  Canvas,
  FabricObject,
  FixedLayout,
  Group,
  LayoutManager,
  Textbox,
  type TPointerEventInfo,
} from 'fabric'
import { THEME, UML_CLS_THEME, type UmlClsThemeSlot } from '../../../../theme'
import { markConnectable } from '../../../../node-factory'
import {
  appendCompositionChild,
  buildDesignComposition,
  type CompSpec,
} from '../../../../../design-composition'
import {
  applyPartialLayout,
  frameContentBox,
  getFrameLayout,
  parentFrame,
  readAxisSize,
  writeAxisSize,
} from '@/components/playground/modes/design/design-layout'
import {
  freezeSubtreeOffsets,
  getNestChildren,
  setNestParent,
  stackAsLastChild,
  syncSubtreePositions,
  type NestedObject,
} from '../../../../../nesting'
import { applyTextSizing, bindTextSizing } from '../../../../../text-sizing'
import {
  bindPlaceholderHandlers,
  clearPlaceholderOnEdit,
  withPlaceholder,
  type PlaceholderTextbox,
} from '../../../../../text-placeholder'
import { getConnectableRoot } from '../../../../../flowchart-node'
import { geoUmlRoundRect } from '../../umlgeometries'
import type { ThemeFamily } from '../../../../geometries/shared'

export type UmlClassCompartment = 2 | 3

export type UmlClassRole =
  | 'header'
  | 'stereotype'
  | 'name'
  | 'props'
  | 'methods'
  | 'propRow'
  | 'methodRow'
  | 'plusProp'
  | 'plusMethod'
  | 'minusProp'
  | 'minusMethod'
  | 'rowChrome'
  | 'opDivider'

/** Design-frame root (or legacy Group) stamped as a UML class node. */
export type UmlClassNode = FabricObject & {
  flowchartNode?: true
  compoundNode?: boolean
  shapeKind?: string
  umlClassNode?: boolean
  umlClassSlot?: UmlClsThemeSlot
  umlClassCompartments?: UmlClassCompartment
  umlClassStereotype?: string
  umlClassName?: string
  umlClassAbstract?: boolean
  umlClassAttributes?: string[]
  umlClassOperations?: string[]
  themeFamily?: ThemeFamily
  themeSlot?: UmlClsThemeSlot
  __umlClassBehaviorAttached?: boolean
  __umlPlusVisible?: boolean
}

type Tagged = FabricObject & {
  umlClassRole?: UmlClassRole
  umlClassPart?: boolean
  umlRowIndex?: number
  compositionRole?: string
  themeFamily?: string
  themeSlot?: string
  themeRole?: string
}

const UML_MIN_WIDTH = 180
const UML_MAX_WIDTH = 360
const UML_ROW_MIN_HEIGHT = 22
const CTRL_SIZE = 18

export const isUmlClassNode = (obj: FabricObject | null | undefined): obj is UmlClassNode =>
  Boolean(obj && (obj as UmlClassNode).umlClassNode)

/** Legacy Group-based UML shells (pre design-frame rewrite). */
export const isLegacyUmlClassGroup = (obj: FabricObject | null | undefined): boolean =>
  Boolean(isUmlClassNode(obj) && obj instanceof Group)

function isDarkDoc() {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
  )
}

function stereotypeText(stereotype: string | undefined, themeSlot: UmlClsThemeSlot) {
  if (stereotype) return `«${stereotype}»`
  if (themeSlot === 'class') return '«class»'
  return ''
}

/** Header text — follows diagram ink (light on dark theme headers). */
function headerInk() {
  return THEME.ink
}

/**
 * Body stays paper-like so UML rows stay readable on a dark canvas.
 * Always use dark ink on the light body (avoids white-on-white in dark mode).
 */
function bodyFill() {
  return isDarkDoc() ? '#F3F5F8' : '#FFFFFF'
}

function bodyInk() {
  return '#1B2B48'
}

function mutedControlColor(stroke: string) {
  // Soften slot stroke for subtle corner controls.
  if (stroke.startsWith('#') && (stroke.length === 7 || stroke.length === 4)) {
    return stroke
  }
  return stroke
}

function rowPrefill(slot: UmlClsThemeSlot | undefined, kind: 'attr' | 'op') {
  if (kind === 'attr') {
    if (slot === 'enumeration') return 'VALUE'
    return '+ property: Type'
  }
  if (slot === 'interface') return '+ operation(): void'
  return '+ method(): void'
}

function nestDescendants(canvas: Canvas, root: FabricObject): FabricObject[] {
  const rootId = (root as NestedObject).objectId
  if (!rootId) return []
  const out: FabricObject[] = []
  const walk = (parentId: string) => {
    for (const child of getNestChildren(canvas, parentId)) {
      out.push(child)
      const id = (child as NestedObject).objectId
      if (id) walk(id)
    }
  }
  walk(rootId)
  return out
}

function findByRole(canvas: Canvas, root: FabricObject, role: UmlClassRole): FabricObject | null {
  return (
    nestDescendants(canvas, root).find((obj) => (obj as Tagged).umlClassRole === role) ?? null
  )
}

function findRows(canvas: Canvas, root: FabricObject, role: 'propRow' | 'methodRow'): Textbox[] {
  return nestDescendants(canvas, root).filter(
    (obj): obj is Textbox => obj instanceof Textbox && (obj as Tagged).umlClassRole === role
  )
}

function findRowButtons(
  canvas: Canvas,
  root: FabricObject,
  role: 'minusProp' | 'minusMethod'
): FabricObject[] {
  return nestDescendants(canvas, root).filter((obj) => (obj as Tagged).umlClassRole === role)
}

function syncSerializedRows(canvas: Canvas, root: UmlClassNode) {
  root.umlClassAttributes = findRows(canvas, root, 'propRow').map((t) => t.text ?? '')
  root.umlClassOperations = findRows(canvas, root, 'methodRow').map((t) => t.text ?? '')
  const nameBox = findByRole(canvas, root, 'name')
  if (nameBox instanceof Textbox) root.umlClassName = nameBox.text ?? root.umlClassName
  const stereo = findByRole(canvas, root, 'stereotype')
  if (stereo instanceof Textbox) {
    const raw = (stereo.text ?? '').replace(/^«|»$/g, '').trim()
    root.umlClassStereotype = raw || root.umlClassStereotype
  }
}

/** Circular icon + / − button (frame chrome + centered glyph). */
function makeControlButton(
  role: UmlClassRole,
  stroke: string,
  kind: 'plus' | 'minus',
  rowIndex?: number
): CompSpec {
  const color = mutedControlColor(stroke)
  const label =
    kind === 'plus'
      ? role === 'plusProp'
        ? 'Add Property'
        : 'Add Method'
      : role === 'minusProp'
        ? `Remove Property ${typeof rowIndex === 'number' ? rowIndex + 1 : ''}`.trim()
        : `Remove Method ${typeof rowIndex === 'number' ? rowIndex + 1 : ''}`.trim()
  const glyphSize = CTRL_SIZE - 4
  return {
    type: 'frame',
    role,
    name: label,
    lockedPart: true,
    layout: {
      mode: 'column',
      align: 'center',
      justify: 'center',
      widthMode: 'fixed',
      heightMode: 'fixed',
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      paddingRight: 0,
      gapX: 0,
      gapY: 0,
      showGridLines: false,
      clipContent: false,
    },
    style: {
      fill: bodyFill(),
      stroke: color,
      strokeWidth: 1.25,
      rx: CTRL_SIZE / 2,
      width: CTRL_SIZE,
      height: CTRL_SIZE,
      opacity: 1,
    },
    axisSize: {
      widthMode: 'fixed',
      heightMode: 'fixed',
      minWidth: CTRL_SIZE,
      minHeight: CTRL_SIZE,
      maxWidth: CTRL_SIZE,
      maxHeight: CTRL_SIZE,
    },
    meta: {
      umlClassRole: role,
      umlClassPart: true,
      umlControlKind: kind,
      ...(typeof rowIndex === 'number' ? { umlRowIndex: rowIndex } : {}),
    },
    children: [
      {
        type: 'textbox',
        name: `${label} Glyph`,
        text: kind === 'plus' ? '+' : '−',
        sizing: 'fixed',
        lockedPart: true,
        style: {
          fontSize: kind === 'plus' ? 14 : 13,
          fontWeight: '600',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fill: color,
          textAlign: 'center',
          width: glyphSize,
          height: glyphSize,
        },
        axisSize: {
          widthMode: 'fixed',
          heightMode: 'fixed',
          minWidth: glyphSize,
          minHeight: glyphSize,
          maxWidth: glyphSize,
          maxHeight: glyphSize,
        },
        meta: {
          umlClassPart: true,
          umlControlGlyph: true,
          umlControlKind: kind,
          editable: false,
        },
      },
    ],
  }
}

function makeDividerSpec(stroke: string): CompSpec {
  return {
    type: 'rect',
    role: 'opDivider',
    name: 'Properties / Methods Divider',
    lockedPart: true,
    style: {
      width: 200,
      height: 1,
      fill: stroke,
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 0.45,
    },
    axisSize: {
      widthMode: 'fill',
      heightMode: 'fixed',
      minHeight: 1,
      maxHeight: 1,
    },
    meta: {
      umlClassRole: 'opDivider',
      umlClassPart: true,
    },
  }
}

function makeRowSpec(
  text: string,
  role: 'propRow' | 'methodRow',
  minusRole: 'minusProp' | 'minusMethod',
  stroke: string,
  index: number
): CompSpec {
  const isProp = role === 'propRow'
  const rowLabel = isProp ? `Property ${index + 1}` : `Method ${index + 1}`
  return {
    type: 'frame',
    role: `rowChrome-${role}-${index}`,
    name: rowLabel,
    lockedPart: true,
    layout: {
      mode: 'row',
      gapX: 6,
      paddingTop: 2,
      paddingBottom: 2,
      paddingLeft: 4,
      paddingRight: 4,
      widthMode: 'fill',
      heightMode: 'hug',
      align: 'center',
      justify: 'start',
      showGridLines: false,
      clipContent: false,
    },
    style: {
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      width: 160,
      height: UML_ROW_MIN_HEIGHT,
    },
    axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: UML_ROW_MIN_HEIGHT },
    meta: {
      umlClassRole: 'rowChrome',
      umlClassPart: true,
      umlRowIndex: index,
    },
    children: [
      {
        type: 'textbox',
        role: `${role}-${index}`,
        name: `${rowLabel} Text`,
        text,
        sizing: 'grow-height',
        lockedPart: true,
        style: {
          fontSize: 11,
          fill: bodyInk(),
          textAlign: 'left',
          width: 120,
          height: UML_ROW_MIN_HEIGHT,
        },
        axisSize: {
          widthMode: 'fill',
          heightMode: 'hug',
          minHeight: UML_ROW_MIN_HEIGHT,
        },
        meta: {
          umlClassRole: role,
          umlClassPart: true,
          umlRowIndex: index,
          themeRole: 'label',
        },
      },
      makeControlButton(minusRole, stroke, 'minus', index),
    ],
  }
}

function buildUmlClassSpec(options: {
  name: string
  stereotype?: string
  abstract?: boolean
  attributes: string[]
  operations: string[]
  compartments: UmlClassCompartment
  themeSlot: UmlClsThemeSlot
  stroke: string
  headerFill: string
}): CompSpec {
  const {
    name,
    stereotype,
    abstract: isAbstract,
    attributes,
    operations,
    compartments,
    themeSlot,
    stroke,
    headerFill,
  } = options

  const stereo = stereotypeText(stereotype, themeSlot)

  const headerChildren: CompSpec[] = []
  if (stereo) {
    headerChildren.push({
      type: 'textbox',
      role: 'stereotype',
      name: 'Stereotype',
      text: stereo,
      sizing: 'grow-height',
      lockedPart: true,
      style: {
        fontSize: 11,
        fontStyle: 'italic',
        textAlign: 'center',
        fill: headerInk(),
        width: 160,
        height: 18,
      },
      axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 16 },
      meta: {
        umlClassRole: 'stereotype',
        umlClassPart: true,
        themeRole: 'label',
      },
    })
  }
  headerChildren.push({
    type: 'textbox',
    role: 'name',
    name: 'Class Name',
    text: name,
    sizing: 'grow-height',
    lockedPart: true,
    style: {
      fontSize: 13,
      fontWeight: 'bold',
      fontStyle: isAbstract ? 'italic' : 'normal',
      textAlign: 'center',
      fill: headerInk(),
      width: 160,
      height: 22,
    },
    axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 18 },
    meta: {
      umlClassRole: 'name',
      umlClassPart: true,
      themeRole: 'label',
    },
  })

  const propChildren: CompSpec[] = attributes.map((text, index) =>
    makeRowSpec(text, 'propRow', 'minusProp', stroke, index)
  )
  propChildren.push({
    type: 'frame',
    role: 'plusPropBar',
    name: 'Add Property Bar',
    lockedPart: true,
    layout: {
      mode: 'row',
      justify: 'end',
      align: 'center',
      widthMode: 'fill',
      heightMode: 'hug',
      paddingTop: 2,
      paddingBottom: 2,
      paddingRight: 4,
      showGridLines: false,
      clipContent: false,
    },
    style: { fill: 'transparent', stroke: 'transparent', strokeWidth: 0, width: 160, height: 18 },
    axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 16 },
    meta: { umlClassPart: true },
    children: [makeControlButton('plusProp', stroke, 'plus')],
  })

  // Column stack (not grid): hug height is reliable when rows are added/removed.
  const children: CompSpec[] = [
    {
      type: 'frame',
      role: 'header',
      name: 'Header',
      lockedPart: true,
      layout: {
        mode: 'column',
        gapY: 2,
        paddingTop: 6,
        paddingBottom: 6,
        paddingLeft: 8,
        paddingRight: 8,
        widthMode: 'fill',
        heightMode: 'hug',
        align: 'center',
        justify: 'center',
        showGridLines: false,
        clipContent: false,
      },
      style: {
        fill: headerFill,
        stroke: 'transparent',
        strokeWidth: 0,
        width: 200,
        height: 48,
      },
      axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 40 },
      meta: {
        umlClassRole: 'header',
        umlClassPart: true,
      },
      children: headerChildren,
    },
    {
      type: 'frame',
      role: 'props',
      name: 'Properties',
      lockedPart: true,
      layout: {
        mode: 'column',
        gapY: 2,
        paddingTop: 6,
        paddingBottom: 6,
        paddingLeft: 4,
        paddingRight: 4,
        widthMode: 'fill',
        heightMode: 'hug',
        align: 'stretch',
        justify: 'start',
        showGridLines: false,
        clipContent: false,
      },
      style: {
        fill: bodyFill(),
        stroke: 'transparent',
        strokeWidth: 0,
        width: 200,
        height: 40,
      },
      axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: UML_ROW_MIN_HEIGHT + 12 },
      meta: {
        umlClassRole: 'props',
        umlClassPart: true,
      },
      children: propChildren,
    },
  ]

  if (compartments === 3) {
    const methodChildren: CompSpec[] = operations.map((text, index) =>
      makeRowSpec(text, 'methodRow', 'minusMethod', stroke, index)
    )
    methodChildren.push({
      type: 'frame',
      role: 'plusMethodBar',
      name: 'Add Method Bar',
      lockedPart: true,
      layout: {
        mode: 'row',
        justify: 'end',
        align: 'center',
        widthMode: 'fill',
        heightMode: 'hug',
        paddingTop: 2,
        paddingBottom: 2,
        paddingRight: 2,
        showGridLines: false,
        clipContent: false,
      },
      style: { fill: 'transparent', stroke: 'transparent', strokeWidth: 0, width: 160, height: 18 },
      axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 16 },
      meta: { umlClassPart: true },
      children: [makeControlButton('plusMethod', stroke, 'plus')],
    })
    children.push(makeDividerSpec(stroke))
    children.push({
      type: 'frame',
      role: 'methods',
      name: 'Methods',
      lockedPart: true,
      layout: {
        mode: 'column',
        gapY: 2,
        paddingTop: 6,
        paddingBottom: 6,
        paddingLeft: 4,
        paddingRight: 4,
        widthMode: 'fill',
        heightMode: 'hug',
        align: 'stretch',
        justify: 'start',
        showGridLines: false,
        clipContent: false,
      },
      style: {
        fill: bodyFill(),
        stroke: 'transparent',
        strokeWidth: 0,
        width: 200,
        height: 40,
      },
      axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: UML_ROW_MIN_HEIGHT + 12 },
      meta: {
        umlClassRole: 'methods',
        umlClassPart: true,
      },
      children: methodChildren,
    })
  }

  return {
    type: 'frame',
    role: 'umlRoot',
    name: `UML ${name || 'Class'}`,
    layout: {
      mode: 'column',
      gapX: 0,
      gapY: 0,
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      paddingRight: 0,
      widthMode: 'hug',
      heightMode: 'hug',
      minWidth: UML_MIN_WIDTH,
      maxWidth: UML_MAX_WIDTH,
      // Stretch only affects cross-axis (width). Height comes from each child's hug.
      align: 'stretch',
      justify: 'start',
      showGridLines: false,
      clipContent: true,
    },
    style: {
      fill: bodyFill(),
      stroke,
      strokeWidth: 2,
      rx: 4,
      width: Math.min(UML_MAX_WIDTH, Math.max(UML_MIN_WIDTH, 220)),
      // Seed height; hug reflow replaces this from compartment content.
      height: 80,
    },
    children,
  }
}

function stampUmlTheme(themeSlot: UmlClsThemeSlot) {
  return (object: FabricObject) => {
    Object.assign(object, {
      themeFamily: 'umlCls',
      themeSlot,
      umlClassPart: (object as Tagged).umlClassPart ?? true,
    })
  }
}

/** Keep real row text; only restore placeholder when the user clears the field. */
function wireRowPlaceholder(row: Textbox, placeholder: string) {
  const target = row as PlaceholderTextbox
  const ink = bodyInk()
  const text = (row.text ?? '').trim()
  target.placeholderText = placeholder
  target.contentFill = ink
  target.placeholderFill = 'rgba(107, 114, 128, 0.75)'
  if (!text) {
    withPlaceholder(row, placeholder, {
      contentFill: ink,
      placeholderFill: target.placeholderFill,
    })
    return
  }
  target.isPlaceholder = false
  target.__hadUserContent = true
  row.set({ text, fill: ink })
  bindPlaceholderHandlers(row)
}

function isUmlControlRole(role: UmlClassRole | undefined) {
  return (
    role === 'plusProp' ||
    role === 'plusMethod' ||
    role === 'minusProp' ||
    role === 'minusMethod'
  )
}

function decorateControlGlyphs(canvas: Canvas, root: FabricObject, stroke: string) {
  const color = mutedControlColor(stroke)
  const fill = bodyFill()
  for (const obj of nestDescendants(canvas, root)) {
    const tagged = obj as Tagged & { umlControlGlyph?: boolean; umlControlKind?: string }
    const role = tagged.umlClassRole
    if (isUmlControlRole(role)) {
      const kind = role!.startsWith('plus') ? 'plus' : 'minus'
      obj.set({
        fill,
        stroke: color,
        strokeWidth: 1.25,
        rx: CTRL_SIZE / 2,
        ry: CTRL_SIZE / 2,
        width: CTRL_SIZE,
        height: CTRL_SIZE,
        opacity: 1,
        selectable: false,
        evented: true,
        hasControls: false,
        hasBorders: false,
        hoverCursor: 'pointer',
        lockMovementX: true,
        lockMovementY: true,
      })
      tagged.umlControlKind = kind
      continue
    }
    if (tagged.umlControlGlyph) {
      const kind = tagged.umlControlKind === 'minus' ? 'minus' : 'plus'
      if (obj instanceof Textbox) {
        obj.set({
          text: kind === 'plus' ? '+' : '−',
          fontSize: kind === 'plus' ? 14 : 13,
          fontWeight: '600',
          fill: color,
          textAlign: 'center',
          width: CTRL_SIZE - 4,
          height: CTRL_SIZE - 4,
          editable: false,
          selectable: false,
          evented: false,
          hasControls: false,
          hasBorders: false,
          lockMovementX: true,
          lockMovementY: true,
        })
      }
    }
  }
  for (const obj of nestDescendants(canvas, root)) {
    if ((obj as Tagged).umlClassRole === 'opDivider') {
      obj.set({
        fill: color,
        opacity: 0.4,
        selectable: false,
        evented: false,
        height: 1,
      })
    }
  }
  void canvas
}

/**
 * Production chrome lock: only the UML root is selectable/movable.
 * Text edits via double-click; +/− via click (evented, non-selectable).
 */
function lockUmlChrome(canvas: Canvas, root: FabricObject) {
  for (const obj of nestDescendants(canvas, root)) {
    ;(obj as NestedObject).explicitParent = true
    const tagged = obj as Tagged & { umlControlGlyph?: boolean }
    const role = tagged.umlClassRole

    if (
      obj instanceof Textbox &&
      (role === 'stereotype' || role === 'name' || role === 'propRow' || role === 'methodRow')
    ) {
      const ink = role === 'stereotype' || role === 'name' ? headerInk() : bodyInk()
      const host = obj as PlaceholderTextbox
      obj.set({
        selectable: false,
        evented: false,
        editable: true,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
        lockScalingX: true,
        lockScalingY: true,
        fill: host.isPlaceholder ? (host.placeholderFill ?? ink) : ink,
      })
      if (!host.isPlaceholder) host.contentFill = ink
      bindTextSizing(obj)
      continue
    }

    if (isUmlControlRole(role)) {
      obj.set({
        selectable: false,
        evented: true,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
        hoverCursor: 'pointer',
      })
      continue
    }

    if (tagged.umlControlGlyph) {
      obj.set({
        selectable: false,
        evented: false,
        editable: false,
        hasControls: false,
        hasBorders: false,
        lockMovementX: true,
        lockMovementY: true,
      })
      continue
    }

    // Nested frames / chrome / dividers — not interactive.
    obj.set({
      selectable: false,
      evented: false,
      hasControls: false,
      hasBorders: false,
      lockMovementX: true,
      lockMovementY: true,
    })
  }
  root.set({
    selectable: true,
    evented: true,
    hasControls: true,
    hasBorders: true,
    lockMovementX: false,
    lockMovementY: false,
    lockUniScaling: false,
  })
}

export function lockUmlClassChildren(root: FabricObject) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas) return
  lockUmlChrome(canvas, root)
}

export function setUmlClassPlusVisible(root: FabricObject, visible: boolean) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isUmlClassNode(root)) return
  const show = Boolean(visible)
  root.__umlPlusVisible = show
  const stroke =
    typeof root.stroke === 'string' ? root.stroke : UML_CLS_THEME[root.umlClassSlot ?? 'class'].stroke
  const color = mutedControlColor(stroke)
  const fill = bodyFill()

  for (const obj of nestDescendants(canvas, root)) {
    const tagged = obj as Tagged & { umlControlGlyph?: boolean }
    const role = tagged.umlClassRole
    if (isUmlControlRole(role)) {
      obj.set({
        visible: show,
        evented: show,
        selectable: false,
        fill,
        stroke: color,
        opacity: 1,
        hoverCursor: 'pointer',
      })
      for (const child of nestDescendants(canvas, obj)) {
        child.set({
          visible: show,
          evented: false,
          selectable: false,
        })
      }
      continue
    }
    if (tagged.umlControlGlyph) {
      obj.set({
        visible: show,
        evented: false,
        selectable: false,
        fill: color,
      })
    }
  }
  canvas.requestRenderAll()
}

/**
 * Design layout hugs by writing scaleX/scaleY. Bake that into width/height so
 * selection bounds, ports, and size labels match content — and keep heightMode hug
 * so later row add/remove can grow/shrink again.
 */
function commitUmlRootSize(root: FabricObject, options?: { pinWidth?: boolean }) {
  const sx = root.scaleX || 1
  const sy = root.scaleY || 1
  const width = Math.max(UML_MIN_WIDTH, (root.width || UML_MIN_WIDTH) * sx)
  const height = Math.max(40, (root.height || 40) * sy)
  root.set({
    width,
    height,
    scaleX: 1,
    scaleY: 1,
  })
  const layout = getFrameLayout(root)
  writeAxisSize(root, {
    widthMode: options?.pinWidth ? 'fixed' : layout.widthMode === 'fixed' ? 'fixed' : 'hug',
    heightMode: 'hug',
    minWidth: UML_MIN_WIDTH,
    maxWidth: Math.max(UML_MAX_WIDTH, width),
    minHeight: null,
    maxHeight: null,
  })
  root.setCoords()
}

function bakeFrameScale(frame: FabricObject) {
  const sx = frame.scaleX || 1
  const sy = frame.scaleY || 1
  if (Math.abs(sx - 1) < 0.001 && Math.abs(sy - 1) < 0.001) return
  frame.set({
    width: Math.max(1, (frame.width || 1) * sx),
    height: Math.max(1, (frame.height || 1) * sy),
    scaleX: 1,
    scaleY: 1,
  })
  frame.setCoords()
}

/** Keep every UML composition frame on vertical hug so Header/Props/Methods don't stretch. */
function ensureUmlPartHugSizing(canvas: Canvas, root: FabricObject) {
  writeAxisSize(root, {
    heightMode: 'hug',
    minWidth: UML_MIN_WIDTH,
    maxWidth: UML_MAX_WIDTH,
    minHeight: null,
    maxHeight: null,
  })
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    const role = (child as Tagged).umlClassRole
    // Icon buttons stay fixed size — never stretch to fill/hug.
    if (isUmlControlRole(role)) {
      writeAxisSize(child, {
        widthMode: 'fixed',
        heightMode: 'fixed',
        minWidth: CTRL_SIZE,
        maxWidth: CTRL_SIZE,
        minHeight: CTRL_SIZE,
        maxHeight: CTRL_SIZE,
      })
      bakeFrameScale(child)
      continue
    }
    // Compartments and row chrome: fill width of parent, hug height to content.
    writeAxisSize(child, {
      widthMode: 'fill',
      heightMode: 'hug',
      minHeight:
        role === 'header'
          ? 40
          : role === 'props' || role === 'methods'
            ? UML_ROW_MIN_HEIGHT + 12
            : role === 'rowChrome'
              ? UML_ROW_MIN_HEIGHT
              : null,
      maxHeight: null,
    })
    // Clear any leftover scale so flowItems measures real height, not a stretched shell.
    bakeFrameScale(child)
  }
}

/** Measure editable text using parent content width when fill, so hug works before first edit. */
function ensureUmlTextMeasured(canvas: Canvas, root: FabricObject) {
  for (const obj of nestDescendants(canvas, root)) {
    if (!(obj instanceof Textbox)) continue
    const role = (obj as Tagged).umlClassRole
    if (
      role !== 'stereotype' &&
      role !== 'name' &&
      role !== 'propRow' &&
      role !== 'methodRow'
    ) {
      continue
    }
    bindTextSizing(obj)
    const axis = readAxisSize(obj)
    const parent = parentFrame(canvas, obj)
    let assignedWidth: number | undefined
    if (parent && (axis.widthMode === 'fill' || axis.widthMode === 'fixed')) {
      const box = frameContentBox(parent)
      // Row chrome shares width with the minus button.
      if ((parent as Tagged).umlClassRole === 'rowChrome') {
        assignedWidth = Math.max(24, box.width - CTRL_SIZE - 6)
      } else {
        assignedWidth = Math.max(24, box.width)
      }
    }
    applyTextSizing(
      obj,
      assignedWidth != null ? { width: assignedWidth } : undefined
    )
    const withInit = obj as Textbox & { initDimensions?: () => void }
    withInit.initDimensions?.()
    obj.setCoords()
  }
}

/** Pin +/− icon buttons to a true circle after layout (stretch/scale can distort them). */
function settleUmlControlButtons(canvas: Canvas, root: FabricObject) {
  const stroke =
    typeof root.stroke === 'string'
      ? root.stroke
      : UML_CLS_THEME[(root as UmlClassNode).umlClassSlot ?? 'class'].stroke
  const color = mutedControlColor(stroke)
  const fill = bodyFill()

  for (const obj of nestDescendants(canvas, root)) {
    const role = (obj as Tagged).umlClassRole
    if (!isUmlControlRole(role)) continue
    const kind = role!.startsWith('plus') ? 'plus' : 'minus'
    obj.set({
      width: CTRL_SIZE,
      height: CTRL_SIZE,
      scaleX: 1,
      scaleY: 1,
      rx: CTRL_SIZE / 2,
      ry: CTRL_SIZE / 2,
      fill,
      stroke: color,
      strokeWidth: 1.25,
    })
    writeAxisSize(obj, {
      widthMode: 'fixed',
      heightMode: 'fixed',
      minWidth: CTRL_SIZE,
      maxWidth: CTRL_SIZE,
      minHeight: CTRL_SIZE,
      maxHeight: CTRL_SIZE,
    })
    obj.setCoords()

    for (const child of nestDescendants(canvas, obj)) {
      if (!(child instanceof Textbox)) continue
      child.set({
        text: kind === 'plus' ? '+' : '−',
        width: CTRL_SIZE - 4,
        height: CTRL_SIZE - 4,
        scaleX: 1,
        scaleY: 1,
        fontSize: kind === 'plus' ? 14 : 13,
        fontWeight: '600',
        fill: color,
        textAlign: 'center',
      })
      const withInit = child as Textbox & { initDimensions?: () => void }
      withInit.initDimensions?.()
      child.setCoords()
    }
    applyPartialLayout(canvas, obj)
  }
}

export function reflowUmlClassNode(root: FabricObject) {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isUmlClassNode(root)) return

  ensureUmlTextMeasured(canvas, root)
  ensureUmlPartHugSizing(canvas, root)
  applyPartialLayout(canvas, root)

  // Bake hug scales into real width/height, then re-assert hug modes.
  commitUmlRootSize(root)
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    bakeFrameScale(child)
  }
  ensureUmlPartHugSizing(canvas, root)
  ensureUmlTextMeasured(canvas, root)

  // Second pass: nest offsets + sizes after baking.
  applyPartialLayout(canvas, root)
  commitUmlRootSize(root)
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    bakeFrameScale(child)
    if (isUmlControlRole((child as Tagged).umlClassRole)) continue
    writeAxisSize(child, { heightMode: 'hug', maxHeight: null })
  }

  // Third pass after text heights reflect filled widths.
  ensureUmlTextMeasured(canvas, root)
  applyPartialLayout(canvas, root)
  commitUmlRootSize(root)
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    bakeFrameScale(child)
  }
  settleUmlControlButtons(canvas, root)

  // Final place AFTER bake/settle so nest offsets match on-screen geometry.
  // Freezing before this was locking a left-shifted text position until root drag.
  applyPartialLayout(canvas, root)
  commitUmlRootSize(root)
  for (const child of nestDescendants(canvas, root)) {
    if ((child as NestedObject).shapeKind !== 'frame') continue
    bakeFrameScale(child)
    if (isUmlControlRole((child as Tagged).umlClassRole)) {
      child.set({
        width: CTRL_SIZE,
        height: CTRL_SIZE,
        scaleX: 1,
        scaleY: 1,
        rx: CTRL_SIZE / 2,
        ry: CTRL_SIZE / 2,
      })
    }
  }
  applyPartialLayout(canvas, root)
  freezeSubtreeOffsets(canvas, root)
  syncSubtreePositions(canvas, root)
  syncSerializedRows(canvas, root)
  lockUmlChrome(canvas, root)
  // Preserve hover/selection visibility after lock (lock does not change visible).
  setUmlClassPlusVisible(root, Boolean((root as UmlClassNode).__umlPlusVisible))
  canvas.requestRenderAll()
}

/** Reflow now and once more on the next frame (font metrics / nest settle). */
function reflowUmlClassNodeDeferred(root: FabricObject) {
  reflowUmlClassNode(root)
  const show = Boolean((root as UmlClassNode).__umlPlusVisible)
  requestAnimationFrame(() => {
    if (!root.canvas || !isUmlClassNode(root)) return
    reflowUmlClassNode(root)
    setUmlClassPlusVisible(root, show)
  })
}

/** @deprecated Alias — layout is design hug now. */
export function normalizeUmlClassNode(root: FabricObject) {
  reflowUmlClassNode(root)
}

export function bakeUmlClassScale(root: FabricObject) {
  if (!isUmlClassNode(root)) return
  const sx = root.scaleX || 1
  const sy = root.scaleY || 1
  if (Math.abs(sx - 1) < 0.001 && Math.abs(sy - 1) < 0.001) {
    // Still ensure hug height for future row edits.
    writeAxisSize(root, { heightMode: 'hug', minWidth: UML_MIN_WIDTH, maxWidth: UML_MAX_WIDTH })
    return
  }
  // User dragged a handle: pin width, keep height hug.
  commitUmlRootSize(root, { pinWidth: true })
  reflowUmlClassNode(root)
}

/** Attach behavior to a UML class node which allows it to be resized and edited. */
export function attachUmlClassBehavior(root: FabricObject) {
  const node = root as UmlClassNode
  if (!node.umlClassNode || node.__umlClassBehaviorAttached) return
  node.__umlClassBehaviorAttached = true
  root.on('modified', () => {
    bakeUmlClassScale(root)
  })
  root.on('scaling', () => {
    // Live resize keeps children locked via nest sync in PlaygroundShell.
  })
}

/** function to add a new row to the UML class node */
export function addUmlClassRow(
  root: FabricObject,
  kind: 'attr' | 'op',
  prefill?: string
): FabricObject | null {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isUmlClassNode(root)) return null

  const compartmentRole = kind === 'attr' ? 'props' : 'methods'
  const rowRole = kind === 'attr' ? 'propRow' : 'methodRow'
  const minusRole = kind === 'attr' ? 'minusProp' : 'minusMethod'
  const compartment = findByRole(canvas, root, compartmentRole)
  if (!compartment) return null

  const stroke =
    typeof root.stroke === 'string'
      ? root.stroke
      : UML_CLS_THEME[root.umlClassSlot ?? 'class'].stroke
  const existing = findRows(canvas, root, rowRole)
  const text = prefill ?? rowPrefill(root.umlClassSlot, kind)
  const index = existing.length

  const row = appendCompositionChild(
    canvas,
    compartment,
    makeRowSpec(text, rowRole, minusRole, stroke, index),
    {
      stamp: stampUmlTheme(root.umlClassSlot ?? 'class'),
    }
  )

  // Keep the plus bar as the last compartment child after the new row.
  const plus = findByRole(canvas, root, kind === 'attr' ? 'plusProp' : 'plusMethod')
  const plusBarId = plus ? (plus as NestedObject).parentId : null
  const plusBar = plusBarId
    ? canvas.getObjects().find((o) => (o as NestedObject).objectId === plusBarId)
    : null
  if (plusBar) {
    setNestParent(plusBar, compartment, { explicit: true })
    stackAsLastChild(canvas, compartment, plusBar)
  }

  // Wire placeholder on the new row textbox (nested under row chrome).
  const newRows = findRows(canvas, root, rowRole)
  const created = newRows[newRows.length - 1]
  if (created) {
    wireRowPlaceholder(
      created,
      kind === 'attr' ? '+ property: Type' : '+ method(): void'
    )
  }

  decorateControlGlyphs(canvas, root, stroke)
  reflowUmlClassNodeDeferred(root)
  setUmlClassPlusVisible(root, true)
  return row
}

/** function to remove a row from the UML class node */
export function removeUmlClassRow(
  root: FabricObject,
  kind: 'attr' | 'op',
  index: number
): boolean {
  const canvas = root.canvas as Canvas | undefined
  if (!canvas || !isUmlClassNode(root)) return false

  const rowRole = kind === 'attr' ? 'propRow' : 'methodRow'
  const minusRole = kind === 'attr' ? 'minusProp' : 'minusMethod'
  const rows = findRows(canvas, root, rowRole)
  const target = rows[index]
  if (!target) return false

  // Remove the row chrome frame (parent of textbox) when present.
  const rowParentId = (target as NestedObject).parentId
  const chrome = rowParentId
    ? canvas.getObjects().find((o) => (o as NestedObject).objectId === rowParentId)
    : null

  const removeSet = new Set<FabricObject>()
  if (chrome && (chrome as Tagged).umlClassRole === 'rowChrome') {
    removeSet.add(chrome)
    for (const child of nestDescendants(canvas, chrome)) removeSet.add(child)
  } else {
    removeSet.add(target)
    // Also remove paired minus button with same index.
    for (const btn of findRowButtons(canvas, root, minusRole)) {
      if ((btn as Tagged).umlRowIndex === index) removeSet.add(btn)
    }
  }

  for (const obj of removeSet) {
    canvas.remove(obj)
  }

  // Reindex remaining rows.
  findRows(canvas, root, rowRole).forEach((row, i) => {
    ;(row as Tagged).umlRowIndex = i
  })
  findRowButtons(canvas, root, minusRole).forEach((btn, i) => {
    ;(btn as Tagged).umlRowIndex = i
  })

  reflowUmlClassNodeDeferred(root)
  setUmlClassPlusVisible(root, true)
  return true
}

export type CreateUmlClassOptions = {
  name: string
  stereotype?: string
  abstract?: boolean
  attributes?: string[]
  operations?: string[]
  compartments?: UmlClassCompartment
  themeSlot: UmlClsThemeSlot
  shapeKind: string
  left?: number
  top?: number
  width?: number
  height?: number
}

/** Create a compartmented UML class as a design-frame tree on `canvas`. */
export function createUmlClassNode(
  canvas: Canvas,
  options: CreateUmlClassOptions
): UmlClassNode {
  const {
    name,
    stereotype,
    abstract: isAbstract = false,
    attributes = ['+ id: string'],
    operations = ['+ save(): void'],
    compartments = 3,
    themeSlot,
    shapeKind,
    left = 80,
    top = 80,
  } = options

  const pair = UML_CLS_THEME[themeSlot]
  const attrs = attributes.length ? attributes : ['+ property: Type']
  const ops = compartments === 3 ? (operations.length ? operations : ['+ method(): void']) : []

  const spec = buildUmlClassSpec({
    name,
    stereotype,
    abstract: isAbstract,
    attributes: attrs,
    operations: ops,
    compartments,
    themeSlot,
    stroke: pair.stroke,
    headerFill: pair.fill,
  })

  const { root } = buildDesignComposition(canvas, spec, {
    left,
    top,
    selectRoot: true,
    stamp: stampUmlTheme(themeSlot),
  })

  // Root is the connectable node, not an authored part.
  ;(root as Tagged).umlClassPart = false

  markConnectable(root, shapeKind)
  const node = root as UmlClassNode
  node.umlClassNode = true
  node.compoundNode = true
  node.umlClassSlot = themeSlot
  node.umlClassCompartments = compartments
  node.umlClassStereotype = stereotype
  node.umlClassName = name
  node.umlClassAbstract = isAbstract
  node.themeFamily = 'umlCls'
  node.themeSlot = themeSlot
  node.umlClassAttributes = attrs
  node.umlClassOperations = ops

  // Wire empty-restore placeholders without wiping real default row text.
  for (const row of findRows(canvas, root, 'propRow')) {
    wireRowPlaceholder(row, '+ property: Type')
  }
  for (const row of findRows(canvas, root, 'methodRow')) {
    wireRowPlaceholder(row, '+ method(): void')
  }

  decorateControlGlyphs(canvas, root, pair.stroke)
  attachUmlClassBehavior(root)
  reflowUmlClassNodeDeferred(root)
  setUmlClassPlusVisible(root, false)

  return node
}

/** Simple / primitive single-label round rect (no compartments) — still a Group. */
export function createUmlSimpleClassNode(options: {
  name: string
  stereotype?: string
  themeSlot: 'simple' | 'primitive'
  shapeKind: string
  left?: number
  top?: number
  width?: number
  height?: number
}): UmlClassNode {
  const {
    name,
    stereotype,
    themeSlot,
    shapeKind,
    left = 80,
    top = 80,
    width = 160,
    height = 48,
  } = options
  const pair = UML_CLS_THEME[themeSlot]
  const shape = geoUmlRoundRect(width, height, {
    fill: pair.fill,
    stroke: pair.stroke,
    strokeWidth: 2,
  })
  const labels: FabricObject[] = []
  if (stereotype) {
    labels.push(
      new Textbox(`«${stereotype}»`, {
        left: 8,
        top: 4,
        width: width - 16,
        fontSize: 10,
        fontStyle: 'italic',
        textAlign: 'center',
        fill: THEME.ink,
        editable: true,
        originX: 'left',
        originY: 'top',
      })
    )
  }
  labels.push(
    new Textbox(name, {
      left: 8,
      top: stereotype ? 20 : 12,
      width: width - 16,
      fontSize: 13,
      fontWeight: 'bold',
      textAlign: 'center',
      fill: THEME.ink,
      editable: true,
      originX: 'left',
      originY: 'top',
    })
  )
  for (const label of labels) {
    Object.assign(label, { themeFamily: 'umlCls', themeSlot, themeRole: 'label' })
  }
  Object.assign(shape, { themeFamily: 'umlCls', themeSlot })

  const group = new Group([shape, ...labels], {
    left,
    top,
    width,
    height,
    subTargetCheck: true,
    interactive: false,
    objectCaching: false,
    layoutManager: new LayoutManager(new FixedLayout()),
  }) as unknown as UmlClassNode

  markConnectable(group, shapeKind)
  group.umlClassNode = true
  group.compoundNode = true
  group.umlClassSlot = themeSlot
  group.umlClassCompartments = 2
  group.umlClassName = name
  group.umlClassStereotype = stereotype
  group.themeFamily = 'umlCls'
  group.themeSlot = themeSlot
  return group
}

function exitUmlTextEditing(textbox: Textbox) {
  if (!textbox.isEditing) return
  textbox.exitEditing()
  // Ensure the hidden textarea blurs even if Fabric kept focus.
  const hidden = (textbox as Textbox & { hiddenTextarea?: HTMLTextAreaElement | null })
    .hiddenTextarea
  hidden?.blur()
}

export function enterUmlClassTextEdit(canvas: Canvas, root: UmlClassNode, textbox: Textbox) {
  if (textbox.isEditing) return

  // Exit any other in-progress UML text edit first.
  for (const obj of canvas.getObjects()) {
    if (obj instanceof Textbox && obj.isEditing && obj !== textbox) {
      exitUmlTextEditing(obj)
    }
  }

  clearPlaceholderOnEdit(textbox as PlaceholderTextbox)
  // Temporarily interactive so Fabric can host the edit session.
  textbox.set({
    selectable: true,
    evented: true,
    editable: true,
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    hasBorders: false,
  })

  // Fabric maps Esc/Tab → exitEditing; map Enter the same way (no newline in UML fields).
  const keyed = textbox as Textbox & {
    keysMap?: Record<number, string>
    keysMapRtl?: Record<number, string>
  }
  keyed.keysMap = { ...(keyed.keysMap ?? {}), 13: 'exitEditing' }
  keyed.keysMapRtl = { ...(keyed.keysMapRtl ?? {}), 13: 'exitEditing' }

  canvas.discardActiveObject()
  canvas.setActiveObject(textbox)
  canvas.requestRenderAll()

  requestAnimationFrame(() => {
    if (!textbox.canvas) return

    // Click-away: Fabric discardActiveObject does NOT exit editing, and the
    // TextEditingManager click handler can keep the hidden textarea focused.
    // Exit on any pointerdown outside the hidden textarea.
    const handlePointerDown = (e: PointerEvent) => {
      if (!textbox.isEditing) return
      const hidden = (textbox as Textbox & { hiddenTextarea?: HTMLTextAreaElement | null })
        .hiddenTextarea
      const target = e.target as Node | null
      if (hidden && target && (target === hidden || hidden.contains(target))) {
        return
      }
      exitUmlTextEditing(textbox)
    }

    const handleExit = () => {
      textbox.off('editing:exited', handleExit)
      document.removeEventListener('pointerdown', handlePointerDown, true)
      syncSerializedRows(canvas, root)
      // Sync place → freeze → sync so nest offsets match final geometry (avoids
      // left-shift until the next root drag).
      reflowUmlClassNode(root)
      if (root.canvas) {
        canvas.setActiveObject(root)
        setUmlClassPlusVisible(root, true)
        canvas.requestRenderAll()
      }
    }

    textbox.on('editing:exited', handleExit)
    document.addEventListener('pointerdown', handlePointerDown, true)

    textbox.enterEditing()
    textbox.selectAll()
    canvas.requestRenderAll()
  })
}

/** Redirect deep selection to the UML root (unless a textbox is being edited). */
const redirectUmlClassChildSelection = (canvas: Canvas) => {
  const active = canvas.getActiveObject()
  if (!active || isUmlClassNode(active)) return
  const root = getConnectableRoot(canvas, active)
  if (!root || !isUmlClassNode(root) || root instanceof Group) return
  if (active instanceof Textbox && active.isEditing) return
  // Control frames should never stay selected.
  canvas.setActiveObject(root)
  canvas.requestRenderAll()
}

function hitControlAt(canvas: Canvas, root: UmlClassNode, opt: TPointerEventInfo) {
  const pointer = canvas.getScenePoint(opt.e)
  const candidates = nestDescendants(canvas, root).filter((obj) => {
    const role = (obj as Tagged).umlClassRole
    return (
      (role === 'plusProp' ||
        role === 'plusMethod' ||
        role === 'minusProp' ||
        role === 'minusMethod') &&
      obj.visible !== false &&
      obj.evented
    )
  })
  for (const obj of candidates) {
    obj.setCoords()
    if (obj.containsPoint(pointer)) return obj as Tagged
  }
  // Also accept opt.target when it's a control (or walk glyph → parent frame).
  let t = opt.target as (Tagged & { umlControlGlyph?: boolean }) | undefined
  if (t?.umlControlGlyph) {
    const parentId = (t as NestedObject).parentId
    t = parentId
      ? (canvas.getObjects().find((o) => (o as NestedObject).objectId === parentId) as
          | Tagged
          | undefined)
      : undefined
  }
  if (t && isUmlControlRole(t.umlClassRole)) return t
  return null
}

function resolveUmlRootFromTarget(
  canvas: Canvas,
  target: FabricObject | null | undefined
): UmlClassNode | null {
  if (!target) return null
  if (isUmlClassNode(target) && !(target instanceof Group)) return target
  const root = getConnectableRoot(canvas, target)
  if (root && isUmlClassNode(root) && !(root instanceof Group)) return root
  return null
}

function slotShowsRowControls(root: UmlClassNode) {
  return (
    root.umlClassSlot === 'class' ||
    root.umlClassSlot === 'interface' ||
    root.umlClassSlot === 'enumeration' ||
    root.umlClassSlot === 'structured'
  )
}

function findEditingUmlTextbox(canvas: Canvas): Textbox | null {
  for (const obj of canvas.getObjects()) {
    if (!(obj instanceof Textbox) || !obj.isEditing) continue
    if (resolveUmlRootFromTarget(canvas, obj)) return obj
  }
  return null
}

/** Editing + hover/selection-gated + / − controls for design-frame UML class nodes. */
export function setupUmlClassEditing(canvas: Canvas) {
  let hoveredRoot: UmlClassNode | null = null

  const syncPlusVisibility = () => {
    const active = canvas.getActiveObject()
    for (const object of canvas.getObjects()) {
      if (!isUmlClassNode(object) || object instanceof Group) continue
      const related =
        object === active ||
        object === hoveredRoot ||
        (active != null && getConnectableRoot(canvas, active) === object)
      setUmlClassPlusVisible(object, Boolean(related && slotShowsRowControls(object)))
    }
  }

  const onSel = () => {
    // If selection left an editing UML textbox, force-exit text mode.
    const editing = findEditingUmlTextbox(canvas)
    const active = canvas.getActiveObject()
    if (editing && active !== editing) {
      exitUmlTextEditing(editing)
    }
    redirectUmlClassChildSelection(canvas)
    syncPlusVisibility()
  }

  const onMouseMove = (opt: TPointerEventInfo) => {
    const next = resolveUmlRootFromTarget(canvas, opt.target as FabricObject | undefined)
    if (next === hoveredRoot) return
    hoveredRoot = next
    syncPlusVisibility()
  }

  const onDblClick = (opt: TPointerEventInfo) => {
    const target = opt.target
    if (!target) return
    const root = resolveUmlRootFromTarget(canvas, target)
    if (!root) return

    let textbox: Textbox | null = null
    if (
      target instanceof Textbox &&
      ((target as Tagged).umlClassRole === 'stereotype' ||
        (target as Tagged).umlClassRole === 'name' ||
        (target as Tagged).umlClassRole === 'propRow' ||
        (target as Tagged).umlClassRole === 'methodRow')
    ) {
      textbox = target
    } else {
      const pointer = canvas.getScenePoint(opt.e)
      textbox =
        nestDescendants(canvas, root).find((obj): obj is Textbox => {
          if (!(obj instanceof Textbox)) return false
          const role = (obj as Tagged).umlClassRole
          if (
            role !== 'stereotype' &&
            role !== 'name' &&
            role !== 'propRow' &&
            role !== 'methodRow'
          ) {
            return false
          }
          obj.setCoords()
          return obj.containsPoint(pointer)
        }) ?? null
    }
    if (!textbox) return
    enterUmlClassTextEdit(canvas, root, textbox)
  }

  const onDown = (opt: TPointerEventInfo) => {
    const target = opt.target as FabricObject | undefined

    // Click-away (or click on another part of the node) exits text mode.
    const editing = findEditingUmlTextbox(canvas)
    if (editing && target !== editing) {
      exitUmlTextEditing(editing)
    }

    if (!target) return

    let root = resolveUmlRootFromTarget(canvas, target)
    if (!root) {
      const active = canvas.getActiveObject()
      if (active && isUmlClassNode(active) && !(active instanceof Group)) {
        root = active
      } else {
        return
      }
    }

    const hit = hitControlAt(canvas, root, opt)
    if (!hit?.umlClassRole) return

    opt.e?.preventDefault?.()
    opt.e?.stopPropagation?.()

    const role = hit.umlClassRole
    if (role === 'plusProp') addUmlClassRow(root, 'attr')
    else if (role === 'plusMethod') addUmlClassRow(root, 'op')
    else if (role === 'minusProp' || role === 'minusMethod') {
      const index =
        typeof hit.umlRowIndex === 'number'
          ? hit.umlRowIndex
          : (() => {
              const parentId = (hit as NestedObject).parentId
              if (!parentId) return -1
              const chrome = canvas
                .getObjects()
                .find((o) => (o as NestedObject).objectId === parentId)
              return typeof (chrome as Tagged | undefined)?.umlRowIndex === 'number'
                ? ((chrome as Tagged).umlRowIndex as number)
                : -1
            })()
      if (index >= 0) {
        removeUmlClassRow(root, role === 'minusProp' ? 'attr' : 'op', index)
      }
    }

    canvas.setActiveObject(root)
    hoveredRoot = root
    setUmlClassPlusVisible(root, true)
    canvas.requestRenderAll()
  }

  canvas.on('selection:created', onSel)
  canvas.on('selection:updated', onSel)
  canvas.on('selection:cleared', onSel)
  canvas.on('mouse:move', onMouseMove)
  canvas.on('mouse:dblclick', onDblClick)
  canvas.on('mouse:down', onDown)

  return () => {
    canvas.off('selection:created', onSel)
    canvas.off('selection:updated', onSel)
    canvas.off('selection:cleared', onSel)
    canvas.off('mouse:move', onMouseMove)
    canvas.off('mouse:dblclick', onDblClick)
    canvas.off('mouse:down', onDown)
  }
}

/** No-op kept for callers that dumped FixedLayout blur diagnostics. */
export function dumpUmlClassBlurState(_group?: FabricObject, _reason?: string) {
  // FixedLayout chrome path removed.
}

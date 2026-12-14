import { FabricObject, Point, Rect, Textbox } from 'fabric'
import { getPlaygroundSettings } from '@/components/fabric-helper/playground-settings'

/** fixed keeps the box. grow-width is unwrapped text that widens to the right. grow-height wraps and grows down. */
export type TextSizing = 'fixed' | 'grow-width' | 'grow-height'
export type VerticalAlign = 'top' | 'middle' | 'bottom'
export type AxisSizeMode = 'fixed' | 'hug' | 'fill'

export type TextHost = Textbox & {
  textSizing?: TextSizing
  verticalAlign?: VerticalAlign
  clipContent?: boolean
  shapeKind?: string
  axisSize?: {
    widthMode?: AxisSizeMode
    heightMode?: AxisSizeMode
    minWidth?: number | null
    maxWidth?: number | null
    minHeight?: number | null
    maxHeight?: number | null
  }
}

/** Map textSizing ↔ Fixed/Hug axis modes (Fill is only meaningful inside auto-layout). */
export function axisModesForTextSizing(sizing: TextSizing): {
  widthMode: AxisSizeMode
  heightMode: AxisSizeMode
} {
  if (sizing === 'grow-width') return { widthMode: 'hug', heightMode: 'hug' }
  if (sizing === 'fixed') return { widthMode: 'fixed', heightMode: 'fixed' }
  return { widthMode: 'fixed', heightMode: 'hug' }
}

/**
 * Stamp playground default textSizing + axis modes, bind live resize, and apply once.
 * Used by T-tool drag-create, double-click, and sidebar addTextbox.
 */
export function stampDesignTextboxDefaults(textbox: Textbox) {
  if (!isDesignTextbox(textbox)) return
  const host = textbox as TextHost
  const sizing = getPlaygroundSettings().designDefaultTextSizing
  const axis = axisModesForTextSizing(sizing)
  host.textSizing = sizing
  host.axisSize = {
    ...host.axisSize,
    widthMode: axis.widthMode,
    heightMode: axis.heightMode,
  }
  bindTextSizing(textbox)
  applyTextSizing(textbox)
}

const PROPS = ['textSizing', 'verticalAlign', 'clipContent'] as const

function registerTextProperties() {
  const current = FabricObject.customProperties ?? []
  FabricObject.customProperties = Array.from(new Set([...current, ...PROPS]))
}

registerTextProperties()

let patched = false

/** Shift text inside a fixed box for vertical alignment. */
export function ensureTextLayout() {
  if (patched) return
  patched = true
  const proto = Textbox.prototype as Textbox & { _getTopOffset: () => number }
  const original = proto._getTopOffset
  proto._getTopOffset = function (this: TextHost) {
    const base = original.call(this)
    const align = this.verticalAlign ?? 'top'
    if (align === 'top') return base
    const extra = (this.height ?? 0) - this.calcTextHeight()
    if (extra <= 1) return base
    if (align === 'middle') return base + extra / 2
    return base + extra
  }
}

ensureTextLayout()

export function isDesignTextbox(object: FabricObject | null | undefined): object is Textbox {
  if (!object) return false
  return (object as TextHost).shapeKind === 'textbox'
}

export function isTextObject(object: FabricObject | null | undefined) {
  if (!object) return false
  return object instanceof Textbox || object.type === 'textbox' || object.type === 'i-text' || object.type === 'text'
}

type SceneRect = { left: number; top: number; width: number; height: number }

/** Scene box used to clip a fixed textbox when clip content is on. */
export function textSceneClip(object: FabricObject): SceneRect | null {
  if (!isDesignTextbox(object)) return null
  const host = object as TextHost
  if (host.textSizing !== 'fixed' || !host.clipContent) return null
  const tl = object.getPointByOrigin('left', 'top')
  return {
    left: tl.x,
    top: tl.y,
    width: Math.max(1, object.getScaledWidth()),
    height: Math.max(1, object.getScaledHeight()),
  }
}

type ClipRect = Rect & { absolutePositioned?: boolean; __textBoxClip?: boolean }

/** Local clip that follows the text box. Leaves an absolute frame clip alone. */
export function installTextBoxClip(object: FabricObject) {
  if (!isDesignTextbox(object)) return
  const host = object as TextHost
  // Fixed always clips when asked; grow-height also clips so wrapped ERD name
  // cells cannot paint into neighboring columns.
  const wants =
    Boolean(host.clipContent) &&
    (host.textSizing === 'fixed' || host.textSizing === 'grow-height')
  const existing = object.clipPath as ClipRect | undefined
  if (!wants) {
    if (existing?.__textBoxClip) {
      object.clipPath = undefined
      object.dirty = true
    }
    return
  }
  if (existing?.absolutePositioned) return
  const clip = new Rect({
    width: object.width,
    height: object.height,
    originX: 'center',
    originY: 'center',
    left: 0,
    top: 0,
    strokeWidth: 0,
    evented: false,
    selectable: false,
  }) as ClipRect
  clip.__textBoxClip = true
  object.clipPath = clip
  object.dirty = true
}

function keepTopLeft(textbox: Textbox, mutate: () => void) {
  const tl = textbox.getPointByOrigin('left', 'top')
  mutate()
  textbox.setPositionByOrigin(new Point(tl.x, tl.y), 'left', 'top')
  textbox.setCoords()
}

function measureUnwrapped(textbox: Textbox) {
  textbox.set({ width: 1_000_000, scaleX: 1, scaleY: 1 })
  textbox.initDimensions()
  const width = Math.max(8, Math.ceil(textbox.calcTextWidth()))
  textbox.set({ width })
  textbox.initDimensions()
  const height = Math.max(8, Math.ceil(textbox.calcTextHeight()))
  return { width, height }
}

/**
 * Fabric Textbox widens to the longest word (`dynamicMinWidth`). For fill/fixed /
 * grow-height we must keep the assigned width and break long words so wrap works.
 */
function applyConstrainedWidth(textbox: Textbox, width: number, height?: number) {
  const w = Math.max(8, width)
  textbox.set({
    width: w,
    scaleX: 1,
    scaleY: 1,
    splitByGrapheme: true,
  })
  textbox.initDimensions()
  // initDimensions may expand width to dynamicMinWidth — pin it back.
  if (height != null) {
    textbox.set({ width: w, height: Math.max(8, height), scaleX: 1, scaleY: 1 })
  } else {
    textbox.set({ width: w, scaleX: 1, scaleY: 1 })
    textbox.initDimensions()
    textbox.set({ width: w, scaleX: 1, scaleY: 1 })
  }
}

/**
 * Recompute width and height from the text mode.
 * Assigned width/height win for axes the caller has already resolved (fill or fixed).
 */
export function applyTextSizing(
  textbox: Textbox,
  assigned?: { width?: number; height?: number }
) {
  if (!isDesignTextbox(textbox)) return
  ensureTextLayout()
  const host = textbox as TextHost
  const mode = host.textSizing ?? 'grow-height'
  const widthMode = host.axisSize?.widthMode
  textbox.set({ objectCaching: false })

  keepTopLeft(textbox, () => {
    if (mode === 'grow-width' && widthMode !== 'fill' && widthMode !== 'fixed') {
      textbox.set({ splitByGrapheme: false })
      const measured = measureUnwrapped(textbox)
      textbox.set({
        width: measured.width,
        height: measured.height,
        scaleX: 1,
        scaleY: 1,
      })
      return
    }

    const width = Math.max(8, assigned?.width ?? textbox.width ?? 80)
    if (mode === 'grow-height' || (mode !== 'fixed' && widthMode === 'fill')) {
      applyConstrainedWidth(textbox, width)
      return
    }

    const height = Math.max(8, assigned?.height ?? textbox.height ?? 24)
    applyConstrainedWidth(textbox, width, height)
  })
  installTextBoxClip(textbox)
}

/** Optional parent-layout hook (registered by design-layout to avoid a cycle). */
type TextSizingLayoutHook = (textbox: Textbox) => void
let textSizingLayoutHook: TextSizingLayoutHook | null = null

export function registerTextSizingLayoutHook(hook: TextSizingLayoutHook | null) {
  textSizingLayoutHook = hook
}

export function bindTextSizing(textbox: Textbox) {
  if (!isDesignTextbox(textbox)) return
  const host = textbox as TextHost & {
    __textSizingBound?: boolean
    __textSizingOnChanged?: () => void
  }
  // Re-bind when placeholders (or others) call `off('changed')` and wipe listeners.
  if (host.__textSizingOnChanged) {
    textbox.off('changed', host.__textSizingOnChanged)
  }
  const onChanged = () => {
    const sizing = host.textSizing ?? 'grow-height'
    const widthMode = host.axisSize?.widthMode
    const widthConstrained =
      sizing === 'grow-height' ||
      sizing === 'fixed' ||
      widthMode === 'fill' ||
      widthMode === 'fixed'
    applyTextSizing(
      textbox,
      widthConstrained ? { width: textbox.width ?? undefined } : undefined
    )
    // Fill/hug height need a parent reflow so assigned fill width sticks.
    textSizingLayoutHook?.(textbox)
  }
  host.__textSizingOnChanged = onChanged
  host.__textSizingBound = true
  textbox.on('changed', onChanged)
}

/**
 * A handle drag bakes scale into width and height first.
 * Width-only on auto width becomes auto height. Any height change becomes fixed size.
 */
export function applyTextScaleResize(
  textbox: Textbox,
  widthChanged: boolean,
  heightChanged: boolean
) {
  if (!isDesignTextbox(textbox)) return
  if (!widthChanged && !heightChanged) {
    applyTextSizing(textbox)
    return
  }
  const host = textbox as TextHost
  const mode = host.textSizing ?? 'grow-height'
  const axis = {
    widthMode: host.axisSize?.widthMode ?? (mode === 'grow-width' ? 'hug' : 'fixed'),
    heightMode: host.axisSize?.heightMode ?? (mode === 'fixed' ? 'fixed' : 'hug'),
  }
  if (heightChanged) {
    host.textSizing = 'fixed'
    host.axisSize = { ...host.axisSize, widthMode: widthChanged ? 'fixed' : axis.widthMode, heightMode: 'fixed' }
  } else if (mode === 'grow-width') {
    host.textSizing = 'grow-height'
    host.axisSize = { ...host.axisSize, widthMode: 'fixed', heightMode: 'hug' }
  } else {
    host.axisSize = { ...host.axisSize, widthMode: 'fixed', heightMode: axis.heightMode }
  }
  applyTextSizing(textbox)
}

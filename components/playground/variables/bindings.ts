import { Group, Point, type Canvas, type FabricObject } from 'fabric'
import {
  applyPartialLayout,
  getFrameLayout,
  setFrameLayout,
} from '@/components/playground/modes/design/design-layout'
import { isDesignFrame } from '@/components/playground/modes/design/design-frames'
import {
  applyEffectsToTarget,
  readEffectsState,
} from '@/components/fabric/sidebar/EffectsPanel'
import { colorFillToFabricPaint } from '@/components/fabric/sidebar/ColorField'
import { isTextObject, type TextHost } from '@/components/fabric-helper/text-sizing'
import type { ColorFill } from '@/components/color-fill'
import { asNumber, findVariableById } from './store'
import type {
  BoundFabricObject,
  DesignVariable,
  PropertyBindings,
  TextStyleValue,
} from './types'

export function fabricFontWeight(weight: number): string | number {
  if (weight === 400) return 'normal'
  if (weight === 700) return 'bold'
  return weight
}

export function applyTextStyleValue(object: FabricObject, style: TextStyleValue) {
  if (!isTextObject(object)) return false
  const text = object as TextHost
  text.set({
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: fabricFontWeight(style.fontWeight),
    lineHeight: style.lineHeight,
    charSpacing: style.letterSpacing,
  })
  return true
}

export function applyColourSetValue(
  object: FabricObject,
  propKey: 'fill' | 'stroke',
  fill: ColorFill,
) {
  const paint = colorFillToFabricPaint(fill, propKey === 'fill')
  object.set({ [propKey]: paint })
  return true
}

export function getPropertyBindings(object: FabricObject): PropertyBindings {
  const raw = (object as BoundFabricObject).propertyBindings
  if (!raw || typeof raw !== 'object') return {}
  return { ...raw }
}

export function setPropertyBinding(
  object: FabricObject,
  propKey: string,
  variableId: string | null
) {
  const next = getPropertyBindings(object)
  if (variableId) next[propKey] = variableId
  else delete next[propKey]
  ;(object as BoundFabricObject).propertyBindings =
    Object.keys(next).length > 0 ? next : undefined
}

export function getBoundVariableId(object: FabricObject, propKey: string): string | undefined {
  return getPropertyBindings(object)[propKey]
}

function walkObjects(objects: FabricObject[], visit: (object: FabricObject) => void) {
  for (const object of objects) {
    visit(object)
    if (object instanceof Group) {
      walkObjects(object.getObjects(), visit)
    }
  }
}

/** Apply a resolved value for a known binding key. */
export function applyBoundProperty(
  canvas: Canvas,
  object: FabricObject,
  propKey: string,
  raw: DesignVariable['value']
): boolean {
  if (propKey === 'textStyle' && raw && typeof raw === 'object' && 'fontFamily' in raw) {
    return applyTextStyleValue(object, raw as TextStyleValue)
  }
  if (
    (propKey === 'fill' || propKey === 'stroke') &&
    raw &&
    typeof raw === 'object' &&
    'fill' in raw &&
    'opacity' in raw
  ) {
    return applyColourSetValue(object, propKey, raw as ColorFill)
  }

  const n = asNumber(raw)

  if (isDesignFrame(object)) {
    switch (propKey) {
      case 'x': {
        if (n == null) return false
        const tl = object.getPointByOrigin('left', 'top')
        object.setPositionByOrigin(new Point(n, tl.y), 'left', 'top')
        object.setCoords()
        applyPartialLayout(canvas, object)
        return true
      }
      case 'y': {
        if (n == null) return false
        const tl = object.getPointByOrigin('left', 'top')
        object.setPositionByOrigin(new Point(tl.x, n), 'left', 'top')
        object.setCoords()
        applyPartialLayout(canvas, object)
        return true
      }
      case 'width': {
        if (n == null) return false
        const curW = Math.max(1, object.getScaledWidth())
        object.set({
          scaleX: (object.scaleX || 1) * (Math.max(1, n) / curW),
        })
        object.setCoords()
        setFrameLayout(object, { widthMode: 'fixed' })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'height': {
        if (n == null) return false
        const curH = Math.max(1, object.getScaledHeight())
        object.set({
          scaleY: (object.scaleY || 1) * (Math.max(1, n) / curH),
        })
        object.setCoords()
        setFrameLayout(object, { heightMode: 'fixed' })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'angle': {
        if (n == null) return false
        object.set({ angle: n })
        object.setCoords()
        return true
      }
      case 'columns': {
        if (n == null) return false
        setFrameLayout(object, { columns: Math.max(1, Math.round(n)) })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'gapX': {
        if (n == null) return false
        setFrameLayout(object, { gapX: n })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'gapY': {
        if (n == null) return false
        setFrameLayout(object, { gapY: n })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'paddingX': {
        if (n == null) return false
        setFrameLayout(object, { paddingX: n })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'paddingY': {
        if (n == null) return false
        setFrameLayout(object, { paddingY: n })
        applyPartialLayout(canvas, object)
        return true
      }
      case 'opacity': {
        if (n == null) return false
        // Number variables for opacity are 0–100 in the UI.
        object.set({ opacity: Math.min(100, Math.max(0, n)) / 100 })
        return true
      }
      case 'cornerRadius': {
        if (n == null) return false
        object.set({ rx: Math.max(0, n), ry: Math.max(0, n) })
        return true
      }
      case 'strokeWidth': {
        if (n == null) return false
        object.set({ strokeWidth: Math.max(0, n) })
        return true
      }
      default:
        break
    }
  }

  // Generic / vector / effects keys
  switch (propKey) {
    case 'left': {
      if (n == null) return false
      object.set({ left: n })
      object.setCoords()
      return true
    }
    case 'top': {
      if (n == null) return false
      object.set({ top: n })
      object.setCoords()
      return true
    }
    case 'width': {
      if (n == null) return false
      object.set({ width: Math.max(1, n), scaleX: 1 })
      object.setCoords()
      return true
    }
    case 'height': {
      if (n == null) return false
      object.set({ height: Math.max(1, n), scaleY: 1 })
      object.setCoords()
      return true
    }
    case 'strokeWidth': {
      if (n == null) return false
      object.set({ strokeWidth: Math.max(0, n) })
      return true
    }
    case 'opacity': {
      if (n == null) return false
      object.set({ opacity: Math.min(100, Math.max(0, n)) / 100 })
      return true
    }
    case 'angle': {
      if (n == null) return false
      object.set({ angle: n })
      object.setCoords()
      return true
    }
    case 'shadowBlur':
    case 'shadowOffsetX':
    case 'shadowOffsetY':
    case 'layerBlur':
    case 'rx': {
      if (n == null) return false
      const effects = readEffectsState(object)
      if (propKey === 'shadowBlur') effects.shadowBlur = Math.max(0, n)
      if (propKey === 'shadowOffsetX') effects.shadowOffsetX = n
      if (propKey === 'shadowOffsetY') effects.shadowOffsetY = n
      if (propKey === 'layerBlur') effects.blur = Math.max(0, n)
      if (propKey === 'rx') effects.cornerRadius = Math.max(0, n)
      applyEffectsToTarget(object, effects)
      return true
    }
    case 'color': {
      if (typeof raw !== 'string') return false
      object.set({ fill: raw })
      return true
    }
    default:
      return false
  }
}

/** Re-apply every binding on the canvas after variable definitions change. */
export function reapplyAllBindings(canvas: Canvas, variables: DesignVariable[]) {
  walkObjects(canvas.getObjects(), (object) => {
    const bindings = getPropertyBindings(object)
    for (const [propKey, varId] of Object.entries(bindings)) {
      const variable = findVariableById(variables, varId)
      if (!variable) continue
      applyBoundProperty(canvas, object, propKey, variable.value)
    }
  })
  canvas.requestRenderAll()
}

const PROP_LABELS: Record<string, string> = {
  x: 'X',
  y: 'Y',
  left: 'X',
  top: 'Y',
  width: 'Width',
  height: 'Height',
  angle: 'Angle',
  gapX: 'Gap X',
  gapY: 'Gap Y',
  paddingX: 'Padding X',
  paddingY: 'Padding Y',
  columns: 'Columns',
  opacity: 'Opacity',
  cornerRadius: 'Radius',
  strokeWidth: 'Stroke width',
  fill: 'Fill',
  stroke: 'Stroke',
  textStyle: 'Typography',
  shadowBlur: 'Shadow blur',
  shadowOffsetX: 'Shadow X',
  shadowOffsetY: 'Shadow Y',
  layerBlur: 'Layer blur',
  rx: 'Radius',
}

export function propLabel(key: string) {
  return PROP_LABELS[key] ?? key
}

export type VariableUsage = {
  object: FabricObject
  label: string
  props: string[]
}

/** Objects on the canvas whose propertyBindings reference this variable. */
export function listVariableUsages(canvas: Canvas, variableId: string): VariableUsage[] {
  const out: VariableUsage[] = []
  walkObjects(canvas.getObjects(), (object) => {
    const props = Object.entries(getPropertyBindings(object))
      .filter(([, id]) => id === variableId)
      .map(([key]) => key)
    if (props.length === 0) return
    const named = (object as { name?: string }).name?.trim()
    const label = named || (isDesignFrame(object) ? 'Frame' : object.type || 'Object')
    out.push({ object, label, props })
  })
  return out
}

/** Remove bindings that point at a deleted variable id. */
export function clearBindingsToVariable(canvas: Canvas, variableId: string) {
  walkObjects(canvas.getObjects(), (object) => {
    const bindings = getPropertyBindings(object)
    let changed = false
    for (const [key, id] of Object.entries(bindings)) {
      if (id === variableId) {
        delete bindings[key]
        changed = true
      }
    }
    if (changed) {
      ;(object as BoundFabricObject).propertyBindings =
        Object.keys(bindings).length > 0 ? bindings : undefined
    }
  })
}

export function readLayoutNumber(
  object: FabricObject,
  key: 'gapX' | 'gapY' | 'paddingX' | 'paddingY' | 'columns'
): number {
  const layout = getFrameLayout(object)
  return layout[key]
}

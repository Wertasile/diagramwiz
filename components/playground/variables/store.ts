import {
  createColorFill,
  createStop,
  type ColorFill,
  type ColorFillMode,
  type GradientStop,
} from '@/components/color-fill'
import {
  DEFAULT_VALUE_FOR_TYPE,
  VARIABLE_TYPES,
  type DesignVariable,
  type TextStyleValue,
  type VariableType,
} from './types'

function newId() {
  return `var_${Math.random().toString(36).slice(2, 10)}`
}

export function createVariable(
  partial?: Partial<Pick<DesignVariable, 'name' | 'type' | 'value'>>
): DesignVariable {
  const type: VariableType = partial?.type && VARIABLE_TYPES.includes(partial.type)
    ? partial.type
    : 'number'
  return {
    id: newId(),
    name: (partial?.name ?? 'variable').trim() || 'variable',
    type,
    value: (partial?.value !== undefined
      ? coerceValue(type, partial.value)
      : DEFAULT_VALUE_FOR_TYPE[type]) as never,
  } as DesignVariable
}

export function findVariableById(
  variables: DesignVariable[],
  id: string | undefined | null
): DesignVariable | undefined {
  if (!id) return undefined
  return variables.find((v) => v.id === id)
}

export function filterVariables(
  variables: DesignVariable[],
  opts: { query?: string; type?: VariableType | VariableType[] } = {}
): DesignVariable[] {
  const q = opts.query?.trim().toLowerCase() ?? ''
  const types = opts.type
    ? Array.isArray(opts.type)
      ? opts.type
      : [opts.type]
    : null
  return variables.filter((v) => {
    if (types && !types.includes(v.type)) return false
    if (q && !v.name.toLowerCase().includes(q)) return false
    return true
  })
}

export function updateVariable(
  variables: DesignVariable[],
  id: string,
  patch: Partial<Pick<DesignVariable, 'name' | 'type' | 'value'>>
): DesignVariable[] {
  return variables.map((v) => {
    if (v.id !== id) return v
    const nextType = patch.type && VARIABLE_TYPES.includes(patch.type) ? patch.type : v.type
    let nextValue = patch.value !== undefined ? patch.value : v.value
    if (patch.type && patch.type !== v.type && patch.value === undefined) {
      nextValue = DEFAULT_VALUE_FOR_TYPE[nextType]
    }
    return {
      ...v,
      name: patch.name !== undefined ? patch.name.trim() || v.name : v.name,
      type: nextType,
      value: coerceValue(nextType, nextValue),
    } as DesignVariable
  })
}

export function deleteVariable(variables: DesignVariable[], id: string): DesignVariable[] {
  return variables.filter((v) => v.id !== id)
}

function coerceTextStyle(value: unknown): TextStyleValue {
  const fallback = DEFAULT_VALUE_FOR_TYPE['text-style']
  if (!value || typeof value !== 'object') return { ...fallback }
  const rec = value as Record<string, unknown>
  const fontSize = Number(rec.fontSize)
  const fontWeight = Number(rec.fontWeight)
  const lineHeight = Number(rec.lineHeight)
  const letterSpacing = Number(rec.letterSpacing)
  return {
    fontFamily:
      typeof rec.fontFamily === 'string' && rec.fontFamily.trim()
        ? rec.fontFamily.trim()
        : fallback.fontFamily,
    fontSize: Number.isFinite(fontSize) && fontSize > 0 ? fontSize : fallback.fontSize,
    fontWeight: Number.isFinite(fontWeight) && fontWeight > 0 ? fontWeight : fallback.fontWeight,
    lineHeight: Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight : fallback.lineHeight,
    letterSpacing: Number.isFinite(letterSpacing) ? letterSpacing : fallback.letterSpacing,
  }
}

function coerceStops(raw: unknown): GradientStop[] {
  if (!Array.isArray(raw)) return []
  const out: GradientStop[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const rec = entry as Record<string, unknown>
    if (typeof rec.color !== 'string' || !rec.color.trim()) continue
    out.push(
      createStop({
        id: typeof rec.id === 'string' ? rec.id : undefined,
        color: rec.color,
        opacity: typeof rec.opacity === 'number' ? rec.opacity : 100,
        position: typeof rec.position === 'number' ? rec.position : 0,
      }),
    )
  }
  return out
}

function coerceColourSet(value: unknown): ColorFill {
  if (!value || typeof value !== 'object') return createColorFill()
  const rec = value as Record<string, unknown>
  const modes: ColorFillMode[] = ['solid', 'linear', 'radial', 'angular', 'diamond']
  const fill = modes.includes(rec.fill as ColorFillMode)
    ? (rec.fill as ColorFillMode)
    : 'solid'
  const opacity = Number(rec.opacity)
  const angle = Number(rec.angle)
  return createColorFill({
    color:
      rec.color === null
        ? null
        : typeof rec.color === 'string'
          ? rec.color
          : '#000000',
    opacity: Number.isFinite(opacity) ? opacity : 100,
    fill,
    stops: coerceStops(rec.stops),
    angle: Number.isFinite(angle) ? angle : 135,
  })
}

export function coerceValue(
  type: VariableType,
  value: unknown
): DesignVariable['value'] {
  switch (type) {
    case 'number': {
      const n = typeof value === 'number' ? value : Number(value)
      return Number.isFinite(n) ? n : 0
    }
    case 'boolean':
      return Boolean(value)
    case 'color': {
      if (typeof value === 'string' && value.trim()) return value.trim()
      return '#000000'
    }
    case 'string':
      return value == null ? '' : String(value)
    case 'text-style':
      return coerceTextStyle(value)
    case 'colour-set':
      return coerceColourSet(value)
  }
}

export function sanitizeVariables(raw: unknown): DesignVariable[] {
  if (!Array.isArray(raw)) return []
  const out: DesignVariable[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const rec = entry as Record<string, unknown>
    const type = VARIABLE_TYPES.includes(rec.type as VariableType)
      ? (rec.type as VariableType)
      : null
    if (!type) continue
    const id = typeof rec.id === 'string' && rec.id ? rec.id : newId()
    const name =
      typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : 'variable'
    out.push({
      id,
      name,
      type,
      value: coerceValue(type, rec.value),
    } as DesignVariable)
  }
  return out
}

export function asNumber(value: DesignVariable['value']): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  return null
}

export function uniqueVariableName(variables: DesignVariable[], base: string) {
  let name = base
  let i = 1
  const names = new Set(variables.map((v) => v.name.toLowerCase()))
  while (names.has(name.toLowerCase())) {
    name = `${base} ${i++}`
  }
  return name
}

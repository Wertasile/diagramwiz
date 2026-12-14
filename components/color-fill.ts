export type Rgb = { r: number; g: number; b: number }
export type Hsv = { h: number; s: number; v: number }
export type ColorFillMode = 'solid' | 'linear' | 'radial' | 'angular' | 'diamond'
export type ColorFormat = 'hex' | 'rgb' | 'hsl'

export type GradientStop = {
  id: string
  color: string
  opacity: number
  position: number
}

export type ColorFill = {
  color: string | null
  opacity: number
  fill: ColorFillMode
  stops: GradientStop[]
  angle: number
}

export const COLOR_FORMATS: { value: ColorFormat; label: string }[] = [
  { value: 'hex', label: 'Hex' },
  { value: 'rgb', label: 'RGB' },
  { value: 'hsl', label: 'HSL' },
]

export const COLOR_FILL_TYPES: { value: 'solid' | 'gradient'; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'gradient', label: 'Gradient' },
]

export const COLOR_FILL_MODES: { value: ColorFillMode; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
  { value: 'angular', label: 'Angular' },
  { value: 'diamond', label: 'Diamond' },
]

export function clampPercent(n: number) {
  return Math.min(100, Math.max(0, Math.round(Number.isFinite(n) ? n : 0)))
}

export function isGradientFill(fill: ColorFillMode) {
  return fill !== 'solid'
}

function clampByte(n: number) {
  return Math.min(255, Math.max(0, Math.round(n)))
}

export function hexToRgb(hex: string): Rgb {
  const raw = hex.replace('#', '').trim()
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw.slice(0, 6)
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 0, g: 0, b: 0 }
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

export function rgbToHex({ r, g, b }: Rgb) {
  const to = (n: number) => clampByte(n).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

export function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

export function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const c = v * s
  const hh = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hh % 2) - 1))
  let r = 0
  let g = 0
  let b = 0
  if (hh < 1) [r, g, b] = [c, x, 0]
  else if (hh < 2) [r, g, b] = [x, c, 0]
  else if (hh < 3) [r, g, b] = [0, c, x]
  else if (hh < 4) [r, g, b] = [0, x, c]
  else if (hh < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const m = v - c
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 }
}

export function fillInputHex(color: string | null | undefined, accent: string) {
  if (!color) return accent
  return rgbToHex(hexToRgb(color))
}

export function formatColorValue(rgb: Rgb, format: ColorFormat) {
  if (format === 'rgb') return `rgb(${clampByte(rgb.r)}, ${clampByte(rgb.g)}, ${clampByte(rgb.b)})`
  if (format === 'hsl') {
    const { h, s, v } = rgbToHsv(rgb)
    const l = v * (1 - s / 2)
    const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l)
    return `hsl(${Math.round(h)}, ${Math.round(sl * 100)}%, ${Math.round(l * 100)}%)`
  }
  return rgbToHex(rgb)
}

export function parseColorInput(raw: string, format: ColorFormat): Rgb | null {
  const text = raw.trim()
  if (format === 'hex' || text.startsWith('#')) {
    const body = text.replace('#', '')
    if (!/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(body)) return null
    return hexToRgb(body)
  }
  const nums = text.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
  if (nums.length < 3) return null
  if (format === 'hsl' || text.toLowerCase().startsWith('hsl')) {
    const h = nums[0]
    const s = nums[1] / 100
    const l = nums[2] / 100
    const a = s * Math.min(l, 1 - l)
    const f = (n: number) => {
      const k = (n + h / 30) % 12
      return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    }
    return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 }
  }
  return { r: nums[0], g: nums[1], b: nums[2] }
}

let stopSeq = 0
export function createStop(partial: Partial<GradientStop> & { color: string }): GradientStop {
  stopSeq += 1
  return {
    id: partial.id ?? `stop-${stopSeq}`,
    color: partial.color,
    opacity: clampPercent(partial.opacity ?? 100),
    position: clampPercent(partial.position ?? 0),
  }
}

export function defaultStops(color: string | null, accent: string, _opacity = 100): GradientStop[] {
  const base = fillInputHex(color, accent)
  return [
    createStop({ id: 'stop-a', color: base, position: 0, opacity: 100 }),
    createStop({ id: 'stop-b', color: '#ffffff', position: 100, opacity: 100 }),
  ]
}

export function reverseStops(stops: GradientStop[]) {
  return stops.map((stop) => ({ ...stop, position: clampPercent(100 - stop.position) }))
}

export function createColorFill(partial: Partial<ColorFill> = {}): ColorFill {
  return {
    color: partial.color ?? '#000000',
    opacity: clampPercent(partial.opacity ?? 100),
    fill: partial.fill ?? 'solid',
    stops: partial.stops ?? [],
    angle: partial.angle ?? 135,
  }
}

export function colorFillLabel(value: ColorFill) {
  if (!value.color && !isGradientFill(value.fill)) return 'None'
  if (!isGradientFill(value.fill)) return fillInputHex(value.color, '#000000').toUpperCase()
  return COLOR_FILL_MODES.find((mode) => mode.value === value.fill)?.label ?? 'Gradient'
}

function stopCss(stops: GradientStop[], accent: string) {
  return [...stops]
    .sort((a, b) => a.position - b.position)
    .map((stop) => {
      const { r, g, b } = hexToRgb(fillInputHex(stop.color, accent))
      return `rgba(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}, ${stop.opacity / 100}) ${stop.position}%`
    })
    .join(', ')
}

export function colorFillSwatch(value: ColorFill, accent: string) {
  const hex = fillInputHex(value.color, accent)
  const { r, g, b } = hexToRgb(hex)
  if (!isGradientFill(value.fill)) {
    return `rgba(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}, ${value.opacity / 100})`
  }
  const stops = value.stops.length >= 2 ? value.stops : defaultStops(value.color, accent)
  const paint = stopCss(stops, accent)
  if (value.fill === 'radial' || value.fill === 'diamond') {
    return `radial-gradient(${value.fill === 'diamond' ? 'farthest-corner' : 'circle'}, ${paint})`
  }
  if (value.fill === 'angular') return `conic-gradient(from ${value.angle}deg, ${paint})`
  return `linear-gradient(${value.angle}deg, ${paint})`
}

export function paintToColorFill(paint: string): ColorFill {
  const text = paint.trim()
  if (!text || text === 'transparent' || text === 'none') {
    return createColorFill({ color: null, opacity: 0 })
  }
  const rgba = text.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+))?\s*\)/i)
  if (rgba) {
    const hex = rgbToHex({ r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]) })
    const opacity = rgba[4] != null ? clampPercent(parseFloat(rgba[4]) * 100) : 100
    return createColorFill({ color: hex, opacity })
  }
  return createColorFill({ color: rgbToHex(hexToRgb(text)), opacity: 100 })
}

/** Solid paint string for fabric properties. Gradients are handled by the caller. */
export function colorFillToCss(value: ColorFill, accent = '#000000') {
  if (!value.color || value.opacity <= 0) return 'transparent'
  const hex = fillInputHex(value.color, accent)
  if (value.opacity >= 100) return hex
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}, ${(value.opacity / 100).toFixed(3)})`
}

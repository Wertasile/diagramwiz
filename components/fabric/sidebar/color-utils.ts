export type Rgb = { r: number; g: number; b: number }
export type Hsl = { h: number; s: number; l: number }

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function hexToRgb(hex: string): Rgb | null {
  const raw = hex.replace('#', '').trim()
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const to = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return { h: h * 360, s: s * 100, l: l * 100 }
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hh = ((h % 360) + 360) % 360
  const ss = clamp(s, 0, 100) / 100
  const ll = clamp(l, 0, 100) / 100
  if (ss === 0) {
    const v = Math.round(ll * 255)
    return { r: v, g: v, b: v }
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss
  const p = 2 * ll - q
  const hue2rgb = (t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  return {
    r: Math.round(hue2rgb(hh / 360 + 1 / 3) * 255),
    g: Math.round(hue2rgb(hh / 360) * 255),
    b: Math.round(hue2rgb(hh / 360 - 1 / 3) * 255),
  }
}

export function normalizeHex(value: string): string {
  const rgb = hexToRgb(value)
  return rgb ? rgbToHex(rgb) : '#000000'
}

export type GradientType = 'solid' | 'linear' | 'radial' | 'angular' | 'diamond'

export type FillValue =
  | { kind: 'solid'; color: string }
  | {
      kind: 'gradient'
      type: 'linear' | 'radial' | 'angular' | 'diamond'
      angle: number
      stops: { offset: number; color: string }[]
    }

export function parseFillValue(fill: unknown): FillValue {
  if (typeof fill === 'string') return { kind: 'solid', color: normalizeHex(fill) }
  if (fill && typeof fill === 'object' && 'colorStops' in (fill as object)) {
    const g = fill as {
      type?: string
      angle?: number
      coords?: { x1?: number; y1?: number; x2?: number; y2?: number; r1?: number; r2?: number }
      colorStops?: Record<string, string> | { offset: number; color: string }[]
    }
    const stops = Array.isArray(g.colorStops)
      ? g.colorStops
      : Object.entries(g.colorStops ?? {}).map(([offset, color]) => ({
          offset: Number(offset),
          color: String(color),
        }))
    const fromCoords = Math.round(
      (Math.atan2((g.coords?.y2 ?? 1) - (g.coords?.y1 ?? 0), (g.coords?.x2 ?? 1) - (g.coords?.x1 ?? 0)) * 180) /
        Math.PI,
    )
    const angle = typeof g.angle === 'number' ? g.angle : g.type === 'radial' ? 0 : fromCoords
    const type =
      g.type === 'radial' || g.type === 'angular' || g.type === 'diamond' || g.type === 'linear'
        ? g.type
        : 'linear'
    return {
      kind: 'gradient',
      type,
      angle: ((angle % 360) + 360) % 360,
      stops: stops.length
        ? stops
        : [
            { offset: 0, color: '#ffffff' },
            { offset: 1, color: '#000000' },
          ],
    }
  }
  return { kind: 'solid', color: '#000000' }
}

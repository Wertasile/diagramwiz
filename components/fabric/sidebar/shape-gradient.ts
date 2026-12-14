import { classRegistry, type FabricObject, type TMat2D } from 'fabric'
import { hexToRgb } from '@/components/color-fill'

export type ShapeKind = 'angular' | 'diamond'

type Stop = { offset: number; color: string }
type Rgba = [number, number, number, number]

const MAX_RASTER = 360

function sortedStops(stops: Stop[]) {
  return [...stops].sort((a, b) => a.offset - b.offset)
}

function parseCssColor(color: string): Rgba {
  const rgba = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+))?\s*\)/i)
  if (rgba) {
    return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), rgba[4] != null ? Number(rgba[4]) : 1]
  }
  const rgb = hexToRgb(color)
  return [rgb.r, rgb.g, rgb.b, 1]
}

function sample(stops: { offset: number; rgba: Rgba }[], t: number): Rgba {
  if (!stops.length) return [0, 0, 0, 1]
  if (t <= stops[0].offset) return stops[0].rgba
  const last = stops[stops.length - 1]
  if (t >= last.offset) return last.rgba
  let index = 1
  while (index < stops.length && stops[index].offset < t) index += 1
  const right = stops[index]
  const left = stops[index - 1]
  const span = right.offset - left.offset || 1
  const mix = (t - left.offset) / span
  return [
    left.rgba[0] + (right.rgba[0] - left.rgba[0]) * mix,
    left.rgba[1] + (right.rgba[1] - left.rgba[1]) * mix,
    left.rgba[2] + (right.rgba[2] - left.rgba[2]) * mix,
    left.rgba[3] + (right.rgba[3] - left.rgba[3]) * mix,
  ]
}

/**
 * Fabric only ships linear and radial gradients. This filler paints the other
 * two: a conic sweep (angular) and a diamond that meets the corners of the box.
 * Both are sized from the host object at draw time so resize stays correct.
 */
export class ShapeGradient {
  type: ShapeKind
  shape: ShapeKind
  angle: number
  colorStops: Stop[]
  gradientUnits = 'pixels' as const
  offsetX = 0
  offsetY = 0
  host?: FabricObject
  patternTransform?: TMat2D
  private raster?: HTMLCanvasElement
  private rasterKey = ''

  constructor(options: { shape: ShapeKind; angle?: number; colorStops?: Stop[] }) {
    this.shape = options.shape
    this.type = options.shape
    this.angle = options.angle ?? 0
    this.colorStops = options.colorStops ?? []
  }

  bindObject(object: FabricObject) {
    this.host = object
  }

  toObject() {
    return {
      type: this.type,
      angle: this.angle,
      colorStops: this.colorStops.map((stop) => ({ ...stop })),
      gradientUnits: this.gradientUnits,
      offsetX: this.offsetX,
      offsetY: this.offsetY,
    }
  }

  static fromObject(options: { type?: string; shape?: ShapeKind; angle?: number; colorStops?: Stop[] }) {
    const shape: ShapeKind = options.type === 'diamond' || options.shape === 'diamond' ? 'diamond' : 'angular'
    return Promise.resolve(
      new ShapeGradient({
        shape,
        angle: Number(options.angle) || 0,
        colorStops: options.colorStops ?? [],
      }),
    )
  }

  toLive(ctx: CanvasRenderingContext2D): CanvasGradient | CanvasPattern {
    const width = Math.max(1, this.host?.width ?? 1)
    const height = Math.max(1, this.host?.height ?? 1)
    const stops = sortedStops(this.colorStops)
    if (this.shape === 'angular') {
      this.patternTransform = undefined
      const gradient = ctx.createConicGradient((this.angle * Math.PI) / 180, width / 2, height / 2)
      for (const stop of stops) {
        gradient.addColorStop(Math.min(1, Math.max(0, stop.offset)), stop.color)
      }
      return gradient
    }
    return this.diamondPattern(ctx, width, height, stops)
  }

  private diamondPattern(ctx: CanvasRenderingContext2D, width: number, height: number, stops: Stop[]) {
    const long = Math.max(width, height)
    const scale = long > MAX_RASTER ? MAX_RASTER / long : 1
    const pw = Math.max(1, Math.round(width * scale))
    const ph = Math.max(1, Math.round(height * scale))
    const key = `${pw}x${ph}|${this.angle}|${stops.map((stop) => `${stop.offset}:${stop.color}`).join('|')}`
    if (!this.raster || this.rasterKey !== key) {
      this.raster = paintDiamond(pw, ph, this.angle, stops)
      this.rasterKey = key
    }
    this.patternTransform = [width / pw, 0, 0, height / ph, 0, 0]
    return ctx.createPattern(this.raster, 'no-repeat')!
  }
}

function paintDiamond(pw: number, ph: number, angle: number, stops: Stop[]) {
  const canvas = document.createElement('canvas')
  canvas.width = pw
  canvas.height = ph
  const context = canvas.getContext('2d')
  if (!context) return canvas
  const image = context.createImageData(pw, ph)
  const data = image.data
  const parsed = sortedStops(stops).map((stop) => ({ offset: stop.offset, rgba: parseCssColor(stop.color) }))
  const rad = (-angle * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  for (let y = 0; y < ph; y += 1) {
    const ny = ((y + 0.5) / ph) * 2 - 1
    for (let x = 0; x < pw; x += 1) {
      const nx = ((x + 0.5) / pw) * 2 - 1
      const rx = nx * cos - ny * sin
      const ry = nx * sin + ny * cos
      const t = Math.min(1, Math.max(Math.abs((rx + ry) / 2), Math.abs((rx - ry) / 2)))
      const [r, g, b, a] = sample(parsed, t)
      const index = (y * pw + x) * 4
      data[index] = r
      data[index + 1] = g
      data[index + 2] = b
      data[index + 3] = Math.round(a * 255)
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

classRegistry.setClass(ShapeGradient, 'angular')
classRegistry.setClass(ShapeGradient, 'diamond')

export function bindShapeFill(object: FabricObject) {
  const fill = object.fill as { bindObject?: (host: FabricObject) => void } | string | null | undefined
  if (fill && typeof fill === 'object' && typeof fill.bindObject === 'function') {
    fill.bindObject(object)
  }
}

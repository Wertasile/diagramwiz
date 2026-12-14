'use client'

import React, { useMemo } from 'react'
import { Gradient } from 'fabric'
import ColorPicker, { colorFillFromParts } from '@/components/colorPicker'
import {
  colorFillToCss,
  createStop,
  fillInputHex,
  hexToRgb,
  paintToColorFill,
  type ColorFill,
  type GradientStop,
} from '@/components/color-fill'
import { parseFillValue, type FillValue } from './color-utils'
import { ShapeGradient } from './shape-gradient'

type ColorFieldProps = {
  label?: string
  value: unknown
  disabled?: boolean
  allowGradient?: boolean
  onSolidChange: (hex: string) => void
  onGradientChange?: (gradient: InstanceType<typeof Gradient> | ShapeGradient) => void
}

function angleToCoords(angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  const x = Math.cos(rad)
  const y = Math.sin(rad)
  return {
    x1: 0.5 - x / 2,
    y1: 0.5 - y / 2,
    x2: 0.5 + x / 2,
    y2: 0.5 + y / 2,
  }
}

function stopPaint(stop: GradientStop, overall = 100) {
  const hex = fillInputHex(stop.color, '#000000')
  const alpha = (stop.opacity / 100) * (overall / 100)
  if (alpha >= 0.999) return hex
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`
}

function toFill(value: unknown): ColorFill {
  if (typeof value === 'string') return paintToColorFill(value)
  const parsed = parseFillValue(value)
  if (parsed.kind === 'gradient') {
    return colorFillFromParts(
      parsed.stops[0]?.color ?? '#000000',
      100,
      parsed.type,
      parsed.stops.map((stop, index) =>
        createStop({
          id: `parsed-stop-${index}`,
          color: stop.color,
          position: Math.round(stop.offset * 100),
          opacity: 100,
        }),
      ),
      parsed.angle,
    )
  }
  const missing = !parsed.color || parsed.color === 'transparent'
  return colorFillFromParts(missing ? null : parsed.color, missing ? 0 : 100, 'solid')
}

export type FabricPaint = string | InstanceType<typeof Gradient> | ShapeGradient

/** Convert a ColorFill token into a fabric-compatible fill/stroke paint. */
export function colorFillToFabricPaint(
  next: ColorFill,
  allowGradient = true,
): FabricPaint {
  if (!next.color || next.opacity <= 0) return 'transparent'
  if (next.fill === 'solid' || !allowGradient) return colorFillToCss(next)
  const stops = [...(next.stops.length >= 2 ? next.stops : [])]
    .sort((a, b) => a.position - b.position)
    .map((stop) => ({
      offset: stop.position / 100,
      color: stopPaint(stop, next.opacity),
    }))
  const colorStops = stops.length
    ? stops
    : [
        { offset: 0, color: colorFillToCss(next) },
        { offset: 1, color: '#ffffff' },
      ]
  if (next.fill === 'angular' || next.fill === 'diamond') {
    return new ShapeGradient({
      shape: next.fill,
      angle: next.angle,
      colorStops,
    })
  }
  if (next.fill === 'radial') {
    return new Gradient({
      type: 'radial',
      gradientUnits: 'percentage',
      coords: { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.5, r1: 0, r2: 0.7 },
      colorStops,
    })
  }
  return new Gradient({
    type: 'linear',
    gradientUnits: 'percentage',
    coords: angleToCoords(next.angle),
    colorStops,
  })
}

function emit(
  next: ColorFill,
  onSolidChange: (hex: string) => void,
  onGradientChange?: (gradient: InstanceType<typeof Gradient> | ShapeGradient) => void,
) {
  const paint = colorFillToFabricPaint(next, Boolean(onGradientChange))
  if (typeof paint === 'string') {
    onSolidChange(paint)
    return
  }
  onGradientChange?.(paint)
}

export default function ColorField({
  label,
  value,
  disabled,
  allowGradient,
  onSolidChange,
  onGradientChange,
}: ColorFieldProps) {
  const fill = useMemo(() => toFill(value), [value])
  return (
    <div className={disabled ? 'pointer-events-none opacity-40' : undefined}>
      {label ? <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div> : null}
      <ColorPicker
        value={fill}
        allowNone
        allowFillModes={Boolean(allowGradient && onGradientChange)}
        onChange={(next) => emit(next, onSolidChange, onGradientChange)}
      />
    </div>
  )
}

export type { FillValue }

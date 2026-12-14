import { Canvas, FabricObject, Textbox } from 'fabric'
import { isEphemeralId } from './export-utils'
import { DARK_LINE_STROKE, LIGHT_LINE_STROKE, getThemeLineStroke } from './theme-lines'

export type DrawTheme = 'light' | 'dark'

export function isDocumentDark(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
}

export function getDrawTheme(isDark?: boolean): DrawTheme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? 'dark' : 'light'
}

export function getThemeInk(isDark?: boolean): string {
  return getThemeLineStroke(isDark)
}

/** Soft fill presets: muted in light, brighter in dark. */
export const DRAW_FILL_SWATCHES_LIGHT = ['', '#ffc9c9', '#b2f2bb', '#a5d8ff', '#ffec99']
export const DRAW_FILL_SWATCHES_DARK = ['', '#7f1d1d', '#14532d', '#1e3a5f', '#854d0e']

/** Stroke presets: darker in light, brighter in dark. */
export const DRAW_STROKE_SWATCHES_LIGHT = ['#1e1e1e', '#e03131', '#2f9e44', '#1971c2', '#f08c00']
export const DRAW_STROKE_SWATCHES_DARK = ['#ffffff', '#ff6b6b', '#69db7c', '#74c0fc', '#ffd43b']

export function drawFillSwatches(theme: DrawTheme) {
  return theme === 'dark' ? DRAW_FILL_SWATCHES_DARK : DRAW_FILL_SWATCHES_LIGHT
}

export function drawStrokeSwatches(theme: DrawTheme) {
  return theme === 'dark' ? DRAW_STROKE_SWATCHES_DARK : DRAW_STROKE_SWATCHES_LIGHT
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.replace('#', '').trim()
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw.slice(0, 6)
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

function rgbToHex(r: number, g: number, b: number) {
  const to = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

function relativeLuminance(r: number, g: number, b: number) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}

/**
 * Remap a custom paint so it stays readable on the current theme.
 * Dark theme pushes paints brighter; light theme pushes them darker.
 */
export function themeAwarePaint(hex: string, theme: DrawTheme): string {
  if (!hex || hex === 'transparent' || hex === '') return hex
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  const lum = relativeLuminance(rgb.r, rgb.g, rgb.b)
  if (theme === 'dark') {
    if (lum >= 0.45) return hex
    const boost = 0.55 + (0.45 - lum) * 0.9
    return rgbToHex(
      rgb.r + (255 - rgb.r) * boost,
      rgb.g + (255 - rgb.g) * boost,
      rgb.b + (255 - rgb.b) * boost,
    )
  }
  if (lum <= 0.55) return hex
  const damp = 0.45 + (lum - 0.55) * 0.85
  return rgbToHex(rgb.r * (1 - damp), rgb.g * (1 - damp), rgb.b * (1 - damp))
}

type ThemePaintHost = FabricObject & {
  themeSynced?: boolean
  themeLocked?: boolean
  themeBaseStroke?: string
  themeBaseFill?: string
  shapeKind?: string
}

function isDrawShape(object: FabricObject) {
  const kind = (object as ThemePaintHost).shapeKind
  return (
    kind === 'rectangle' ||
    kind === 'circle' ||
    kind === 'triangle' ||
    kind === 'textbox' ||
    kind === 'comment' ||
    object.type === 'rect' ||
    object.type === 'circle' ||
    object.type === 'triangle' ||
    object.type === 'textbox' ||
    object.type === 'i-text' ||
    object.type === 'text'
  )
}

/** Tag a newly created draw object so theme flips can remint it. */
export function tagDrawThemePaint(
  object: FabricObject,
  opts: { stroke?: string; fill?: string; synced?: boolean } = {},
) {
  const host = object as ThemePaintHost
  host.themeSynced = opts.synced !== false
  if (opts.stroke) host.themeBaseStroke = opts.stroke
  if (opts.fill !== undefined) host.themeBaseFill = opts.fill
}

/** Remint theme-synced draw strokes/text (and hollow shapes) for light/dark. */
export function syncThemeDrawColors(canvas: Canvas, isDark?: boolean) {
  const theme = getDrawTheme(isDark)
  const ink = getThemeInk(isDark === true || (isDark === undefined && theme === 'dark'))

  for (const object of canvas.getObjects()) {
    if (isEphemeralId((object as FabricObject & { id?: string }).id)) continue
    const host = object as ThemePaintHost
    if (host.themeLocked || host.themeSynced === false) continue
    if (!isDrawShape(object) && host.themeSynced !== true) continue

    const baseStroke = host.themeBaseStroke
    if (baseStroke) {
      const next =
        baseStroke === LIGHT_LINE_STROKE ||
        baseStroke === DARK_LINE_STROKE ||
        baseStroke === '#1e1e1e' ||
        baseStroke === '#000000' ||
        baseStroke === '#ffffff'
          ? ink
          : themeAwarePaint(baseStroke, theme)
      object.set('stroke', next)
    } else if (typeof object.stroke === 'string' && object.stroke) {
      // Default hollow shapes without stored base → ink
      if (host.themeSynced) object.set('stroke', ink)
    }

    if (object instanceof Textbox || object.type === 'textbox' || object.type === 'i-text') {
      const baseFill = host.themeBaseFill
      if (baseFill) {
        object.set(
          'fill',
          baseFill === LIGHT_LINE_STROKE ||
            baseFill === DARK_LINE_STROKE ||
            baseFill === '#000000' ||
            baseFill === '#ffffff'
            ? ink
            : themeAwarePaint(baseFill, theme),
        )
      } else if (host.themeSynced) {
        object.set('fill', ink)
      }
    }
  }

  canvas.requestRenderAll()
}

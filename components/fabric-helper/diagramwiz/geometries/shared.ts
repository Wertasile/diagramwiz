/**
 * Shared DiagramWiz primitives used by every modelling family.
 */
import { Circle, Ellipse, Path, Polygon, Rect } from 'fabric'
import {
  THEME,
  styleFromPair,
  type C4ThemeSlot,
  type ThemePair,
  type ThemePairName,
  type UmlClsThemeSlot,
} from '../theme'

export type { C4ThemeSlot, UmlClsThemeSlot }

export const GEO_BASE = {
  originX: 'left' as const,
  originY: 'top' as const,
  strokeUniform: true,
}

export type ThemeFamily = 'c4' | 'umlCls'

export type GeomStyle = Partial<{
  fill: string
  stroke: string
  strokeWidth: number
  strokeDashArray: number[] | null
  borderRadius: number
  themePair: ThemePairName
  themeSynced: boolean
  themeLocked: boolean
  themeFamily: ThemeFamily
  themeSlot: C4ThemeSlot | UmlClsThemeSlot
}>

export function common(w: number, h: number, style: GeomStyle = {}) {
  const fill = style.fill ?? THEME.blue.fill
  const stroke = style.stroke ?? THEME.blue.stroke
  const slotted =
    (style.themeFamily === 'c4' || style.themeFamily === 'umlCls') && style.themeSlot
  return {
    ...GEO_BASE,
    left: 0,
    top: 0,
    width: w,
    height: h,
    fill,
    stroke,
    strokeWidth: style.strokeWidth ?? THEME.strokeWidth,
    themeSynced: style.themeSynced ?? true,
    ...(slotted
      ? { themeFamily: style.themeFamily, themeSlot: style.themeSlot }
      : { themePair: style.themePair ?? 'blue' }),
    ...(style.themeLocked ? { themeLocked: true } : {}),
    ...(style.strokeDashArray ? { strokeDashArray: style.strokeDashArray } : {}),
    ...(style.borderRadius ? { borderRadius: style.borderRadius } : {}),
  }
}

export function poly(points: { x: number; y: number }[], w: number, h: number, style: GeomStyle = {}) {
  return new Polygon(points, common(w, h, style))
}

export function geoRect(w: number, h: number, style: GeomStyle = {}, rx = 0) {
  return new Rect({ ...common(w, h, style), rx, ry: rx })
}

export function geoRoundRect(w: number, h: number, style: GeomStyle = {}, rx = 10) {
  return geoRect(w, h, style, rx)
}

export function geoPill(w: number, h: number, style: GeomStyle = {}) {
  return geoRect(w, h, style, h / 2)
}

export function geoCircle(d: number, style: GeomStyle = {}) {
  const r = d / 2
  const tagged = common(d, d, style)
  return new Circle({
    ...GEO_BASE,
    left: 0,
    top: 0,
    radius: r,
    fill: tagged.fill,
    stroke: tagged.stroke,
    strokeWidth: tagged.strokeWidth,
    themeSynced: tagged.themeSynced,
    ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    ...('themeFamily' in tagged ? { themeFamily: tagged.themeFamily, themeSlot: tagged.themeSlot } : {}),
    ...(style.themeLocked ? { themeLocked: true } : {}),
  } as ConstructorParameters<typeof Circle>[0])
}

export function geoEllipse(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  return new Ellipse({
    ...GEO_BASE,
    left: 0,
    top: 0,
    rx: w / 2,
    ry: h / 2,
    fill: tagged.fill,
    stroke: tagged.stroke,
    strokeWidth: tagged.strokeWidth,
    themeSynced: tagged.themeSynced,
    ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    ...('themeFamily' in tagged ? { themeFamily: tagged.themeFamily, themeSlot: tagged.themeSlot } : {}),
    ...(style.strokeDashArray ? { strokeDashArray: style.strokeDashArray } : {}),
  } as ConstructorParameters<typeof Ellipse>[0])
}

export function geoCylinder(
  w: number,
  h: number,
  style: GeomStyle = {},
  bottomScale?: number,
) {
  const tagged = common(w, h, {
    fill: style.fill ?? THEME.teal.fill,
    stroke: style.stroke ?? THEME.teal.stroke,
    ...style,
    themePair: style.themePair ?? (style.themeFamily ? undefined : 'teal'),
  })
  const ry = Math.min(13, h * 0.12)
  const bottomW = w * Math.max(0, Math.min(1, bottomScale ?? 1))
  const bottomX = (w - bottomW) / 2

  return new Path(
    `M 0 ${ry}
     A ${w / 2} ${ry} 0 0 1 ${w} ${ry}
     L ${bottomX + bottomW} ${h - ry}
     A ${bottomW / 2} ${ry} 0 0 1 ${bottomX} ${h - ry}
     Z
     M 0 ${ry}
     A ${w / 2} ${ry} 0 0 0 ${w} ${ry}`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
      ...('themeFamily' in tagged ? { themeFamily: tagged.themeFamily, themeSlot: tagged.themeSlot } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

export function geoCloud(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, {
    fill: style.fill ?? THEME.grey.fill,
    stroke: style.stroke ?? THEME.grey.stroke,
    ...style,
    themePair: style.themePair ?? (style.themeFamily ? undefined : 'grey'),
  })
  return new Path(
    `M ${w * 0.18} ${h * 0.78} C ${w * 0.02} ${h * 0.78} 0 ${h * 0.58} ${w * 0.12} ${h * 0.48} C ${w * 0.08} ${h * 0.24} ${w * 0.31} ${h * 0.1} ${w * 0.47} ${h * 0.26} C ${w * 0.58} ${h * -0.01} ${w * 0.9} ${h * 0.12} ${w * 0.87} ${h * 0.38} C ${w * 1.07} ${h * 0.46} ${w} ${h * 0.78} ${w * 0.82} ${h * 0.78} Z`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
      ...('themeFamily' in tagged ? { themeFamily: tagged.themeFamily, themeSlot: tagged.themeSlot } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

export function pairStyle(pair: ThemePair): GeomStyle {
  return styleFromPair(pair)
}

export function c4Style(slot: C4ThemeSlot, pair: ThemePair, extra: GeomStyle = {}): GeomStyle {
  return {
    fill: pair.fill,
    stroke: pair.stroke,
    themeFamily: 'c4',
    themeSlot: slot,
    themeSynced: true,
    ...extra,
  }
}

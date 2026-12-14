/**
 * Shared UML primitives used across structural and behavioral diagrams.
 */
import { Path } from 'fabric'
import { THEME, type ThemePair } from '../../theme'
import {
  GEO_BASE,
  common,
  geoRect,
  geoRoundRect,
  type GeomStyle,
  type UmlClsThemeSlot,
} from '../../geometries/shared'

export const UML_RADIUS = 8

export function umlStyle(slot: UmlClsThemeSlot, pair: ThemePair, extra: GeomStyle = {}): GeomStyle {
  return {
    fill: pair.fill,
    stroke: pair.stroke,
    themeFamily: 'umlCls',
    themeSlot: slot,
    themeSynced: true,
    ...extra,
  }
}

export function geoUmlRoundRect(w: number, h: number, style: GeomStyle = {}, rx = UML_RADIUS) {
  return geoRoundRect(w, h, style, rx)
}

export function geoUmlFrame(w: number, h: number, style: GeomStyle = {}, rx = UML_RADIUS) {
  return geoRect(w, h, style, rx)
}

/** Package / folder with tab — UML-flavored. */
export function geoUmlPackage(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.purple.stroke
  const fill = style.fill ?? THEME.purple.fill
  const tagged = common(w, h, { ...style, fill, stroke })
  const tabW = Math.min(70, w * 0.4)
  const tabH = 16
  return new Path(
    `M 0 ${tabH} L 0 ${h} L ${w} ${h} L ${w} ${tabH} L ${tabW + 8} ${tabH} L ${tabW} 0 L 0 0 Z`,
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

/**
 * DiagramWiz geometry barrel — ISO/UML/ERD/flowchart builders plus shared primitives.
 */
import {
  Circle,
  FabricObject,
  Group,
  Line,
  Path,
} from 'fabric'
import { THEME } from './theme'
import {
  GEO_BASE,
  common,
  geoCircle,
  geoCloud,
  geoCylinder,
  geoEllipse,
  geoPill,
  geoRect,
  geoRoundRect,
  pairStyle,
  poly,
  type GeomStyle,
} from './geometries/shared'

export {
  GEO_BASE,
  common,
  geoCircle,
  geoCloud,
  geoCylinder,
  geoEllipse,
  geoPill,
  geoRect,
  geoRoundRect,
  pairStyle,
  type GeomStyle,
  type C4ThemeSlot,
  type ThemeFamily,
} from './geometries/shared'

export function geoDiamond(w: number, h: number, style: GeomStyle = {}) {
  return poly(
    [
      { x: w / 2, y: 0 },
      { x: w, y: h / 2 },
      { x: w / 2, y: h },
      { x: 0, y: h / 2 },
    ],
    w,
    h,
    style,
  )
}

export function geoHexagon(w: number, h: number, style: GeomStyle = {}) {
  const s = Math.min(w * 0.15, h * 0.35)
  return poly(
    [
      { x: s, y: 0 },
      { x: w - s, y: 0 },
      { x: w, y: h / 2 },
      { x: w - s, y: h },
      { x: s, y: h },
      { x: 0, y: h / 2 },
    ],
    w,
    h,
    style,
  )
}

export function geoParallelogram(w: number, h: number, style: GeomStyle = {}) {
  const s = Math.min(w * 0.15, 25)
  return poly(
    [
      { x: s, y: 0 },
      { x: w, y: 0 },
      { x: w - s, y: h },
      { x: 0, y: h },
    ],
    w,
    h,
    style,
  )
}

/** Manual input: slanted top (left lower). */
export function geoManualInput(w: number, h: number, style: GeomStyle = {}) {
  const drop = h * 0.2
  return poly(
    [
      { x: 0, y: drop },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ],
    w,
    h,
    style,
  )
}

/** Inverted trapezoid (manual operation): full top, narrower bottom. */
export function geoInvertedTrapezoid(w: number, h: number, style: GeomStyle = {}) {
  const inset = w * 0.15
  return poly(
    [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w - inset, y: h },
      { x: inset, y: h },
    ],
    w,
    h,
    style,
  )
}

/** Upright trapezoid (narrow top). */
export function geoTrapezoid(w: number, h: number, style: GeomStyle = {}) {
  const inset = Math.min(24, w * 0.2)
  return poly(
    [
      { x: inset, y: 0 },
      { x: w - inset, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ],
    w,
    h,
    style,
  )
}

export function geoTriangleUp(w: number, h: number, style: GeomStyle = {}) {
  return poly(
    [
      { x: w / 2, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ],
    w,
    h,
    style,
  )
}

export function geoTriangleDown(w: number, h: number, style: GeomStyle = {}) {
  return poly(
    [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w / 2, y: h },
    ],
    w,
    h,
    style,
  )
}

export function geoDocument(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  const amp = h * 0.08
  return new Path(
    `M 0 0 L ${w} 0 L ${w} ${h - amp * 2} Q ${w * 0.75} ${h + amp} ${w * 0.5} ${h - amp} Q ${w * 0.25} ${h - amp * 3} 0 ${h - amp} Z`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

export function geoDelay(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  return new Path(
    `M 0 0 L ${w * 0.55} 0 A ${h / 2} ${h / 2} 0 0 1 ${w * 0.55} ${h} L 0 ${h} Z`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

/** ISO display: left point, right half-ellipse. */
export function geoDisplay(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  const tip = w * 0.15
  return new Path(
    `M ${tip} 0 L ${w * 0.7} 0 A ${h / 2} ${h / 2} 0 0 1 ${w * 0.7} ${h} L ${tip} ${h} L 0 ${h / 2} Z`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

export function geoSubroutine(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  const inset = Math.max(10, w * 0.1)
  return new Path(
    `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z M ${inset} 0 L ${inset} ${h} M ${w - inset} 0 L ${w - inset} ${h}`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

/** Stored data: both sides concave (bowed inward). */
export function geoStoredData(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  const bow = Math.min(16, w * 0.12)
  return new Path(
    `M ${bow} 0 L ${w - bow} 0 Q ${w} ${h / 2} ${w - bow} ${h} L ${bow} ${h} Q 0 ${h / 2} ${bow} 0 Z`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

export function geoNote(w: number, h: number, style: GeomStyle = {}) {
  const fill = style.fill ?? THEME.orange.fill
  const stroke = style.stroke ?? THEME.orange.stroke
  const tagged = common(w, h, { ...style, fill, stroke, themePair: style.themePair ?? 'orange' })
  const fold = 14
  return new Path(
    `M 0 0 L ${w - fold} 0 L ${w} ${fold} L ${w} ${h} L 0 ${h} Z M ${w - fold} 0 L ${w - fold} ${fold} L ${w} ${fold}`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

export function geoHourglass(w: number, h: number, style: GeomStyle = {}) {
  return poly(
    [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w * 0.55, y: h / 2 },
      { x: w, y: h },
      { x: 0, y: h },
      { x: w * 0.45, y: h / 2 },
    ],
    w,
    h,
    style,
  )
}

/** Off-page: home-plate, point down. */
export function geoOffPage(w: number, h: number, style: GeomStyle = {}) {
  const tip = h * 0.35
  return poly(
    [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h - tip },
      { x: w / 2, y: h },
      { x: 0, y: h - tip },
    ],
    w,
    h,
    style,
  )
}

/** Internal storage: rect + vertical + horizontal divider. */
export function geoInternalStorage(w: number, h: number, style: GeomStyle = {}) {
  const tagged = common(w, h, style)
  const vx = w * 0.12
  const hy = h * 0.15
  return new Path(
    `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z M ${vx} 0 L ${vx} ${h} M 0 ${hy} L ${w} ${hy}`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill: tagged.fill,
      stroke: tagged.stroke,
      strokeWidth: tagged.strokeWidth,
      themeSynced: tagged.themeSynced,
      ...('themePair' in tagged ? { themePair: tagged.themePair } : {}),
    } as ConstructorParameters<typeof Path>[1],
  )
}

/** Sequential storage (magnetic tape reel). */
export function geoSequentialStorage(d: number, style: GeomStyle = {}) {
  const r = d / 2
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const circle = new Circle({
    ...GEO_BASE,
    left: 0,
    top: 0,
    radius: r,
    fill,
    stroke,
    strokeWidth: sw,
  })
  const tail = new Path(`M ${r + r * 0.55} ${r + r * 0.55} L ${d + 4} ${d + 2}`, {
    ...GEO_BASE,
    fill: '',
    stroke,
    strokeWidth: sw,
  })
  return new Group([circle, tail], { left: 0, top: 0, subTargetCheck: false })
}

/** Loop limit start: top corners cut. */
export function geoLoopLimitStart(w: number, h: number, style: GeomStyle = {}) {
  const cut = Math.min(18, h * 0.45)
  return poly(
    [
      { x: cut, y: 0 },
      { x: w - cut, y: 0 },
      { x: w, y: cut },
      { x: w, y: h },
      { x: 0, y: h },
      { x: 0, y: cut },
    ],
    w,
    h,
    style,
  )
}

/** Loop limit end: bottom corners cut. */
export function geoLoopLimitEnd(w: number, h: number, style: GeomStyle = {}) {
  const cut = Math.min(18, h * 0.45)
  return poly(
    [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h - cut },
      { x: w - cut, y: h },
      { x: cut, y: h },
      { x: 0, y: h - cut },
    ],
    w,
    h,
    style,
  )
}

/** Sort: diamond with midline. */
export function geoSort(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.orange.stroke
  const fill = style.fill ?? THEME.orange.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const diamond = geoDiamond(w, h, { fill, stroke, strokeWidth: sw })
  const mid = new Line([0, h / 2, w, h / 2], { stroke, strokeWidth: sw })
  return new Group([diamond, mid], { left: 0, top: 0 })
}

/** Summing junction: circle + X. */
export function geoSummingJunction(d: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const m = d * 0.28
  return new Group(
    [
      geoCircle(d, { fill, stroke, strokeWidth: sw }),
      new Line([m, m, d - m, d - m], { stroke, strokeWidth: sw }),
      new Line([d - m, m, m, d - m], { stroke, strokeWidth: sw }),
    ],
    { left: 0, top: 0 },
  )
}

/** Or junction: circle + +. */
export function geoOrJunction(d: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const m = d * 0.25
  return new Group(
    [
      geoCircle(d, { fill, stroke, strokeWidth: sw }),
      new Line([d / 2, m, d / 2, d - m], { stroke, strokeWidth: sw }),
      new Line([m, d / 2, d - m, d / 2], { stroke, strokeWidth: sw }),
    ],
    { left: 0, top: 0 },
  )
}

/** Double-outline rectangle (weak entity). */
export function geoDoubleRect(w: number, h: number, style: GeomStyle = {}, gap = 4) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  return new Group(
    [
      geoRect(w, h, { fill, stroke, strokeWidth: sw }),
      geoRect(w - gap * 2, h - gap * 2, { fill: 'transparent', stroke, strokeWidth: sw }).set({
        left: gap,
        top: gap,
      }) as FabricObject,
    ],
    { left: 0, top: 0 },
  )
}

/** Double-outline diamond. */
export function geoDoubleDiamond(w: number, h: number, style: GeomStyle = {}, gap = 5) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const outer = geoDiamond(w, h, { fill, stroke, strokeWidth: sw })
  const inner = geoDiamond(w - gap * 2, h - gap * 2, {
    fill: 'transparent',
    stroke,
    strokeWidth: sw,
  }).set({ left: gap, top: gap }) as FabricObject
  return new Group([outer, inner], { left: 0, top: 0 })
}

/** Double-outline ellipse. */
export function geoDoubleEllipse(w: number, h: number, style: GeomStyle = {}, gap = 4) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  return new Group(
    [
      geoEllipse(w, h, { fill, stroke, strokeWidth: sw }),
      geoEllipse(w - gap * 2, h - gap * 2, { fill: 'transparent', stroke, strokeWidth: sw }).set({
        left: gap,
        top: gap,
      }) as FabricObject,
    ],
    { left: 0, top: 0 },
  )
}

/** Associative entity: diamond with inner rect. */
export function geoAssociativeEntity(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const diamond = geoDiamond(w, h, { fill, stroke, strokeWidth: sw })
  const rw = w * 0.55
  const rh = h * 0.45
  const rect = geoRect(rw, rh, { fill, stroke, strokeWidth: sw }).set({
    left: (w - rw) / 2,
    top: (h - rh) / 2,
  }) as FabricObject
  return new Group([diamond, rect], { left: 0, top: 0 })
}

/** Package / folder with tab. */
export function geoPackage(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.purple.stroke
  const fill = style.fill ?? THEME.purple.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const tabW = Math.min(70, w * 0.4)
  const tabH = 16
  return new Path(
    `M 0 ${tabH} L 0 ${h} L ${w} ${h} L ${w} ${tabH} L ${tabW + 8} ${tabH} L ${tabW} 0 L 0 0 Z`,
    {
      ...GEO_BASE,
      left: 0,
      top: 0,
      fill,
      stroke,
      strokeWidth: sw,
    },
  )
}

/** Multi-document stack. */
export function geoMultiDocument(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth
  const off = 6
  const docs = [2, 1, 0].map((i) =>
    geoDocument(w - off * 2, h - off * 2, { fill, stroke, strokeWidth: sw }).set({
      left: off * i,
      top: off * (2 - i),
    }),
  )
  return new Group(docs as FabricObject[], { left: 0, top: 0 })
}

/** Annotation bracket `[` with space for text (shape only = bracket path). */
export function geoAnnotationBracket(h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.ink
  const sw = style.strokeWidth ?? THEME.strokeWidth
  return new Path(`M 12 0 L 0 0 L 0 ${h} L 12 ${h}`, {
    ...GEO_BASE,
    fill: '',
    stroke,
    strokeWidth: sw,
  })
}

export function geoForkBar(w: number, h = 8, style: GeomStyle = {}) {
  return geoRect(w, h, {
    fill: style.fill ?? THEME.ink,
    stroke: style.stroke ?? THEME.ink,
    strokeWidth: style.strokeWidth ?? 1,
  })
}

import { FabricObject, Group } from 'fabric'
import { C4_THEME, THEME, type ThemePair } from '../../theme'
import { geoCircle, geoRect, type C4ThemeSlot, type GeomStyle, c4Style, poly } from '../../geometries/shared'
import type { ChromeHost, ChromePin } from '../../../flowchart-node'

function tag(object: FabricObject, extra: Partial<ChromeHost> & { chromePin?: ChromePin }) {
  Object.assign(object, extra)
  return object
}


/** UML-style component box with two side lugs. */
export function geoC4Component(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? THEME.strokeWidth

  const lugW = Math.max(12, Math.round(w * 0.1))
  const lugH = Math.max(12, Math.round(h * 0.1))
  const group = new Group([
    tag(geoRect(w, h, { fill, stroke, strokeWidth: sw }, 8), { shapeBody: true, chromePin: { left: 0, top: 0 } }),
    tag(
      geoRect(lugW, lugH, { fill, stroke: 'transparent', strokeWidth: sw }).set({
        left: -5,
        top: 0.33 * h,
      }) as FabricObject,
      { chromeFixed: true, chromePin: { left: -5, topRatio: 0.33, width: lugW, height: lugH } },
    ),
    tag(
      geoRect(lugW, lugH, { fill, stroke: 'transparent', strokeWidth: sw }).set({
        left: -5,
        top: 0.66 * h,
      }) as FabricObject,
      { chromeFixed: true, chromePin: { left: -5, topRatio: 0.66, width: lugW, height: lugH } },
    ),
  ])
  if (style.themeFamily && style.themeSlot) {
    Object.assign(group, {
      themeFamily: style.themeFamily,
      themeSlot: style.themeSlot,
      themeSynced: true,
    })
  }
  return group
}

/** Browser-window chrome: title bar, traffic-light dots, content area. */
export function geoC4Ui(w: number, h: number, style: GeomStyle = {}) {
  const stroke = style.stroke ?? THEME.blue.stroke
  const fill = style.fill ?? THEME.blue.fill
  const sw = style.strokeWidth ?? 2

  const dot = Math.max(8, w * 0.045)
  const pad = Math.max(8, w * 0.04)
  const gap = Math.max(6, w * 0.025)

  const group = new Group([
    tag(geoRect(w, h, { fill: 'transparent', stroke, strokeWidth: sw, borderRadius: 10 }, 8), {
      shapeBody: true,
      chromePin: { left: 0, top: 0 },
    }),
    tag(geoRect(w, 22, { fill: stroke, stroke: 'transparent', strokeWidth: sw }, 0).set({
      left: 0,
      top: 0,
    }) as FabricObject, {
      chromeTrackWidth: true,
      chromePin: { left: 0, top: 0, right: 0, height: 22 },
    }),
    tag(geoCircle(dot, { fill, stroke: 'transparent', strokeWidth: sw }).set({
      left: pad,
      top: (22 - dot) / 2,
    }) as FabricObject, {
      chromeFixed: true,
      chromePin: { left: pad, top: (22 - dot) / 2, width: dot, height: dot, radius: dot / 2 },
    }),
    tag(geoCircle(dot, { fill, stroke: 'transparent', strokeWidth: sw }).set({
      left: pad + dot + gap,
      top: (22 - dot) / 2,
    }) as FabricObject, {
      chromeFixed: true,
      chromePin: { left: pad + dot + gap, top: (22 - dot) / 2, width: dot, height: dot, radius: dot / 2 },
    }),
    tag(geoCircle(dot, { fill, stroke: 'transparent', strokeWidth: sw }).set({
      left: pad + (dot + gap) * 2,
      top: (22 - dot) / 2,
    }) as FabricObject, {
      chromeFixed: true,
      chromePin: {
        left: pad + (dot + gap) * 2,
        top: (22 - dot) / 2,
        width: dot,
        height: dot,
        radius: dot / 2,
      },
    }),
    tag(geoRect(w - 4, h - 22 - 2, { fill, stroke: 'transparent', strokeWidth: sw }, 0).set({
      left: 2,
      top: 22,
    }) as FabricObject, {
      chromeStretch: true,
      chromePin: { left: 2, top: 22, right: 2, bottom: 2 },
    }),
  ])
  
  if (style.themeFamily && style.themeSlot) {
    Object.assign(group, {
      themeFamily: style.themeFamily,
      themeSlot: style.themeSlot,
      themeSynced: true,
    })
  }
  return group
}

export function geoC4Backend(w:number, h:number, style: GeomStyle = {}){

  const group = new Group([
    geoRect(100, 100, { fill: 'transparent', stroke: 'black', strokeWidth: 1 }, 8),
    poly([{ x: 0, y: 0 }, { x: 12, y: 6 }, { x: 0, y: 12 }], 100, 100, { fill: 'transparent', stroke: 'black', strokeWidth: 1 }).set({
      left: 8,
      top: 8,
    }) as FabricObject,
    poly([{ x: 0, y: 20 }, { x: 12, y: 20 }], 100, 100, { fill: 'transparent', stroke: 'black', strokeWidth: 1 }).set({
      left: 16,
      top: 24,
    }) as FabricObject,
  ])
  return group
}

export function geoC4Directory(w:number, h:number, style: GeomStyle = {}){
  const group = new Group([
    geoRect(w, h, { fill: 'transparent', stroke: 'black', strokeWidth: 1 }, 8).set({
      left: 0,
      top: 20,
    }),
    poly([{ x: 0, y: 20 }, { x: 0, y: 0 }, { x: 64, y: 0 }, { x: 64, y: 20 }], 100, 100, { fill: 'transparent', stroke: 'black', strokeWidth: 1, borderRadius: 8 },).set({
      left: 16,
      top: 0,
    }) as FabricObject,
  ])
  return group
}

export function geoC4Person(w:number, h:number, style: GeomStyle = {}){
  const group = new Group([
    tag(
      geoRect(w, h, { fill: C4_THEME.person.fill, stroke: C4_THEME.person.stroke, strokeWidth: 1 }, 8).set({
        left: 0,
        top: 40,
      }),
      { shapeBody: true, chromePin: { left: 0, top: 40, bottom: 0 } },
    ),
    tag(
      geoCircle(42, { fill: C4_THEME.person.fill, stroke: C4_THEME.person.stroke, strokeWidth: 1 }).set({
        left: w / 2 - 21,
        top: 0,
      }) as FabricObject,
      { chromeFixed: true, chromePin: { top: 0, leftRatio: 0.5, width: 42, height: 42, radius: 21 } },
    ),
  ])
  return group
}

export function geoC4Container(w:number, h:number, style: GeomStyle = {}){
  const group = new Group([
    geoRect(w, h, { fill: 'transparent', stroke: 'black', strokeWidth: 1 }, 8).set({
      left: 0,
      top: 0,
    }),
  ])
  return group
}

export function c4GeomStyle(slot: C4ThemeSlot, pair: ThemePair, extra: GeomStyle = {}): GeomStyle {
  return c4Style(slot, pair, extra)
}

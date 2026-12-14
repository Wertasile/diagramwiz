import { Canvas, FabricObject, Group, Textbox } from 'fabric'
import { isEphemeralId } from './export-utils'
import {
  findPairName,
  getC4Theme,
  getDiagramTheme,
  getUmlClsTheme,
  THEME_DARK,
  THEME_LIGHT,
  type C4ThemeSlot,
  type ThemePairName,
  type UmlClsThemeSlot,
} from './diagramwiz/theme'
import type { ThemeFamily } from './diagramwiz/geometries/shared'
import type { PlaceholderTextbox } from './text-placeholder'

type ThemeSlot = C4ThemeSlot | UmlClsThemeSlot

type ThemedObject = FabricObject & {
  themeLocked?: boolean
  themeSynced?: boolean
  themePair?: ThemePairName
  themeRole?: 'shape' | 'label' | 'ink'
  themeFamily?: ThemeFamily
  themeSlot?: ThemeSlot
}

function isGuideline(object: FabricObject) {
  return isEphemeralId((object as FabricObject & { id?: string }).id)
}

function retintSlottedObject(
  object: ThemedObject,
  isDark: boolean,
  family: ThemeFamily,
  slot: ThemeSlot,
  toPair: { fill: string; stroke: string },
  fromPair: { fill: string; stroke: string },
) {
  const isLabel = object.themeRole === 'label' || object.themeRole === 'ink' || object instanceof Textbox

  if (isLabel) {
    // UML class body/header text uses diagram ink, not slot stroke.
    if (family === 'umlCls') {
      const umlTagged = object as FabricObject & {
        umlClassRole?: string
        umlControlGlyph?: boolean
      }
      const umlRole = umlTagged.umlClassRole
      // Corner +/− controls keep slot-colored glyphs; don't retint to diagram ink.
      if (
        umlTagged.umlControlGlyph ||
        umlRole === 'plusProp' ||
        umlRole === 'plusMethod' ||
        umlRole === 'minusProp' ||
        umlRole === 'minusMethod'
      ) {
        object.set({ themeFamily: family, themeSlot: slot })
        return
      }
      const to = getDiagramTheme(isDark)
      const fill = typeof object.fill === 'string' ? object.fill : ''
      const role = (object as ThemedObject).themeRole
      // Paper body rows stay dark-on-light so they remain readable on a dark canvas.
      if (umlRole === 'propRow' || umlRole === 'methodRow') {
        const bodyInk = '#1B2B48'
        const placeholder = object as PlaceholderTextbox
        placeholder.contentFill = bodyInk
        if (!placeholder.isPlaceholder) object.set({ fill: bodyInk })
        object.set({ themeFamily: family, themeSlot: slot })
        return
      }
      if (
        fill === THEME_LIGHT.ink ||
        fill === THEME_DARK.ink ||
        fill === '#000000' ||
        fill === '#ffffff' ||
        fill === '#1B2B48' ||
        role === 'label' ||
        role === 'ink'
      ) {
        const placeholder = object as PlaceholderTextbox
        placeholder.contentFill = to.ink
        if (!placeholder.isPlaceholder) object.set({ fill: to.ink })
      }
      object.set({ themeFamily: family, themeSlot: slot })
      return
    }
    const placeholder = object as PlaceholderTextbox
    placeholder.contentFill = toPair.stroke
    if (!placeholder.isPlaceholder) {
      object.set({ fill: toPair.stroke, themeFamily: family, themeSlot: slot })
    } else {
      object.set({ themeFamily: family, themeSlot: slot })
    }
    return
  }

  const fill = typeof object.fill === 'string' ? object.fill : undefined
  const stroke = typeof object.stroke === 'string' ? object.stroke : undefined
  let nextFill = fill
  let nextStroke = stroke

  if (fill === 'transparent' || fill === '') {
    nextFill = fill
  } else if (fill === fromPair.fill) {
    nextFill = toPair.fill
  } else if (fill === fromPair.stroke) {
    nextFill = toPair.stroke
  } else if (family === 'umlCls' && (fill === '#FFFFFF' || fill === '#ffffff')) {
    nextFill = fill
  }

  if (stroke === 'transparent' || stroke === '') {
    nextStroke = stroke
  } else if (stroke === fromPair.stroke) {
    nextStroke = toPair.stroke
  } else if (stroke === fromPair.fill) {
    nextStroke = toPair.fill
  }

  object.set({
    ...(nextFill !== undefined ? { fill: nextFill } : {}),
    ...(nextStroke !== undefined ? { stroke: nextStroke } : {}),
    themeFamily: family,
    themeSlot: slot,
    themeSynced: true,
  })
}

function retintObject(object: ThemedObject, isDark: boolean) {
  if (object.themeLocked) return

  if (object.themeFamily === 'c4' && object.themeSlot) {
    const slot = object.themeSlot as C4ThemeSlot
    retintSlottedObject(
      object,
      isDark,
      'c4',
      slot,
      getC4Theme(isDark)[slot],
      getC4Theme(!isDark)[slot],
    )
    return
  }

  if (object.themeFamily === 'umlCls' && object.themeSlot) {
    const slot = object.themeSlot as UmlClsThemeSlot
    retintSlottedObject(
      object,
      isDark,
      'umlCls',
      slot,
      getUmlClsTheme(isDark)[slot],
      getUmlClsTheme(!isDark)[slot],
    )
    return
  }

  const to = getDiagramTheme(isDark)
  const from = isDark ? THEME_LIGHT : THEME_DARK

  if (object.themeRole === 'label' || object.themeRole === 'ink' || object instanceof Textbox) {
    const fill = typeof object.fill === 'string' ? object.fill : ''
    if (
      !object.themeLocked &&
      (object.themeRole === 'label' ||
        object.themeRole === 'ink' ||
        fill === THEME_LIGHT.ink ||
        fill === THEME_DARK.ink ||
        fill === '#000000' ||
        fill === '#ffffff')
    ) {
      object.set({ fill: to.ink })
    }
    return
  }

  const fill = typeof object.fill === 'string' ? object.fill : undefined
  const stroke = typeof object.stroke === 'string' ? object.stroke : undefined

  let pairName = object.themePair
  if (!pairName) {
    pairName =
      findPairName(fill, stroke, from) ??
      findPairName(fill, stroke, to) ??
      undefined
  }
  if (!pairName) return

  const pair = to[pairName]
  object.set({
    fill: pair.fill,
    stroke: pair.stroke,
    themePair: pairName,
    themeSynced: true,
  })
}

function walk(
  object: FabricObject,
  isDark: boolean,
  inherited?: { family: ThemeFamily; slot: ThemeSlot },
) {
  if (isGuideline(object)) return
  const tagged = object as ThemedObject
  if (!tagged.themeSlot && inherited) {
    tagged.themeFamily = inherited.family
    tagged.themeSlot = inherited.slot
  }
  retintObject(tagged, isDark)
  if (object instanceof Group) {
    const next =
      tagged.themeFamily && tagged.themeSlot
        ? { family: tagged.themeFamily, slot: tagged.themeSlot }
        : inherited
    for (const child of object.getObjects()) walk(child, isDark, next)
  }
}

/** Retint diagram nodes for light/dark. Skips themeLocked (user overrides). */
export function syncThemeNodeColors(canvas: Canvas, isDark?: boolean) {
  const dark =
    typeof isDark === 'boolean'
      ? isDark
      : typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark')

  for (const object of canvas.getObjects()) {
    walk(object, dark)
  }
  canvas.requestRenderAll()
}

/** Mark an object as user-customized so theme sync leaves it alone. */
export function lockThemeColors(object: FabricObject) {
  const tagged = object as ThemedObject
  tagged.themeLocked = true
  if (object instanceof Group) {
    for (const child of object.getObjects()) {
      ;(child as ThemedObject).themeLocked = true
    }
  }
}

'use client'

import React, { useEffect, useState } from 'react'
import { StaticCanvas } from 'fabric'
import { buildPlaceable } from '@/components/fabric-helper/connectors/placement'
import {
  clearPendingCompositionObjects,
  getPendingCompositionObjects,
} from '@/components/fabric-helper/object-utils'
import { isDocumentDark } from '@/components/fabric-helper/diagramwiz/theme'
import { getComponent } from '@/components/fabric-helper/diagramwiz/registry'
import { DEFAULT_ICON, resolveDiagramIcon } from '@/components/fabric-helper/diagramwiz/icons'

function resolvePreviewDef(id, fallbackDef) {
  if (fallbackDef?.icon || fallbackDef?.geometry || fallbackDef?.preview) return fallbackDef
  if (!id) return fallbackDef
  return getComponent(id) ?? fallbackDef
}

function preferIconPreview(def) {
  return def?.preview === 'icon'
}

/** @type {Map<string, string>} */
const previewCache = new Map()

/** @type {import('fabric').StaticCanvas | null} */
let previewCanvas = null

function getPreviewCanvas() {
  if (typeof window === 'undefined') return null
  if (previewCanvas) return previewCanvas
  const el = document.createElement('canvas')
  el.width = 512
  el.height = 512
  previewCanvas = new StaticCanvas(el, {
    width: 512,
    height: 512,
    renderOnAddRemove: false,
  })
  return previewCanvas
}

function themeKey() {
  return isDocumentDark() ? 'dark' : 'light'
}

/** Export pixel edge — high enough that CSS downscale stays sharp on retina. */
function exportPixelSize(displaySize) {
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 2
  return Math.max(160, Math.round(displaySize * Math.max(2, dpr) * 2))
}

const PREVIEW_REV = 'frame5'
/** World size that fills a palette cell. Smaller symbols stay smaller. */
const RELATIVE_WORLD = 108

function isTextObject(object) {
  const type = object?.type
  return type === 'textbox' || type === 'text' || type === 'i-text'
}

function hasPaint(value) {
  return typeof value === 'string' && value !== '' && value !== 'transparent' && value !== 'rgba(0,0,0,0)'
}

/**
 * Keep strokes readable without inflating a small symbol up to the size of a
 * large one. Cap the stroke from the symbol's own bounds.
 */
function prepareShapePreview(objects, boundsWidth, boundsHeight) {
  const cap = Math.max(1.75, Math.min(8, Math.min(boundsWidth, boundsHeight) * 0.1))
  let sawStroke = false

  for (const part of objects) {
    if (isTextObject(part)) {
      part.set({ visible: false, opacity: 0 })
      continue
    }
    const stroke = part.stroke
    const width = Number(part.strokeWidth) || 0
    if (hasPaint(stroke) && width > 0) {
      part.set({
        strokeWidth: Math.min(cap, Math.max(width, 1.75)),
        strokeUniform: false,
      })
      sawStroke = true
    }
    const height = Number(part.height) || 0
    const boxWidth = Number(part.width) || 0
    if (hasPaint(part.fill) && height > 0 && height < 2.5 && boxWidth > height * 2) {
      part.set({ height: Math.min(3, cap), opacity: 1 })
      part.setCoords?.()
    }
    if (typeof part.getObjects === 'function') {
      prepareShapePreview(part.getObjects(), boundsWidth, boundsHeight)
    }
  }

  if (!sawStroke) {
    for (const part of objects) {
      if (isTextObject(part)) continue
      const boxWidth = Number(part.width) || 0
      const height = Number(part.height) || 0
      if (boxWidth < 8 || height < 8) continue
      part.set({
        stroke: '#1B2B48',
        strokeWidth: Math.min(cap, 2),
        strokeUniform: false,
      })
      break
    }
  }
}

function unionBounds(objects) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const part of objects) {
    if (!part.visible) continue
    part.setCoords()
    const b = part.getBoundingRect()
    minX = Math.min(minX, b.left)
    minY = Math.min(minY, b.top)
    maxX = Math.max(maxX, b.left + b.width)
    maxY = Math.max(maxY, b.top + b.height)
  }
  return { minX, minY, maxX, maxY }
}

export function clearFabricPreviewCache() {
  previewCache.clear()
}

/**
 * Build a data-URL thumbnail of the real Fabric object for a placeable id.
 * Renders near native size then lets the browser downscale — avoids the soft
 * look from shrinking the object to the tiny palette cell before export.
 *
 * Design-frame compositions (UML class, containers, etc.) are not Fabric Groups —
 * parts are sibling objects. We stage root + pending siblings on the preview
 * canvas and export the union bounds so thumbnails show the full symbol.
 */
/**
 * @param {string} id
 * @param {number} [size]
 * @param {'fit' | 'relative'} [mode] fit fills the frame; relative keeps a
 * shared world scale so a smaller symbol stays smaller in the cell.
 */
export async function getFabricPreviewDataUrl(id, size = 64, mode = 'fit') {
  if (!id || typeof window === 'undefined') return null
  const cacheKey = `${id}@${size}@${themeKey()}@${PREVIEW_REV}@${mode}`
  if (previewCache.has(cacheKey)) return previewCache.get(cacheKey)

  const canvas = getPreviewCanvas()
  if (!canvas) return null

  let obj
  try {
    obj = buildPlaceable(/** @type {any} */ (canvas), id)
  } catch {
    return null
  }
  if (!obj) return null

  try {
    const pending = getPendingCompositionObjects(obj)
    clearPendingCompositionObjects(obj)

    // Stage every part on the preview canvas (capture mode never added them).
    const parts = [obj, ...pending]
    for (const part of parts) {
      part.set({ angle: part.angle ?? 0, visible: true, opacity: 1 })
      if (!canvas.getObjects().includes(part)) canvas.add(part)
    }

    // Layout nested design compositions so compartments / lanes settle.
    const host = /** @type {any} */ (obj)
    if (host.erdTable) {
      try {
        const { reflowErdTableNode } = await import(
          '@/components/fabric-helper/diagramwiz/erd-table'
        )
        reflowErdTableNode(obj)
      } catch {
        /* layout optional for simple shapes */
      }
    } else if (host.umlClassNode || host.diagramContainer || pending.length > 0) {
      try {
        const { applyPartialLayout } = await import(
          '@/components/playground/modes/design/design-layout'
        )
        applyPartialLayout(canvas, obj)
      } catch {
        /* layout optional for simple shapes */
      }
    }

    const measurable = canvas.getObjects().filter((part) => part.visible && !isTextObject(part))
    const first = unionBounds(measurable.length > 0 ? measurable : canvas.getObjects())
    if (!Number.isFinite(first.minX) || !Number.isFinite(first.minY)) return null
    prepareShapePreview(
      canvas.getObjects(),
      Math.max(first.maxX - first.minX, 1),
      Math.max(first.maxY - first.minY, 1),
    )

    const box = unionBounds(canvas.getObjects().filter((part) => part.visible && !isTextObject(part)))
    if (!Number.isFinite(box.minX) || !Number.isFinite(box.minY)) return null
    const bw = Math.max(box.maxX - box.minX, 1)
    const bh = Math.max(box.maxY - box.minY, 1)

    const exportSize = exportPixelSize(size)
    canvas.setDimensions({ width: exportSize, height: exportSize })
    // Room on every side so the stroke is not clipped on the right or bottom.
    const margin = Math.round(exportSize * 0.1)
    const inner = Math.max(8, exportSize - margin * 2)
    const fitScale = Math.min(inner / bw, inner / bh)
    const sharedScale = inner / RELATIVE_WORLD
    // Relative mode shares one world scale, with a floor so a tiny mark stays
    // visible while a large symbol still fills the cell.
    const scale =
      mode === 'relative'
        ? Math.min(fitScale, Math.max(sharedScale, fitScale * 0.45))
        : fitScale
    const offsetX = (exportSize - bw * scale) / 2
    const offsetY = (exportSize - bh * scale) / 2

    for (const part of canvas.getObjects()) {
      const tl = part.getPointByOrigin('left', 'top')
      part.set({
        scaleX: (part.scaleX || 1) * scale,
        scaleY: (part.scaleY || 1) * scale,
        left: offsetX + (tl.x - box.minX) * scale,
        top: offsetY + (tl.y - box.minY) * scale,
        originX: 'left',
        originY: 'top',
      })
      part.setCoords()
    }

    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: 1,
      enableRetinaScaling: false,
      quality: 1,
      left: 0,
      top: 0,
      width: exportSize,
      height: exportSize,
    })
    if (dataUrl) previewCache.set(cacheKey, dataUrl)
    return dataUrl || null
  } catch {
    return null
  } finally {
    try {
      canvas.clear()
    } catch {
      /* ignore */
    }
  }
}

/**
 * Renders a live Fabric shape thumbnail for a palette / port-menu item.
 * Falls back to the SVG geometry icon while loading or on failure.
 */
/**
 * @param {{
 *   id?: string
 *   fallbackDef?: { icon?: string, geometry?: string, preview?: 'fabric' | 'icon' } | null
 *   size?: number
 *   mode?: 'fit' | 'relative'
 *   fill?: boolean
 *   className?: string
 *   alt?: string
 * }} props
 */
export default function FabricPreviewIcon({
  id,
  fallbackDef = null,
  size = 64,
  mode = 'fit',
  fill = false,
  className = undefined,
  alt = '',
}) {
  const previewDef = resolvePreviewDef(id, fallbackDef)
  const iconOnly = preferIconPreview(previewDef)
  const [theme, setTheme] = useState(() => themeKey())
  const [src, setSrc] = useState(() =>
    !iconOnly && id
      ? previewCache.get(`${id}@${size}@${themeKey()}@${PREVIEW_REV}@${mode}`) ?? null
      : null
  )
  const [failed, setFailed] = useState(() => iconOnly || !id)

  useEffect(() => {
    const syncTheme = () => {
      const next = themeKey()
      setTheme((prev) => {
        if (prev !== next) clearFabricPreviewCache()
        return next
      })
    }
    syncTheme()
    const observer = new MutationObserver(syncTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let cancelled = false
    if (iconOnly || !id) {
      setSrc(null)
      setFailed(true)
      return undefined
    }
    const cacheKey = `${id}@${size}@${theme}@${PREVIEW_REV}@${mode}`
    const cached = previewCache.get(cacheKey)
    if (cached) {
      setSrc(cached)
      setFailed(false)
      return undefined
    }
    setSrc(null)
    setFailed(false)
    void getFabricPreviewDataUrl(id, size, mode).then((url) => {
      if (cancelled) return
      if (url) {
        setSrc(url)
        setFailed(false)
      } else {
        setFailed(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [id, size, theme, mode, iconOnly])

  const box = fill
    ? { width: '100%', height: '100%' }
    : { width: size, height: size }

  const iconNode = (
    <div
      className={className}
      style={{
        ...box,
        display: 'flex',
        opacity: iconOnly || failed || !id ? 1 : 0.35,
      }}
      aria-hidden={iconOnly || failed || !id ? undefined : true}
    >
      {resolveDiagramIcon(previewDef) || DEFAULT_ICON}
    </div>
  )

  if (iconOnly || failed || !id) return iconNode

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={className}
        decoding="async"
        draggable={false}
        style={{
          width: fill ? '100%' : size,
          height: fill ? '100%' : size,
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          display: 'block',
          imageRendering: 'auto',
          WebkitUserSelect: 'none',
          userSelect: 'none',
        }}
      />
    )
  }

  return iconNode
}

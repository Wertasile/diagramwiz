import { Canvas, FabricObject, type TMat2D } from 'fabric'

export type ExportRect = {
  left: number
  top: number
  width: number
  height: number
}

const PAD = 8

export function isCropFrame(object: FabricObject): boolean {
  const tagged = object as FabricObject & { shapeKind?: string; isCropFrame?: boolean; name?: string }
  return (
    tagged.isCropFrame === true ||
    tagged.shapeKind === 'crop' ||
    Boolean(tagged.name?.startsWith('Crop'))
  )
}

/** Id prefixes of transient helper objects (guides, pen preview, ports, snap highlights, ghosts). */
export const EPHEMERAL_ID_PREFIXES = [
  'vertical',
  'horizontal',
  '__pen-',
  '__vpen-',
  '__vector-edit-',
  '__frame-label-',
  '__selection-size-',
  '__line-pen-',
  '__port-',
  '__hl-',
  '__ghost-',
] as const

export function isEphemeralId(id: unknown): boolean {
  return typeof id === 'string' && EPHEMERAL_ID_PREFIXES.some((prefix) => id.startsWith(prefix))
}

export function isExportExcluded(object: FabricObject): boolean {
  return isEphemeralId((object as FabricObject & { id?: string }).id)
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const anchor = document.createElement('a')
  anchor.href = dataUrl
  anchor.download = filename
  anchor.click()
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  downloadDataUrl(url, filename)
  URL.revokeObjectURL(url)
}

function sanitizeFilename(name: string) {
  return name.replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'export'
}

export function objectExportName(object: FabricObject, fallback = 'layer') {
  const tagged = object as FabricObject & { name?: string; id?: string }
  return sanitizeFilename(String(tagged.name || tagged.id || object.type || fallback))
}

function withExtension(name: string, ext: string) {
  const base = sanitizeFilename(name.replace(/\.[a-z0-9]+$/i, ''))
  return `${base}.${ext}`
}

async function dataUrlToBlob(dataUrl: string) {
  const response = await fetch(dataUrl)
  return response.blob()
}

/** Bounding box of worked content (excludes guides, pen previews, and crop frames). */
export function getWorkedAreaBounds(canvas: Canvas): ExportRect | null {
  const objects = canvas.getObjects().filter((object) => {
    if (isExportExcluded(object)) return false
    if (isCropFrame(object)) return false
    if (object.visible === false) return false
    return true
  })

  if (objects.length === 0) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const object of objects) {
    const bound = object.getBoundingRect()
    minX = Math.min(minX, bound.left)
    minY = Math.min(minY, bound.top)
    maxX = Math.max(maxX, bound.left + bound.width)
    maxY = Math.max(maxY, bound.top + bound.height)
  }

  return {
    left: minX - PAD,
    top: minY - PAD,
    width: Math.max(1, maxX - minX + PAD * 2),
    height: Math.max(1, maxY - minY + PAD * 2),
  }
}

function withIdentityViewport<T>(canvas: Canvas, fn: () => T): T {
  const previousVpt = [...canvas.viewportTransform] as TMat2D
  const active = canvas.getActiveObject()
  canvas.discardActiveObject()
  canvas.setViewportTransform([1, 0, 0, 1, 0, 0])

  try {
    return fn()
  } finally {
    canvas.setViewportTransform(previousVpt)
    if (active && canvas.getObjects().includes(active)) {
      canvas.setActiveObject(active)
    }
    canvas.requestRenderAll()
  }
}

/**
 * Export a canvas region in scene coordinates as PNG.
 * Temporarily resets viewport so pan/zoom don't skew the crop.
 */
export function exportRegionAsPng(
  canvas: Canvas,
  region: ExportRect,
  filename: string,
  options: { hideCropFrames?: boolean; multiplier?: number } = {}
) {
  const { hideCropFrames = true, multiplier = 2 } = options
  const crops = canvas.getObjects().filter(isCropFrame)
  const cropState = crops.map((frame) => ({
    frame,
    visible: frame.visible,
    strokeWidth: frame.strokeWidth,
    opacity: frame.opacity,
  }))

  withIdentityViewport(canvas, () => {
    if (hideCropFrames) {
      for (const frame of crops) {
        frame.set({ visible: false })
      }
    }

    canvas.requestRenderAll()

    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier,
      left: region.left,
      top: region.top,
      width: region.width,
      height: region.height,
      enableRetinaScaling: false,
    })

    for (const state of cropState) {
      state.frame.set({
        visible: state.visible,
        strokeWidth: state.strokeWidth,
        opacity: state.opacity,
      })
    }
    canvas.requestRenderAll()

    downloadDataUrl(dataUrl, withExtension(filename, 'png'))
  })
}

function objectRasterDataUrl(
  object: FabricObject,
  format: 'png' | 'jpeg',
  multiplier = 2
) {
  return object.toDataURL({
    format,
    quality: format === 'jpeg' ? 0.92 : 1,
    multiplier,
    enableRetinaScaling: false,
  })
}

/** Export a single selected object / layer as its own PNG. */
export function exportObjectAsPng(object: FabricObject, filename?: string) {
  const dataUrl = objectRasterDataUrl(object, 'png')
  downloadDataUrl(dataUrl, withExtension(filename || objectExportName(object), 'png'))
}

/** Export a single selected object / layer as JPG. */
export function exportObjectAsJpg(object: FabricObject, filename?: string) {
  const dataUrl = objectRasterDataUrl(object, 'jpeg')
  downloadDataUrl(dataUrl, withExtension(filename || objectExportName(object), 'jpg'))
}

/** True when the object is a shape/path that SVG export represents well. */
export function supportsSvgExport(object: FabricObject) {
  const type = String(object.type ?? '').toLowerCase()
  if (type === 'image' || type === 'note') return false
  const kind = (object as FabricObject & { shapeKind?: string }).shapeKind
  if (kind === 'stickyNote' || kind === 'comment') return false
  return true
}

/** Export object geometry as SVG (best for polygonal / vector graphics). */
export function exportObjectAsSvg(object: FabricObject, filename?: string) {
  const svg = object.toSVG()
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  downloadBlob(blob, withExtension(filename || objectExportName(object), 'svg'))
}

/** Export the object's Fabric.js JSON (custom props included). */
export function exportObjectAsFabricJson(object: FabricObject, filename?: string) {
  const props = FabricObject.customProperties ?? []
  const payload = {
    version: 1,
    app: 'fabric-playground',
    exportedAt: new Date().toISOString(),
    object: object.toObject([...props]),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  downloadBlob(blob, withExtension(filename || objectExportName(object), 'json'))
}

/** Copy raster PNG of the object to the system clipboard. */
export async function copyObjectAsPng(object: FabricObject) {
  const dataUrl = objectRasterDataUrl(object, 'png')
  const blob = await dataUrlToBlob(dataUrl)
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    console.warn('Clipboard image copy failed.')
    return false
  }
}

/** Copy SVG markup of the object to the system clipboard. */
export async function copyObjectAsSvg(object: FabricObject) {
  const svg = object.toSVG()
  const blob = new Blob([svg], { type: 'image/svg+xml' })
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/svg+xml': blob,
        'text/plain': new Blob([svg], { type: 'text/plain' }),
      }),
    ])
    return true
  } catch {
    try {
      await navigator.clipboard.writeText(svg)
      return true
    } catch {
      console.warn('Clipboard SVG copy failed.')
      return false
    }
  }
}

/** Export the bounding box of all worked content (not the full viewport). */
export function exportWorkedAreaAsPng(canvas: Canvas, filename = 'canvas-export') {
  const bounds = getWorkedAreaBounds(canvas)
  if (!bounds) {
    console.warn('Nothing to export — canvas has no content.')
    return false
  }
  exportRegionAsPng(canvas, bounds, filename, { hideCropFrames: true })
  return true
}

function exportCropFrameAsFormat(
  canvas: Canvas,
  frame: FabricObject,
  format: 'png' | 'jpeg',
  filename?: string
) {
  const bound = frame.getBoundingRect()
  const name = filename || objectExportName(frame, 'crop')
  const region = {
    left: bound.left,
    top: bound.top,
    width: Math.max(1, bound.width),
    height: Math.max(1, bound.height),
  }
  if (format === 'png') {
    exportRegionAsPng(canvas, region, name, { hideCropFrames: true })
    return
  }

  const crops = canvas.getObjects().filter(isCropFrame)
  const cropState = crops.map((crop) => ({
    frame: crop,
    visible: crop.visible,
  }))

  withIdentityViewport(canvas, () => {
    for (const crop of crops) crop.set({ visible: false })
    canvas.requestRenderAll()
    const dataUrl = canvas.toDataURL({
      format: 'jpeg',
      quality: 0.92,
      multiplier: 2,
      left: region.left,
      top: region.top,
      width: region.width,
      height: region.height,
      enableRetinaScaling: false,
    })
    for (const state of cropState) state.frame.set({ visible: state.visible })
    canvas.requestRenderAll()
    downloadDataUrl(dataUrl, withExtension(name, 'jpg'))
  })
}

/** Export everything under a crop frame (frame outline hidden). */
export function exportCropFrameAsPng(canvas: Canvas, frame: FabricObject, filename?: string) {
  exportCropFrameAsFormat(canvas, frame, 'png', filename)
}

export function exportCropFrameAsJpg(canvas: Canvas, frame: FabricObject, filename?: string) {
  exportCropFrameAsFormat(canvas, frame, 'jpeg', filename)
}

export function getCropFrames(canvas: Canvas) {
  return canvas.getObjects().filter(isCropFrame)
}

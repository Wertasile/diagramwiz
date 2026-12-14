import type { Canvas, FabricObject, Polyline } from 'fabric'
import type { PlaygroundMode } from '@/components/playground/shared/types'

export type XY = { x: number; y: number }

export type GridPattern = 'none' | 'fine' | 'diagram'

let activeGridSize = 22
let gridRenderEnabled = true
let gridSnapEnabled = true
let gridPattern: GridPattern = 'fine'
let majorGridSize = 0

export const getActiveGridSize = () => activeGridSize
export const isGridSnapEnabled = () => gridSnapEnabled && activeGridSize > 0
export const getGridPattern = () => gridPattern

/** Sync from playground settings (legacy single-size API). */
export const configureGridSnap = (opts: {
  gridSize: number
  enabled: boolean
  snapEnabled?: boolean
  pattern?: GridPattern
  majorSize?: number
}) => {
  activeGridSize = Math.max(1, Math.round(opts.gridSize) || 22)
  gridRenderEnabled = Boolean(opts.enabled) && (opts.pattern ?? gridPattern) !== 'none'
  gridSnapEnabled =
    opts.snapEnabled !== undefined ? Boolean(opts.snapEnabled) : Boolean(opts.enabled)
  if (opts.pattern) gridPattern = opts.pattern
  if (opts.majorSize !== undefined) majorGridSize = Math.max(0, Math.round(opts.majorSize))
}

/**
 * Mode-driven grid + snap:
 * - design: 1×1 visual grid, no positional snap
 * - diagram: 20 minor / 80 major visual, snap to 20
 * - draw: blank (no grid), no snap
 */
export const configureGridForMode = (
  mode: PlaygroundMode,
  showGrid: boolean,
  drawShowGrid = false
) => {
  if (mode === 'draw') {
    if (!drawShowGrid) {
      configureGridSnap({
        gridSize: 20,
        enabled: false,
        snapEnabled: false,
        pattern: 'none',
        majorSize: 0,
      })
      return
    }
    configureGridSnap({
      gridSize: 20,
      enabled: true,
      snapEnabled: false,
      pattern: 'fine',
      majorSize: 0,
    })
    return
  }
  if (!showGrid) {
    configureGridSnap({
      gridSize: 20,
      enabled: false,
      snapEnabled: false,
      pattern: 'none',
      majorSize: 0,
    })
    return
  }
  if (mode === 'design') {
    configureGridSnap({
      gridSize: 1,
      enabled: true,
      snapEnabled: false,
      pattern: 'fine',
      majorSize: 0,
    })
    return
  }
  // diagram
  configureGridSnap({
    gridSize: 20,
    enabled: true,
    snapEnabled: true,
    pattern: 'diagram',
    majorSize: 80,
  })
}

export const snapToGrid = (n: number, size = activeGridSize): number => {
  if (!size || size <= 0) return n
  return Math.round(n / size) * size
}

export const snapPointToGrid = (p: XY, size = activeGridSize): XY => ({
  x: snapToGrid(p.x, size),
  y: snapToGrid(p.y, size),
})

/** Snap intermediate route points; keep first/last (port attachments) as-is. */
export const snapRouteInteriorToGrid = (pts: XY[], size = activeGridSize): XY[] => {
  if (!isGridSnapEnabled() || pts.length < 3) return pts
  return pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return { ...p }
    return snapPointToGrid(p, size)
  })
}

/** Snap every point (used for free vertices / unattached line ends). */
export const snapAllPointsToGrid = (pts: XY[], size = activeGridSize): XY[] =>
  pts.map((p) => snapPointToGrid(p, size))

/**
 * Snap a fabric object's left/top to the grid.
 * Skips port markers, export-excluded ghosts, and elbow connectors.
 */
export const snapObjectPositionToGrid = (
  obj: FabricObject,
  size = activeGridSize
): boolean => {
  if (!isGridSnapEnabled() || !size) return false
  if ((obj as FabricObject & { isPortMarker?: boolean }).isPortMarker) return false
  if ((obj as FabricObject & { excludeFromExport?: boolean }).excludeFromExport) return false
  if ((obj as FabricObject & { connectorKind?: string }).connectorKind === 'elbow') return false

  const left = obj.left ?? 0
  const top = obj.top ?? 0
  const nextLeft = snapToGrid(left, size)
  const nextTop = snapToGrid(top, size)
  if (nextLeft === left && nextTop === top) return false
  obj.set({ left: nextLeft, top: nextTop })
  obj.setCoords()
  return true
}

/** Snap polyline local points — used for free lines after edit. */
export const snapPolylinePointsToGrid = (line: Polyline, size = activeGridSize) => {
  if (!isGridSnapEnabled()) return
  const pts = line.points
  if (!pts?.length) return
  const next = pts.map((p) => snapPointToGrid({ x: p.x, y: p.y }, size))
  const changed = next.some((p, i) => p.x !== pts[i].x || p.y !== pts[i].y)
  if (!changed) return
  line.set({ points: next })
  line.setCoords()
  line.dirty = true
}

function drawGridLines(
  ctx: CanvasRenderingContext2D,
  opts: {
    size: number
    worldLeft: number
    worldTop: number
    worldRight: number
    worldBottom: number
    zoom: number
    stroke: string
    skipMultiplesOf?: number
  }
) {
  const { size, worldLeft, worldTop, worldRight, worldBottom, zoom, stroke, skipMultiplesOf } =
    opts
  if (size <= 0) return
  const startX = Math.floor(worldLeft / size) * size
  const startY = Math.floor(worldTop / size) * size
  ctx.strokeStyle = stroke
  ctx.lineWidth = 1 / zoom
  ctx.beginPath()
  for (let x = startX; x <= worldRight + size; x += size) {
    if (skipMultiplesOf && Math.abs(x % skipMultiplesOf) < 1e-6) continue
    ctx.moveTo(x, worldTop - size)
    ctx.lineTo(x, worldBottom + size)
  }
  for (let y = startY; y <= worldBottom + size; y += size) {
    if (skipMultiplesOf && Math.abs(y % skipMultiplesOf) < 1e-6) continue
    ctx.moveTo(worldLeft - size, y)
    ctx.lineTo(worldRight + size, y)
  }
  ctx.stroke()
}

/**
 * Draw a world-space grid that follows pan/zoom.
 * Uses destination-over so lines sit behind objects.
 */
export const setupWorldGrid = (canvas: Canvas): (() => void) => {
  const onAfterRender = () => {
    if (!gridRenderEnabled || gridPattern === 'none' || activeGridSize <= 0) return
    const ctx = canvas.getContext()
    if (!ctx) return
    const vpt = canvas.viewportTransform
    if (!vpt) return

    const zoom = canvas.getZoom() || 1
    // Skip ultra-dense 1px grid when zoomed out (perf)
    const size =
      gridPattern === 'fine' && zoom < 0.85 ? Math.max(1, Math.round(1 / zoom)) : activeGridSize

    const width = canvas.getWidth()
    const height = canvas.getHeight()
    const panX = vpt[4]
    const panY = vpt[5]
    const worldLeft = -panX / zoom
    const worldTop = -panY / zoom
    const worldRight = (width - panX) / zoom
    const worldBottom = (height - panY) / zoom

    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark')

    ctx.save()
    ctx.globalCompositeOperation = 'destination-over'
    ctx.transform(vpt[0], vpt[1], vpt[2], vpt[3], vpt[4], vpt[5])

    const minorStroke = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
    const majorStroke = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)'

    if (gridPattern === 'diagram' && majorGridSize > size) {
      drawGridLines(ctx, {
        size,
        worldLeft,
        worldTop,
        worldRight,
        worldBottom,
        zoom,
        stroke: minorStroke,
        skipMultiplesOf: majorGridSize,
      })
      drawGridLines(ctx, {
        size: majorGridSize,
        worldLeft,
        worldTop,
        worldRight,
        worldBottom,
        zoom,
        stroke: majorStroke,
      })
    } else {
      drawGridLines(ctx, {
        size,
        worldLeft,
        worldTop,
        worldRight,
        worldBottom,
        zoom,
        stroke: minorStroke,
      })
    }

    ctx.fillStyle = isDark ? '#0a0a0a' : '#fafafa'
    ctx.fillRect(
      worldLeft - size * 2,
      worldTop - size * 2,
      worldRight - worldLeft + size * 4,
      worldBottom - worldTop + size * 4
    )
    ctx.restore()
  }

  canvas.on('after:render', onAfterRender)
  return () => {
    canvas.off('after:render', onAfterRender)
  }
}

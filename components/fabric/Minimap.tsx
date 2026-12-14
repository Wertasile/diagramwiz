'use client'

import React, { useEffect, useRef } from 'react'
import {
  Canvas,
  FabricObject,
  Group,
  Line,
  Path,
  Point,
  Polygon,
  Polyline,
} from 'fabric'
import { getVisibleWorldRect } from '@/components/fabric-helper/viewport'
import type { PlaygroundMode } from '@/components/playground/shared/types'

const DEFAULT_WORLD = 4000
const PAD = 80
const DEFAULT_SIZE = 150

type MinimapProps = {
  canvas: Canvas
  size?: number
  mode?: PlaygroundMode
}

function isGuideline(object: FabricObject) {
  const id = (object as FabricObject & { id?: string }).id ?? ''
  return (
    id.startsWith('vertical') ||
    id.startsWith('horizontal') ||
    id.startsWith('__pen-') ||
    id.startsWith('__port-') ||
    id.startsWith('__ghost')
  )
}

function getWorldBounds(canvas: Canvas) {
  const objects = canvas.getObjects().filter((o) => !isGuideline(o))
  if (objects.length === 0) {
    const half = DEFAULT_WORLD / 2
    return { left: -half, top: -half, width: DEFAULT_WORLD, height: DEFAULT_WORLD }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const obj of objects) {
    const bound = obj.getBoundingRect()
    minX = Math.min(minX, bound.left)
    minY = Math.min(minY, bound.top)
    maxX = Math.max(maxX, bound.left + bound.width)
    maxY = Math.max(maxY, bound.top + bound.height)
  }

  minX = Math.min(minX, -PAD)
  minY = Math.min(minY, -PAD)
  maxX = Math.max(maxX, PAD)
  maxY = Math.max(maxY, PAD)

  return {
    left: minX - PAD,
    top: minY - PAD,
    width: maxX - minX + PAD * 2,
    height: maxY - minY + PAD * 2,
  }
}

type MiniMap = {
  toMini: (x: number, y: number) => { x: number; y: number }
  scale: number
}

function strokeColor(isDark: boolean) {
  return isDark ? 'rgba(220, 220, 220, 0.75)' : 'rgba(40, 40, 40, 0.7)'
}

function fillColor(isDark: boolean) {
  return isDark ? 'rgba(220, 220, 220, 0.35)' : 'rgba(40, 40, 40, 0.35)'
}

function drawAabb(
  ctx: CanvasRenderingContext2D,
  obj: FabricObject,
  map: MiniMap,
  isDark: boolean,
) {
  const bound = obj.getBoundingRect()
  const p = map.toMini(bound.left, bound.top)
  const w = Math.max(2, bound.width * map.scale)
  const h = Math.max(2, bound.height * map.scale)
  ctx.fillStyle = fillColor(isDark)
  ctx.fillRect(p.x, p.y, w, h)
}

function pathCommandsToMini(
  ctx: CanvasRenderingContext2D,
  path: Path,
  map: MiniMap,
) {
  const matrix = path.calcTransformMatrix()
  const cmds = path.path
  if (!cmds || cmds.length === 0) return false

  ctx.beginPath()
  for (const cmd of cmds) {
    const op = cmd[0]
    if (op === 'M' && cmd.length >= 3) {
      const p = new Point(Number(cmd[1]), Number(cmd[2])).transform(matrix)
      const m = map.toMini(p.x, p.y)
      ctx.moveTo(m.x, m.y)
    } else if (op === 'L' && cmd.length >= 3) {
      const p = new Point(Number(cmd[1]), Number(cmd[2])).transform(matrix)
      const m = map.toMini(p.x, p.y)
      ctx.lineTo(m.x, m.y)
    } else if (op === 'Q' && cmd.length >= 5) {
      const c = new Point(Number(cmd[1]), Number(cmd[2])).transform(matrix)
      const e = new Point(Number(cmd[3]), Number(cmd[4])).transform(matrix)
      const cm = map.toMini(c.x, c.y)
      const em = map.toMini(e.x, e.y)
      ctx.quadraticCurveTo(cm.x, cm.y, em.x, em.y)
    } else if (op === 'C' && cmd.length >= 7) {
      const c1 = new Point(Number(cmd[1]), Number(cmd[2])).transform(matrix)
      const c2 = new Point(Number(cmd[3]), Number(cmd[4])).transform(matrix)
      const e = new Point(Number(cmd[5]), Number(cmd[6])).transform(matrix)
      const a = map.toMini(c1.x, c1.y)
      const b = map.toMini(c2.x, c2.y)
      const em = map.toMini(e.x, e.y)
      ctx.bezierCurveTo(a.x, a.y, b.x, b.y, em.x, em.y)
    } else if (String(op).toUpperCase() === 'Z') {
      ctx.closePath()
    }
  }
  return true
}

function drawPolylineLike(
  ctx: CanvasRenderingContext2D,
  obj: Polyline | Polygon | Line,
  map: MiniMap,
  isDark: boolean,
  closed: boolean,
) {
  const points =
    obj instanceof Line
      ? [
          { x: obj.x1 ?? 0, y: obj.y1 ?? 0 },
          { x: obj.x2 ?? 0, y: obj.y2 ?? 0 },
        ]
      : (obj.points ?? [])
  if (points.length < 2) {
    drawAabb(ctx, obj, map, isDark)
    return
  }
  const matrix = obj.calcTransformMatrix()
  ctx.beginPath()
  points.forEach((pt, i) => {
    const p = new Point(pt.x, pt.y).transform(matrix)
    const m = map.toMini(p.x, p.y)
    if (i === 0) ctx.moveTo(m.x, m.y)
    else ctx.lineTo(m.x, m.y)
  })
  if (closed) ctx.closePath()
  ctx.strokeStyle = strokeColor(isDark)
  ctx.lineWidth = 1
  ctx.stroke()
  if (closed) {
    ctx.fillStyle = fillColor(isDark)
    ctx.fill()
  }
}

function drawObjectSilhouette(
  ctx: CanvasRenderingContext2D,
  obj: FabricObject,
  map: MiniMap,
  isDark: boolean,
) {
  if (obj instanceof Group) {
    for (const child of obj.getObjects()) {
      drawObjectSilhouette(ctx, child, map, isDark)
    }
    return
  }

  if (obj instanceof Path) {
    if (pathCommandsToMini(ctx, obj, map)) {
      ctx.strokeStyle = strokeColor(isDark)
      ctx.lineWidth = 1
      ctx.stroke()
      const fill = obj.fill
      if (fill && fill !== 'transparent') {
        ctx.fillStyle = fillColor(isDark)
        ctx.fill()
      }
      return
    }
  }

  if (obj instanceof Line) {
    drawPolylineLike(ctx, obj, map, isDark, false)
    return
  }
  if (obj instanceof Polygon) {
    drawPolylineLike(ctx, obj, map, isDark, true)
    return
  }
  if (obj instanceof Polyline) {
    drawPolylineLike(ctx, obj, map, isDark, false)
    return
  }

  // Free-draw paths often land as Path; remaining shapes use AABB.
  drawAabb(ctx, obj, map, isDark)
}

function Minimap({ canvas, size = DEFAULT_SIZE, mode = 'design' }: MinimapProps) {
  const miniRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = miniRef.current
    if (!el) return

    const ctx = el.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    el.width = size * dpr
    el.height = size * dpr
    el.style.width = `${size}px`
    el.style.height = `${size}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const draw = () => {
      const world = getWorldBounds(canvas)
      const scale = Math.min(size / world.width, size / world.height)
      const offsetX = (size - world.width * scale) / 2
      const offsetY = (size - world.height * scale) / 2

      const map: MiniMap = {
        scale,
        toMini: (x, y) => ({
          x: (x - world.left) * scale + offsetX,
          y: (y - world.top) * scale + offsetY,
        }),
      }

      ctx.clearRect(0, 0, size, size)
      const isDark = document.documentElement.classList.contains('dark')
      ctx.fillStyle = isDark ? 'rgba(33, 37, 43, 0.95)' : 'rgba(243, 239, 230, 0.95)'
      ctx.fillRect(0, 0, size, size)

      for (const obj of canvas.getObjects()) {
        if (isGuideline(obj)) continue
        drawObjectSilhouette(ctx, obj, map, isDark)
      }

      const view = getVisibleWorldRect(canvas)
      const tl = map.toMini(view.left, view.top)
      const vw = Math.max(4, view.width * scale)
      const vh = Math.max(4, view.height * scale)
      ctx.strokeStyle = isDark ? 'rgba(96, 165, 250, 0.95)' : 'rgba(37, 99, 235, 0.9)'
      ctx.lineWidth = 1.5
      ctx.strokeRect(tl.x, tl.y, vw, vh)
    }

    const onClick = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top

      const world = getWorldBounds(canvas)
      const scale = Math.min(size / world.width, size / world.height)
      const offsetX = (size - world.width * scale) / 2
      const offsetY = (size - world.height * scale) / 2

      const worldX = (mx - offsetX) / scale + world.left
      const worldY = (my - offsetY) / scale + world.top

      const zoom = canvas.getZoom()
      canvas.absolutePan(
        new Point(
          worldX * zoom - canvas.getWidth() / 2,
          worldY * zoom - canvas.getHeight() / 2,
        ),
      )
      draw()
    }

    draw()
    canvas.on('after:render', draw)
    canvas.on('object:added', draw)
    canvas.on('object:removed', draw)
    canvas.on('object:modified', draw)
    el.addEventListener('click', onClick)

    const themeObserver = new MutationObserver(draw)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    return () => {
      canvas.off('after:render', draw)
      canvas.off('object:added', draw)
      canvas.off('object:removed', draw)
      canvas.off('object:modified', draw)
      el.removeEventListener('click', onClick)
      themeObserver.disconnect()
    }
  }, [canvas, size])

  return (
    <canvas
      ref={miniRef}
      className={`fiGlass fiMinimap fiMinimap--${mode}`}
      width={size}
      height={size}
      aria-label="Canvas minimap"
    />
  )
}

export default Minimap

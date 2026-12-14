'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Point, util, type Canvas, type FabricObject } from 'fabric'
import { getNestChildren } from '@/components/fabric-helper/nesting'
import { isDesignFrame } from './design-frames'
import {
  applyPartialLayout,
  getFrameLayout,
  setFrameLayout,
  type FrameLayout,
} from './design-layout'

type PadSide = 'top' | 'right' | 'bottom' | 'left'
type GapAxis = 'x' | 'y'

type Mark = {
  key: string
  kind: 'padding' | 'gap'
  /** Thin tick rect in screen space */
  tick: { left: number; top: number; width: number; height: number }
  /** Full padding/gap band for hover dashed region */
  band: { left: number; top: number; width: number; height: number }
  /** Larger hit target */
  hit: { left: number; top: number; width: number; height: number }
  value: number
  axis: 'h' | 'v'
  padSide?: PadSide
  gapAxis?: GapAxis
}

type Props = {
  canvas: Canvas
  refreshKey: number
  onChanged?: () => void
}

const PAD =
  typeof window !== 'undefined'
    ? getComputedStyle(document.documentElement).getPropertyValue('--fi-canvas-accent').trim() ||
      '#2563eb'
    : '#2563eb'
const GAP = '#f765a3'
const TICK = 2
const HIT = 10

function toScreen(
  canvas: Canvas,
  originX: number,
  originY: number,
  x: number,
  y: number,
): { x: number; y: number } {
  const screen = util.transformPoint(new Point(x, y), canvas.viewportTransform!)
  return { x: originX + screen.x, y: originY + screen.y }
}

function scaleOf(canvas: Canvas) {
  const vpt = canvas.viewportTransform
  return vpt ? Math.max(0.0001, vpt[0]) : 1
}

function rectFromScene(
  canvas: Canvas,
  originX: number,
  originY: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const a = toScreen(canvas, originX, originY, x, y)
  const b = toScreen(canvas, originX, originY, x + w, y + h)
  return {
    left: Math.min(a.x, b.x),
    top: Math.min(a.y, b.y),
    width: Math.max(1, Math.abs(b.x - a.x)),
    height: Math.max(1, Math.abs(b.y - a.y)),
  }
}

function inflate(rect: { left: number; top: number; width: number; height: number }, pad: number) {
  return {
    left: rect.left - pad,
    top: rect.top - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  }
}

function collectMarks(
  canvas: Canvas,
  frame: FabricObject,
  layout: FrameLayout,
  originX: number,
  originY: number,
): Mark[] {
  const marks: Mark[] = []
  const zoom = scaleOf(canvas)
  const tl = frame.getPointByOrigin('left', 'top')
  const w = frame.getScaledWidth()
  const h = frame.getScaledHeight()
  const pt = Math.max(0, layout.paddingTop)
  const pr = Math.max(0, layout.paddingRight)
  const pb = Math.max(0, layout.paddingBottom)
  const pl = Math.max(0, layout.paddingLeft)
  const tickLen = Math.min(Math.max(16 / zoom, 20), Math.min(w, h) * 0.28)

  const pushPad = (side: PadSide, value: number) => {
    if (value <= 0) return
    let bandScene: { x: number; y: number; w: number; h: number }
    let tickScene: { x: number; y: number; w: number; h: number }
    const axis: 'h' | 'v' = side === 'left' || side === 'right' ? 'h' : 'v'
    if (side === 'top') {
      bandScene = { x: tl.x, y: tl.y, w, h: value }
      tickScene = { x: tl.x + (w - tickLen) / 2, y: tl.y + value / 2 - TICK / 2 / zoom, w: tickLen, h: TICK / zoom }
    } else if (side === 'bottom') {
      bandScene = { x: tl.x, y: tl.y + h - value, w, h: value }
      tickScene = {
        x: tl.x + (w - tickLen) / 2,
        y: tl.y + h - value / 2 - TICK / 2 / zoom,
        w: tickLen,
        h: TICK / zoom,
      }
    } else if (side === 'left') {
      bandScene = { x: tl.x, y: tl.y, w: value, h }
      tickScene = { x: tl.x + value / 2 - TICK / 2 / zoom, y: tl.y + (h - tickLen) / 2, w: TICK / zoom, h: tickLen }
    } else {
      bandScene = { x: tl.x + w - value, y: tl.y, w: value, h }
      tickScene = {
        x: tl.x + w - value / 2 - TICK / 2 / zoom,
        y: tl.y + (h - tickLen) / 2,
        w: TICK / zoom,
        h: tickLen,
      }
    }
    const band = rectFromScene(canvas, originX, originY, bandScene.x, bandScene.y, bandScene.w, bandScene.h)
    const tick = rectFromScene(canvas, originX, originY, tickScene.x, tickScene.y, tickScene.w, tickScene.h)
    marks.push({
      key: `pad-${side}`,
      kind: 'padding',
      tick,
      band,
      hit: inflate(tick, HIT),
      value,
      axis,
      padSide: side,
    })
  }

  pushPad('top', pt)
  pushPad('right', pr)
  pushPad('bottom', pb)
  pushPad('left', pl)

  const frameId = (frame as { objectId?: string }).objectId
  const children = (frameId ? getNestChildren(canvas, frameId) : []).filter(
    (child) => child.visible !== false,
  )
  if (children.length === 0) return marks

  const pushGap = (
    x: number,
    y: number,
    ww: number,
    hh: number,
    key: string,
    value: number,
    gapAxis: GapAxis,
  ) => {
    if (ww <= 0 || hh <= 0 || value <= 0) return
    const band = rectFromScene(canvas, originX, originY, x, y, ww, hh)
    const axis: 'h' | 'v' = gapAxis === 'x' ? 'h' : 'v'
    let tick = band
    if (axis === 'h') {
      // Vertical pink tick (gap between columns) — short centered segment
      const midX = band.left + band.width / 2
      const len = Math.min(band.height * 0.35, Math.max(16, band.height * 0.2))
      tick = {
        left: midX - TICK / 2,
        top: band.top + (band.height - len) / 2,
        width: TICK,
        height: len,
      }
    } else {
      const midY = band.top + band.height / 2
      const len = Math.min(band.width * 0.35, Math.max(16, band.width * 0.2))
      tick = {
        left: band.left + (band.width - len) / 2,
        top: midY - TICK / 2,
        width: len,
        height: TICK,
      }
    }
    marks.push({
      key,
      kind: 'gap',
      tick,
      band,
      hit: inflate(tick, HIT),
      value,
      axis,
      gapAxis,
    })
  }

  // Grid gutters are owned by GridLinesOverlay (track geometry). Keep padding only.
  if (layout.mode === 'grid') {
    return marks
  }

  const isRow = layout.mode === 'row'
  const gapMain = isRow ? layout.gapX : layout.gapY
  const gapCross = isRow ? layout.gapY : layout.gapX

  if (gapMain > 0 && children.length > 1) {
    const sorted = [...children].sort((a, b) => {
      const pa = a.getPointByOrigin('left', 'top')
      const pb = b.getPointByOrigin('left', 'top')
      return isRow ? pa.x - pb.x || pa.y - pb.y : pa.y - pb.y || pa.x - pb.x
    })
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i]
      const b = sorted[i + 1]
      const aTl = a.getPointByOrigin('left', 'top')
      const bTl = b.getPointByOrigin('left', 'top')
      if (isRow) {
        if (Math.abs(aTl.y - bTl.y) > Math.max(a.getScaledHeight(), b.getScaledHeight()) * 0.6) continue
        const right = a.getPointByOrigin('right', 'top').x
        const left = bTl.x
        const gap = left - right
        if (gap > 0.5) {
          const y0 = Math.min(aTl.y, bTl.y)
          const y1 = Math.max(a.getPointByOrigin('left', 'bottom').y, b.getPointByOrigin('left', 'bottom').y)
          pushGap(right, y0, gap, y1 - y0, `gap-main-${i}`, gapMain, 'x')
        }
      } else {
        if (Math.abs(aTl.x - bTl.x) > Math.max(a.getScaledWidth(), b.getScaledWidth()) * 0.6) continue
        const bottom = a.getPointByOrigin('left', 'bottom').y
        const top = bTl.y
        const gap = top - bottom
        if (gap > 0.5) {
          const x0 = Math.min(aTl.x, bTl.x)
          const x1 = Math.max(a.getPointByOrigin('right', 'top').x, b.getPointByOrigin('right', 'top').x)
          pushGap(x0, bottom, x1 - x0, gap, `gap-main-${i}`, gapMain, 'y')
        }
      }
    }
  }

  if (layout.wrap && gapCross > 0 && children.length > 1) {
    const lines = new Map<number, FabricObject[]>()
    const bucket = (value: number) => Math.round(value)
    for (const child of children) {
      const p = child.getPointByOrigin('left', 'top')
      const key = bucket(isRow ? p.y : p.x)
      const list = lines.get(key) ?? []
      list.push(child)
      lines.set(key, list)
    }
    const keys = [...lines.keys()].sort((a, b) => a - b)
    for (let i = 0; i < keys.length - 1; i++) {
      const aKids = lines.get(keys[i])!
      const bKids = lines.get(keys[i + 1])!
      if (isRow) {
        const bottom = Math.max(...aKids.map((c) => c.getPointByOrigin('left', 'bottom').y))
        const top = Math.min(...bKids.map((c) => c.getPointByOrigin('left', 'top').y))
        const gap = top - bottom
        if (gap > 0.5) {
          const lefts = [...aKids, ...bKids].map((c) => c.getPointByOrigin('left', 'top').x)
          const rights = [...aKids, ...bKids].map((c) => c.getPointByOrigin('right', 'top').x)
          pushGap(Math.min(...lefts), bottom, Math.max(...rights) - Math.min(...lefts), gap, `gap-cross-${i}`, gapCross, 'y')
        }
      } else {
        const right = Math.max(...aKids.map((c) => c.getPointByOrigin('right', 'top').x))
        const left = Math.min(...bKids.map((c) => c.getPointByOrigin('left', 'top').x))
        const gap = left - right
        if (gap > 0.5) {
          const tops = [...aKids, ...bKids].map((c) => c.getPointByOrigin('left', 'top').y)
          const bottoms = [...aKids, ...bKids].map((c) => c.getPointByOrigin('left', 'bottom').y)
          pushGap(right, Math.min(...tops), gap, Math.max(...bottoms) - Math.min(...tops), `gap-cross-${i}`, gapCross, 'x')
        }
      }
    }
  }

  return marks
}

export default function LayoutSpacingOverlay({ canvas, refreshKey, onChanged }: Props) {
  const [marks, setMarks] = useState<Mark[]>([])
  const [frame, setFrame] = useState<FabricObject | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [editing, setEditing] = useState<{
    key: string
    value: string
    left: number
    top: number
    kind: 'padding' | 'gap'
    padSide?: PadSide
    gapAxis?: GapAxis
  } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  useEffect(() => {
    let last = ''
    let scheduled = false
    const clearOverlay = () => {
      last = ''
      setMarks((prev) => (prev.length === 0 ? prev : []))
      setFrame(null)
      setHovered(null)
      setEditing(null)
    }
    const run = () => {
      scheduled = false
      try {
        let active = canvas.getActiveObject() as FabricObject | undefined
        if (active && (active as { type?: string }).type === 'activeselection') {
          const selected = (active as { getObjects?: () => FabricObject[] }).getObjects?.() ?? []
          active = selected.length === 1 ? selected[0] : undefined
        }
        if (!active || !isDesignFrame(active) || (active as { isEditing?: boolean }).isEditing) {
          // Always clear — do not gate on `last`. Mode switches bump refreshKey and
          // remount this effect with last='', which previously left stale gap ticks.
          clearOverlay()
          return
        }
        const layout = getFrameLayout(active)
        if (layout.mode === 'free') {
          clearOverlay()
          return
        }
        const canvasEl = canvas.getElement()
        const stage = canvasEl.parentElement
        if (!stage || !canvas.viewportTransform) return
        const host = stage.parentElement ?? stage
        const canvasRect = canvasEl.getBoundingClientRect()
        const hostRect = host.getBoundingClientRect()
        const originX = canvasRect.left - hostRect.left
        const originY = canvasRect.top - hostRect.top
        const next = collectMarks(canvas, active, layout, originX, originY)
        // Include mode so flex→grid (padding-only / empty marks) cannot match a fresh last=''
        // and skip setMarks, leaving pink flex gap bars stuck on screen.
        const signature = `${layout.mode}|${next
          .map(
            (m) =>
              `${m.key}:${Math.round(m.tick.left)}:${Math.round(m.tick.top)}:${Math.round(m.tick.width)}:${Math.round(m.tick.height)}:${m.value}`,
          )
          .join('|')}`
        if (signature === last) {
          setFrame(active)
          return
        }
        last = signature
        setFrame(active)
        setMarks(next)
      } catch {
        // Ignore transient transform errors during rapid viewport updates.
      }
    }
    const update = () => {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(run)
    }
    run()
    canvas.on('after:render', update)
    canvas.on('selection:created', update)
    canvas.on('selection:updated', update)
    canvas.on('selection:cleared', update)
    canvas.on('object:modified', update)
    return () => {
      canvas.off('after:render', update)
      canvas.off('selection:created', update)
      canvas.off('selection:updated', update)
      canvas.off('selection:cleared', update)
      canvas.off('object:modified', update)
    }
  }, [canvas, refreshKey])

  const commitEdit = () => {
    if (!editing || !frame) {
      setEditing(null)
      return
    }
    const next = Number(editing.value)
    if (!Number.isFinite(next) || next < 0) {
      setEditing(null)
      return
    }
    const value = Math.max(0, Math.round(next))
    if (editing.kind === 'padding' && editing.padSide) {
      const key =
        editing.padSide === 'top'
          ? 'paddingTop'
          : editing.padSide === 'right'
            ? 'paddingRight'
            : editing.padSide === 'bottom'
              ? 'paddingBottom'
              : 'paddingLeft'
      setFrameLayout(frame, { [key]: value })
    } else if (editing.kind === 'gap' && editing.gapAxis) {
      setFrameLayout(frame, editing.gapAxis === 'x' ? { gapX: value } : { gapY: value })
    }
    applyPartialLayout(canvas, frame)
    canvas.requestRenderAll()
    onChanged?.()
    setEditing(null)
  }

  if (marks.length === 0) return null

  return (
    <div className="fiLayoutSpacing">
      {marks.map((mark) => {
        const color = mark.kind === 'padding' ? PAD : GAP
        const isHover = hovered === mark.key || editing?.key === mark.key
        return (
          <div key={mark.key} className="fiLayoutMarkGroup">
            {isHover && (
              <>
                <div
                  className="fiLayoutBand"
                  style={{
                    left: mark.band.left,
                    top: mark.band.top,
                    width: mark.band.width,
                    height: mark.band.height,
                    borderColor: color,
                    background:
                      mark.kind === 'padding'
                        ? `color-mix(in oklab, ${PAD} 12%, transparent)`
                        : 'color-mix(in oklab, #f765a3 12%, transparent)',
                  }}
                />
                {editing?.key !== mark.key && (
                  <div
                    className="fiLayoutBadge"
                    style={{
                      left: mark.tick.left + mark.tick.width / 2,
                      top: mark.tick.top + mark.tick.height / 2,
                      background: color,
                    }}
                  >
                    {mark.value}
                  </div>
                )}
              </>
            )}
            <div
              className="fiLayoutTick"
              style={{
                left: mark.tick.left,
                top: mark.tick.top,
                width: mark.tick.width,
                height: mark.tick.height,
                background: color,
              }}
            />
            <div
              className="fiLayoutHit"
              style={{
                left: mark.hit.left,
                top: mark.hit.top,
                width: mark.hit.width,
                height: mark.hit.height,
                cursor: mark.axis === 'h' ? 'ew-resize' : 'ns-resize',
              }}
              onMouseEnter={() => setHovered(mark.key)}
              onMouseLeave={() => setHovered((key) => (key === mark.key ? null : key))}
              onMouseDown={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setEditing({
                  key: mark.key,
                  value: String(mark.value),
                  left: mark.tick.left + mark.tick.width / 2,
                  top: mark.tick.top + mark.tick.height / 2,
                  kind: mark.kind,
                  padSide: mark.padSide,
                  gapAxis: mark.gapAxis,
                })
              }}
            />
          </div>
        )
      })}
      {editing && (
        <input
          ref={inputRef}
          className="fiLayoutEdit"
          style={{
            left: editing.left,
            top: editing.top,
            borderColor: editing.kind === 'padding' ? PAD : GAP,
          }}
          value={editing.value}
          inputMode="decimal"
          onChange={(e) => setEditing({ ...editing, value: e.target.value })}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commitEdit()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              setEditing(null)
            }
          }}
          onMouseDown={(e) => e.stopPropagation()}
        />
      )}
    </div>
  )
}

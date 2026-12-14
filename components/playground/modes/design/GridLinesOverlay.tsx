'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Point, util, type Canvas, type FabricObject } from 'fabric'
import { getNestChildren } from '@/components/fabric-helper/nesting'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import { isDesignFrame } from './design-frames'
import {
  applyPartialLayout,
  getFrameLayout,
  getGridGuideGeometry,
  readGridCell,
  setFrameLayout,
  type GridGutterRect,
} from './design-layout'
import {
  clearSelectedGridCell,
  getSelectedGridCell,
  setSelectedGridCell,
  subscribeGridCellSelection,
} from './grid-selection'

type ScreenRect = { left: number; top: number; width: number; height: number }

type CellView = ScreenRect & {
  key: string
  col: number
  row: number
  empty: boolean
}

type GutterView = ScreenRect & {
  key: string
  axis: 'x' | 'y'
  value: number
  tick: ScreenRect
  hit: ScreenRect
}

type Props = {
  canvas: Canvas
  refreshKey: number
  onChanged?: () => void
}

const GRID_BLUE =
  typeof window !== 'undefined'
    ? getComputedStyle(document.documentElement).getPropertyValue('--fi-canvas-accent').trim() ||
      '#2563eb'
    : '#2563eb'
const TICK = 2
const HIT = 10

function toScreen(canvas: Canvas, originX: number, originY: number, x: number, y: number) {
  const screen = util.transformPoint(new Point(x, y), canvas.viewportTransform!)
  return { x: originX + screen.x, y: originY + screen.y }
}

function rectFromScene(
  canvas: Canvas,
  originX: number,
  originY: number,
  x: number,
  y: number,
  w: number,
  h: number
): ScreenRect {
  const a = toScreen(canvas, originX, originY, x, y)
  const b = toScreen(canvas, originX, originY, x + w, y + h)
  return {
    left: Math.min(a.x, b.x),
    top: Math.min(a.y, b.y),
    width: Math.max(1, Math.abs(b.x - a.x)),
    height: Math.max(1, Math.abs(b.y - a.y)),
  }
}

function inflate(rect: ScreenRect, pad: number): ScreenRect {
  return {
    left: rect.left - pad,
    top: rect.top - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  }
}

function gutterViews(
  canvas: Canvas,
  originX: number,
  originY: number,
  gutters: GridGutterRect[]
): GutterView[] {
  return gutters.map((g) => {
    const sceneW = Math.max(g.width, g.axis === 'x' ? 8 : g.width)
    const sceneH = Math.max(g.height, g.axis === 'y' ? 8 : g.height)
    const sceneLeft = g.axis === 'x' && g.width < 1 ? g.left - sceneW / 2 : g.left
    const sceneTop = g.axis === 'y' && g.height < 1 ? g.top - sceneH / 2 : g.top
    const band = rectFromScene(
      canvas,
      originX,
      originY,
      g.left,
      g.top,
      Math.max(g.width, 1),
      Math.max(g.height, 1)
    )
    const hitBand = rectFromScene(canvas, originX, originY, sceneLeft, sceneTop, sceneW, sceneH)
    let tick = band
    if (g.axis === 'x') {
      const midX = hitBand.left + hitBand.width / 2
      const len = Math.min(hitBand.height * 0.35, Math.max(16, hitBand.height * 0.2))
      tick = {
        left: midX - TICK / 2,
        top: hitBand.top + (hitBand.height - len) / 2,
        width: TICK,
        height: len,
      }
    } else {
      const midY = hitBand.top + hitBand.height / 2
      const len = Math.min(hitBand.width * 0.35, Math.max(16, hitBand.width * 0.2))
      tick = {
        left: hitBand.left + (hitBand.width - len) / 2,
        top: midY - TICK / 2,
        width: len,
        height: TICK,
      }
    }
    return {
      key: `gutter-${g.axis}-${g.index}`,
      axis: g.axis,
      value: g.value,
      left: band.left,
      top: band.top,
      width: band.width,
      height: band.height,
      tick,
      hit: inflate(tick, HIT),
    }
  })
}

export default function GridLinesOverlay({ canvas, refreshKey, onChanged }: Props) {
  const [cells, setCells] = useState<CellView[]>([])
  const [gutters, setGutters] = useState<GutterView[]>([])
  const [frame, setFrame] = useState<FabricObject | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [selectedCell, setSelectedCell] = useState(getSelectedGridCell())
  const [editing, setEditing] = useState<{
    key: string
    axis: 'x' | 'y'
    value: string
    left: number
    top: number
  } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => subscribeGridCellSelection(() => setSelectedCell(getSelectedGridCell())), [])

  useEffect(() => {
    if (!editing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  useEffect(() => {
    let last = ''
    let scheduled = false
    const run = () => {
      scheduled = false
      try {
        let active = canvas.getActiveObject() as FabricObject | undefined
        if (active && (active as { type?: string }).type === 'activeselection') {
          const selected = (active as { getObjects?: () => FabricObject[] }).getObjects?.() ?? []
          active = selected.length === 1 ? selected[0] : undefined
        }

        // Sync cell selection from a selected grid child.
        if (active && !isDesignFrame(active)) {
          const parentId = (active as { parentId?: string | null }).parentId
          if (parentId) {
            const parent = canvas
              .getObjects()
              .find((o) => (o as { objectId?: string }).objectId === parentId)
            if (parent && isDesignFrame(parent) && getFrameLayout(parent).mode === 'grid') {
              const cell = readGridCell(active)
              if (cell) {
                setSelectedGridCell({
                  frameId: ensureObjectId(parent),
                  col: cell.col,
                  row: cell.row,
                })
              }
              active = parent
            }
          }
        }

        const clearOverlay = (frameId?: string) => {
          last = ''
          setCells((prev) => (prev.length === 0 ? prev : []))
          setGutters((prev) => (prev.length === 0 ? prev : []))
          setFrame(null)
          setHovered(null)
          setEditing(null)
          if (frameId) clearSelectedGridCell(frameId)
          else clearSelectedGridCell()
        }

        if (!active || !isDesignFrame(active) || (active as { isEditing?: boolean }).isEditing) {
          clearOverlay()
          return
        }
        const layout = getFrameLayout(active)
        if (layout.mode !== 'grid' || !layout.showGridLines) {
          // Always clear — do not gate on `last`. Mode switches bump refreshKey and
          // remount this effect with last='', which previously left stale cells painted.
          clearOverlay(ensureObjectId(active))
          return
        }
        const geo = getGridGuideGeometry(canvas, active, layout)
        if (!geo) {
          clearOverlay(ensureObjectId(active))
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

        const frameId = ensureObjectId(active)
        const occupied = new Set<string>()
        for (const child of getNestChildren(canvas, frameId)) {
          const cell = readGridCell(child)
          if (cell) occupied.add(`${cell.col},${cell.row}`)
        }

        const nextCells: CellView[] = geo.cells.map((cell) => {
          const rect = rectFromScene(
            canvas,
            originX,
            originY,
            cell.left,
            cell.top,
            cell.width,
            cell.height
          )
          return {
            key: `cell-${cell.col}-${cell.row}`,
            col: cell.col,
            row: cell.row,
            empty: !occupied.has(`${cell.col},${cell.row}`),
            ...rect,
          }
        })
        const nextGutters = [
          ...gutterViews(canvas, originX, originY, geo.guttersX),
          ...gutterViews(canvas, originX, originY, geo.guttersY),
        ]

        const signature = [
          ...nextCells.map(
            (c) =>
              `${c.key}:${Math.round(c.left)}:${Math.round(c.top)}:${Math.round(c.width)}:${Math.round(c.height)}:${c.empty ? 1 : 0}`
          ),
          ...nextGutters.map(
            (g) =>
              `${g.key}:${Math.round(g.left)}:${Math.round(g.top)}:${Math.round(g.width)}:${Math.round(g.height)}:${g.value}`
          ),
        ].join('|')
        if (signature === last) {
          setFrame(active)
          return
        }
        last = signature
        setFrame(active)
        setCells(nextCells)
        setGutters(nextGutters)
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
    setFrameLayout(frame, editing.axis === 'x' ? { gapX: value } : { gapY: value })
    applyPartialLayout(canvas, frame)
    canvas.requestRenderAll()
    onChanged?.()
    setEditing(null)
  }

  if (cells.length === 0 && gutters.length === 0) return null

  const frameId = frame ? ensureObjectId(frame) : null

  return (
    <div className="fiGridLines">
      {cells.map((cell) => {
        const isSelected =
          Boolean(frameId) &&
          selectedCell?.frameId === frameId &&
          selectedCell.col === cell.col &&
          selectedCell.row === cell.row
        return (
          <div
            key={cell.key}
            className={`fiGridCell${isSelected ? ' fiGridCellSelected' : ''}${
              cell.empty ? ' fiGridCellEmpty' : ''
            }`}
            style={{
              left: cell.left,
              top: cell.top,
              width: cell.width,
              height: cell.height,
              // Empty cells capture clicks for selection; occupied cells stay pass-through
              // so Fabric can select the child inside.
              pointerEvents: cell.empty ? 'auto' : 'none',
              cursor: cell.empty ? 'pointer' : undefined,
            }}
            onMouseDown={(event) => {
              if (!cell.empty || !frame) return
              event.preventDefault()
              event.stopPropagation()
              setSelectedGridCell({
                frameId: ensureObjectId(frame),
                col: cell.col,
                row: cell.row,
              })
              canvas.setActiveObject(frame)
              canvas.requestRenderAll()
            }}
          />
        )
      })}
      {gutters.map((gutter) => {
        const isHover = hovered === gutter.key || editing?.key === gutter.key
        return (
          <div key={gutter.key} className="fiGridGutterGroup">
            {isHover && (
              <>
                <div
                  className="fiGridGutterBand"
                  style={{
                    left: gutter.left,
                    top: gutter.top,
                    width: Math.max(gutter.width, 2),
                    height: Math.max(gutter.height, 2),
                  }}
                />
                {editing?.key !== gutter.key && (
                  <div
                    className="fiLayoutBadge"
                    style={{
                      left: gutter.tick.left + gutter.tick.width / 2,
                      top: gutter.tick.top + gutter.tick.height / 2,
                      background: GRID_BLUE,
                    }}
                  >
                    {gutter.value}
                  </div>
                )}
              </>
            )}
            <div
              className="fiGridGutterTick"
              style={{
                left: gutter.tick.left,
                top: gutter.tick.top,
                width: gutter.tick.width,
                height: gutter.tick.height,
              }}
            />
            <div
              className="fiLayoutHit"
              style={{
                left: gutter.hit.left,
                top: gutter.hit.top,
                width: gutter.hit.width,
                height: gutter.hit.height,
                cursor: gutter.axis === 'x' ? 'ew-resize' : 'ns-resize',
              }}
              onMouseEnter={() => setHovered(gutter.key)}
              onMouseLeave={() => setHovered((key) => (key === gutter.key ? null : key))}
              onMouseDown={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setEditing({
                  key: gutter.key,
                  axis: gutter.axis,
                  value: String(gutter.value),
                  left: gutter.tick.left + gutter.tick.width / 2,
                  top: gutter.tick.top + gutter.tick.height / 2,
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
            borderColor: GRID_BLUE,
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

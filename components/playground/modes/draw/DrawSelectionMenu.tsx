'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { FabricObject, type Canvas } from 'fabric'
import { useTheme } from 'next-themes'
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ChevronLeft,
  ChevronRight,
  Copy,
  Link2,
  Trash2,
} from 'lucide-react'
import {
  getFlowchartShape,
  isFlowchartNode,
} from '@/components/fabric-helper/flowchart-node'
import {
  drawFillSwatches,
  drawStrokeSwatches,
  getDrawTheme,
  getThemeInk,
  tagDrawThemePaint,
  themeAwarePaint,
} from '@/components/fabric-helper/draw-theme'
import ToasterSlider, { type ToasterStop } from '@/components/ui/toaster-slider'
import { AppTooltip } from '@/components/ui/app-tooltip'
import {
  getDrawFill,
  getDrawStroke,
  getDrawStrokeWidth,
  setDrawFill,
  setDrawStroke,
  setDrawStrokeWidth,
} from './draw-style'

type Props = {
  canvas: Canvas
}

type StrokeStyle = 'solid' | 'dashed' | 'dotted' | 'brush' | 'oil'
type Styled = FabricObject & {
  strokeStyle?: StrokeStyle
  sloppiness?: number
  link?: string
  rx?: number
  ry?: number
  shapeKind?: string
  themeBaseStroke?: string
  themeBaseFill?: string
}

const styleTarget = (object: FabricObject) =>
  (isFlowchartNode(object) ? (getFlowchartShape(object) ?? object) : object) as Styled

function supportsCorners(object: Styled) {
  return object.type === 'rect' || object.type === 'note' || object.shapeKind === 'stickyNote' || object.shapeKind === 'frame'
}

function cornerStops(object: Styled): ToasterStop[] {
  const full = Math.max(8, Math.round(Math.min(object.width ?? 0, object.height ?? 0) / 2))
  return [
    { id: 'sm', label: 'sm', value: 4 },
    { id: 'md', label: 'md', value: 8 },
    { id: 'lg', label: 'lg', value: 16 },
    { id: 'xl', label: 'xl', value: 28 },
    { id: 'full', label: 'full', value: full },
  ]
}

function dashFor(style: StrokeStyle, width: number): number[] | null {
  const w = Math.max(1, width)
  if (style === 'dashed') return [w * 3, w * 2]
  if (style === 'dotted') return [Math.max(0.5, w * 0.15), w * 1.8]
  if (style === 'oil') return [w * 1.5, w * 0.65]
  return null
}

function capsFor(style: StrokeStyle, sloppiness: number) {
  const soft = style === 'brush' || style === 'oil' || style === 'dotted' || sloppiness > 0
  return {
    strokeLineCap: soft ? 'round' : 'butt',
    strokeLineJoin: soft ? 'round' : 'miter',
  } as const
}

function registerDrawProperties() {
  const current = FabricObject.customProperties ?? []
  FabricObject.customProperties = Array.from(new Set([...current, 'strokeStyle', 'sloppiness', 'link']))
}

registerDrawProperties()

const TUCK_KEY = 'draw.propsTucked'

function readTucked(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(TUCK_KEY) === '1'
  } catch {
    return false
  }
}

export default function DrawSelectionMenu({ canvas }: Props) {
  const { resolvedTheme } = useTheme()
  const theme = getDrawTheme(resolvedTheme === 'dark')
  const strokeSwatches = useMemo(() => drawStrokeSwatches(theme), [theme])
  const fillSwatches = useMemo(() => drawFillSwatches(theme), [theme])
  const ink = getThemeInk(resolvedTheme === 'dark')

  const [selected, setSelected] = useState<FabricObject | null>(null)
  const [tucked, setTucked] = useState(false)
  const [fill, setFill] = useState(() => {
    const value = getDrawFill()
    return value === 'transparent' ? '' : value
  })
  const [stroke, setStroke] = useState(() => getDrawStroke() || ink)
  const [strokeWidth, setStrokeWidth] = useState(() => getDrawStrokeWidth())
  const [widthText, setWidthText] = useState(() => String(getDrawStrokeWidth()))
  const [opacity, setOpacity] = useState(100)
  const [strokeStyle, setStrokeStyle] = useState<StrokeStyle>('solid')
  const [sloppiness, setSloppiness] = useState(0)
  const [corner, setCorner] = useState(0)
  const [cornerText, setCornerText] = useState('0')
  const [link, setLink] = useState('')

  useEffect(() => {
    setTucked(readTucked())
  }, [])

  useEffect(() => {
    const sync = (object?: FabricObject) => {
      if (!object) {
        setSelected(null)
        const nextFill = getDrawFill()
        setFill(nextFill === 'transparent' ? '' : nextFill)
        setStroke(getDrawStroke() || ink)
        const width = getDrawStrokeWidth()
        setStrokeWidth(width)
        setWidthText(String(Math.round(width * 10) / 10))
        setOpacity(100)
        setStrokeStyle('solid')
        setSloppiness(0)
        setCorner(0)
        setCornerText('0')
        setLink('')
        return
      }
      setSelected(object)
      const t = styleTarget(object)
      const nextFill = typeof t.fill === 'string' ? t.fill : ''
      const nextWidth = t.strokeWidth ?? getDrawStrokeWidth()
      const nextCorner = typeof t.rx === 'number' ? t.rx : 0
      setFill(nextFill === 'transparent' ? '' : nextFill)
      setDrawFill(nextFill || 'transparent')
      const nextStroke = typeof t.stroke === 'string' ? t.stroke : ink
      setStroke(nextStroke)
      setDrawStroke(nextStroke)
      setStrokeWidth(nextWidth)
      setDrawStrokeWidth(nextWidth)
      setWidthText(String(Math.round(nextWidth * 10) / 10))
      setOpacity(Math.round((t.opacity ?? 1) * 100))
      setStrokeStyle(t.strokeStyle ?? 'solid')
      setSloppiness(t.sloppiness ?? 0)
      setCorner(nextCorner)
      setCornerText(String(Math.round(nextCorner)))
      setLink(t.link ?? '')
    }
    const onSel = (e: { selected?: FabricObject[] }) => sync(e.selected?.[0])
    const onClear = () => sync(undefined)
    canvas.on('selection:created', onSel)
    canvas.on('selection:updated', onSel)
    canvas.on('selection:cleared', onClear)
    sync(canvas.getActiveObject() ?? undefined)
    return () => {
      canvas.off('selection:created', onSel)
      canvas.off('selection:updated', onSel)
      canvas.off('selection:cleared', onClear)
    }
  }, [canvas, ink])

  const syncBrush = (color: string, width: number) => {
    const brush = canvas.freeDrawingBrush as { color?: string; width?: number } | undefined
    if (!brush) return
    brush.color = color
    brush.width = width
  }

  const targets = () => (selected ? canvas.getActiveObjects().map(styleTarget) : [])
  const primary = selected ? styleTarget(selected) : null
  const corners = primary ? supportsCorners(primary) : false
  const stops = primary ? cornerStops(primary) : []

  const commit = (updates: Record<string, unknown>) => {
    if (!selected) return
    for (const target of targets()) target.set(updates)
    canvas.requestRenderAll()
    canvas.fire('object:modified', { target: selected })
  }

  const applyStroke = (style: StrokeStyle, width: number, rough: number) => {
    const dash = dashFor(style, width)
    if (!selected) {
      setDrawStrokeWidth(width)
      syncBrush(stroke, width)
      return
    }
    if (rough >= 2 && style === 'solid') {
      commit({
        strokeStyle: style,
        sloppiness: rough,
        strokeWidth: width,
        strokeDashArray: [Math.max(1, width * 0.35), Math.max(2, width * 1.1)],
        ...capsFor(style, rough),
      })
      return
    }
    commit({
      strokeStyle: style,
      sloppiness: rough,
      strokeWidth: width,
      strokeDashArray: dash,
      strokeDashOffset: rough > 0 ? rough * 3 : 0,
      ...capsFor(style, rough),
    })
  }

  const applyWidth = (width: number) => {
    const next = Math.max(0, width)
    setStrokeWidth(next)
    setWidthText(String(Math.round(next * 10) / 10))
    setDrawStrokeWidth(next)
    applyStroke(strokeStyle, next, sloppiness)
    syncBrush(stroke, next)
  }

  const applyCorner = (value: number) => {
    if (!selected) return
    const next = Math.max(0, value)
    setCorner(next)
    setCornerText(String(Math.round(next)))
    commit({ rx: next, ry: next })
  }

  const order = (action: 'back' | 'backward' | 'forward' | 'front') => {
    for (const object of canvas.getActiveObjects()) {
      if (action === 'back') canvas.sendObjectToBack(object)
      if (action === 'backward') canvas.sendObjectBackwards(object)
      if (action === 'forward') canvas.bringObjectForward(object)
      if (action === 'front') canvas.bringObjectToFront(object)
    }
    canvas.requestRenderAll()
    if (selected) canvas.fire('object:modified', { target: selected })
  }

  const toggleTuck = () => {
    setTucked((value) => {
      const next = !value
      try {
        localStorage.setItem(TUCK_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }

  return (
    <div className={`fiGlass fiDrawCard${tucked ? ' isTucked' : ''}${selected ? ' hasSelection' : ''}`}>
      <div className="fiDrawCardHead">
        {!tucked ? (
          <span className="fiDrawCardTitle">{selected ? 'Selection' : 'Draw'}</span>
        ) : null}
        <button
          type="button"
          className="fiDrawIcon"
          aria-label={tucked ? 'Expand draw menu' : 'Tuck draw menu'}
          title={tucked ? 'Expand' : 'Tuck aside'}
          onClick={toggleTuck}
        >
          {tucked ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {!tucked && (
        <>
          <section>
            <p className="fiDrawLabel">Stroke</p>
            <div className="fiSwatches">
              {strokeSwatches.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`fiSwatch${stroke.toLowerCase() === color.toLowerCase() ? ' isActive' : ''}`}
                  style={{ background: color }}
                  aria-label={color}
                  onClick={() => {
                    setStroke(color)
                    setDrawStroke(color)
                    syncBrush(color, strokeWidth)
                    if (!selected) return
                    for (const target of targets()) {
                      tagDrawThemePaint(target, { stroke: color })
                      target.set({ stroke: color })
                    }
                    canvas.requestRenderAll()
                    canvas.fire('object:modified', { target: selected })
                  }}
                />
              ))}
              <label
                className={`fiSwatch fiSwatchCustom${
                  strokeSwatches.some((c) => c.toLowerCase() === stroke.toLowerCase()) ? '' : ' isActive'
                }`}
                title="Custom stroke"
              >
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(stroke) ? stroke : ink}
                  aria-label="Custom stroke colour"
                  onChange={(event) => {
                    const raw = event.target.value
                    const next = themeAwarePaint(raw, theme)
                    setStroke(next)
                    setDrawStroke(next)
                    syncBrush(next, strokeWidth)
                    if (!selected) return
                    for (const target of targets()) {
                      tagDrawThemePaint(target, { stroke: raw })
                      target.set({ stroke: next })
                    }
                    canvas.requestRenderAll()
                    canvas.fire('object:modified', { target: selected })
                  }}
                />
              </label>
            </div>
          </section>

          <section>
            <p className="fiDrawLabel">Background</p>
            <div className="fiSwatches">
              {fillSwatches.map((color) => (
                <button
                  key={color || 'none'}
                  type="button"
                  className={`fiSwatch${color === '' ? ' isEmpty' : ''}${fill === color ? ' isActive' : ''}`}
                  style={color ? { background: color } : undefined}
                  aria-label={color || 'No background'}
                  onClick={() => {
                    setFill(color)
                    setDrawFill(color || 'transparent')
                    if (!selected) return
                    for (const target of targets()) {
                      tagDrawThemePaint(target, { fill: color || 'transparent' })
                      target.set({ fill: color || 'transparent' })
                    }
                    canvas.requestRenderAll()
                    canvas.fire('object:modified', { target: selected })
                  }}
                />
              ))}
              <label className="fiSwatch fiSwatchCustom" title="Custom background">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(fill) ? fill : fillSwatches[4] || '#ffec99'}
                  aria-label="Custom background colour"
                  onChange={(event) => {
                    const raw = event.target.value
                    const next = themeAwarePaint(raw, theme)
                    setFill(next)
                    setDrawFill(next)
                    if (!selected) return
                    for (const target of targets()) {
                      tagDrawThemePaint(target, { fill: raw })
                      target.set({ fill: next })
                    }
                    canvas.requestRenderAll()
                    canvas.fire('object:modified', { target: selected })
                  }}
                />
              </label>
            </div>
          </section>

          <section>
            <p className="fiDrawLabel">Size</p>
            <div className="fiDrawSliderRow">
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={Math.min(40, strokeWidth)}
                aria-label="Stroke size"
                onChange={(event) => applyWidth(Number(event.target.value))}
              />
              <input
                type="text"
                inputMode="decimal"
                className="fiDrawNum"
                aria-label="Stroke size in pixels"
                value={widthText}
                onChange={(event) => {
                  setWidthText(event.target.value)
                  const next = Number(event.target.value)
                  if (Number.isFinite(next)) applyWidth(next)
                }}
              />
            </div>
          </section>

          {selected && (
            <>
              <section>
                <p className="fiDrawLabel">Stroke style</p>
                <div className="fiIconRow">
                  <StyleButton active={strokeStyle === 'solid'} label="Solid" onClick={() => { setStrokeStyle('solid'); applyStroke('solid', strokeWidth, sloppiness) }}>
                    <line x1="4" y1="12" x2="20" y2="12" />
                  </StyleButton>
                  <StyleButton active={strokeStyle === 'dashed'} label="Dashed" onClick={() => { setStrokeStyle('dashed'); applyStroke('dashed', strokeWidth, sloppiness) }}>
                    <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="4 3" />
                  </StyleButton>
                  <StyleButton active={strokeStyle === 'dotted'} label="Dotted" onClick={() => { setStrokeStyle('dotted'); applyStroke('dotted', strokeWidth, sloppiness) }}>
                    <line x1="4" y1="12" x2="20" y2="12" strokeDasharray="1 3" strokeLinecap="round" />
                  </StyleButton>
                  <StyleButton active={strokeStyle === 'brush'} label="Paintbrush" onClick={() => { setStrokeStyle('brush'); applyStroke('brush', strokeWidth, sloppiness) }}>
                    <path d="M4 14c2-4 3-4 5-1s3 4 5 0 3-3 6-1" />
                  </StyleButton>
                  <StyleButton active={strokeStyle === 'oil'} label="Oil paint" onClick={() => { setStrokeStyle('oil'); applyStroke('oil', strokeWidth, sloppiness) }}>
                    <path d="M4 13c2 2 3-3 6-1s3 4 5 1 3-2 5 0" strokeWidth="3" />
                  </StyleButton>
                </div>
              </section>

              <section>
                <p className="fiDrawLabel">Sloppiness</p>
                <div className="fiIconRow">
                  {[0, 1, 2].map((level) => (
                    <StyleButton
                      key={level}
                      active={sloppiness === level}
                      label={level === 0 ? 'Architect' : level === 1 ? 'Artist' : 'Cartoonist'}
                      onClick={() => {
                        setSloppiness(level)
                        applyStroke(strokeStyle, strokeWidth, level)
                      }}
                    >
                      {level === 0 ? <line x1="4" y1="12" x2="20" y2="12" /> : null}
                      {level === 1 ? <path d="M4 13c2-2 3 2 5 0s3-2 5 0 3 2 6 0" /> : null}
                      {level === 2 ? <path d="M3 14c2-5 2 4 4-1s2 5 4 0 2-5 5-1 2 4 5 0" /> : null}
                    </StyleButton>
                  ))}
                </div>
              </section>

              <section>
                <p className="fiDrawLabel">Corners</p>
                <div className="fiDrawSliderRow">
                  <ToasterSlider
                    label="Corners"
                    stops={stops}
                    value={corner}
                    disabled={!corners}
                    onChange={applyCorner}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    className="fiDrawNum"
                    aria-label="Corner radius in pixels"
                    disabled={!corners}
                    value={cornerText}
                    onChange={(event) => {
                      setCornerText(event.target.value)
                      const next = Number(event.target.value)
                      if (Number.isFinite(next)) applyCorner(next)
                    }}
                  />
                </div>
              </section>

              <section>
                <p className="fiDrawLabel">Opacity</p>
                <div className="fiOpacityRow">
                  <span>0</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={opacity}
                    aria-label="Opacity"
                    onChange={(event) => {
                      const next = Number(event.target.value)
                      setOpacity(next)
                      commit({ opacity: next / 100 })
                    }}
                  />
                  <span>100</span>
                </div>
              </section>

              <section>
                <p className="fiDrawLabel">Layers</p>
                <div className="fiIconRow">
                  <AppTooltip content="Send to back">
                    <button type="button" className="fiDrawIcon" aria-label="Send to back" onClick={() => order('back')}>
                      <ArrowDownToLine size={14} />
                    </button>
                  </AppTooltip>
                  <AppTooltip content="Send backward">
                    <button type="button" className="fiDrawIcon" aria-label="Send backward" onClick={() => order('backward')}>
                      <ArrowDown size={14} />
                    </button>
                  </AppTooltip>
                  <AppTooltip content="Bring forward">
                    <button type="button" className="fiDrawIcon" aria-label="Bring forward" onClick={() => order('forward')}>
                      <ArrowUp size={14} />
                    </button>
                  </AppTooltip>
                  <AppTooltip content="Bring to front">
                    <button type="button" className="fiDrawIcon" aria-label="Bring to front" onClick={() => order('front')}>
                      <ArrowUpToLine size={14} />
                    </button>
                  </AppTooltip>
                </div>
              </section>

              <section>
                <p className="fiDrawLabel">Actions</p>
                <div className="fiIconRow">
                  <AppTooltip content="Duplicate">
                    <button
                      type="button"
                      className="fiDrawIcon"
                      aria-label="Duplicate"
                      onClick={() => {
                        const active = canvas.getActiveObject()
                        if (!active) return
                        void active.clone().then((cloned: FabricObject) => {
                          cloned.set({ left: (active.left ?? 0) + 16, top: (active.top ?? 0) + 16 })
                          canvas.add(cloned)
                          canvas.setActiveObject(cloned)
                          canvas.requestRenderAll()
                        })
                      }}
                    >
                      <Copy size={14} />
                    </button>
                  </AppTooltip>
                  <AppTooltip content="Delete">
                    <button
                      type="button"
                      className="fiDrawIcon"
                      aria-label="Delete"
                      onClick={() => {
                        for (const object of canvas.getActiveObjects()) canvas.remove(object)
                        canvas.discardActiveObject()
                        canvas.requestRenderAll()
                        setSelected(null)
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </AppTooltip>
                  <AppTooltip content={link || 'Link'}>
                    <button
                      type="button"
                      className={`fiDrawIcon${link ? ' isActive' : ''}`}
                      aria-label={link || 'Link'}
                      onClick={() => {
                        const next = window.prompt('Link for this object', link)
                        if (next === null) return
                        setLink(next.trim())
                        commit({ link: next.trim() })
                      }}
                    >
                      <Link2 size={14} />
                    </button>
                  </AppTooltip>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}

function StyleButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <AppTooltip content={label}>
      <button
        type="button"
        className={`fiDrawIcon${active ? ' isActive' : ''}`}
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {children}
        </svg>
      </button>
    </AppTooltip>
  )
}

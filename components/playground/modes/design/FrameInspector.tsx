'use client'

import React, { useEffect, useRef, useState } from 'react'
import { FiAccordion } from '@/components/ui/fi-accordion'
import { FabricObject, Point, Rect, Textbox, type Canvas } from 'fabric'
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDownToLine,
  ArrowUpToLine,
  Columns2,
  FlipHorizontal2,
  FlipVertical2,
  Grid2x2,
  Rows2,
  Scan,
  SlidersHorizontal,
  Square,
  WrapTextIcon,
} from 'lucide-react'
import ColorField from '@/components/fabric/sidebar/ColorField'
import EffectsPanel, {
  applyEffectsToTarget,
  readEffectsState,
  type EffectsPanelHandle,
  type EffectsState,
} from '@/components/fabric/sidebar/EffectsPanel'
import Cropping from '@/components/fabric/cropping/Cropping'
import CroppingSettings from '@/components/fabric/cropping/CroppingSettings'
import {
  copyObjectAsPng,
  copyObjectAsSvg,
  exportObjectAsFabricJson,
  exportObjectAsJpg,
  exportObjectAsPng,
  exportObjectAsSvg,
  isCropFrame,
  supportsSvgExport,
} from '@/components/fabric-helper/export-utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import BoundValueField from '@/components/playground/variables/BoundValueField'
import StyleLinkMenu from '@/components/playground/variables/StyleLinkMenu'
import { AppTooltip, IconButton } from '@/components/ui/app-tooltip'
import { FiField, FiFieldBlock, FiInput, FiRow } from '@/components/ui/fi-field'
import {
  applyColourSetValue,
  applyTextStyleValue,
  fabricFontWeight,
  getBoundVariableId,
  setPropertyBinding,
} from '@/components/playground/variables/bindings'
import type { DesignVariable, TextStyleValue } from '@/components/playground/variables/types'
import type { ColorFill } from '@/components/color-fill'
import ComponentSection, { ComponentMark } from './ComponentSection'
import type { DesignComponent } from '@/components/playground/components/types'
import { flipObject, isDesignFrame } from './design-frames'
import {
  ensureChildAboveParent,
  getNestChildren,
  type NestedObject,
} from '@/components/fabric-helper/nesting'
import {
  applyPartialLayout,
  clampAxis,
  defaultTrack,
  emptyAxisSize,
  ensureTracks,
  getFrameLayout,
  parentIsAutoLayout,
  readAxisSize,
  setFrameLayout,
  syncClipsForMovedFrame,
  writeAxisSize,
  type AxisSize,
  type FrameLayout,
  type FrameLayoutMode,
  type GridTrack,
  type SizeMode,
  type TrackSizing,
} from './design-layout'
import FlexAlignGrid from './FlexAlignGrid'
import GridSizePicker from './GridSizePicker'
import GridTracksMenu from './GridTracksMenu'
import {
  ArrowLineDownIcon,
  ArrowLineRightIcon,
  CaretDownIcon,
  CopyIcon,
  CornersOutIcon,
  DownloadSimpleIcon,
  EyeIcon,
  LockSimple,
  PlusIcon,
  MinusIcon,
} from '@phosphor-icons/react'
import { RectangleDashedIcon } from '@phosphor-icons/react/dist/ssr'
import { getMeta } from '@/components/playground/components/instance'
import {
  applyTextSizing,
  bindTextSizing,
  isDesignTextbox,
  isTextObject,
  type TextHost,
  type TextSizing,
  type VerticalAlign,
} from '@/components/fabric-helper/text-sizing'

type Props = {
  canvas: Canvas
  frame: FabricObject
  refreshKey: number
  onChanged: () => void
  variables: DesignVariable[]
  components: DesignComponent[]
  onComponentsChange: (next: DesignComponent[]) => void
}

type StrokeAlign = 'inside' | 'center' | 'outside'
type StrokeSides = { left: number; right: number; top: number; bottom: number }

type StrokeHost = FabricObject & {
  strokeAlign?: StrokeAlign
  strokeSides?: StrokeSides
  strokeCustom?: boolean
  strokeVisual?: number
  rx?: number
  ry?: number
}

const STROKE_PROPS = ['strokeAlign', 'strokeSides', 'strokeCustom', 'strokeVisual'] as const

function registerStrokeProperties() {
  const current = FabricObject.customProperties ?? []
  FabricObject.customProperties = Array.from(new Set([...current, ...STROKE_PROPS]))
}

registerStrokeProperties()

const KAPPA = 0.5522847498
let strokeScratch: HTMLCanvasElement | null = null

function sidesEqual(sides: StrokeSides) {
  return sides.left === sides.right && sides.left === sides.top && sides.left === sides.bottom
}

function sameSides(width: number): StrokeSides {
  return { left: width, right: width, top: width, bottom: width }
}

function readSides(obj: StrokeHost, fallback: number): StrokeSides {
  const raw = obj.strokeSides
  if (!raw) return sameSides(fallback)
  return {
    left: Number(raw.left) || 0,
    right: Number(raw.right) || 0,
    top: Number(raw.top) || 0,
    bottom: Number(raw.bottom) || 0,
  }
}

function traceFramePath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rx: number,
  ry: number,
) {
  const x = -w / 2
  const y = -h / 2
  const crx = rx ? Math.min(rx, w / 2) : 0
  const cry = ry ? Math.min(ry, h / 2) : 0
  ctx.beginPath()
  if (crx === 0 && cry === 0) {
    ctx.rect(x, y, w, h)
    return
  }
  ctx.moveTo(x + crx, y)
  ctx.lineTo(x + w - crx, y)
  ctx.bezierCurveTo(x + w - KAPPA * crx, y, x + w, y + KAPPA * cry, x + w, y + cry)
  ctx.lineTo(x + w, y + h - cry)
  ctx.bezierCurveTo(x + w, y + h - KAPPA * cry, x + w - KAPPA * crx, y + h, x + w - crx, y + h)
  ctx.lineTo(x + crx, y + h)
  ctx.bezierCurveTo(x + KAPPA * crx, y + h, x, y + h - KAPPA * cry, x, y + h - cry)
  ctx.lineTo(x, y + cry)
  ctx.bezierCurveTo(x, y + KAPPA * cry, x + KAPPA * crx, y, x + crx, y)
  ctx.closePath()
}

function scratchContext(width: number, height: number) {
  if (typeof document === 'undefined') return null
  const dpr = window.devicePixelRatio || 1
  const canvas = strokeScratch ?? document.createElement('canvas')
  strokeScratch = canvas
  const pxW = Math.max(1, Math.ceil(width * dpr))
  const pxH = Math.max(1, Math.ceil(height * dpr))
  if (canvas.width !== pxW || canvas.height !== pxH) {
    canvas.width = pxW
    canvas.height = pxH
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  return { canvas, ctx }
}

function paintUniformStroke(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rx: number,
  ry: number,
  width: number,
  align: StrokeAlign,
  color: string,
) {
  if (width <= 0) return
  if (align === 'center') {
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    traceFramePath(ctx, w, h, rx, ry)
    ctx.stroke()
    ctx.restore()
    return
  }
  if (align === 'inside') {
    ctx.save()
    traceFramePath(ctx, w, h, rx, ry)
    ctx.clip()
    ctx.strokeStyle = color
    ctx.lineWidth = width * 2
    traceFramePath(ctx, w, h, rx, ry)
    ctx.stroke()
    ctx.restore()
    return
  }
  const pad = Math.ceil(width) + 2
  const cw = w + pad * 2
  const ch = h + pad * 2
  const scratch = scratchContext(cw, ch)
  if (!scratch) return
  const off = scratch.ctx
  off.save()
  off.translate(cw / 2, ch / 2)
  off.strokeStyle = color
  off.lineWidth = width * 2
  traceFramePath(off, w, h, rx, ry)
  off.stroke()
  off.globalCompositeOperation = 'destination-out'
  traceFramePath(off, w, h, rx, ry)
  off.fillStyle = '#000'
  off.fill()
  off.restore()
  ctx.drawImage(scratch.canvas, -w / 2 - pad, -h / 2 - pad, cw, ch)
}

function paintSideStrokes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sides: StrokeSides,
  align: StrokeAlign,
  color: string,
) {
  const x = -w / 2
  const y = -h / 2
  const left = Math.max(0, sides.left)
  const right = Math.max(0, sides.right)
  const top = Math.max(0, sides.top)
  const bottom = Math.max(0, sides.bottom)
  const boxes: Array<[number, number, number, number]> = []
  if (align === 'inside') {
    if (left) boxes.push([x, y, left, h])
    if (right) boxes.push([x + w - right, y, right, h])
    if (top) boxes.push([x, y, w, top])
    if (bottom) boxes.push([x, y + h - bottom, w, bottom])
  } else if (align === 'outside') {
    if (left) boxes.push([x - left, y - top, left, h + top + bottom])
    if (right) boxes.push([x + w, y - top, right, h + top + bottom])
    if (top) boxes.push([x - left, y - top, w + left + right, top])
    if (bottom) boxes.push([x - left, y + h, w + left + right, bottom])
  } else {
    if (left) boxes.push([x - left / 2, y - top / 2, left, h + (top + bottom) / 2])
    if (right) boxes.push([x + w - right / 2, y - top / 2, right, h + (top + bottom) / 2])
    if (top) boxes.push([x - left / 2, y - top / 2, w + (left + right) / 2, top])
    if (bottom) boxes.push([x - left / 2, y + h - bottom / 2, w + (left + right) / 2, bottom])
  }
  ctx.save()
  ctx.fillStyle = color
  for (const [bx, by, bw, bh] of boxes) ctx.fillRect(bx, by, bw, bh)
  ctx.restore()
}

function boundsStrokeWidth(align: StrokeAlign, visual: number) {
  if (visual <= 0) return 0
  // Fabric skips `_renderStroke` when strokeWidth is 0. Keep a hairline so our
  // custom inside/outside painter still runs; the visual width lives in strokeVisual.
  if (align === 'inside') return 0.001
  if (align === 'outside') return visual * 2
  return visual
}

function ensureStrokePainter() {
  const proto = Rect.prototype as typeof Rect.prototype & { __strokePainter?: boolean }
  if (proto.__strokePainter) return
  const original = proto._renderStroke
  proto._renderStroke = function (this: StrokeHost, ctx: CanvasRenderingContext2D) {
    if (!this.strokeAlign && !this.strokeCustom) return original.call(this, ctx)
    const color = this.stroke
    if (typeof color !== 'string' || color === 'transparent') return
    const visual = this.strokeVisual ?? this.strokeWidth ?? 0
    const sides = readSides(this, visual)
    const align = this.strokeAlign ?? 'center'
    const perSide = Boolean(this.strokeCustom) && !sidesEqual(sides)
    const w = this.width ?? 0
    const h = this.height ?? 0
    if (!perSide) {
      const width = this.strokeCustom ? sides.left : visual
      paintUniformStroke(ctx, w, h, this.rx ?? 0, this.ry ?? 0, width, align, color)
      return
    }
    paintSideStrokes(ctx, w, h, sides, align, color)
  }
  proto.__strokePainter = true
}

ensureStrokePainter()

function applyFrameFill(frame: FabricObject, fill: unknown, canvas?: Canvas) {
  frame.set({
    fill: fill == null || fill === '' ? 'transparent' : fill,
    objectCaching: false,
  })
  frame.dirty = true
  frame.setCoords()
  if (canvas && isDesignFrame(frame)) {
    // Keep nested frame chrome above its parent so fill/stroke aren't covered.
    const parentId = (frame as NestedObject).parentId
    if (parentId) {
      const parent = canvas.getObjects().find((o) => (o as NestedObject).objectId === parentId)
      if (parent) ensureChildAboveParent(canvas, parent, frame)
    }
    syncClipsForMovedFrame(canvas, frame)
  }
}

function applyFrameStroke(
  frame: FabricObject,
  opts: { color: string; width: number; align: StrokeAlign; sides: StrokeSides; custom: boolean },
  canvas?: Canvas,
) {
  ensureStrokePainter()
  const visual = opts.custom
    ? Math.max(opts.sides.left, opts.sides.right, opts.sides.top, opts.sides.bottom)
    : opts.width
  const host = frame as StrokeHost
  host.strokeAlign = opts.align
  host.strokeSides = opts.sides
  host.strokeCustom = opts.custom
  host.strokeVisual = visual
  frame.set({
    stroke: opts.color,
    strokeWidth: boundsStrokeWidth(opts.align, visual),
    paintFirst: 'fill',
    objectCaching: false,
  })
  frame.dirty = true
  frame.setCoords()
  if (canvas && isDesignFrame(frame)) {
    const parentId = (frame as NestedObject).parentId
    if (parentId) {
      const parent = canvas.getObjects().find((o) => (o as NestedObject).objectId === parentId)
      if (parent) ensureChildAboveParent(canvas, parent, frame)
    }
    syncClipsForMovedFrame(canvas, frame)
  }
}

function hasPaintFill(value: unknown) {
  if (value == null || value === '' || value === 'transparent') return false
  return true
}

function hasPaintStroke(color: unknown, width: number) {
  if (!(width > 0)) return false
  if (color == null || color === '' || color === 'transparent') return false
  return true
}

function alignSelection(
  canvas: Canvas,
  mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'
) {
  const objects = canvas.getActiveObjects()
  if (objects.length < 2) return
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const boxes = objects.map((o) => {
    const tl = o.getPointByOrigin('left', 'top')
    const w = o.getScaledWidth()
    const h = o.getScaledHeight()
    minX = Math.min(minX, tl.x)
    minY = Math.min(minY, tl.y)
    maxX = Math.max(maxX, tl.x + w)
    maxY = Math.max(maxY, tl.y + h)
    return { o, tl, w, h }
  })
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2
  for (const { o, tl, w, h } of boxes) {
    let x = tl.x
    let y = tl.y
    if (mode === 'left') x = minX
    if (mode === 'centerX') x = midX - w / 2
    if (mode === 'right') x = maxX - w
    if (mode === 'top') y = minY
    if (mode === 'centerY') y = midY - h / 2
    if (mode === 'bottom') y = maxY - h
    o.setPositionByOrigin(new Point(x, y), 'left', 'top')
    o.setCoords()
  }
  canvas.requestRenderAll()
}

export default function FrameInspector({
  canvas,
  frame,
  refreshKey,
  onChanged,
  variables,
  components,
  onComponentsChange,
}: Props) {
  const [layout, setLayoutState] = useState<FrameLayout>(() => getFrameLayout(frame))
  const [gridPickerOpen, setGridPickerOpen] = useState(false)
  const [gridTracksOpen, setGridTracksOpen] = useState(false)
  const [individualPadding, setIndividualPadding] = useState(false)
  const [name, setName] = useState((frame as { name?: string }).name ?? 'Frame')
  const [x, setX] = useState(0)
  const [y, setY] = useState(0)
  const [w, setW] = useState(0)
  const [h, setH] = useState(0)
  const [angle, setAngle] = useState(0)
  const [skewX, setSkewX] = useState(0)
  const [skewY, setSkewY] = useState(0)
  const [opacity, setOpacity] = useState(1)
  const [radius, setRadius] = useState(0)
  const [fill, setFill] = useState<unknown>('#ffffff')
  const [stroke, setStroke] = useState('#111111')
  const [strokeWidth, setStrokeWidth] = useState(1)
  const [strokeWidthMode, setStrokeWidthMode] = useState<StrokeAlign>('center')
  const [strokeSides, setStrokeSides] = useState<StrokeSides>({ left: 1, right: 1, top: 1, bottom: 1 })
  const [openStrokeCustom, setOpenStrokeCustom] = useState(false)
  const effectsRef = useRef<EffectsPanelHandle>(null)
  const [effects, setEffects] = useState<EffectsState>(() => readEffectsState(frame))
  const [openFill, setOpenFill] = useState(true)
  const [openStroke, setOpenStroke] = useState(false)
  const [bindTick, setBindTick] = useState(0)
  const [content, setContent] = useState('')
  const [fontFamily, setFontFamily] = useState('Arial')
  const [fontWeight, setFontWeight] = useState('normal')
  const [fontSize, setFontSize] = useState(16)
  const [lineHeight, setLineHeight] = useState('1.2')
  const [letterSpacing, setLetterSpacing] = useState('0')
  const [textAlign, setTextAlign] = useState('left')
  const [verticalAlign, setVerticalAlign] = useState<VerticalAlign>('top')
  const [textSizing, setTextSizing] = useState<TextSizing>('grow-height')
  const [textClip, setTextClip] = useState(false)
  const [axis, setAxis] = useState<AxisSize>(emptyAxisSize)
  const [childCount, setChildCount] = useState(0)

  const isFrame = isDesignFrame(frame)
  const isText = isTextObject(frame)
  const isDesignText = isDesignTextbox(frame)
  const parentAuto = parentIsAutoLayout(canvas, frame)
  const supportsRadius = frame.type === 'rect' || isFrame
  const supportsStrokeBox = frame.type === 'rect' || isFrame

  const bind = (propKey: string, variableId: string | null) => {
    setPropertyBinding(frame, propKey, variableId)
    setBindTick((n) => n + 1)
  }

  const boundId = (propKey: string) => {
    void bindTick
    return getBoundVariableId(frame, propKey)
  }

  const syncFromFrame = (obj: FabricObject) => {
    const tl = obj.getPointByOrigin('left', 'top')
    const kindName = isTextObject(obj) ? 'Text' : isDesignFrame(obj) ? 'Frame' : obj.type ?? 'Object'
    setName((obj as { name?: string }).name ?? kindName)
    const nextLayout = getFrameLayout(obj)
    setLayoutState(nextLayout)
    if (
      nextLayout.paddingLeft !== nextLayout.paddingRight ||
      nextLayout.paddingTop !== nextLayout.paddingBottom
    ) {
      setIndividualPadding(true)
    }
    setX(Math.round(tl.x))
    setY(Math.round(tl.y))
    setW(Math.round(obj.getScaledWidth()))
    setH(Math.round(obj.getScaledHeight()))
    setAngle(Math.round(obj.angle ?? 0))
    setSkewX(Math.round(obj.skewX ?? 0))
    setSkewY(Math.round(obj.skewY ?? 0))
    setOpacity(obj.opacity ?? 1)
    setRadius(typeof (obj as unknown as { rx?: number }).rx === 'number' ? (obj as unknown as { rx: number }).rx : 0)
    setFill(hasPaintFill(obj.fill) ? obj.fill : null)
    const host = obj as StrokeHost
    const visual = typeof host.strokeVisual === 'number' ? host.strokeVisual : (obj.strokeWidth ?? 1)
    setStroke(
      typeof obj.stroke === 'string' && obj.stroke !== 'transparent' ? obj.stroke : '#111111'
    )
    setStrokeWidth(visual > 0 && hasPaintStroke(obj.stroke, visual) ? visual : 0)
    setStrokeWidthMode(host.strokeAlign ?? 'center')
    setStrokeSides(readSides(host, visual))
    setOpenStrokeCustom(Boolean(host.strokeCustom))
    setEffects(readEffectsState(obj))
    setAxis(readAxisSize(obj))
    setTextClip(Boolean((obj as TextHost).clipContent))
    const nestId = (obj as NestedObject).objectId
    setChildCount(isDesignFrame(obj) && nestId ? getNestChildren(canvas, nestId).length : 0)
    if (isTextObject(obj)) {
      const text = obj as TextHost & { isPlaceholder?: boolean }
      if (isDesignTextbox(text)) bindTextSizing(text)
      setContent(text.isPlaceholder ? '' : text.text ?? '')
      setFontFamily(text.fontFamily ?? 'Arial')
      setFontWeight(String(text.fontWeight ?? 'normal'))
      setFontSize(text.fontSize ?? 16)
      setLineHeight(String(text.lineHeight ?? 1.2))
      setLetterSpacing(String(text.charSpacing ?? 0))
      setTextAlign(text.textAlign ?? 'left')
      setVerticalAlign(text.verticalAlign ?? 'top')
      setTextSizing(text.textSizing ?? 'grow-height')
    }
  }

  useEffect(() => {
    syncFromFrame(frame)
    const onMod = (e: { target?: FabricObject }) => {
      if (e.target === frame) syncFromFrame(frame)
    }
    canvas.on('object:modified', onMod)
    canvas.on('object:moving', onMod)
    canvas.on('object:scaling', onMod)
    return () => {
      canvas.off('object:modified', onMod)
      canvas.off('object:moving', onMod)
      canvas.off('object:scaling', onMod)
    }
  }, [canvas, frame, refreshKey])

  const refresh = () => {
    if (isDesignFrame(frame)) applyPartialLayout(canvas, frame)
    else canvas.requestRenderAll()
    syncFromFrame(frame)
    onChanged()
  }

  const commitText = (patch: Record<string, unknown>) => {
    if (!isTextObject(frame)) return
    const text = frame as Textbox
    text.set(patch)
    if (isDesignTextbox(text)) applyTextSizing(text)
    syncFromFrame(text)
    if (isDesignTextbox(text)) applyPartialLayout(canvas, text)
    canvas.requestRenderAll()
    onChanged()
  }

  const sizingFromAxis = (next: AxisSize): TextSizing => {
    if (next.heightMode === 'hug' && next.widthMode === 'hug') return 'grow-width'
    if (next.heightMode === 'hug') return 'grow-height'
    return 'fixed'
  }

  const changeAxis = (axisName: 'width' | 'height', mode: SizeMode) => {
    writeAxisSize(frame, axisName === 'width' ? { widthMode: mode } : { heightMode: mode })
    if (isDesignTextbox(frame)) {
      const next = readAxisSize(frame)
      const sizing = sizingFromAxis(next)
      ;(frame as TextHost).textSizing = sizing
      // Fill/fixed width: keep current box width as a seed; parent layout assigns the real fill.
      const widthSeed =
        next.widthMode === 'fill' || next.widthMode === 'fixed' || sizing === 'grow-height'
          ? { width: frame.width ?? undefined }
          : undefined
      applyTextSizing(frame as Textbox, widthSeed)
    }
    applyPartialLayout(canvas, frame)
    syncFromFrame(frame)
    canvas.requestRenderAll()
    onChanged()
  }

  const setLimit = (key: 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight', value: number | null) => {
    writeAxisSize(frame, { [key]: value })
    applyPartialLayout(canvas, frame)
    syncFromFrame(frame)
    canvas.requestRenderAll()
    onChanged()
  }

  const chooseTextSizing = (mode: TextSizing) => {
    const current = readAxisSize(frame)
    if (mode === 'grow-width') writeAxisSize(frame, { widthMode: 'hug', heightMode: 'hug' })
    else if (mode === 'grow-height') {
      writeAxisSize(frame, {
        widthMode: current.widthMode === 'fill' && parentIsAutoLayout(canvas, frame) ? 'fill' : 'fixed',
        heightMode: 'hug',
      })
    } else writeAxisSize(frame, { widthMode: 'fixed', heightMode: 'fixed' })
    commitText({ textSizing: mode })
  }

  const patchLayout = (patch: Partial<FrameLayout>) => {
    setFrameLayout(frame, patch)
    setLayoutState(getFrameLayout(frame))
    refresh()
  }

  const setTrack = (
    kind: 'columnTracks' | 'rowTracks',
    index: number,
    next: Partial<GridTrack>,
  ) => {
    const current = getFrameLayout(frame)
    const tracks = [...(kind === 'columnTracks' ? current.columnTracks : current.rowTracks)]
    const prev = tracks[index] ?? defaultTrack()
    const sizing = (next.sizing ?? prev.sizing) as TrackSizing
    const value =
      next.value != null
        ? next.value
        : sizing === 'fr'
          ? Math.max(0.0001, prev.value || 1)
          : sizing === 'percent'
            ? Math.max(0, prev.value || 0)
            : sizing === 'fixed'
              ? Math.max(1, prev.value || 40)
              : 0
    tracks[index] = { sizing, value }
    patchLayout({ [kind]: ensureTracks(kind === 'columnTracks' ? current.columns : current.rows, tracks) })
  }

  const setPos = (nx: number, ny: number) => {
    frame.setPositionByOrigin(new Point(nx, ny), 'left', 'top')
    frame.setCoords()
    setX(nx)
    setY(ny)
    refresh()
  }

  const setSize = (nw: number, nh: number, axisName?: 'width' | 'height') => {
    const limits = readAxisSize(frame)
    if (axisName !== 'height') nw = clampAxis(nw, limits.minWidth, limits.maxWidth)
    if (axisName !== 'width') nh = clampAxis(nh, limits.minHeight, limits.maxHeight)
    if (isDesignTextbox(frame)) {
      frame.set({
        width: Math.max(1, nw),
        height: Math.max(1, nh),
        scaleX: 1,
        scaleY: 1,
      })
      const patch: Partial<AxisSize> = {}
      if (!axisName || axisName === 'width') patch.widthMode = 'fixed'
      if (!axisName || axisName === 'height') patch.heightMode = 'fixed'
      writeAxisSize(frame, patch)
      ;(frame as TextHost).textSizing = sizingFromAxis(readAxisSize(frame))
      applyTextSizing(frame as Textbox)
      applyPartialLayout(canvas, frame)
      syncFromFrame(frame)
      canvas.requestRenderAll()
      onChanged()
      return
    }
    if (isTextObject(frame)) {
      frame.set({
        width: Math.max(1, nw),
        height: Math.max(1, nh),
        scaleX: 1,
        scaleY: 1,
      })
      frame.setCoords()
      setW(nw)
      setH(nh)
      canvas.requestRenderAll()
      onChanged()
      return
    }
    const curW = Math.max(1, frame.getScaledWidth())
    const curH = Math.max(1, frame.getScaledHeight())
    frame.set({
      scaleX: (frame.scaleX || 1) * (Math.max(1, nw) / curW),
      scaleY: (frame.scaleY || 1) * (Math.max(1, nh) / curH),
    })
    frame.setCoords()
    setW(nw)
    setH(nh)
    const patch: Partial<AxisSize> = {}
    if (!axisName || axisName === 'width') patch.widthMode = 'fixed'
    if (!axisName || axisName === 'height') patch.heightMode = 'fixed'
    writeAxisSize(frame, patch)
    applyPartialLayout(canvas, frame)
    syncFromFrame(frame)
    canvas.requestRenderAll()
    onChanged()
  }

  const commitStroke = (next: {
    color?: string
    width?: number
    align?: StrokeAlign
    sides?: StrokeSides
    custom?: boolean
  }) => {
    const color = next.color ?? stroke
    const width = next.width ?? strokeWidth
    const align = next.align ?? strokeWidthMode
    const custom = next.custom ?? openStrokeCustom
    const sides = next.sides ?? (custom ? strokeSides : sameSides(width))
    setStroke(color)
    setStrokeWidth(width)
    setStrokeWidthMode(align)
    setOpenStrokeCustom(custom)
    setStrokeSides(custom ? sides : sameSides(width))
    applyFrameStroke(frame, {
      color,
      width,
      align,
      sides: custom ? sides : sameSides(width),
      custom,
    }, canvas)
    canvas.requestRenderAll()
    onChanged()
  }

  const axisChoices = (): SizeMode[] => {
    // Design textboxes always expose Fixed/Hug; Fill only inside an auto-layout parent.
    if (isDesignText) {
      const choices: SizeMode[] = ['fixed', 'hug']
      if (parentAuto) choices.push('fill')
      return choices
    }
    if (isFrame) {
      const choices: SizeMode[] = ['fixed']
      if (childCount > 0) choices.push('hug')
      if (parentAuto) choices.push('fill')
      return choices
    }
    return parentAuto ? ['fixed', 'fill'] : []
  }
  const widthChoices = axisChoices()
  const heightChoices = axisChoices()
  const widthLocked = isDesignText && (parentAuto ? axis.widthMode !== 'fixed' : textSizing === 'grow-width')
  const heightLocked = isDesignText && (parentAuto ? axis.heightMode !== 'fixed' : textSizing !== 'fixed')
  const showMinMax = isFrame || parentAuto

  const flowModes: { id: FrameLayoutMode; label: string; icon: React.ReactNode }[] = [
    { id: 'column', label: 'Vertical', icon: <Rows2 size={14} /> },
    { id: 'row', label: 'Horizontal', icon: <Columns2 size={14} /> },
    { id: 'grid', label: 'Grid', icon: <Grid2x2 size={14} /> },
  ]
  const isFlex = layout.mode === 'column' || layout.mode === 'row'
  const showGapX = layout.mode === 'grid' || layout.mode === 'row' || (layout.mode === 'column' && layout.wrap)
  const showGapY = layout.mode === 'grid' || layout.mode === 'column' || (layout.mode === 'row' && layout.wrap)

  return (
    <div className="pb-6">
      <div className="fiHeader">
        <input
          className="fiTitle"
          aria-label="Object name"
          value={name}
          onChange={(e) => {
            const next = e.target.value
            setName(next)
            ;(frame as { name?: string }).name = next
            canvas.requestRenderAll()
          }}
          onBlur={() => {
            const trimmed = name.trim()
            const fallback = isFrame ? 'Frame' : isText ? 'Text' : frame.type ?? 'Object'
            const next = trimmed || fallback
            if (next !== name) setName(next)
            ;(frame as { name?: string }).name = next
            canvas.fire('object:modified', { target: frame })
            canvas.requestRenderAll()
            onChanged()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              ;(e.target as HTMLInputElement).blur()
            }
          }}
        />
        <ComponentMark
          canvas={canvas}
          object={frame}
          components={components}
          onComponentsChange={onComponentsChange}
          onChanged={onChanged}
        />
      </div>
      {getMeta(frame) ? (
        <FiAccordion title="Component" collapsible={false}>
          <ComponentSection
            canvas={canvas}
            object={frame}
            components={components}
            onComponentsChange={onComponentsChange}
            onChanged={onChanged}
          />
        </FiAccordion>
      ) : null}

      {isText && (
        <FiAccordion title="Content" defaultOpen>
          <textarea
            className="fiTextContent"
            value={content}
            placeholder="Write…"
            onChange={(e) => {
              setContent(e.target.value)
              const text = frame as Textbox & { isPlaceholder?: boolean; contentFill?: string }
              text.isPlaceholder = false
              text.set({ text: e.target.value, fill: text.contentFill ?? text.fill })
              if (isDesignTextbox(text)) {
                applyTextSizing(text)
                applyPartialLayout(canvas, text)
                syncFromFrame(text)
              }
              canvas.requestRenderAll()
              onChanged()
            }}
          />
        </FiAccordion>
      )}

      {/* ------------------------------------- POSITION SECTION ------------------------------------- */}
      <FiAccordion title="Position" defaultOpen>
        {/* ALIGNMENT TABS */}
        <div className="flex flex-col gap-1">
          <p className="text-xs text-muted-foreground">Alignment</p>
          <div className="div flex flex-row gap-2">
            <div className="fiTabContainer">
              <button type="button" className="fiTabItem" title="Align left" onClick={() => alignSelection(canvas, 'left')}>
                <AlignStartVertical size={14} />
              </button>
              <button type="button" className="fiTabItem" title="Align horizontal centers" onClick={() => alignSelection(canvas, 'centerX')}>
                <AlignCenterVertical size={14} />
              </button>
              <button type="button" className="fiTabItem" title="Align right" onClick={() => alignSelection(canvas, 'right')}>
                <AlignEndVertical size={14} />
              </button>
            </div>
            <div className="fiTabContainer">
              <button type="button" className="fiTabItem" title="Align top" onClick={() => alignSelection(canvas, 'top')}>
                <AlignStartHorizontal size={14} />
              </button>
              <button type="button" className="fiTabItem" title="Align vertical centers" onClick={() => alignSelection(canvas, 'centerY')}>
                <AlignCenterHorizontal size={14} />
              </button>
              <button type="button" className="fiTabItem" title="Align bottom" onClick={() => alignSelection(canvas, 'bottom')}>
                <AlignEndHorizontal size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* POSITION FIELDS */}
        <FiFieldBlock caption="Position">
          <FiRow>
            <FiField fieldLabel="X">
              <BoundValueField
                value={x}
                variables={variables}
                boundVariableId={boundId('x')}
                onBind={(id) => bind('x', id)}
                onApply={(v) => setPos(v, y)}
              />
            </FiField>
            <FiField fieldLabel="Y">
              <BoundValueField
                value={y}
                variables={variables}
                boundVariableId={boundId('y')}
                onBind={(id) => bind('y', id)}
                onApply={(v) => setPos(x, v)}
              />
            </FiField>
          </FiRow>
        </FiFieldBlock>

        {/* ROTATE FIELD */}
        <FiFieldBlock caption="Rotate">
          <FiRow>
            <FiField fieldLabel="°">
              <BoundValueField
                value={angle}
                variables={variables}
                boundVariableId={boundId('angle')}
                onBind={(id) => bind('angle', id)}
                onApply={(v) => {
                  setAngle(v)
                  frame.set({ angle: v })
                  frame.setCoords()
                  canvas.requestRenderAll()
                  onChanged()
                }}
              />
            </FiField>
            <AppTooltip content="Flip horizontal">
              <button
                type="button"
                className="fiIconBtn"
                aria-label="Flip horizontal"
                onClick={() => {
                  flipObject(frame, 'x')
                  canvas.requestRenderAll()
                  onChanged()
                }}
              >
                <FlipHorizontal2 size={14} />
              </button>
            </AppTooltip>
            <AppTooltip content="Flip vertical">
              <button
                type="button"
                className="fiIconBtn"
                aria-label="Flip vertical"
                onClick={() => {
                  flipObject(frame, 'y')
                  canvas.requestRenderAll()
                  onChanged()
                }}
              >
                <FlipVertical2 size={14} />
              </button>
            </AppTooltip>
          </FiRow>
        </FiFieldBlock>

        {/* SKEW FIELDS */}
        <FiFieldBlock caption="Skew">
          <FiRow>
            <FiField fieldLabel="H°" title="Horizontal skew">
              <BoundValueField
                value={skewX}
                variables={variables}
                boundVariableId={boundId('skewX')}
                onBind={(id) => bind('skewX', id)}
                onApply={(v) => {
                  setSkewX(v)
                  frame.set({ skewX: v })
                  frame.setCoords()
                  canvas.requestRenderAll()
                  onChanged()
                }}
              />
            </FiField>
            <FiField fieldLabel="V°" title="Vertical skew">
              <BoundValueField
                value={skewY}
                variables={variables}
                boundVariableId={boundId('skewY')}
                onBind={(id) => bind('skewY', id)}
                onApply={(v) => {
                  setSkewY(v)
                  frame.set({ skewY: v })
                  frame.setCoords()
                  canvas.requestRenderAll()
                  onChanged()
                }}
              />
            </FiField>
          </FiRow>
        </FiFieldBlock>
      </FiAccordion>

      {/* ------------------------------------- AUTO LAYOUT SECTION ------------------------------------- */}

      {isDesignText ? (
        <FiAccordion title="Layout" defaultOpen>
          <div className="fiTabContainer">
            <button type='button' className={textSizing === 'grow-width' ? 'fiTabItem fiTabItemActive' : 'fiTabItem'} title='Auto width' onClick={() => chooseTextSizing('grow-width')}>
              <ArrowLineRightIcon />
            </button>
            <button type='button' className={textSizing === 'grow-height' ? 'fiTabItem fiTabItemActive' : 'fiTabItem'} title='Auto height' onClick={() => chooseTextSizing('grow-height')}>
              <ArrowLineDownIcon />
            </button>
            <button type='button' className={textSizing === 'fixed' ? 'fiTabItem fiTabItemActive' : 'fiTabItem'} title='Fixed size' onClick={() => chooseTextSizing('fixed')}>
              <LockSimple />
            </button>
          </div>

          <FiFieldBlock caption="Width">
            <FiRow>
              <FiField fieldLabel="W">
                <BoundValueField
                  value={w}
                  min={axis.minWidth ?? 1}
                  max={axis.maxWidth ?? undefined}
                  disabled={widthLocked}
                  variables={variables}
                  boundVariableId={boundId('width')}
                  onBind={(id) => bind('width', id)}
                  onApply={(v) => setSize(v, h, 'width')}
                />
              </FiField>
              {widthChoices.length > 1 && (
                <select
                  className="fiSelect"
                  value={widthChoices.includes(axis.widthMode) ? axis.widthMode : 'fixed'}
                  title="Width mode"
                  onChange={(e) => changeAxis('width', e.target.value as SizeMode)}
                >
                  {widthChoices.map((mode) => (
                    <option key={mode} value={mode}>{mode === 'fixed' ? 'Fixed' : mode === 'hug' ? 'Hug' : 'Fill'}</option>
                  ))}
                </select>
              )}
              {showMinMax && (
                <LimitIconButtons
                  min={axis.minWidth}
                  max={axis.maxWidth}
                  seedMin={w}
                  seedMax={w}
                  onMin={(value) => setLimit('minWidth', value)}
                  onMax={(value) => setLimit('maxWidth', value)}
                />
              )}
            </FiRow>
            {showMinMax && (
              <LimitFields
                min={axis.minWidth}
                max={axis.maxWidth}
                minLabel="Minimum width"
                maxLabel="Maximum width"
                onMin={(value) => setLimit('minWidth', value)}
                onMax={(value) => setLimit('maxWidth', value)}
              />
            )}
          </FiFieldBlock>

          <FiFieldBlock caption="Height">
            <div className="flex flex-col gap-2">
              <FiRow>
                <FiField fieldLabel="H">
                  <BoundValueField
                    value={h}
                    min={axis.minHeight ?? 1}
                    max={axis.maxHeight ?? undefined}
                    disabled={heightLocked}
                    variables={variables}
                    boundVariableId={boundId('height')}
                    onBind={(id) => bind('height', id)}
                    onApply={(v) => setSize(w, v, 'height')}
                  />
                </FiField>
                {heightChoices.length > 1 && (
                  <select
                    className="fiSelect"
                    value={heightChoices.includes(axis.heightMode) ? axis.heightMode : 'fixed'}
                    title="Height mode"
                    onChange={(e) => changeAxis('height', e.target.value as SizeMode)}
                  >
                    {heightChoices.map((mode) => (
                      <option key={mode} value={mode}>{mode === 'fixed' ? 'Fixed' : mode === 'hug' ? 'Hug' : 'Fill'}</option>
                    ))}
                  </select>
                )}
                {showMinMax && (
                  <LimitIconButtons
                    min={axis.minHeight}
                    max={axis.maxHeight}
                    seedMin={h}
                    seedMax={h}
                    onMin={(value) => setLimit('minHeight', value)}
                    onMax={(value) => setLimit('maxHeight', value)}
                  />
                )}
              </FiRow>
              {showMinMax && (
                <LimitFields
                  min={axis.minHeight}
                  max={axis.maxHeight}
                  minLabel="Minimum height"
                  maxLabel="Maximum height"
                  onMin={(value) => setLimit('minHeight', value)}
                  onMax={(value) => setLimit('maxHeight', value)}
                />
              )}
            </div>
          </FiFieldBlock>

          {textSizing === 'fixed' && (
            <label className="fiCheck">
              <input
                type="checkbox"
                checked={textClip}
                onChange={(e) => commitText({ clipContent: e.target.checked })}
              />
              Clip content
            </label>
          )}
        </FiAccordion>
      ) : (
      <FiAccordion
        title="Layout"
        defaultOpen
        end={
          <span className="fiModeHint" style={{ textTransform: 'none', fontWeight: 400, maxWidth: 110 }}>
            {layout.mode === 'free'
              ? 'Free'
              : layout.mode === 'column'
                ? 'Vertical'
                : layout.mode === 'row'
                  ? 'Horizontal'
                  : 'Grid'}
          </span>
        }
      >

        {/* width and height fields */}
        <FiFieldBlock caption="Width">
          <FiRow>
            <FiField fieldLabel="W">
              <BoundValueField
                value={w}
                min={axis.minWidth ?? 1}
                max={axis.maxWidth ?? undefined}
                disabled={widthLocked}
                variables={variables}
                boundVariableId={boundId('width')}
                onBind={(id) => bind('width', id)}
                onApply={(v) => setSize(v, h, 'width')}
              />
            </FiField>
            {widthChoices.length > 1 && (
              <select
                className="fiSelect"
                value={widthChoices.includes(axis.widthMode) ? axis.widthMode : 'fixed'}
                title="Width mode"
                onChange={(e) => changeAxis('width', e.target.value as SizeMode)}
              >
                {widthChoices.map((mode) => (
                  <option key={mode} value={mode}>{mode === 'fixed' ? 'Fixed' : mode === 'hug' ? 'Hug' : 'Fill'}</option>
                ))}
              </select>
            )}
            {showMinMax && (
              <LimitIconButtons
                min={axis.minWidth}
                max={axis.maxWidth}
                seedMin={w}
                seedMax={w}
                onMin={(value) => setLimit('minWidth', value)}
                onMax={(value) => setLimit('maxWidth', value)}
              />
            )}
          </FiRow>
          {showMinMax && (
            <LimitFields
              min={axis.minWidth}
              max={axis.maxWidth}
              minLabel="Minimum width"
              maxLabel="Maximum width"
              onMin={(value) => setLimit('minWidth', value)}
              onMax={(value) => setLimit('maxWidth', value)}
            />
          )}
        </FiFieldBlock>

        <FiFieldBlock caption="Height">
          <FiRow>
            <FiField fieldLabel="H">
              <BoundValueField
                value={h}
                min={axis.minHeight ?? 1}
                max={axis.maxHeight ?? undefined}
                disabled={heightLocked}
                variables={variables}
                boundVariableId={boundId('height')}
                onBind={(id) => bind('height', id)}
                onApply={(v) => setSize(w, v, 'height')}
              />
            </FiField>
            {heightChoices.length > 1 && (
              <select
                className="fiSelect"
                value={heightChoices.includes(axis.heightMode) ? axis.heightMode : 'fixed'}
                title="Height mode"
                onChange={(e) => changeAxis('height', e.target.value as SizeMode)}
              >
                {heightChoices.map((mode) => (
                  <option key={mode} value={mode}>{mode === 'fixed' ? 'Fixed' : mode === 'hug' ? 'Hug' : 'Fill'}</option>
                ))}
              </select>
            )}
            {showMinMax && (
              <LimitIconButtons
                min={axis.minHeight}
                max={axis.maxHeight}
                seedMin={h}
                seedMax={h}
                onMin={(value) => setLimit('minHeight', value)}
                onMax={(value) => setLimit('maxHeight', value)}
              />
            )}
          </FiRow>
          {showMinMax && (
            <LimitFields
              min={axis.minHeight}
              max={axis.maxHeight}
              minLabel="Minimum height"
              maxLabel="Maximum height"
              onMin={(value) => setLimit('minHeight', value)}
              onMax={(value) => setLimit('maxHeight', value)}
            />
          )}
        </FiFieldBlock>

        <div className={isFrame ? 'flex flex-col gap-2' : 'fiLocked'}>
        {/* AUTO LAYOUT TABS SELECTOR */}
        <div className="flex justify-between gap-6">
          
          <div className="fiTabContainer w-full">
            <button
              type="button"
              className={layout.mode === 'free' ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
              title="Free flow (no layout)"
              onClick={() => patchLayout({ mode: 'free' })}
            >
              <Square size={14} />
            </button>
            {flowModes.map((m) => (
              <button
                key={m.id}
                type="button"
                className={layout.mode === m.id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
                title={m.label}
                onClick={() => {
                  setGridPickerOpen(false)
                  setGridTracksOpen(false)
                  patchLayout({ mode: m.id })
                }}
              >
                {m.icon}
              </button>
            ))}
          </div>

          {isFlex && (
            <IconButton
              tooltip={layout.wrap ? 'Disable wrap' : 'Enable wrap'}
              active={layout.wrap}
              onClick={() => patchLayout({ wrap: !layout.wrap })}
            >
              <WrapTextIcon size={14}/>
            </IconButton>
          )}
        </div>

        {layout.mode === 'grid' && (
        <div className="fiGridPreviewWrap py-2">
          <FiRow style={{ gap: 6 }}>
            <button
              type="button"
              className="fiGridPreview"
              title="Choose grid size"
              onClick={() => {
                setGridTracksOpen(false)
                setGridPickerOpen((open) => !open)
              }}
            >
              <span
                className="fiGridPreviewTiles"
                aria-hidden
                style={{
                  gridTemplateColumns: `repeat(${Math.min(Math.max(1, layout.columns), 8)}, ${
                    Math.max(1, layout.columns) > 6 ? 4 : 6
                  }px)`,
                  gridTemplateRows: `repeat(${Math.min(Math.max(1, layout.rows), 8)}, ${
                    Math.max(1, layout.rows) > 6 ? 4 : 6
                  }px)`,
                }}
              >
                {Array.from(
                  {
                    length:
                      Math.min(Math.max(1, layout.columns), 8) *
                      Math.min(Math.max(1, layout.rows), 8),
                  },
                  (_, i) => (
                    <span key={i} />
                  ),
                )}
              </span>
              <span className="fiModeHint">
                {layout.columns} × {layout.rows}
              </span>
            </button>
            <AppTooltip content="Edit column and row tracks">
              <button
                type="button"
                className={`fiIconBtn${gridTracksOpen ? ' fiIconBtnActive' : ''}`}
                aria-pressed={gridTracksOpen}
                aria-label="Edit column and row tracks"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setGridPickerOpen(false)
                  setGridTracksOpen((open) => !open)
                }}
              >
                <SlidersHorizontal size={14} />
              </button>
            </AppTooltip>
            <AppTooltip content={layout.showGridLines ? 'Hide grid lines' : 'Show grid lines'}>
              <button
                type="button"
                className={`fiIconBtn${layout.showGridLines ? ' fiIconBtnActive' : ''}`}
                aria-pressed={layout.showGridLines}
                aria-label={layout.showGridLines ? 'Hide grid lines' : 'Show grid lines'}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setGridPickerOpen(false)
                  setGridTracksOpen(false)
                  patchLayout({ showGridLines: !layout.showGridLines })
                }}
              >
                <EyeIcon size={14} />
              </button>
            </AppTooltip>
          </FiRow>
          {gridPickerOpen && (
            <GridSizePicker
              columns={layout.columns}
              rows={layout.rows}
              columnTracks={layout.columnTracks}
              rowTracks={layout.rowTracks}
              onApply={(next) => patchLayout(next)}
              onClose={() => setGridPickerOpen(false)}
            />
          )}
          {gridTracksOpen && (
            <GridTracksMenu
              columnTracks={layout.columnTracks}
              rowTracks={layout.rowTracks}
              onTrackChange={setTrack}
              onClose={() => setGridTracksOpen(false)}
            />
          )}
        </div>
        )}

        {/* THESE ARE THE FIELDS FOR THE AUTO LAYOUT SECTION WHEN IT IS ENABLED*/}
        {layout.mode !== 'free' && (
        <>
          <div className="flex gap-4">
          {(layout.mode === 'column' || layout.mode === 'row') && (
            <div className="flex flex-col gap-1">
              <p className="text-xs text-gray-500 dark:text-gray-400">Alignment</p>
              <FlexAlignGrid
                mode={layout.mode}
                align={layout.align}
                justify={layout.justify}
                onChange={({ align, justify }) => patchLayout({ align, justify })}
              />
            </div>
          )}

          <FiFieldBlock caption="Gap">
            <div className="grid grid-rows-2 gap-1">
              {showGapX && (
                <FiField fieldLabel="↔" title="Horizontal gap">
                  <BoundValueField
                    value={layout.gapX}
                    min={0}
                    variables={variables}
                    boundVariableId={boundId('gapX')}
                    onBind={(id) => bind('gapX', id)}
                    onApply={(v) => patchLayout({ gapX: v })}
                  />
                </FiField>
              )}
              {showGapY && (
                <FiField fieldLabel="↕" title="Vertical gap">
                  <BoundValueField
                    value={layout.gapY}
                    min={0}
                    variables={variables}
                    boundVariableId={boundId('gapY')}
                    onBind={(id) => bind('gapY', id)}
                    onApply={(v) => patchLayout({ gapY: v })}
                  />
                </FiField>
              )}
            </div>
          </FiFieldBlock>

          </div>

          <FiFieldBlock caption="Padding">
            <FiRow style={{ alignItems: 'flex-start' }}>
              {individualPadding ? (
                <div className="fiPadGrid">
                  <FiField fieldLabel="L" title="Left padding">
                    <BoundValueField
                      value={layout.paddingLeft}
                      min={0}
                      variables={variables}
                      boundVariableId={boundId('paddingLeft')}
                      onBind={(id) => bind('paddingLeft', id)}
                      onApply={(v) => patchLayout({ paddingLeft: v })}
                    />
                  </FiField>
                  <FiField fieldLabel="T" title="Top padding">
                    <BoundValueField
                      value={layout.paddingTop}
                      min={0}
                      variables={variables}
                      boundVariableId={boundId('paddingTop')}
                      onBind={(id) => bind('paddingTop', id)}
                      onApply={(v) => patchLayout({ paddingTop: v })}
                    />
                  </FiField>
                  <FiField fieldLabel="R" title="Right padding">
                    <BoundValueField
                      value={layout.paddingRight}
                      min={0}
                      variables={variables}
                      boundVariableId={boundId('paddingRight')}
                      onBind={(id) => bind('paddingRight', id)}
                      onApply={(v) => patchLayout({ paddingRight: v })}
                    />
                  </FiField>
                  <FiField fieldLabel="B" title="Bottom padding">
                    <BoundValueField
                      value={layout.paddingBottom}
                      min={0}
                      variables={variables}
                      boundVariableId={boundId('paddingBottom')}
                      onBind={(id) => bind('paddingBottom', id)}
                      onApply={(v) => patchLayout({ paddingBottom: v })}
                    />
                  </FiField>
                </div>
              ) : (
                <>
                  <FiField fieldLabel="H" title="Horizontal padding">
                    <BoundValueField
                      value={layout.paddingX}
                      min={0}
                      variables={variables}
                      boundVariableId={boundId('paddingX')}
                      onBind={(id) => bind('paddingX', id)}
                      onApply={(v) => patchLayout({ paddingX: v })}
                    />
                  </FiField>
                  <FiField fieldLabel="V" title="Vertical padding">
                    <BoundValueField
                      value={layout.paddingY}
                      min={0}
                      variables={variables}
                      boundVariableId={boundId('paddingY')}
                      onBind={(id) => bind('paddingY', id)}
                      onApply={(v) => patchLayout({ paddingY: v })}
                    />
                  </FiField>
                </>
              )}
              <button
                type="button"
                className={`fiIconBtn${individualPadding ? ' fiIconBtnActive' : ''}`}
                title={individualPadding ? 'Uniform horizontal / vertical padding' : 'Individual padding'}
                aria-pressed={individualPadding}
                onClick={() => setIndividualPadding((open) => !open)}
              >
                <Scan size={14} />
              </button>
            </FiRow>
          </FiFieldBlock>
        </>
        )}


        <label className="fiCheck">
          <input
            type="checkbox"
            checked={layout.clipContent}
            onChange={(e) => patchLayout({ clipContent: e.target.checked })}
          />
          Clip content
        </label>
        </div>
      </FiAccordion>
      )}

      {isText && (
        <FiAccordion
          title="Typography"
          defaultOpen
          end={
            <StyleLinkMenu
              variables={variables}
              acceptTypes={['text-style']}
              boundVariableId={boundId('textStyle')}
              menuLabel="Text styles"
              emptyLabel="No text styles yet"
              title="Link text style"
              onBind={(id) => bind('textStyle', id)}
              onApply={(variable) => {
                if (variable.type !== 'text-style') return
                const style = variable.value as TextStyleValue
                applyTextStyleValue(frame, style)
                setFontFamily(style.fontFamily)
                setFontWeight(String(fabricFontWeight(style.fontWeight)))
                setFontSize(style.fontSize)
                setLineHeight(String(style.lineHeight))
                setLetterSpacing(String(style.letterSpacing))
                canvas.requestRenderAll()
                onChanged()
              }}
            />
          }
        >
          <FiFieldBlock caption="Font Family">
            <select
              className="fiSelect"
              value={fontFamily}
              onChange={(e) => {
                bind('textStyle', null)
                commitText({ fontFamily: e.target.value })
              }}
            >
              {['Arial', 'Helvetica', 'Public Sans', 'Inter', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Trebuchet MS'].map((family) => (
                <option key={family} value={family}>{family}</option>
              ))}
            </select>
          </FiFieldBlock>
          <FiRow>
            <select
              className="fiSelect"
              value={fontWeight}
              title="Font weight"
              onChange={(e) => {
                bind('textStyle', null)
                commitText({ fontWeight: e.target.value })
              }}
            >
              <option value="normal">Regular</option>
              <option value="500">Medium</option>
              <option value="600">Semibold</option>
              <option value="bold">Bold</option>
            </select>
            <FiField fieldLabel="px" title="Font size">
              <input
                className="fiSelect"
                list="fi-font-sizes"
                inputMode="decimal"
                value={String(fontSize)}
                onChange={(e) => {
                  const next = Number(e.target.value)
                  if (!Number.isFinite(next) || next <= 0) return
                  bind('textStyle', null)
                  commitText({ fontSize: next })
                }}
              />
              <datalist id="fi-font-sizes">
                {[10, 12, 14, 16, 18, 20, 24, 32, 40, 48, 64, 72].map((size) => (
                  <option key={size} value={size} />
                ))}
              </datalist>
            </FiField>
          </FiRow>
          <FiRow>
            <FiInput
              fieldLabel="LH"
              title="Line height"
              inputMode="decimal"
              inputClassName="fiSelect"
              value={lineHeight}
              onChange={(e) => {
                setLineHeight(e.target.value)
                const next = Number(e.target.value)
                if (Number.isFinite(next) && next > 0) {
                  bind('textStyle', null)
                  commitText({ lineHeight: next })
                }
              }}
            />
            <FiInput
              fieldLabel="LS"
              title="Letter spacing"
              inputMode="decimal"
              inputClassName="fiSelect"
              value={letterSpacing}
              onChange={(e) => {
                setLetterSpacing(e.target.value)
                const next = Number(e.target.value)
                if (Number.isFinite(next)) {
                  bind('textStyle', null)
                  commitText({ charSpacing: next })
                }
              }}
            />
          </FiRow>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Alignment</p>
            <div className="fiTabContainer">
              {([
                ['left', 'Align left', AlignLeft],
                ['center', 'Align center', AlignCenter],
                ['right', 'Align right', AlignRight],
                ['justify', 'Justify', AlignJustify],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  className={textAlign === id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
                  title={label}
                  onClick={() => commitText({ textAlign: id })}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>
            <div className="fiTabContainer">
              {([
                ['top', 'Align top', AlignVerticalJustifyStart],
                ['middle', 'Align middle', AlignVerticalJustifyCenter],
                ['bottom', 'Align bottom', AlignVerticalJustifyEnd],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  className={verticalAlign === id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
                  title={label}
                  onClick={() => commitText({ verticalAlign: id })}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>
          </div>
        </FiAccordion>
      )}

      <FiAccordion
        title="Appearance"
        defaultOpen
        end={
          <AppTooltip content="Reset appearance">
            <button
              type="button"
              className="fiIconBtn"
              aria-label="Reset appearance"
              onClick={() => {
                setOpacity(1)
              }}
            >
              <EyeIcon size={14} />
            </button>
          </AppTooltip>
        }
      >
        <FiRow>
          <FiField fieldLabel="%">
            <BoundValueField
              value={Math.round(opacity * 100)}
              min={0}
              max={100}
              variables={variables}
              boundVariableId={boundId('opacity')}
              onBind={(id) => bind('opacity', id)}
              onApply={(pct) => {
                const v = Math.min(100, Math.max(0, pct)) / 100
                setOpacity(v)
                frame.set({ opacity: v })
                canvas.requestRenderAll()
                onChanged()
              }}
            />
          </FiField>
          <FiField fieldLabel={<CornersOutIcon />} title="Corner radius">
            <BoundValueField
              value={radius}
              min={0}
              disabled={!supportsRadius}
              variables={variables}
              boundVariableId={boundId('cornerRadius')}
              onBind={(id) => bind('cornerRadius', id)}
              onApply={(v) => {
                const next = Math.max(0, v)
                setRadius(next)
                frame.set({ rx: next, ry: next })
                canvas.requestRenderAll()
                onChanged()
              }}
            />
          </FiField>
        </FiRow>
      </FiAccordion>

      <FiAccordion
        title="Fill"
        collapsible={false}
        end={
          hasPaintFill(fill) ? (
            <>
              <StyleLinkMenu
                variables={variables}
                acceptTypes={['colour-set']}
                boundVariableId={boundId('fill')}
                menuLabel="Colours"
                emptyLabel="No colours yet"
                title="Link colour"
                onBind={(id) => bind('fill', id)}
                onApply={(variable) => {
                  if (variable.type !== 'colour-set') return
                  const colour = variable.value as ColorFill
                  applyColourSetValue(frame, 'fill', colour)
                  applyFrameFill(frame, frame.fill ?? colour.color ?? '#ffffff', canvas)
                  setFill(frame.fill ?? colour.color ?? '#ffffff')
                  canvas.requestRenderAll()
                  onChanged()
                }}
              />
              <button
                type="button"
                className="fiIconBtn"
                title="Remove fill"
                aria-label="Remove fill"
                onClick={() => {
                  bind('fill', null)
                  setFill(null)
                  applyFrameFill(frame, null, canvas)
                  canvas.requestRenderAll()
                  onChanged()
                }}
              >
                <MinusIcon size={14} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="fiIconBtn"
              title="Add fill"
              aria-label="Add fill"
              onClick={() => {
                bind('fill', null)
                setFill('#ffffff')
                applyFrameFill(frame, '#ffffff', canvas)
                canvas.requestRenderAll()
                onChanged()
              }}
            >
              <PlusIcon size={14} />
            </button>
          )
        }
      >
        {hasPaintFill(fill) ? (
          <ColorField
            value={fill}
            allowGradient
            onSolidChange={(v) => {
              bind('fill', null)
              setFill(v)
              applyFrameFill(frame, v, canvas)
              canvas.requestRenderAll()
              onChanged()
            }}
            onGradientChange={(g) => {
              bind('fill', null)
              setFill(g)
              applyFrameFill(frame, g, canvas)
              canvas.requestRenderAll()
              onChanged()
            }}
          />
        ) : null}
      </FiAccordion>

      <FiAccordion
        title="Stroke"
        collapsible={false}
        end={
          hasPaintStroke(stroke, strokeWidth) ? (
            <>
              <StyleLinkMenu
                variables={variables}
                acceptTypes={['colour-set']}
                boundVariableId={boundId('stroke')}
                menuLabel="Colours"
                emptyLabel="No colours yet"
                title="Link colour"
                onBind={(id) => bind('stroke', id)}
                onApply={(variable) => {
                  if (variable.type !== 'colour-set') return
                  const colour = variable.value as ColorFill
                  applyColourSetValue(frame, 'stroke', colour)
                  const next =
                    typeof frame.stroke === 'string'
                      ? frame.stroke
                      : colour.color ?? '#111111'
                  setStroke(next)
                  commitStroke({
                    color: next,
                    width: strokeWidth > 0 ? strokeWidth : 1,
                  })
                  canvas.requestRenderAll()
                  onChanged()
                }}
              />
              <button
                type="button"
                className="fiIconBtn"
                title="Remove stroke"
                aria-label="Remove stroke"
                onClick={() => {
                  bind('stroke', null)
                  bind('strokeWidth', null)
                  commitStroke({ color: 'transparent', width: 0, custom: false, sides: sameSides(0) })
                }}
              >
                <MinusIcon size={14} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="fiIconBtn"
              title="Add stroke"
              aria-label="Add stroke"
              onClick={() => {
                bind('stroke', null)
                commitStroke({ color: '#111111', width: 1, custom: false, sides: sameSides(1) })
              }}
            >
              <PlusIcon size={14} />
            </button>
          )
        }
      >
        {hasPaintStroke(stroke, strokeWidth) ? (
          <>
            <ColorField
              value={stroke}
              onSolidChange={(v) => {
                bind('stroke', null)
                commitStroke({ color: v })
              }}
            />
            <div className="flex flex-row gap-1 items-end flex-wrap">
              <FiFieldBlock caption="Width">
                <FiField fieldLabel="W">
                  <BoundValueField
                    value={strokeWidth}
                    min={0}
                    variables={variables}
                    boundVariableId={boundId('strokeWidth')}
                    onBind={(id) => bind('strokeWidth', id)}
                    onApply={(v) =>
                      commitStroke(
                        openStrokeCustom
                          ? { width: v }
                          : { width: v, sides: sameSides(v) },
                      )
                    }
                  />
                </FiField>
              </FiFieldBlock>
              <FiFieldBlock caption="Position">
                <select
                  className="fiSelect"
                  value={strokeWidthMode}
                  title="Stroke position"
                  disabled={!supportsStrokeBox}
                  onChange={(e) => commitStroke({ align: e.target.value as StrokeAlign })}
                >
                  <option value="inside">Inside</option>
                  <option value="center">Center</option>
                  <option value="outside">Outside</option>
                </select>
              </FiFieldBlock>

              <AppTooltip content="Custom stroke">
                <button
                  type="button"
                  className={`fiIconBtn ${openStrokeCustom ? 'fiIconBtnActive' : ''}`}
                  aria-pressed={openStrokeCustom}
                  aria-label="Custom stroke"
                  disabled={!supportsStrokeBox}
                  onClick={() => {
                    commitStroke({
                      custom: !openStrokeCustom,
                      sides: sameSides(strokeWidth),
                    })
                  }}
                >
                  <RectangleDashedIcon />
                </button>
              </AppTooltip>
            </div>
            {openStrokeCustom && (
              <FiFieldBlock caption="Custom">
                <div className="grid grid-cols-2 gap-1">
                  {([
                    ['L', 'left', 'strokeLeft'],
                    ['R', 'right', 'strokeRight'],
                    ['T', 'top', 'strokeTop'],
                    ['B', 'bottom', 'strokeBottom'],
                  ] as const).map(([label, side, propKey]) => (
                    <FiField fieldLabel={label} key={side}>
                      <BoundValueField
                        value={strokeSides[side]}
                        min={0}
                        variables={variables}
                        boundVariableId={boundId(propKey)}
                        onBind={(id) => bind(propKey, id)}
                        onApply={(v) => commitStroke({ custom: true, sides: { ...strokeSides, [side]: v } })}
                      />
                    </FiField>
                  ))}
                </div>
              </FiFieldBlock>
            )}
          </>
        ) : null}
      </FiAccordion>

      <FiAccordion
        title="Effects"
        collapsible={false}
        end={
          <button type="button" className="fiIconBtn" aria-label="Add effect" onClick={() => effectsRef.current?.addEffect()}>
            <PlusIcon size={14} />
          </button>
        }
      >
        <EffectsPanel
          ref={effectsRef}
          showAddButton={false}
          disabled={false}
          state={effects}
          target={frame}
          variables={variables}
          onBind={(propKey, id) => bind(propKey, id)}
          onChange={(patch) => {
            const next = { ...effects, ...patch }
            setEffects(next)
            applyEffectsToTarget(frame, next)
            if (typeof patch.angle === 'number') {
              frame.set({ angle: patch.angle })
              frame.setCoords()
            }
            canvas.requestRenderAll()
            onChanged()
          }}
        />
      </FiAccordion>

      <FiAccordion title="Crop & export" defaultOpen={false}>
        <Cropping canvas={canvas} onFramesUpdated={onChanged} />
        <CroppingSettings canvas={canvas} refreshKey={refreshKey} />

        {!isCropFrame(frame) && (
          <div className="flex flex-col gap-2 pt-1">
            <p className="text-xs text-muted-foreground">Selection</p>
            <div className="grid grid-cols-2 gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className="fiTabItem w-full justify-between">
                    <span className="inline-flex items-center gap-1">
                      <DownloadSimpleIcon size={14} />
                      Export
                    </span>
                    <CaretDownIcon size={12} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-44">
                  <DropdownMenuLabel>Export as</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => exportObjectAsPng(frame)}>
                    PNG
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => exportObjectAsJpg(frame)}>
                    JPG
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!supportsSvgExport(frame)}
                    onClick={() => exportObjectAsSvg(frame)}
                  >
                    SVG
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => exportObjectAsFabricJson(frame)}>
                    Fabric.js JSON
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className="fiTabItem w-full justify-between">
                    <span className="inline-flex items-center gap-1">
                      <CopyIcon size={14} />
                      Copy as
                    </span>
                    <CaretDownIcon size={12} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-44">
                  <DropdownMenuLabel>Copy as</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => void copyObjectAsPng(frame)}>
                    PNG
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!supportsSvgExport(frame)}
                    onClick={() => void copyObjectAsSvg(frame)}
                  >
                    SVG
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        )}
      </FiAccordion>
    </div>
  )
}

/** Min/max toggle icons — sit next to W/H; pressing reveals fields. */
function LimitIconButtons({
  min,
  max,
  seedMin,
  seedMax,
  onMin,
  onMax,
}: {
  min: number | null
  max: number | null
  seedMin: number
  seedMax: number
  onMin: (value: number | null) => void
  onMax: (value: number | null) => void
}) {
  return (
    <>
      <AppTooltip content={min == null ? 'Minimum' : 'Remove minimum'}>
        <button
          type="button"
          className={`fiIconBtn${min != null ? ' fiIconBtnActive' : ''}`}
          aria-label={min == null ? 'Add minimum' : 'Remove minimum'}
          aria-pressed={min != null}
          onClick={() => onMin(min == null ? seedMin : null)}
        >
          <ArrowDownToLine size={14} />
        </button>
      </AppTooltip>
      <AppTooltip content={max == null ? 'Maximum' : 'Remove maximum'}>
        <button
          type="button"
          className={`fiIconBtn${max != null ? ' fiIconBtnActive' : ''}`}
          aria-label={max == null ? 'Add maximum' : 'Remove maximum'}
          aria-pressed={max != null}
          onClick={() => onMax(max == null ? seedMax : null)}
        >
          <ArrowUpToLine size={14} />
        </button>
      </AppTooltip>
    </>
  )
}

/** Textboxes shown only when min and/or max are set. */
function LimitFields({
  min,
  max,
  minLabel,
  maxLabel,
  onMin,
  onMax,
}: {
  min: number | null
  max: number | null
  minLabel: string
  maxLabel: string
  onMin: (value: number | null) => void
  onMax: (value: number | null) => void
}) {
  if (min == null && max == null) return null
  return (
    <div className="flex flex-col gap-1">
      {min != null && (
        <FiFieldBlock caption={minLabel}>
          <FiField fieldLabel={<ArrowDownToLine size={14} />} title={minLabel}>
            <BoundValueField
              value={min}
              min={0}
              variables={[]}
              onBind={() => {}}
              onApply={(value) => onMin(value)}
            />
          </FiField>
        </FiFieldBlock>
      )}
      {max != null && (
        <FiFieldBlock caption={maxLabel}>
          <FiField fieldLabel={<ArrowUpToLine size={14} />} title={maxLabel}>
            <BoundValueField
              value={max}
              min={0}
              variables={[]}
              onBind={() => {}}
              onApply={(value) => onMax(value)}
            />
          </FiField>
        </FiFieldBlock>
      )}
    </div>
  )
}

export function useSelectedFrame(canvas: Canvas, refreshKey: number) {
  const [frame, setFrame] = useState<FabricObject | null>(null)
  useEffect(() => {
    const sync = (object?: FabricObject) => {
      setFrame(object && isDesignFrame(object) ? object : null)
    }
    const onSel = (e: { selected?: FabricObject[] }) => sync(e.selected?.[0])
    const onClear = () => setFrame(null)
    canvas.on('selection:created', onSel)
    canvas.on('selection:updated', onSel)
    canvas.on('selection:cleared', onClear)
    sync(canvas.getActiveObject() ?? undefined)
    return () => {
      canvas.off('selection:created', onSel)
      canvas.off('selection:updated', onSel)
      canvas.off('selection:cleared', onClear)
    }
  }, [canvas, refreshKey])
  return frame
}

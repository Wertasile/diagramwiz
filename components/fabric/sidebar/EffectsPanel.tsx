'use client'

import React, { forwardRef, useImperativeHandle } from 'react'
import { FabricObject, filters, type FabricObject as FabricObjectType } from 'fabric'
import { Plus, X } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import ColorField from './ColorField'
import BoundValueField from '@/components/playground/variables/BoundValueField'
import { getBoundVariableId } from '@/components/playground/variables/bindings'
import type { DesignVariable } from '@/components/playground/variables/types'
import { FiField } from '@/components/ui/fi-field'

export type EffectKind = 'layerBlur' | 'shadow' | 'backgroundBlur' | 'noise' | 'glass'

export type EffectEntry = {
  id: string
  kind: EffectKind | ''
  color?: string
  blur?: number
  offsetX?: number
  offsetY?: number
  inner?: boolean
  amount?: number
  opacity?: number
  tint?: string
}

export type EffectsState = {
  shadowEnabled: boolean
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
  innerShadow: boolean
  blur: number
  cornerRadius: number
  angle: number
  supportsRadius: boolean
  effectStack?: EffectEntry[]
}

export type EffectsPanelHandle = {
  addEffect: () => void
}

type EffectsPanelProps = {
  disabled?: boolean
  state: EffectsState
  onChange: (patch: Partial<EffectsState>) => void
  variables?: DesignVariable[]
  /** Fabric object used to read existing propertyBindings for effects keys. */
  target?: FabricObjectType | null
  onBind?: (propKey: string, variableId: string | null) => void
  /** When false, the parent supplies the plus button (frame inspector). */
  showAddButton?: boolean
}

type EffectHost = FabricObjectType & {
  effectStack?: EffectEntry[]
  __effectPass?: boolean
  __effectsSig?: string
  filters?: { type?: string }[]
  applyFilters?: () => void
  rx?: number
  ry?: number
  innerShadow?: boolean
}

const EFFECT_OPTIONS: { value: EffectKind; label: string }[] = [
  { value: 'layerBlur', label: 'Layer blur' },
  { value: 'shadow', label: 'Shadow' },
  { value: 'backgroundBlur', label: 'Background blur' },
  { value: 'noise', label: 'Noise' },
  { value: 'glass', label: 'Glass' },
]

function registerEffectProperties() {
  const current = FabricObject.customProperties ?? []
  FabricObject.customProperties = Array.from(new Set([...current, 'effectStack']))
}

registerEffectProperties()

let effectSerial = 0
function uid() {
  effectSerial += 1
  return `effect-${effectSerial}-${Math.random().toString(36).slice(2, 7)}`
}

function defaultsFor(kind: EffectKind): Omit<EffectEntry, 'id' | 'kind'> {
  if (kind === 'shadow') {
    return { color: '#000000', blur: 12, offsetX: 0, offsetY: 8, inner: false }
  }
  if (kind === 'layerBlur' || kind === 'backgroundBlur') return { amount: 12 }
  if (kind === 'noise') return { amount: 25 }
  return { amount: 16, opacity: 40, tint: '#ffffff' }
}

function mirror(stack: EffectEntry[]): Pick<
  EffectsState,
  'shadowEnabled' | 'shadowColor' | 'shadowBlur' | 'shadowOffsetX' | 'shadowOffsetY' | 'innerShadow' | 'blur'
> {
  const shadow = stack.find((entry) => entry.kind === 'shadow')
  const layer = stack.find((entry) => entry.kind === 'layerBlur')
  return {
    shadowEnabled: Boolean(shadow),
    shadowColor: shadow?.color ?? '#000000',
    shadowBlur: shadow?.blur ?? 12,
    shadowOffsetX: shadow?.offsetX ?? 0,
    shadowOffsetY: shadow?.offsetY ?? 8,
    innerShadow: Boolean(shadow?.inner),
    blur: layer?.amount ?? 0,
  }
}

function migrate(state: EffectsState): EffectEntry[] {
  const stack: EffectEntry[] = []
  if (state.shadowEnabled) {
    stack.push({
      id: uid(),
      kind: 'shadow',
      color: state.shadowColor,
      blur: state.shadowBlur,
      offsetX: state.shadowOffsetX,
      offsetY: state.shadowOffsetY,
      inner: state.innerShadow,
    })
  }
  if (state.blur > 0) {
    stack.push({ id: uid(), kind: 'layerBlur', amount: state.blur })
  }
  return stack
}

function resolveStack(state: EffectsState): EffectEntry[] {
  if (!state.effectStack) return migrate(state)
  const stack = state.effectStack.map((entry) => ({ ...entry }))
  const shadow = stack.find((entry) => entry.kind === 'shadow')
  if (shadow) {
    shadow.color = state.shadowColor
    shadow.blur = state.shadowBlur
    shadow.offsetX = state.shadowOffsetX
    shadow.offsetY = state.shadowOffsetY
    shadow.inner = state.innerShadow
  } else if (state.shadowEnabled) {
    stack.unshift({
      id: uid(),
      kind: 'shadow',
      color: state.shadowColor,
      blur: state.shadowBlur,
      offsetX: state.shadowOffsetX,
      offsetY: state.shadowOffsetY,
      inner: state.innerShadow,
    })
  }
  const layer = stack.find((entry) => entry.kind === 'layerBlur')
  if (layer) layer.amount = state.blur
  else if (state.blur > 0) stack.push({ id: uid(), kind: 'layerBlur', amount: state.blur })
  return stack
}

let effectScratch: HTMLCanvasElement | null = null
let backdropSnapshot: HTMLCanvasElement | null = null
let noiseTile: HTMLCanvasElement | null = null
let noiseTileAmount = -1

function scratchContext(width: number, height: number) {
  if (typeof document === 'undefined') return null
  const dpr = window.devicePixelRatio || 1
  const canvas = effectScratch ?? document.createElement('canvas')
  effectScratch = canvas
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

function snapshotCanvas(source: HTMLCanvasElement) {
  const canvas = backdropSnapshot ?? document.createElement('canvas')
  backdropSnapshot = canvas
  if (canvas.width !== source.width || canvas.height !== source.height) {
    canvas.width = source.width
    canvas.height = source.height
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0)
  return canvas
}

function localSize(obj: FabricObjectType) {
  return { w: Math.max(1, obj.width || 0), h: Math.max(1, obj.height || 0) }
}

function traceObject(ctx: CanvasRenderingContext2D, obj: FabricObjectType, w: number, h: number) {
  const rx = (obj as EffectHost).rx ?? 0
  const ry = (obj as EffectHost).ry ?? 0
  ctx.beginPath()
  if (obj.type === 'circle' || obj.type === 'ellipse') {
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
    return
  }
  const crx = rx ? Math.min(rx, w / 2) : 0
  const cry = ry ? Math.min(ry, h / 2) : 0
  const x = -w / 2
  const y = -h / 2
  if (crx === 0 && cry === 0) {
    ctx.rect(x, y, w, h)
    return
  }
  const k = 0.5522847498
  ctx.moveTo(x + crx, y)
  ctx.lineTo(x + w - crx, y)
  ctx.bezierCurveTo(x + w - k * crx, y, x + w, y + k * cry, x + w, y + cry)
  ctx.lineTo(x + w, y + h - cry)
  ctx.bezierCurveTo(x + w, y + h - k * cry, x + w - k * crx, y + h, x + w - crx, y + h)
  ctx.lineTo(x + crx, y + h)
  ctx.bezierCurveTo(x + k * crx, y + h, x, y + h - k * cry, x, y + h - cry)
  ctx.lineTo(x, y + cry)
  ctx.bezierCurveTo(x, y + k * cry, x + k * crx, y, x + crx, y)
  ctx.closePath()
}

function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  obj: FabricObjectType,
  radius: number,
  backdrop: HTMLCanvasElement | null,
) {
  if (radius <= 0 || !backdrop) return
  const { w, h } = localSize(obj)
  ctx.save()
  obj.transform(ctx)
  traceObject(ctx, obj, w, h)
  ctx.clip()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.filter = `blur(${radius}px)`
  ctx.drawImage(backdrop, 0, 0)
  ctx.filter = 'none'
  ctx.restore()
}

function paintDropShadow(ctx: CanvasRenderingContext2D, obj: FabricObjectType, entry: EffectEntry) {
  const { w, h } = localSize(obj)
  const blur = Math.max(0, entry.blur ?? 0)
  const ox = entry.offsetX ?? 0
  const oy = entry.offsetY ?? 0
  const pad = Math.ceil(blur * 2 + Math.abs(ox) + Math.abs(oy) + 8)
  const cw = w + pad * 2
  const ch = h + pad * 2
  const scratch = scratchContext(cw, ch)
  if (!scratch) return
  const off = scratch.ctx
  off.save()
  off.translate(cw / 2, ch / 2)
  off.shadowColor = entry.color || '#000000'
  off.shadowBlur = blur
  off.shadowOffsetX = ox
  off.shadowOffsetY = oy
  off.fillStyle = 'rgba(0,0,0,1)'
  traceObject(off, obj, w, h)
  off.fill()
  off.shadowColor = 'rgba(0,0,0,0)'
  off.shadowBlur = 0
  off.shadowOffsetX = 0
  off.shadowOffsetY = 0
  off.globalCompositeOperation = 'destination-out'
  traceObject(off, obj, w, h)
  off.fill()
  off.restore()
  ctx.save()
  obj.transform(ctx)
  ctx.drawImage(scratch.canvas, -cw / 2, -ch / 2, cw, ch)
  ctx.restore()
}

function paintInnerShadow(ctx: CanvasRenderingContext2D, obj: FabricObjectType, entry: EffectEntry) {
  const { w, h } = localSize(obj)
  const blur = Math.max(0, entry.blur ?? 0)
  const ox = entry.offsetX ?? 0
  const oy = entry.offsetY ?? 0
  const pad = Math.ceil(Math.max(w, h) + blur * 2 + Math.abs(ox) + Math.abs(oy) + 8)
  const cw = w + pad * 2
  const ch = h + pad * 2
  const scratch = scratchContext(cw, ch)
  if (!scratch) return
  const off = scratch.ctx
  off.save()
  off.translate(cw / 2, ch / 2)
  off.shadowColor = entry.color || '#000000'
  off.shadowBlur = blur
  off.shadowOffsetX = ox
  off.shadowOffsetY = oy
  off.fillStyle = '#000'
  off.beginPath()
  off.rect(-cw, -ch, cw * 3, ch * 3)
  traceObject(off, obj, w, h)
  off.fill('evenodd')
  off.shadowColor = 'rgba(0,0,0,0)'
  off.shadowBlur = 0
  off.shadowOffsetX = 0
  off.shadowOffsetY = 0
  off.globalCompositeOperation = 'destination-in'
  traceObject(off, obj, w, h)
  off.fill()
  off.restore()
  ctx.save()
  obj.transform(ctx)
  ctx.drawImage(scratch.canvas, -cw / 2, -ch / 2, cw, ch)
  ctx.restore()
}

function paintLayerBlur(
  ctx: CanvasRenderingContext2D,
  obj: EffectHost,
  radius: number,
) {
  const { w, h } = localSize(obj)
  const pad = Math.ceil(radius * 3 + 8)
  const cw = w + pad * 2
  const ch = h + pad * 2
  const scratch = scratchContext(cw, ch)
  if (!scratch) return
  const off = scratch.ctx
  off.save()
  off.translate(cw / 2, ch / 2)
  off.filter = `blur(${radius}px)`
  obj.__effectPass = true
  obj._render(off)
  obj.__effectPass = false
  off.filter = 'none'
  off.restore()
  ctx.save()
  obj.transform(ctx)
  ctx.drawImage(scratch.canvas, -cw / 2, -ch / 2, cw, ch)
  ctx.restore()
}

function noisePattern(amount: number) {
  if (typeof document === 'undefined') return null
  if (noiseTile && noiseTileAmount === amount) return noiseTile
  const canvas = noiseTile ?? document.createElement('canvas')
  noiseTile = canvas
  noiseTileAmount = amount
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(64, 64)
  const strength = Math.max(0, Math.min(255, Math.round(amount * 2.55)))
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.round(Math.random() * strength)
    image.data[i] = v
    image.data[i + 1] = v
    image.data[i + 2] = v
    image.data[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

function paintNoise(ctx: CanvasRenderingContext2D, obj: FabricObjectType, amount: number) {
  if (amount <= 0) return
  const tile = noisePattern(amount)
  if (!tile) return
  const pattern = ctx.createPattern(tile, 'repeat')
  if (!pattern) return
  const { w, h } = localSize(obj)
  ctx.save()
  obj.transform(ctx)
  traceObject(ctx, obj, w, h)
  ctx.clip()
  ctx.globalAlpha = Math.min(1, amount / 100)
  ctx.fillStyle = pattern
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.restore()
}

function paintGlassTint(
  ctx: CanvasRenderingContext2D,
  obj: FabricObjectType,
  entry: EffectEntry,
  backdrop: HTMLCanvasElement | null,
) {
  const { w, h } = localSize(obj)
  const strength = Math.min(1, Math.max(0, (entry.opacity ?? 40) / 100))
  ctx.save()
  obj.transform(ctx)
  traceObject(ctx, obj, w, h)
  ctx.clip()
  if (backdrop && (entry.amount ?? 0) > 0) {
    ctx.save()
    ctx.globalAlpha = strength
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.filter = `blur(${entry.amount}px)`
    ctx.drawImage(backdrop, 0, 0)
    ctx.restore()
  }
  ctx.globalAlpha = strength * 0.55
  ctx.fillStyle = entry.tint || '#ffffff'
  traceObject(ctx, obj, w, h)
  ctx.fill()
  ctx.restore()
}

function syncImageFilters(obj: EffectHost, stack: EffectEntry[]) {
  if (typeof obj.applyFilters !== 'function') return
  const kept = (obj.filters ?? []).filter((filter) => filter && filter.type !== 'Blur' && filter.type !== 'Noise')
  for (const entry of stack) {
    if (entry.kind === 'layerBlur' && (entry.amount ?? 0) > 0) {
      kept.push(new filters.Blur({ blur: Math.min(1, (entry.amount ?? 0) / 100) }) as never)
    }
    if (entry.kind === 'noise' && (entry.amount ?? 0) > 0) {
      kept.push(new filters.Noise({ noise: Math.round((entry.amount ?? 0) * 10) }) as never)
    }
  }
  obj.filters = kept
  obj.applyFilters()
}

function renderWithEffects(
  obj: EffectHost,
  ctx: CanvasRenderingContext2D,
  original: (this: FabricObjectType, ctx: CanvasRenderingContext2D) => void,
) {
  const stack = obj.effectStack ?? []
  const sig = JSON.stringify(stack)
  if (obj.__effectsSig !== sig) {
    obj.__effectsSig = sig
    syncImageFilters(obj, stack)
  }
  const layer = stack
    .filter((entry) => entry.kind === 'layerBlur')
    .reduce((sum, entry) => sum + (entry.amount ?? 0), 0)
  const filterBlur = typeof obj.applyFilters === 'function' && layer > 0
  const backdrop = snapshotCanvas(ctx.canvas)

  for (const entry of stack) {
    if (entry.kind === 'backgroundBlur') paintBackdrop(ctx, obj, entry.amount ?? 0, backdrop)
    if (entry.kind === 'shadow' && !entry.inner) paintDropShadow(ctx, obj, entry)
  }

  if (!filterBlur && layer > 0) {
    paintLayerBlur(ctx, obj, layer)
  } else {
    const previous = obj.shadow
    obj.shadow = null
    obj.__effectPass = true
    original.call(obj, ctx)
    obj.__effectPass = false
    obj.shadow = previous
  }

  for (const entry of stack) {
    if (entry.kind === 'shadow' && entry.inner) paintInnerShadow(ctx, obj, entry)
    if (entry.kind === 'noise' && typeof obj.applyFilters !== 'function') paintNoise(ctx, obj, entry.amount ?? 0)
    if (entry.kind === 'glass') paintGlassTint(ctx, obj, entry, backdrop)
  }
}

function ensureEffectPainter() {
  const proto = FabricObject.prototype as typeof FabricObject.prototype & { __effectsHook?: boolean }
  if (proto.__effectsHook) return
  const original = proto.render
  proto.render = function (this: EffectHost, ctx: CanvasRenderingContext2D) {
    const stack = this.effectStack
    if (!Array.isArray(stack) || stack.length === 0 || this.__effectPass) {
      return original.call(this, ctx)
    }
    renderWithEffects(this, ctx, original)
  }
  proto.__effectsHook = true
}

ensureEffectPainter()

export function readEffectsState(target: FabricObjectType): EffectsState {
  const obj = target as EffectHost
  const rx = obj.rx
  const ry = obj.ry
  const supportsRadius = typeof rx === 'number' || target.type === 'rect'
  const base = {
    cornerRadius: typeof rx === 'number' ? rx : typeof ry === 'number' ? ry : 0,
    angle: Math.round(target.angle ?? 0),
    supportsRadius,
  }
  if (Array.isArray(obj.effectStack)) {
    return { ...base, effectStack: obj.effectStack.map((entry) => ({ ...entry })), ...mirror(obj.effectStack) }
  }
  const shadow = target.shadow as { color?: string; blur?: number; offsetX?: number; offsetY?: number } | null
  const blurFilter = (obj.filters ?? []).find((filter) => filter && filter.type === 'Blur') as { blur?: number } | undefined
  const legacy: EffectsState = {
    ...base,
    shadowEnabled: Boolean(shadow),
    shadowColor: typeof shadow?.color === 'string' && shadow.color ? shadow.color : '#000000',
    shadowBlur: shadow?.blur ?? 12,
    shadowOffsetX: shadow?.offsetX ?? 0,
    shadowOffsetY: shadow?.offsetY ?? 8,
    innerShadow: Boolean(obj.innerShadow),
    blur: blurFilter?.blur ? Math.round(blurFilter.blur * 100) : 0,
  }
  return { ...legacy, effectStack: migrate(legacy) }
}

export function applyEffectsToTarget(target: FabricObjectType, state: EffectsState) {
  const obj = target as EffectHost
  const stack = resolveStack(state)
  obj.effectStack = stack
  obj.innerShadow = Boolean(stack.find((entry) => entry.kind === 'shadow' && entry.inner))
  target.set('shadow', null)
  syncImageFilters(obj, stack)
  obj.__effectsSig = JSON.stringify(stack)

  if (state.supportsRadius) {
    target.set({ rx: state.cornerRadius, ry: state.cornerRadius } as Partial<FabricObjectType>)
  }
  target.set({ angle: state.angle })
  target.dirty = true
  target.setCoords()
}

const EffectsPanel = forwardRef<EffectsPanelHandle, EffectsPanelProps>(function EffectsPanel(
  { disabled, state, onChange, variables = [], target = null, onBind, showAddButton = true },
  ref,
) {
  const stack = state.effectStack ?? []

  const boundId = (propKey: string) => (target ? getBoundVariableId(target, propKey) : undefined)
  const bind = (propKey: string, id: string | null) => onBind?.(propKey, id)

  const commit = (next: EffectEntry[]) => {
    onChange({ effectStack: next, ...mirror(next) })
  }

  const addEffect = () => {
    commit([...stack, { id: uid(), kind: '' }])
  }

  useImperativeHandle(ref, () => ({ addEffect }), [stack, state])

  const update = (id: string, patch: Partial<EffectEntry>) => {
    commit(stack.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)))
  }

  const chooseKind = (id: string, kind: EffectKind | '') => {
    if (!kind) {
      update(id, { kind: '' })
      return
    }
    commit(stack.map((entry) => (entry.id === id ? { id, kind, ...defaultsFor(kind) } : entry)))
  }

  const numberField = (
    entry: EffectEntry,
    label: string,
    key: keyof EffectEntry,
    propKey: string,
    opts?: { min?: number; max?: number },
  ) => (
    <FiField key={propKey} caption={label} as="div">
      <BoundValueField
        value={Number(entry[key] ?? 0)}
        min={opts?.min}
        max={opts?.max}
        disabled={disabled}
        variables={variables}
        boundVariableId={boundId(propKey)}
        onBind={(id) => bind(propKey, id)}
        onApply={(value) => update(entry.id, { [key]: value })}
      />
    </FiField>
  )

  return (
    <div className="effectsPanel flex flex-col gap-2">
      {showAddButton ? (
        <div className="flex justify-end">
          <button type="button" className="fiIconBtn" aria-label="Add effect" disabled={disabled} onClick={addEffect}>
            <Plus size={14} />
          </button>
        </div>
      ) : null}
      {stack.map((entry, index) => {
        const firstOfKind = stack.findIndex((item) => item.kind === entry.kind) === index
        return (
          <div key={entry.id} className="flex flex-col gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-md">
            <div className="flex items-center gap-1">
              <select
                className="fiSelect"
                style={{ flex: 1 }}
                disabled={disabled}
                value={entry.kind}
                aria-label="Effect"
                onChange={(event) => chooseKind(entry.id, event.target.value as EffectKind | '')}
              >
                <option value="">Choose effect</option>
                {EFFECT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="fiIconBtn"
                aria-label="Remove effect"
                disabled={disabled}
                onClick={() => commit(stack.filter((item) => item.id !== entry.id))}
              >
                <X size={14} />
              </button>
            </div>
            {entry.kind === 'shadow' ? (
              <>
                <ColorField
                  label="Shadow color"
                  value={entry.color ?? '#000000'}
                  disabled={disabled}
                  onSolidChange={(color) => update(entry.id, { color })}
                />
                {numberField(entry, 'B', 'blur', firstOfKind ? 'shadowBlur' : `${entry.id}-blur`, { min: 0 })}
                <div className="grid grid-cols-2 gap-1">
                  {numberField(entry, 'X', 'offsetX', firstOfKind ? 'shadowOffsetX' : `${entry.id}-x`)}
                  {numberField(entry, 'Y', 'offsetY', firstOfKind ? 'shadowOffsetY' : `${entry.id}-y`)}
                </div>
                <label className="fiCheck">
                  <Switch
                    size="sm"
                    disabled={disabled}
                    checked={Boolean(entry.inner)}
                    onCheckedChange={(inner) => update(entry.id, { inner })}
                  />
                  Inner
                </label>
              </>
            ) : null}
            {entry.kind === 'layerBlur'
              ? numberField(entry, 'Blur', 'amount', firstOfKind ? 'layerBlur' : `${entry.id}-blur`, { min: 0, max: 100 })
              : null}
            {entry.kind === 'backgroundBlur'
              ? numberField(entry, 'Blur', 'amount', `${entry.id}-bg`, { min: 0, max: 100 })
              : null}
            {entry.kind === 'noise'
              ? numberField(entry, 'Amount', 'amount', `${entry.id}-noise`, { min: 0, max: 100 })
              : null}
            {entry.kind === 'glass' ? (
              <>
                <div className='grid grid-cols-2 gap-1'>
                  {numberField(entry, 'Blur', 'amount', `${entry.id}-glass-blur`, { min: 0, max: 100 })}
                  {numberField(entry, 'Opacity', 'opacity', `${entry.id}-glass-opacity`, { min: 0, max: 100 })}
                </div>
                <ColorField
                  label="Tint"
                  value={entry.tint ?? '#ffffff'}
                  disabled={disabled}
                  onSolidChange={(tint) => update(entry.id, { tint })}
                />
              </>
            ) : null}
          </div>
        )
      })}
    </div>
  )
})

export default EffectsPanel

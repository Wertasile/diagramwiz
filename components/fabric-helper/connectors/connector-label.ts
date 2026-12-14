import { Canvas, FabricObject, Textbox } from 'fabric'
import { ensureObjectId } from '../object-utils'
import { THEME } from '../diagramwiz/theme'
import { ElbowConnector } from './elbow-connector'
import type { XY } from './ports'

export type ConnectorLabelSlot = 'mid' | 'start' | 'end'

export type ConnectorLabel = Textbox & {
  isConnectorLabel?: boolean
  connectorId?: string
  connectorLabelSlot?: ConnectorLabelSlot
}

type LabeledElbow = ElbowConnector & {
  labelObjectId?: string | null
  startLabelObjectId?: string | null
  endLabelObjectId?: string | null
}

const COMFORTABLE_LINE = 120
const MIN_LABEL_WIDTH = 40
const END_INSET = 18
const END_OFFSET = 14

const polylineLength = (pts: XY[]) => {
  let sum = 0
  for (let i = 0; i < pts.length - 1; i++) {
    sum += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y)
  }
  return sum
}

/** Point at a fraction of the polyline length (0 = start, 1 = end). */
export const polylinePointAt = (pts: XY[], t: number): XY | null => {
  if (pts.length < 2) return null
  const total = polylineLength(pts)
  if (total < 1) return { x: pts[0].x, y: pts[0].y }
  const clamped = Math.max(0, Math.min(1, t))
  let remaining = total * clamped
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    if (seg >= remaining) {
      const u = seg < 1e-6 ? 0 : remaining / seg
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
    }
    remaining -= seg
  }
  const last = pts[pts.length - 1]
  return { x: last.x, y: last.y }
}

/** Point at half the polyline length (handles multi-segment elbows). */
export const polylineMidpoint = (pts: XY[]): XY | null => polylinePointAt(pts, 0.5)

/** Cap label width at 60% of the line; short lines get a comfortable floor instead. */
export const connectorLabelMaxWidth = (pts: XY[], slot: ConnectorLabelSlot = 'mid') => {
  const length = polylineLength(pts)
  const ratio = slot === 'mid' ? 0.6 : 0.28
  if (length < COMFORTABLE_LINE) return Math.max(MIN_LABEL_WIDTH, length * (slot === 'mid' ? 0.85 : 0.35))
  return Math.max(MIN_LABEL_WIDTH, length * ratio)
}

type LabelIdKey = 'labelObjectId' | 'startLabelObjectId' | 'endLabelObjectId'

const idKeyForSlot = (slot: ConnectorLabelSlot): LabelIdKey => {
  if (slot === 'start') return 'startLabelObjectId'
  if (slot === 'end') return 'endLabelObjectId'
  return 'labelObjectId'
}

const positionForSlot = (pts: XY[], slot: ConnectorLabelSlot): XY | null => {
  if (pts.length < 2) return null
  if (slot === 'mid') return polylineMidpoint(pts)
  const a = pts[0]
  const b = pts[pts.length - 1]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const along = slot === 'start' ? END_INSET / len : 1 - END_INSET / len
  const base = polylinePointAt(pts, Math.max(0.02, Math.min(0.98, along))) ?? (slot === 'start' ? a : b)
  return { x: base.x + nx * END_OFFSET, y: base.y + ny * END_OFFSET }
}

export const isConnectorLabel = (object: FabricObject | null | undefined): object is ConnectorLabel =>
  Boolean(object && (object as ConnectorLabel).isConnectorLabel)

export const findConnectorLabel = (
  canvas: Canvas,
  connector: ElbowConnector,
  slot: ConnectorLabelSlot = 'mid',
): ConnectorLabel | null => {
  const id = (connector as LabeledElbow)[idKeyForSlot(slot)]
  if (!id) return null
  const found = canvas.getObjects().find((object) => {
    const withId = object as FabricObject & { objectId?: string }
    return withId.objectId === id && isConnectorLabel(object)
  })
  return found instanceof Textbox ? (found as ConnectorLabel) : null
}

export const findLabeledConnector = (canvas: Canvas, label: ConnectorLabel): ElbowConnector | null => {
  const id = label.connectorId
  if (!id) return null
  const found = canvas.getObjects().find((object) => {
    const withId = object as FabricObject & { objectId?: string }
    return withId.objectId === id && object instanceof ElbowConnector
  })
  return found instanceof ElbowConnector ? found : null
}

function syncOneLabel(canvas: Canvas, connector: ElbowConnector, slot: ConnectorLabelSlot) {
  const label = findConnectorLabel(canvas, connector, slot)
  if (!label || label.isEditing) return
  const pts = connector.getWorldPoints()
  const pos = positionForSlot(pts, slot)
  if (!pos) return
  const maxW = connectorLabelMaxWidth(pts, slot)
  label.set({
    width: Math.min(Math.max(label.width || MIN_LABEL_WIDTH, MIN_LABEL_WIDTH), maxW),
    originX: 'center',
    originY: 'center',
    left: pos.x,
    top: pos.y,
    splitByGrapheme: true,
    textAlign: 'center',
  })
  label.initDimensions()
  if ((label.width ?? 0) > maxW + 0.5) {
    label.set({ width: maxW })
    label.initDimensions()
  }
  label.setCoords()
}

/** Keep start / mid / end labels glued to the route. */
export function syncConnectorLabel(canvas: Canvas, connector: ElbowConnector) {
  syncOneLabel(canvas, connector, 'mid')
  syncOneLabel(canvas, connector, 'start')
  syncOneLabel(canvas, connector, 'end')
}

export function createConnectorLabel(
  canvas: Canvas,
  connector: ElbowConnector,
  text = 'Label',
  slot: ConnectorLabelSlot = 'mid',
): ConnectorLabel {
  const existing = findConnectorLabel(canvas, connector, slot)
  if (existing) {
    if (text && existing.text !== text) {
      existing.set({ text })
      existing.initDimensions()
    }
    syncOneLabel(canvas, connector, slot)
    return existing
  }

  const connectorId = ensureObjectId(connector)
  const pts = connector.getWorldPoints()
  const pos = positionForSlot(pts, slot) ?? { x: connector.left ?? 0, y: connector.top ?? 0 }
  const maxW = connectorLabelMaxWidth(pts, slot)

  const label = new Textbox(text, {
    left: pos.x,
    top: pos.y,
    originX: 'center',
    originY: 'center',
    width: Math.min(slot === 'mid' ? 120 : 72, maxW),
    fontSize: 12,
    fontFamily: THEME.fontFamily,
    fill: THEME.ink,
    textAlign: 'center',
    splitByGrapheme: true,
    editable: true,
    selectable: true,
    evented: true,
    hasControls: false,
    hasBorders: true,
    objectCaching: false,
    backgroundColor: 'rgba(255,255,255,0.92)',
  }) as ConnectorLabel

  label.isConnectorLabel = true
  label.connectorId = connectorId
  label.connectorLabelSlot = slot
  ensureObjectId(label)
  ;(connector as LabeledElbow)[idKeyForSlot(slot)] =
    (label as FabricObject & { objectId?: string }).objectId ?? null

  canvas.add(label)
  syncOneLabel(canvas, connector, slot)
  canvas.requestRenderAll()
  return label
}

/** Set label text from the inspector; empty string removes the label. */
export function setConnectorLabelText(
  canvas: Canvas,
  connector: ElbowConnector,
  slot: ConnectorLabelSlot,
  text: string,
) {
  const trimmed = text.trim()
  const existing = findConnectorLabel(canvas, connector, slot)
  if (!trimmed) {
    if (existing) {
      canvas.remove(existing)
      ;(connector as LabeledElbow)[idKeyForSlot(slot)] = null
      canvas.requestRenderAll()
    }
    return null
  }
  const label = createConnectorLabel(canvas, connector, trimmed, slot)
  label.set({ text: trimmed })
  label.initDimensions()
  syncOneLabel(canvas, connector, slot)
  canvas.requestRenderAll()
  return label
}

export function getConnectorLabelText(
  canvas: Canvas,
  connector: ElbowConnector,
  slot: ConnectorLabelSlot,
): string {
  const label = findConnectorLabel(canvas, connector, slot)
  return label?.text ?? ''
}

export function enterConnectorLabelEdit(canvas: Canvas, label: ConnectorLabel) {
  canvas.setActiveObject(label)
  label.enterEditing()
  label.selectAll()
  canvas.requestRenderAll()
}

export function ensureAndEditConnectorLabel(
  canvas: Canvas,
  connector: ElbowConnector,
  slot: ConnectorLabelSlot = 'mid',
) {
  const label = createConnectorLabel(canvas, connector, 'Label', slot)
  enterConnectorLabelEdit(canvas, label)
  return label
}

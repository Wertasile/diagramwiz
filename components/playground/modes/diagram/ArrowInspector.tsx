'use client'

import { Canvas, Point, Polyline, util } from 'fabric'
import { ChevronLeft, ChevronRight, Library } from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
import ColorField from '@/components/fabric/sidebar/ColorField'
import { FiAccordion } from '@/components/ui/fi-accordion'
import { FiInput, FiSelect } from '@/components/ui/fi-field'
import type { ConnectorLine } from '@/components/fabric-helper/add-shapes'
import {
  getConnectorLabelText,
  setConnectorLabelText,
  type ConnectorLabelSlot,
} from '@/components/fabric-helper/connectors/connector-label'
import {
  createElbowConnector,
  ElbowConnector,
  type HeadKind,
  type RouteType,
} from '@/components/fabric-helper/connectors/elbow-connector'
import { getEdgeStyle } from '@/components/fabric-helper/diagramwiz/edge-styles'
import type { ComponentDef, FamilyId } from '@/components/fabric-helper/diagramwiz/types'
import {
  type LineHeadKind,
  type LineWithHeads,
  setLineHeads,
} from '@/components/fabric-helper/line-heads'
import { addObjectToCanvas } from '@/components/fabric-helper/object-utils'
import {
  DIAGRAM_LANGUAGES,
  connectorsForFamily,
  specificTabsForLanguage,
} from './diagram-chrome-model'

const CURATED_HEADS: { id: HeadKind; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'open', label: 'Open' },
  { id: 'filled', label: 'Filled' },
  { id: 'hollow_triangle', label: 'Hollow triangle' },
  { id: 'hollow_diamond', label: 'Hollow diamond' },
  { id: 'filled_diamond', label: 'Filled diamond' },
  { id: 'circle', label: 'Circle' },
  { id: 'dot', label: 'Dot' },
  { id: 'crow_one', label: 'One' },
  { id: 'crow_many', label: 'Many' },
  { id: 'cf_one', label: 'Exactly one' },
  { id: 'cf_zero_one', label: 'Zero or one' },
  { id: 'cf_one_many', label: 'One or many' },
  { id: 'cf_zero_many', label: 'Zero or many' },
]

const SIMPLE_HEADS = new Set<HeadKind>(['none', 'open', 'filled'])

const DASHES: { id: string; label: string; value: number[] | null }[] = [
  { id: 'solid', label: 'Solid', value: null },
  { id: 'dashed', label: 'Dashed', value: [8, 5] },
  { id: 'dotted', label: 'Dotted', value: [2, 4] },
]

const ROUTES: { id: RouteType; label: string }[] = [
  { id: 'elbow', label: 'Elbow' },
  { id: 'curve', label: 'Curve' },
  { id: 'straight', label: 'Straight' },
]

type ArrowTarget = ElbowConnector | Polyline

type Props = {
  canvas: Canvas
  connector: ArrowTarget
  family: FamilyId
  onChange: () => void
}

function sameDash(a: number[] | null | undefined, b: number[] | null | undefined) {
  const left = a && a.length ? a : null
  const right = b && b.length ? b : null
  if (!left && !right) return true
  if (!left || !right || left.length !== right.length) return false
  return left.every((n, i) => n === right[i])
}

function isElbow(target: ArrowTarget): target is ElbowConnector {
  return (
    target instanceof ElbowConnector ||
    (target as ElbowConnector).connectorKind === 'elbow' ||
    typeof (target as ElbowConnector).setRouteType === 'function'
  )
}

function readHeads(target: ArrowTarget): { start: HeadKind; end: HeadKind } {
  if (isElbow(target)) {
    return { start: target.startHead ?? 'none', end: target.endHead ?? 'none' }
  }
  const line = target as LineWithHeads
  return {
    start: (line.lineStartHead ?? 'none') as HeadKind,
    end: (line.lineEndHead ?? 'none') as HeadKind,
  }
}

function polylineWorldEnds(line: Polyline) {
  const pts = line.points
  if (!pts || pts.length < 2) {
    return { start: { x: 0, y: 0 }, end: { x: 0, y: 0 } }
  }
  const matrix = line.calcTransformMatrix()
  const offset = line.pathOffset ?? { x: 0, y: 0 }
  const toWorld = (p: { x: number; y: number }) => {
    const world = util.transformPoint(new Point(p.x - offset.x, p.y - offset.y), matrix)
    return { x: world.x, y: world.y }
  }
  return { start: toWorld(pts[0]), end: toWorld(pts[pts.length - 1]) }
}

function commit(canvas: Canvas, target: ArrowTarget, onChange: () => void, apply: () => void) {
  apply()
  target.set('dirty', true)
  canvas.requestRenderAll()
  canvas.fire('object:modified', { target })
  onChange()
}

function promoteToElbow(
  canvas: Canvas,
  line: Polyline,
  onChange: () => void,
  after: (elbow: ElbowConnector) => void,
): ElbowConnector {
  const ends = polylineWorldEnds(line)
  const tagged = line as ConnectorLine & LineWithHeads
  const attachments = tagged.endpointConnections ?? { 0: null, 1: null }
  const elbow = createElbowConnector(canvas, ends.start, ends.end, attachments)
  elbow.set({
    stroke: line.stroke,
    strokeWidth: line.strokeWidth,
    strokeDashArray: line.strokeDashArray ?? null,
  })
  elbow.startHead = (tagged.lineStartHead ?? 'none') as HeadKind
  elbow.endHead = (tagged.lineEndHead ?? 'none') as HeadKind
  canvas.remove(line)
  addObjectToCanvas(canvas, elbow, { centerInViewport: false })
  after(elbow)
  canvas.setActiveObject(elbow)
  canvas.requestRenderAll()
  canvas.fire('object:modified', { target: elbow })
  onChange()
  return elbow
}

function applyPreset(canvas: Canvas, target: ArrowTarget, def: ComponentDef, onChange: () => void) {
  const style = getEdgeStyle(def.edgeStyle ?? def.id)
  const apply = (elbow: ElbowConnector) => {
    elbow.shapeKind = def.id
    if (style) {
      elbow.startHead = style.startHead
      elbow.endHead = style.endHead
      elbow.set('strokeDashArray', style.dash)
    }
  }
  if (isElbow(target)) {
    commit(canvas, target, onChange, () => apply(target))
    return
  }
  promoteToElbow(canvas, target, onChange, apply)
}

function HeadGlyph({ kind, at }: { kind: HeadKind; at: 'start' | 'end' }) {
  if (kind === 'none') return null
  const flip = at === 'start'
  const x = flip ? 8 : 132
  const dir = flip ? 1 : -1
  if (kind === 'hollow_diamond' || kind === 'filled_diamond') {
    const fill = kind === 'filled_diamond' ? 'currentColor' : 'none'
    return (
      <polygon
        points={`${x},10 ${x + dir * 8},16 ${x + dir * 16},10 ${x + dir * 8},4`}
        fill={fill}
        stroke="currentColor"
        strokeWidth="1.6"
      />
    )
  }
  if (kind === 'circle' || kind === 'dot') {
    return (
      <circle
        cx={x + dir * 6}
        cy={10}
        r={4}
        fill={kind === 'dot' ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.6"
      />
    )
  }
  if (kind === 'crow_one' || kind === 'cf_one') {
    return <line x1={x + dir * 4} y1={4} x2={x + dir * 4} y2={16} stroke="currentColor" strokeWidth="1.6" />
  }
  if (kind === 'cf_zero_one' || kind === 'cf_zero_many') {
    return (
      <g>
        <circle cx={x + dir * 4} cy={10} r={3.5} fill="none" stroke="currentColor" strokeWidth="1.6" />
        {kind === 'cf_zero_many' ? (
          <polyline
            points={`${x + dir * 14},4 ${x + dir * 6},10 ${x + dir * 14},16`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        ) : (
          <line x1={x + dir * 10} y1={4} x2={x + dir * 10} y2={16} stroke="currentColor" strokeWidth="1.6" />
        )}
      </g>
    )
  }
  if (kind === 'crow_many' || kind === 'cf_one_many') {
    return (
      <polyline
        points={`${x + dir * 12},4 ${x},10 ${x + dir * 12},16`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    )
  }
  const fill = kind === 'filled' ? 'currentColor' : 'none'
  return (
    <polygon
      points={`${x},10 ${x + dir * 12},4 ${x + dir * 12},16`}
      fill={fill}
      stroke="currentColor"
      strokeWidth="1.6"
    />
  )
}

export default function ArrowInspector({ canvas, connector, family, onChange }: Props) {
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [startLabel, setStartLabel] = useState('')
  const [midLabel, setMidLabel] = useState('')
  const [endLabel, setEndLabel] = useState('')
  const presets = useMemo(() => connectorsForFamily(family), [family])

  // Live canvas style — preview never invents a preset look.
  const dash = (connector.strokeDashArray as number[] | null) ?? null
  const dashId = DASHES.find((d) => sameDash(d.value, dash))?.id ?? 'solid'
  const stroke = typeof connector.stroke === 'string' ? connector.stroke : '#111111'
  const width = connector.strokeWidth ?? 2
  const heads = readHeads(connector)
  const routeType = isElbow(connector) ? connector.routeType : 'straight'
  const shapeKind = (connector as { shapeKind?: string }).shapeKind

  useEffect(() => {
    if (!isElbow(connector)) {
      setStartLabel('')
      setMidLabel('')
      setEndLabel('')
      return
    }
    setStartLabel(getConnectorLabelText(canvas, connector, 'start'))
    setMidLabel(getConnectorLabelText(canvas, connector, 'mid'))
    setEndLabel(getConnectorLabelText(canvas, connector, 'end'))
  }, [canvas, connector])

  const matchedKind = presets.findIndex((def) => def.id === shapeKind)
  const activeIndex =
    matchedKind >= 0
      ? matchedKind
      : Math.max(
          0,
          presets.findIndex((def) => {
            const style = getEdgeStyle(def.edgeStyle ?? def.id)
            if (!style) return false
            return (
              style.startHead === heads.start &&
              style.endHead === heads.end &&
              sameDash(style.dash, dash)
            )
          }),
        )
  const active = presets[activeIndex] ?? presets[0]

  const catalog = useMemo(() => {
    const groups: { key: string; title: string; items: ComponentDef[] }[] = []
    for (const lang of DIAGRAM_LANGUAGES) {
      for (const tab of specificTabsForLanguage(lang.id)) {
        const dedicated = connectorsForFamily(tab.id).filter((c) => c.family.includes(tab.id))
        const items = dedicated.length > 0 ? dedicated : connectorsForFamily(tab.id)
        if (items.length === 0) continue
        groups.push({ key: `${lang.id}:${tab.id}`, title: `${lang.label} · ${tab.label}`, items })
      }
    }
    return groups
  }, [])

  const step = (delta: number) => {
    if (presets.length === 0) return
    const next = presets[(activeIndex + delta + presets.length) % presets.length]
    applyPreset(canvas, connector, next, onChange)
  }

  const setHead = (end: 'start' | 'end', kind: HeadKind) => {
    if (isElbow(connector)) {
      commit(canvas, connector, onChange, () => {
        if (end === 'start') connector.startHead = kind
        else connector.endHead = kind
      })
      return
    }
    if (SIMPLE_HEADS.has(kind)) {
      commit(canvas, connector, onChange, () => {
        setLineHeads(connector, { [end]: kind as LineHeadKind })
      })
      return
    }
    promoteToElbow(canvas, connector, onChange, (elbow) => {
      if (end === 'start') elbow.startHead = kind
      else elbow.endHead = kind
    })
  }

  const setRoute = (route: RouteType) => {
    if (isElbow(connector)) {
      commit(canvas, connector, onChange, () => connector.setRouteType(canvas, route))
      return
    }
    if (route === 'straight') return
    promoteToElbow(canvas, connector, onChange, (elbow) => {
      elbow.setRouteType(canvas, route)
    })
  }

  const writeLabel = (slot: ConnectorLabelSlot, text: string) => {
    if (slot === 'start') setStartLabel(text)
    else if (slot === 'end') setEndLabel(text)
    else setMidLabel(text)

    const apply = (elbow: ElbowConnector) => {
      setConnectorLabelText(canvas, elbow, slot, text)
    }
    if (isElbow(connector)) {
      apply(connector)
      onChange()
      return
    }
    if (!text.trim()) return
    promoteToElbow(canvas, connector, onChange, apply)
  }

  const previewStroke = stroke
  const previewWidth = Math.max(1.5, Math.min(width, 6))
  const previewDash = dash ? dash.map((n) => Math.max(1, n)).join(' ') : undefined

  return (
    <div className="fiSection fiArrowPanel pb-6">
      <div className="flex flex-row gap-2 justify-between">
        <p className="fiLabel">Arrow</p>
        <button
          type="button"
          className="fiIconBtn"
          aria-label="All arrow types"
          title="All arrow types"
          aria-expanded={catalogOpen}
          onClick={() => setCatalogOpen((v) => !v)}
        >
          <Library size={15} />
        </button>
      </div>
      <div className="w-full flex flex-row gap-2 justify-between">
        <button type="button" className="fiIconBtn" aria-label="Previous arrow type" onClick={() => step(-1)}>
          <ChevronLeft size={16} />
        </button>
        <p className="text-sm font-medium">{active?.label ?? 'Arrow'}</p>
        <button type="button" className="fiIconBtn" aria-label="Next arrow type" onClick={() => step(1)}>
          <ChevronRight size={16} />
        </button>
      </div>

      <svg className="fiArrowPreview" viewBox="0 0 140 20" aria-hidden>
        <g style={{ color: previewStroke }}>
          <HeadGlyph kind={heads.start} at="start" />
          <line
            x1={heads.start === 'none' ? 8 : 22}
            y1={10}
            x2={heads.end === 'none' ? 132 : 118}
            y2={10}
            stroke={previewStroke}
            strokeWidth={previewWidth}
            strokeDasharray={previewDash}
            strokeLinecap="round"
          />
          <HeadGlyph kind={heads.end} at="end" />
        </g>
      </svg>

      {/* Catalog */}
      {catalogOpen && (
        <div className="grid grid-cols-2 gap-4">
          {catalog.map((group) => (
            <div key={group.key} className="flex flex-col gap-2">
              <p className="fiLabel">{group.title}</p>
              <div className="flex flex-col gap-2">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="fiIconBtn w-full justify-start px-2"
                    onClick={() => {
                      applyPreset(canvas, connector, item, onChange)
                      setCatalogOpen(false)
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <FiAccordion title="Labels" defaultOpen={false}>
        <div className="fiArrowLabelRow">
          <label className="fiArrowLabelField">
            <span className="fiFieldLabel">Start</span>
            <input
              type="text"
              value={startLabel}
              placeholder="Start label"
              onChange={(e) => writeLabel('start', e.target.value)}
            />
          </label>
          <label className="fiArrowLabelField">
            <span className="fiFieldLabel">Mid</span>
            <input
              type="text"
              value={midLabel}
              placeholder="Label"
              onChange={(e) => writeLabel('mid', e.target.value)}
            />
          </label>
          <label className="fiArrowLabelField">
            <span className="fiFieldLabel">End</span>
            <input
              type="text"
              value={endLabel}
              placeholder="End label"
              onChange={(e) => writeLabel('end', e.target.value)}
            />
          </label>
        </div>
      </FiAccordion>

      <FiAccordion title="Style" defaultOpen={false}>
        <FiSelect
          className="fiArrowSelectField"
          fieldLabel="Start head"
          value={heads.start}
          onChange={(e) => setHead('start', e.target.value as HeadKind)}
        >
          {CURATED_HEADS.map((h) => (
            <option key={h.id} value={h.id}>
              {h.label}
            </option>
          ))}
        </FiSelect>
        <FiSelect
          className="fiArrowSelectField"
          fieldLabel="End head"
          value={heads.end}
          onChange={(e) => setHead('end', e.target.value as HeadKind)}
        >
          {CURATED_HEADS.map((h) => (
            <option key={h.id} value={h.id}>
              {h.label}
            </option>
          ))}
        </FiSelect>

        <ColorField
          label="Arrow colour"
          value={stroke}
          onSolidChange={(paint) => commit(canvas, connector, onChange, () => connector.set('stroke', paint))}
        />

        <FiInput
          type="number"
          min={1}
          max={16}
          fieldLabel="W"
          value={width}
          onChange={(e) =>
            commit(canvas, connector, onChange, () =>
              connector.set('strokeWidth', Math.max(1, Number(e.target.value) || 1)),
            )
          }
        />

        <div className="fiTabContainer" role="group" aria-label="Line style">
          {DASHES.map((d) => (
            <button
              key={d.id}
              type="button"
              className={dashId === d.id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
              onClick={() =>
                commit(canvas, connector, onChange, () => connector.set('strokeDashArray', d.value))
              }
            >
              {d.label}
            </button>
          ))}
        </div>
        <div className="fiTabContainer" role="group" aria-label="Route">
          {ROUTES.map((r) => (
            <button
              key={r.id}
              type="button"
              className={routeType === r.id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
              onClick={() => setRoute(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </FiAccordion>
    </div>
  )
}

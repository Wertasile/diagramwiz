'use client'

import { Canvas, FabricObject, Group, Polyline, Textbox } from 'fabric'
import React, { useEffect, useState } from 'react'
import type { ConnectorLine } from '@/components/fabric-helper/add-shapes'
import {
  ensureLabelSlots,
  getFlowchartLabel,
  getFlowchartLabels,
  getFlowchartShape,
  getConnectableRoot,
  isFlowchartNode,
  setFlowchartLabelPosition,
  setLabelSlotPosition,
  setLabelSlotText,
  type FlowchartNode,
  type LabelPosition,
  type LabelSlot,
} from '@/components/fabric-helper/flowchart-node'
import { lockThemeColors } from '@/components/fabric-helper/theme-nodes'
import { getNestDescendants, type NestedObject } from '@/components/fabric-helper/nesting'
import ColorField from '@/components/fabric/sidebar/ColorField'
import { FiAccordion } from '@/components/ui/fi-accordion'
import {
  FRAGMENT_OPERATORS,
  addSwimlaneColumn,
  addSwimlaneLane,
  addSwimlaneRow,
  getContainerKind,
  isDiagramContainer,
  removeSwimlaneColumn,
  removeSwimlaneLane,
  removeSwimlaneRow,
  setContainerBoxSize,
  setContainerColors,
  setContainerLabelAnchor,
  setContainerTitleFontSize,
  setFragmentOperator,
  setFragmentVariant,
  type DiagramContainerNode,
  type FragmentOperator,
  type FragmentVariant,
  type LabelAnchor,
} from '@/components/fabric-helper/diagramwiz/families/containers/container-nodes'
import { isUmlClassNode } from '@/components/fabric-helper/diagramwiz/families/uml/structural/class/uml-class-node'
import {
  ERD_TABLE_VARIANTS,
  isERDTable,
  setErdTableVariant,
  type ErdTableNode,
  type ErdTableVariantId,
} from '@/components/fabric-helper/diagramwiz/erd-table'
import type { PlaceholderTextbox } from '@/components/fabric-helper/text-placeholder'
import { ElbowConnector } from '@/components/fabric-helper/connectors/elbow-connector'
import { isElbowConnector } from '@/components/fabric-helper/connectors/ports'
import type { FamilyId } from '@/components/fabric-helper/diagramwiz/types'
import { getShapeVariants } from '@/components/fabric-helper/diagramwiz/registry'
import ArrowInspector from './ArrowInspector'
import TextPositionGrid from './TextPositionGrid'
import { StackIcon, TextAaIcon } from '@phosphor-icons/react'
import { FiInput, FiSelect, FiRow } from '@/components/ui/fi-field'
import { Button } from '@/components/ui/button'

type Props = {
  canvas: Canvas
  refreshKey: number
  family: FamilyId
}

type FontStyle = 'normal' | 'bold' | 'italic'

function isArrowSelection(object: FabricObject | null | undefined): object is ElbowConnector | Polyline {
  if (!object) return false
  if (object instanceof ElbowConnector || isElbowConnector(object)) return true
  const line = object as ConnectorLine & { shapeKind?: string; type?: string; points?: unknown }
  const isPoly =
    object instanceof Polyline ||
    line.type === 'polyline' ||
    line.type === 'Polyline' ||
    Array.isArray(line.points)
  return Boolean(isPoly && (line.isConnector || line.shapeKind === 'line'))
}

/** Body shape for fill/stroke (not the label). */
function resolveBodyTarget(root: FabricObject): FabricObject {
  if (isFlowchartNode(root)) return getFlowchartShape(root) ?? root
  if (isDiagramContainer(root) || isUmlClassNode(root)) return root
  return root
}

/** Primary label textbox for font controls. */
function resolveLabelTarget(canvas: Canvas, root: FabricObject): Textbox | null {
  if (root instanceof Textbox) return root
  if (isFlowchartNode(root)) return getFlowchartLabel(root)
  if (isDiagramContainer(root)) {
    const id = (root as NestedObject).objectId
    if (!id) return null
    for (const obj of getNestDescendants(canvas, id)) {
      const role = (obj as NestedObject & { containerRole?: string }).containerRole
      if (
        obj instanceof Textbox &&
        (role === 'title' || role === 'operator' || role === 'laneTitle' || role === 'name')
      ) {
        return obj
      }
    }
  }
  if (isUmlClassNode(root)) {
    const id = (root as NestedObject).objectId
    if (!id) return null
    for (const obj of getNestDescendants(canvas, id)) {
      const role = (obj as NestedObject & { umlClassRole?: string }).umlClassRole
      if (obj instanceof Textbox && role === 'name') return obj
    }
  }
  return null
}

function readFontStyle(tb: Textbox | null): FontStyle {
  if (!tb) return 'normal'
  const weight = String(tb.fontWeight ?? 'normal')
  if (tb.fontStyle === 'italic' || tb.fontStyle === 'oblique') return 'italic'
  if (weight === 'bold' || weight === '700' || Number(weight) >= 600) return 'bold'
  return 'normal'
}

function applyFontStyle(tb: Textbox, style: FontStyle) {
  if (style === 'bold') {
    tb.set({ fontWeight: 'bold', fontStyle: 'normal' })
  } else if (style === 'italic') {
    tb.set({ fontWeight: 'normal', fontStyle: 'italic' })
  } else {
    tb.set({ fontWeight: 'normal', fontStyle: 'normal' })
  }
}

type SlotView = LabelSlot & { fill: string; fontStyle: FontStyle }

function QuickStylePanel({
  disabled,
  fill,
  stroke,
  strokeWidth,
  fontColor,
  fontSize,
  fontStyle,
  label,
  showLabel,
  textPosition,
  showTextPosition,
  slots,
  onStackAnchor,
  onSlotText,
  onSlotPosition,
  onSlotFont,
  setFill,
  setStroke,
  setStrokeWidth,
  setFontColor,
  setFontSize,
  setFontStyle,
  applyBody,
  applyFont,
  applyLabel,
  onTextPosition,
}: {
  disabled: boolean
  fill: string
  stroke: string
  strokeWidth: number
  fontColor: string
  fontSize: number
  fontStyle: FontStyle
  label: string
  showLabel: boolean
  textPosition: LabelPosition
  showTextPosition: boolean
  slots: SlotView[]
  onStackAnchor: (pos: LabelPosition) => void
  onSlotText: (index: number, text: string) => void
  onSlotPosition: (index: number, pos: LabelPosition | null) => void
  onSlotFont: (index: number, updates: Record<string, unknown>) => void
  setFill: (v: string) => void
  setStroke: (v: string) => void
  setStrokeWidth: (v: number) => void
  setFontColor: (v: string) => void
  setFontSize: (v: number) => void
  setFontStyle: (v: FontStyle) => void
  applyBody: (updates: Record<string, unknown>) => void
  applyFont: (updates: Record<string, unknown>) => void
  applyLabel: (text: string) => void
  onTextPosition: (pos: LabelPosition) => void
}) {
  return (
    <>
      <FiAccordion title="Style" defaultOpen>
        <div className="flex flex-col gap-2 justify-between">
          <ColorField
            label="Fill"
            value={fill}
            disabled={disabled}
            onSolidChange={(v) => {
              setFill(v)
              applyBody({ fill: v })
            }}
          />
          <div className="grid grid-cols-4 gap-2">
            <div className='col-span-3'>
              <ColorField
                label="Stroke"
                value={stroke}
                disabled={disabled}
                onSolidChange={(v) => {
                  setStroke(v)
                  applyBody({ stroke: v })
                }}
              />
            </div>
            <div className="col-span-1">
              <FiInput
                caption="S Width"
                type="number"
                min={0}
                step={0.5}
                disabled={disabled}
                value={strokeWidth}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setStrokeWidth(v)
                  applyBody({ strokeWidth: v })
                }}
              />
            </div>
          </div>
        </div>
      </FiAccordion>
      {showLabel && slots.length === 1 && (
        <FiAccordion title="Text" defaultOpen={false}>
          <FiInput
            caption="Text Content"
            wrapperClassName="gap-2"
            fieldLabel="T"
            disabled={disabled}
            value={slots[0].text}
            onChange={(e) => onSlotText(0, e.target.value)}
          />

          <ColorField
            label="Font color"
            value={slots[0].fill}
            disabled={disabled}
            onSolidChange={(v) => onSlotFont(0, { fill: v })}
          />

          <FiInput
            caption="Font Size"
            wrapperClassName="gap-2"
            type="number"
            min={8}
            max={72}
            disabled={disabled}
            value={slots[0].fontSize}
            onChange={(e) => onSlotFont(0, { fontSize: Number(e.target.value) })}
          />
          <FiSelect
            caption="Font Style"
            wrapperClassName="gap-2"
            disabled={disabled}
            value={slots[0].fontStyle}
            onChange={(e) => onSlotFont(0, { fontStyle: e.target.value })}
          >
            <option value="normal">Normal</option>
            <option value="bold">Bold</option>
            <option value="italic">Italic</option>
          </FiSelect>
          <p className="fiLabel">Text position</p>
          <TextPositionGrid
            value={textPosition}
            disabled={disabled}
            label="Text position"
            onChange={onStackAnchor}
          />
        </FiAccordion>
      )}
      {showLabel && slots.length > 1 && (
        <FiAccordion title="Text" defaultOpen={false}>
          <div className="flex flex-col gap-2 items-center">
            <p className="text-sm font-medium text-center">Text Stack position</p>
            <div className="fiRow">
              <TextPositionGrid
                value={textPosition}
                disabled={disabled}
                label="Stack position"
                onChange={onStackAnchor}
              />
            </div>
          </div>
          <div className="fiSection">
            {slots.map((slot, index) => (
              <div key={index} style={{ marginTop: 6 }} className="flex flex-col gap-2">
                <p className="fiLabel">{slots.length > 1 ? `Text ${index + 1}` : 'Text'}</p>
                <FiInput
                  caption="Text Content"
                  wrapperClassName="gap-2"
                  fieldLabel="T"
                  disabled={disabled}
                  value={slot.text}
                  onChange={(e) => onSlotText(index, e.target.value)}
                />
                <ColorField
                  label="Font color"
                  value={slot.fill}
                  disabled={disabled}
                  onSolidChange={(v) => onSlotFont(index, { fill: v })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <FiInput
                    caption="Font Size"
                    wrapperClassName="gap-2"
                    type="number"
                    min={8}
                    max={72}
                    disabled={disabled}
                    value={slot.fontSize}
                    onChange={(e) => onSlotFont(index, { fontSize: Number(e.target.value) })}
                  />
                  <FiSelect
                    caption="Font Style"
                    wrapperClassName="gap-2"
                    disabled={disabled}
                    value={slot.fontStyle}
                    onChange={(e) => onSlotFont(index, { fontStyle: e.target.value })}
                  >
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                    <option value="italic">Italic</option>
                  </FiSelect>
                </div>
                <div style={{ marginTop: 8 }}>
                  <p className="fiLabel">Text position</p>
                  <button
                    type="button"
                    className="fiIconBtn"
                    disabled={disabled || !slot.position}
                    onClick={() => onSlotPosition(index, null)}
                  >
                    <StackIcon size={16} />
                  </button>
                  <TextPositionGrid
                    value={slot.position ?? null}
                    disabled={disabled}
                    onChange={(pos) => onSlotPosition(index, pos)}
                  />
                </div>
              </div>
            ))}
          </div>
        </FiAccordion>
      )}
      {showLabel && slots.length === 0 && (
        <FiAccordion title="Text" defaultOpen={false}>
          <FiInput
            fieldLabel="T"
            disabled={disabled}
            value={label}
            onChange={(e) => applyLabel(e.target.value)}
          />
          <ColorField
            label="Font color"
            value={fontColor}
            disabled={disabled}
            onSolidChange={(v) => {
              setFontColor(v)
              applyFont({ fill: v })
            }}
          />
          <FiRow>
            <FiInput
              fieldLabel="Size"
              type="number"
              min={8}
              max={72}
              disabled={disabled}
              value={fontSize}
              onChange={(e) => {
                const v = Number(e.target.value)
                setFontSize(v)
                applyFont({ fontSize: v })
              }}
            />
            <FiSelect
              fieldLabel="Style"
              disabled={disabled}
              value={fontStyle}
              onChange={(e) => {
                const v = e.target.value as FontStyle
                setFontStyle(v)
                applyFont({ fontStyle: v })
              }}
            >
              <option value="normal">Normal</option>
              <option value="bold">Bold</option>
              <option value="italic">Italic</option>
            </FiSelect>
          </FiRow>
          {showTextPosition ? (
            <div style={{ marginTop: 8 }}>
              <p className="fiLabel">Text position</p>
              <TextPositionGrid
                value={textPosition}
                disabled={disabled}
                onChange={onTextPosition}
              />
            </div>
          ) : null}
        </FiAccordion>
      )}
    </>
  )
}

function ContainerSharedControls({
  root,
  onRefresh,
}: {
  root: DiagramContainerNode
  onRefresh: () => void
}) {
  const [w, setW] = useState(Math.round(root.width || 200))
  const [h, setH] = useState(Math.round(root.height || 160))
  const [fontSize, setFontSize] = useState(root.containerTitleFontSize ?? 12)

  useEffect(() => {
    setW(Math.round(root.width || 200))
    setH(Math.round(root.height || 160))
    setFontSize(root.containerTitleFontSize ?? 12)
  }, [root, root.width, root.height, root.containerTitleFontSize])

  return (
    <div className="fiSection">
      <p className="fiLabel">Size</p>
      <FiRow>
        <FiInput
          fieldLabel="W"
          type="number"
          min={80}
          value={w}
          onChange={(e) => {
            const next = Number(e.target.value)
            setW(next)
            setContainerBoxSize(root, next, h)
            onRefresh()
          }}
        />
        <FiInput
          fieldLabel="H"
          type="number"
          min={60}
          value={h}
          onChange={(e) => {
            const next = Number(e.target.value)
            setH(next)
            setContainerBoxSize(root, w, next)
            onRefresh()
          }}
        />
      </FiRow>
      <FiInput
        fieldLabel={<TextAaIcon size={16} />}
        caption="Title size"
        type="number"
        min={8}
        max={48}
        value={fontSize}
        onChange={(e) => {
          const next = Number(e.target.value)
          setFontSize(next)
          setContainerTitleFontSize(root, next)
          onRefresh()
        }}
      />
    </div>
  )
}

function LabeledContainerPanel({
  root,
  onRefresh,
}: {
  root: DiagramContainerNode
  onRefresh: () => void
}) {
  const anchor = root.containerLabelAnchor ?? 'top-left'
  return (
    <>
      <div className="fiHeader">
        <p className="fiTitle">Container</p>
      </div>
      <div className="fiSection">
        <p className="fiLabel">Text position</p>
        <TextPositionGrid
          value={anchor}
          onChange={(pos) => {
            setContainerLabelAnchor(root, pos)
            onRefresh()
          }}
        />
      </div>
      <ContainerSharedControls root={root} onRefresh={onRefresh} />
    </>
  )
}

function ErdTablePanel({
  root,
  onRefresh,
}: {
  root: ErdTableNode
  onRefresh: () => void
}) {
  const active = root.erdTableVariant ?? 'key-name-type'
  const shapeKind = root.shapeKind ?? 'erd.table_entity'
  const variants =
    getShapeVariants(shapeKind).length > 0
      ? getShapeVariants(shapeKind)
      : ERD_TABLE_VARIANTS.map((v) => ({ id: v.id, label: v.label }))
  return (
    <>
      <div className="fiHeader">
        <p className="fiTitle">ERD Table</p>
      </div>
      <div className="fiSection">
        <p className="fiLabel">Columns</p>
        <div className="fiRow" style={{ flexWrap: 'wrap', gap: 6 }}>
          {variants.map((v) => (
            <button
              key={v.id}
              type="button"
              className={active === v.id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
              onClick={() => {
                setErdTableVariant(root, v.id as ErdTableVariantId)
                onRefresh()
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function FragmentPanel({
  root,
  onRefresh,
}: {
  root: DiagramContainerNode
  onRefresh: () => void
}) {
  const op = root.fragmentOperator ?? 'opt'
  const variant = root.fragmentVariant ?? 'plain'
  const known = (FRAGMENT_OPERATORS as readonly string[]).includes(op)
  return (
    <>
      <div className="fiHeader">
        <p className="fiTitle">Fragment</p>
      </div>
      <div className="fiSection">
        <p className="fiLabel">Variant</p>
        <div className="fiRow">
          {(['plain', 'split'] as FragmentVariant[]).map((id) => (
            <button
              key={id}
              type="button"
              className={variant === id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
              onClick={() => {
                setFragmentVariant(root, id)
                onRefresh()
              }}
            >
              {id === 'plain' ? 'Standard' : 'Divided'}
            </button>
          ))}
        </div>
      </div>
      <div className="fiSection">
        <p className="fiLabel">Operator</p>
        <select
          className="fiSelect"
          value={op}
          onChange={(e) => {
            setFragmentOperator(root, e.target.value as FragmentOperator)
            onRefresh()
          }}
        >
          {!known ? <option value={op}>{op}</option> : null}
          {FRAGMENT_OPERATORS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <p className="fiModeHint">Double-click the tab to rename it. The line under the tab is an optional condition.</p>
      </div>
      <ContainerSharedControls root={root} onRefresh={onRefresh} />
    </>
  )
}

/**
 * Swimlane Panel
 * @param root - The root node
 * @param onRefresh - The refresh function
 * @returns The Swimlane Panel
 */
function SwimlanePanel({
  root,
  onRefresh,
}: {
  root: DiagramContainerNode
  onRefresh: () => void
}) {
  const kind = root.containerKind
  const title =
    kind === 'swimlane_v'
      ? 'Vertical swimlane'
      : kind === 'swimlane_h'
        ? 'Horizontal swimlane'
        : 'Grid swimlane'

  return (
    <>
      <div className="fiHeader">
        <p className="fiTitle">{title}</p>
      </div>
      <div className="fiSection">

        {kind === 'swimlane_grid' ? (
          <FiRow className='justify-between'>
            <p className="fiLabel">
              {root.swimlaneRows ?? 2} ROWS × {root.swimlaneCols ?? 2} COLS GRID
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => {
                  addSwimlaneRow(root)
                  onRefresh()
                }}
              >
                + Row
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  removeSwimlaneRow(root)
                  onRefresh()
                }}
              >
                − Row
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  addSwimlaneColumn(root)
                  onRefresh()
                }}
              >
                + Col
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  removeSwimlaneColumn(root)
                  onRefresh()
                }}
              >
                − Col
              </Button>
            </div>
          </FiRow>
        ) : (
          <>
            <FiRow className='justify-between'>
              <p className="fiLabel">Lanes: {root.swimlaneLaneCount ?? 2}</p>
              <div className="fiRow">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addSwimlaneLane(root)
                    onRefresh()
                  }}
                >
                  + Lane
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    removeSwimlaneLane(root)
                    onRefresh()
                  }}
                >
                  − Lane
                </Button>
              </div>
            </FiRow>
          </>
        )}
      </div>
      <ContainerSharedControls root={root} onRefresh={onRefresh} />
    </>
  )
}

export default function DiagramInspector({ canvas, refreshKey, family }: Props) {
  const [selected, setSelected] = useState<FabricObject | null>(null)
  const [arrow, setArrow] = useState<ElbowConnector | Polyline | null>(null)
  const [fill, setFill] = useState('#ffffff')
  const [stroke, setStroke] = useState('#111111')
  const [strokeWidth, setStrokeWidth] = useState(1)
  const [fontColor, setFontColor] = useState('#111111')
  const [fontSize, setFontSize] = useState(14)
  const [fontStyle, setFontStyle] = useState<FontStyle>('normal')
  const [label, setLabel] = useState('')
  const [hasLabel, setHasLabel] = useState(false)
  const [textPosition, setTextPosition] = useState<LabelPosition>('center')
  const [slots, setSlots] = useState<SlotView[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const sync = (object?: FabricObject) => {
      if (!object) {
        setSelected(null)
        setArrow(null)
        setHasLabel(false)
        setSlots([])
        return
      }
      if (isArrowSelection(object)) {
        setArrow(object)
        setSelected(null)
        setHasLabel(false)
        setSlots([])
        return
      }
      setArrow(null)
      const root = getConnectableRoot(canvas, object) ?? object
      setSelected(root)
      const body = resolveBodyTarget(root)
      setFill(typeof body.fill === 'string' ? body.fill : '#ffffff')
      setStroke(typeof body.stroke === 'string' ? body.stroke : '#111111')
      setStrokeWidth(body.strokeWidth ?? 1)

      if (isFlowchartNode(root)) {
        const next = ensureLabelSlots(root)
        const boxes = getFlowchartLabels(root)
        setTextPosition(root.stackAnchor ?? root.labelPosition ?? 'center')
        setSlots(
          next.map((slot, index) => {
            const tb = boxes[index]
            const host = tb as PlaceholderTextbox | undefined
            const ink =
              tb && typeof tb.fill === 'string'
                ? tb.fill
                : typeof host?.contentFill === 'string'
                  ? host.contentFill
                  : '#111111'
            return {
              ...slot,
              text: host?.isPlaceholder ? '' : slot.text,
              fill: ink,
              fontStyle: readFontStyle(tb ?? null),
            }
          }),
        )
      } else if (isDiagramContainer(root) && root.containerKind === 'rect') {
        setSlots([])
        setTextPosition(root.containerLabelAnchor ?? 'top-left')
      } else {
        setSlots([])
        setTextPosition('center')
      }

      const tb = resolveLabelTarget(canvas, root)
      setHasLabel(Boolean(tb))
      if (tb) {
        const host = tb as PlaceholderTextbox
        const ink =
          typeof tb.fill === 'string'
            ? tb.fill
            : typeof host.contentFill === 'string'
              ? host.contentFill
              : '#111111'
        setFontColor(ink)
        setFontSize(tb.fontSize ?? 14)
        setFontStyle(readFontStyle(tb))
        setLabel(host.isPlaceholder ? '' : tb.text ?? '')
      } else {
        setLabel('')
      }
    }

    const onSel = (e: { selected?: FabricObject[] }) => sync(e.selected?.[0])
    const onClear = () => {
      setSelected(null)
      setArrow(null)
      setHasLabel(false)
    }
    const onMod = (e: { target?: FabricObject }) => sync(e.target)

    canvas.on('selection:created', onSel)
    canvas.on('selection:updated', onSel)
    canvas.on('selection:cleared', onClear)
    canvas.on('object:modified', onMod)
    sync(canvas.getActiveObject() ?? undefined)

    return () => {
      canvas.off('selection:created', onSel)
      canvas.off('selection:updated', onSel)
      canvas.off('selection:cleared', onClear)
      canvas.off('object:modified', onMod)
    }
  }, [canvas, refreshKey, tick])

  const applyBody = (updates: Record<string, unknown>) => {
    if (!selected) return
    if (isDiagramContainer(selected)) {
      setContainerColors(selected, updates as { fill?: string; stroke?: string })
      if (typeof updates.strokeWidth === 'number') {
        selected.set({ strokeWidth: updates.strokeWidth })
      }
      lockThemeColors(selected)
      canvas.requestRenderAll()
      return
    }
    const body = resolveBodyTarget(selected)
    body.set(updates)
    lockThemeColors(body)
    if (selected instanceof Group) lockThemeColors(selected)
    body.setCoords()
    selected.setCoords()
    selected.dirty = true
    canvas.requestRenderAll()
  }

  const applyFont = (updates: Record<string, unknown>) => {
    if (!selected) return
    const tb = resolveLabelTarget(canvas, selected)
    if (!tb) return
    if (updates.fontStyle === 'normal' || updates.fontStyle === 'bold' || updates.fontStyle === 'italic') {
      applyFontStyle(tb, updates.fontStyle)
      const rest = { ...updates }
      delete rest.fontStyle
      if (Object.keys(rest).length) tb.set(rest)
    } else {
      tb.set(updates)
    }
    if (typeof updates.fill === 'string') {
      const host = tb as PlaceholderTextbox
      host.contentFill = updates.fill
      if (!host.isPlaceholder) tb.set({ fill: updates.fill })
    }
    lockThemeColors(tb)
    tb.setCoords()
    selected.dirty = true
    canvas.requestRenderAll()
  }

  const applyLabel = (text: string) => {
    setLabel(text)
    if (!selected) return
    const tb = resolveLabelTarget(canvas, selected)
    if (!tb) return
    const host = tb as PlaceholderTextbox
    if (host.isPlaceholder && text) {
      host.isPlaceholder = false
      tb.set({ text, fill: host.contentFill ?? tb.fill })
    } else {
      tb.set({ text })
    }
    selected.dirty = true
    canvas.requestRenderAll()
  }

  const applyTextPosition = (pos: LabelPosition) => {
    setTextPosition(pos)
    if (!selected) return
    if (isFlowchartNode(selected)) {
      setFlowchartLabelPosition(selected as FlowchartNode, pos)
      return
    }
    if (isDiagramContainer(selected) && selected.containerKind === 'rect') {
      setContainerLabelAnchor(selected, pos as LabelAnchor)
      setTick((n) => n + 1)
    }
  }

  const onSlotText = (index: number, text: string) => {
    setSlots((prev) => prev.map((slot, i) => (i === index ? { ...slot, text } : slot)))
    if (!selected || !isFlowchartNode(selected)) return
    setLabelSlotText(selected, index, text)
  }

  const onSlotPosition = (index: number, pos: LabelPosition | null) => {
    setSlots((prev) => prev.map((slot, i) => (i === index ? { ...slot, position: pos } : slot)))
    if (!selected || !isFlowchartNode(selected)) return
    setLabelSlotPosition(selected, index, pos)
  }

  const onSlotFont = (index: number, updates: Record<string, unknown>) => {
    if (!selected || !isFlowchartNode(selected)) return
    const tb = getFlowchartLabels(selected)[index]
    const slot = ensureLabelSlots(selected)[index]
    if (!tb || !slot) return
    if (updates.fontStyle === 'normal' || updates.fontStyle === 'bold' || updates.fontStyle === 'italic') {
      applyFontStyle(tb, updates.fontStyle)
      slot.fontWeight = updates.fontStyle === 'bold' ? 'bold' : 'normal'
    }
    if (typeof updates.fontSize === 'number') {
      tb.set({ fontSize: updates.fontSize })
      slot.fontSize = updates.fontSize
    }
    if (typeof updates.fill === 'string') {
      const host = tb as PlaceholderTextbox
      host.contentFill = updates.fill
      if (!host.isPlaceholder) tb.set({ fill: updates.fill })
    }
    lockThemeColors(tb)
    setSlots((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              fontSize: slot.fontSize,
              fontWeight: slot.fontWeight,
              fill: typeof updates.fill === 'string' ? updates.fill : item.fill,
              fontStyle:
                updates.fontStyle === 'bold' || updates.fontStyle === 'italic' || updates.fontStyle === 'normal'
                  ? updates.fontStyle
                  : item.fontStyle,
            }
          : item,
      ),
    )
    selected.dirty = true
    canvas.requestRenderAll()
  }

  const kind = getContainerKind(selected)
  const onRefresh = () => setTick((n) => n + 1)
  const showQuickStyle = Boolean(selected)
  const showTextPosition =
    Boolean(selected) &&
    isDiagramContainer(selected) &&
    selected.containerKind === 'rect'

  return (
    <aside
      className="fiGlass fiPanelRight fiDiagramInspector"
    >
      <div className="fiRoot">
        {arrow ? (
          <ArrowInspector
            canvas={canvas}
            connector={arrow}
            family={family}
            onChange={onRefresh}
          />
        ) : null}
        {kind === 'rect' && isDiagramContainer(selected) ? (
          <LabeledContainerPanel root={selected} onRefresh={onRefresh} />
        ) : null}
        {kind === 'fragment' && isDiagramContainer(selected) ? (
          <FragmentPanel root={selected} onRefresh={onRefresh} />
        ) : null}
        {selected && isERDTable(selected) ? (
          <ErdTablePanel root={selected} onRefresh={onRefresh} />
        ) : null}
        {(kind === 'swimlane_v' || kind === 'swimlane_h' || kind === 'swimlane_grid') &&
        isDiagramContainer(selected) ? (
          <SwimlanePanel root={selected} onRefresh={onRefresh} />
        ) : null}

        {showQuickStyle ? (
          <QuickStylePanel
            disabled={!selected}
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
            fontColor={fontColor}
            fontSize={fontSize}
            fontStyle={fontStyle}
            label={label}
            showLabel={hasLabel || selected instanceof Textbox}
            textPosition={textPosition}
            showTextPosition={showTextPosition && kind !== 'rect'}
            slots={isFlowchartNode(selected) ? slots : []}
            onStackAnchor={applyTextPosition}
            onSlotText={onSlotText}
            onSlotPosition={onSlotPosition}
            onSlotFont={onSlotFont}
            setFill={setFill}
            setStroke={setStroke}
            setStrokeWidth={setStrokeWidth}
            setFontColor={setFontColor}
            setFontSize={setFontSize}
            setFontStyle={setFontStyle}
            applyBody={applyBody}
            applyFont={applyFont}
            applyLabel={applyLabel}
            onTextPosition={applyTextPosition}
          />
        ) : null}

        {!selected && !arrow ? (
          <div className="fiSection">
            <p className="fiModeHint">Select a node to edit style.</p>
          </div>
        ) : null}
      </div>
    </aside>
  )
}

'use client'

import React, { useMemo, useState } from 'react'
import type { Canvas } from 'fabric'
import { FrameCornersIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { IconButton } from '@/components/ui/app-tooltip'
import ColorFillPicker from '@/components/colorPicker'
import {
  colorFillLabel,
  colorFillSwatch,
  type ColorFill,
} from '@/components/color-fill'
import type {
  DesignVariable,
  TextStyleValue,
  VariableType,
} from '@/components/playground/variables/types'
import {
  FONT_FAMILIES,
  PRIMITIVE_VARIABLE_TYPES,
} from '@/components/playground/variables/types'
import {
  createVariable,
  deleteVariable,
  filterVariables,
  uniqueVariableName,
  updateVariable,
} from '@/components/playground/variables/store'
import { listVariableUsages } from '@/components/playground/variables/bindings'
import VariableUsagesModal from '@/components/playground/variables/VariableUsagesModal'
import { FiInput } from '@/components/ui/fi-field'

type Props = {
  canvas: Canvas
  variables: DesignVariable[]
  onChange: (next: DesignVariable[]) => void
}

type VarsTab = 'values' | 'text-styles' | 'colours'

function valueInputType(type: VariableType): 'text' | 'color' | 'checkbox' {
  if (type === 'color') return 'color'
  if (type === 'boolean') return 'checkbox'
  return 'text'
}

function patchTextStyle(
  variables: DesignVariable[],
  id: string,
  patch: Partial<TextStyleValue>,
) {
  const current = variables.find((v) => v.id === id)
  if (!current || current.type !== 'text-style') return variables
  return updateVariable(variables, id, {
    value: { ...current.value, ...patch },
  })
}

function summarizeValue(v: DesignVariable): string {
  if (v.type === 'boolean') return v.value ? 'true' : 'false'
  if (v.type === 'colour-set') return colorFillLabel(v.value as ColorFill)
  if (v.type === 'text-style') {
    const style = v.value as TextStyleValue
    return `${style.fontFamily} ${style.fontSize}`
  }
  return String(v.value)
}

export default function VariablesPanel({ canvas, variables, onChange }: Props) {
  const [query, setQuery] = useState('')
  const [usagesFor, setUsagesFor] = useState<DesignVariable | null>(null)
  const [selectedTab, setSelectedTab] = useState<VarsTab>('values')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const valueVars = useMemo(
    () => filterVariables(variables, { query, type: PRIMITIVE_VARIABLE_TYPES }),
    [variables, query],
  )
  const textStyles = useMemo(
    () => filterVariables(variables, { query, type: 'text-style' }),
    [variables, query],
  )
  const colourSets = useMemo(
    () => filterVariables(variables, { query, type: 'colour-set' }),
    [variables, query],
  )
  const usages = useMemo(
    () => (usagesFor ? listVariableUsages(canvas, usagesFor.id) : []),
    [canvas, usagesFor],
  )

  const addValue = () => {
    const next = createVariable({
      name: uniqueVariableName(variables, 'variable'),
      type: 'number',
      value: 0,
    })
    onChange([...variables, next])
    setExpandedId(next.id)
  }

  const addTextStyle = () => {
    const next = createVariable({
      name: uniqueVariableName(variables, 'Text style'),
      type: 'text-style',
    })
    onChange([...variables, next])
    setExpandedId(next.id)
  }

  const addColourSet = () => {
    const next = createVariable({
      name: uniqueVariableName(variables, 'Colour'),
      type: 'colour-set',
    })
    onChange([...variables, next])
    setExpandedId(next.id)
  }

  const searchPlaceholder =
    selectedTab === 'values'
      ? 'Search variables…'
      : selectedTab === 'text-styles'
        ? 'Search text styles…'
        : 'Search colours…'

  const toggleExpanded = (id: string) => {
    setExpandedId((cur) => (cur === id ? null : id))
  }

  return (
    <div className="fiVarsPanel">
      <div className="fiTabContainer w-full">
        {(
          [
            ['values', 'Values'],
            ['text-styles', 'Text'],
            ['colours', 'Colour'],
          ] as const
        ).map(([id, label]) => (
          <div
            key={id}
            className={selectedTab === id ? 'fiTabItem fiTabItemActive' : 'fiTabItem'}
            onClick={() => {
              setSelectedTab(id)
              setExpandedId(null)
            }}
          >
            {label}
          </div>
        ))}
      </div>

      <div className="fiVarsToolbar">
        <FiInput
          className="fiVarsSearch"
          type="text"
          placeholder={searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <IconButton
          tooltip={
            selectedTab === 'values'
              ? 'Add variable'
              : selectedTab === 'text-styles'
                ? 'Add text style'
                : 'Add colour'
          }
          onClick={
            selectedTab === 'values'
              ? addValue
              : selectedTab === 'text-styles'
                ? addTextStyle
                : addColourSet
          }
        >
          <PlusIcon size={14} />
        </IconButton>
      </div>

      {selectedTab === 'values' && (
        <div className="fiStyleList">
          {valueVars.length === 0 ? (
            <p className="fiModeHint" style={{ padding: '8px 4px' }}>
              {variables.filter((v) => PRIMITIVE_VARIABLE_TYPES.includes(v.type)).length === 0
                ? 'No variables yet. Add one to reuse values across the canvas.'
                : 'No matches.'}
            </p>
          ) : (
            valueVars.map((v) => {
              const open = expandedId === v.id
              return (
                <div key={v.id} className="fiStyleCard">
                  <button
                    type="button"
                    className={open ? 'fiVarsCompactRow fiVarsCompactRowActive' : 'fiVarsCompactRow'}
                    onClick={() => toggleExpanded(v.id)}
                  >
                    <span className="truncate font-medium">{v.name}</span>
                    <span className="fiVarsCompactMeta">
                      {v.type} · {summarizeValue(v)}
                    </span>
                  </button>
                  {open ? (
                    <div className="fiStyleFields">
                      <FiInput
                        className="fiVarName"
                        type="text"
                        value={v.name}
                        title="Name"
                        onChange={(e) =>
                          onChange(updateVariable(variables, v.id, { name: e.target.value }))
                        }
                      />
                      <select
                        className="fiSelect fiVarType"
                        value={v.type}
                        title="Type"
                        onChange={(e) =>
                          onChange(
                            updateVariable(variables, v.id, {
                              type: e.target.value as VariableType,
                            }),
                          )
                        }
                      >
                        {PRIMITIVE_VARIABLE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      {v.type === 'boolean' ? (
                        <label className="fiCheck fiVarValue">
                          <input
                            type="checkbox"
                            checked={Boolean(v.value)}
                            onChange={(e) =>
                              onChange(
                                updateVariable(variables, v.id, { value: e.target.checked }),
                              )
                            }
                          />
                        </label>
                      ) : (
                        <FiInput
                          className="fiVarValue"
                          type={valueInputType(v.type)}
                          value={
                            v.type === 'color'
                              ? String(v.value).startsWith('#')
                                ? String(v.value).slice(0, 7)
                                : '#000000'
                              : String(v.value)
                          }
                          inputMode={v.type === 'number' ? 'decimal' : undefined}
                          onChange={(e) => {
                            const raw = e.target.value
                            if (v.type === 'number') {
                              const n = Number(raw)
                              if (!Number.isFinite(n) && raw.trim() !== '' && raw !== '-') return
                              onChange(
                                updateVariable(variables, v.id, {
                                  value: Number.isFinite(n) ? n : 0,
                                }),
                              )
                              return
                            }
                            onChange(updateVariable(variables, v.id, { value: raw }))
                          }}
                        />
                      )}
                      <div className="fiRow">
                        <IconButton
                          tooltip="Show linked frames and objects"
                          onClick={() => setUsagesFor(v)}
                        >
                          <FrameCornersIcon size={14} />
                        </IconButton>
                        <IconButton
                          tooltip="Delete variable"
                          onClick={() => {
                            onChange(deleteVariable(variables, v.id))
                            setExpandedId(null)
                          }}
                        >
                          <TrashIcon size={14} />
                        </IconButton>
                      </div>
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
      )}

      {selectedTab === 'text-styles' && (
        <div className="fiStyleList">
          {textStyles.length === 0 ? (
            <p className="fiModeHint" style={{ padding: '8px 4px' }}>
              {variables.some((v) => v.type === 'text-style')
                ? 'No matches.'
                : 'No text styles yet. Add one to reuse typography across the canvas.'}
            </p>
          ) : (
            textStyles.map((v) => {
              if (v.type !== 'text-style') return null
              const style = v.value
              const open = expandedId === v.id
              return (
                <div key={v.id} className="fiStyleCard">
                  <button
                    type="button"
                    className={open ? 'fiVarsCompactRow fiVarsCompactRowActive' : 'fiVarsCompactRow'}
                    onClick={() => toggleExpanded(v.id)}
                  >
                    <span
                      className="truncate font-medium"
                      style={{
                        fontFamily: style.fontFamily,
                        fontWeight: style.fontWeight,
                      }}
                    >
                      {v.name}
                    </span>
                    <span className="fiVarsCompactMeta">
                      {style.fontSize}px · {style.fontFamily}
                    </span>
                  </button>
                  {open ? (
                    <div className="fiStyleFields">
                      <div className="fiStyleCardHead">
                        <FiInput
                          className="fiVarName"
                          type="text"
                          value={v.name}
                          title="Name"
                          onChange={(e) =>
                            onChange(updateVariable(variables, v.id, { name: e.target.value }))
                          }
                        />
                        <IconButton tooltip="Show linked objects" onClick={() => setUsagesFor(v)}>
                          <FrameCornersIcon size={14} />
                        </IconButton>
                        <IconButton
                          tooltip="Delete text style"
                          onClick={() => {
                            onChange(deleteVariable(variables, v.id))
                            setExpandedId(null)
                          }}
                        >
                          <TrashIcon size={14} />
                        </IconButton>
                      </div>
                      <select
                        className="fiSelect"
                        value={style.fontFamily}
                        title="Font family"
                        onChange={(e) =>
                          onChange(patchTextStyle(variables, v.id, { fontFamily: e.target.value }))
                        }
                      >
                        {FONT_FAMILIES.map((family) => (
                          <option key={family} value={family}>
                            {family}
                          </option>
                        ))}
                      </select>
                      <div className="fiRow">
                        <select
                          className="fiSelect"
                          value={String(style.fontWeight)}
                          title="Font weight"
                          onChange={(e) =>
                            onChange(
                              patchTextStyle(variables, v.id, {
                                fontWeight: Number(e.target.value),
                              }),
                            )
                          }
                        >
                          <option value="400">Regular</option>
                          <option value="500">Medium</option>
                          <option value="600">Semibold</option>
                          <option value="700">Bold</option>
                        </select>
                        <FiInput
                          fieldLabel="px"
                          title="Font size"
                          inputClassName="fiSelect"
                          inputMode="decimal"
                          value={String(style.fontSize)}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (!Number.isFinite(next) || next <= 0) return
                            onChange(patchTextStyle(variables, v.id, { fontSize: next }))
                          }}
                        />
                      </div>
                      <div className="fiRow">
                        <FiInput
                          fieldLabel="LH"
                          title="Line height"
                          inputClassName="fiSelect"
                          inputMode="decimal"
                          value={String(style.lineHeight)}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (!Number.isFinite(next) || next <= 0) return
                            onChange(patchTextStyle(variables, v.id, { lineHeight: next }))
                          }}
                        />
                        <FiInput
                          fieldLabel="LS"
                          title="Letter spacing"
                          inputClassName="fiSelect"
                          inputMode="decimal"
                          value={String(style.letterSpacing)}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (!Number.isFinite(next)) return
                            onChange(patchTextStyle(variables, v.id, { letterSpacing: next }))
                          }}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
      )}

      {selectedTab === 'colours' && (
        <div className="fiStyleList">
          {colourSets.length === 0 ? (
            <p className="fiModeHint" style={{ padding: '8px 4px' }}>
              {variables.some((v) => v.type === 'colour-set')
                ? 'No matches.'
                : 'No colours yet. Add one to reuse fills across the canvas.'}
            </p>
          ) : (
            colourSets.map((v) => {
              if (v.type !== 'colour-set') return null
              const open = expandedId === v.id
              return (
                <div key={v.id} className="fiStyleCard">
                  <button
                    type="button"
                    className={open ? 'fiVarsCompactRow fiVarsCompactRowActive' : 'fiVarsCompactRow'}
                    onClick={() => toggleExpanded(v.id)}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="fiStyleSwatch"
                        style={{ background: colorFillSwatch(v.value, '#000000') }}
                        aria-hidden
                      />
                      <span className="truncate font-medium">{v.name}</span>
                    </span>
                    <span className="fiVarsCompactMeta">{colorFillLabel(v.value)}</span>
                  </button>
                  {open ? (
                    <div className="fiStyleFields">
                      <div className="fiStyleCardHead">
                        <FiInput
                          className="fiVarName"
                          type="text"
                          value={v.name}
                          title="Name"
                          onChange={(e) =>
                            onChange(updateVariable(variables, v.id, { name: e.target.value }))
                          }
                        />
                        <IconButton tooltip="Show linked objects" onClick={() => setUsagesFor(v)}>
                          <FrameCornersIcon size={14} />
                        </IconButton>
                        <IconButton
                          tooltip="Delete colour"
                          onClick={() => {
                            onChange(deleteVariable(variables, v.id))
                            setExpandedId(null)
                          }}
                        >
                          <TrashIcon size={14} />
                        </IconButton>
                      </div>
                      <ColorFillPicker
                        value={v.value}
                        allowNone
                        allowFillModes
                        onChange={(next: ColorFill) =>
                          onChange(updateVariable(variables, v.id, { value: next }))
                        }
                      />
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
      )}

      {usagesFor && (
        <VariableUsagesModal
          canvas={canvas}
          variable={usagesFor}
          usages={usages}
          onClose={() => setUsagesFor(null)}
        />
      )}
    </div>
  )
}

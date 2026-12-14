'use client'

import React, { useState } from 'react'
import type { Canvas, FabricObject } from 'fabric'
import {
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  DiamondIcon,
  DiamondsFourIcon,
  LinkBreakIcon,
  PlusIcon,
} from '@phosphor-icons/react'
import type { DesignComponent } from '@/components/playground/components/types'
import { COMPONENT_PURPLE } from '@/components/playground/components/types'
import {
  addComponentProperty,
  defaultPropertyValues,
  findComponent,
  replaceComponent,
  variantProperty,
} from '@/components/playground/components/store'
import {
  addVariantFromMain,
  createComponentFromSelection,
  detachInstance,
  getMeta,
  goToMain,
  nodeChoices,
  resetInstance,
  setInstanceProperties,
} from '@/components/playground/components/instance'

type Props = {
  canvas: Canvas
  object: FabricObject | null
  components: DesignComponent[]
  onComponentsChange: (next: DesignComponent[]) => void
  onChanged: () => void
}

export function ComponentMark({
  canvas,
  object,
  components,
  onComponentsChange,
  onChanged,
}: Props) {
  if (!object) return null
  const meta = getMeta(object)
  if (meta?.role === 'main' || meta?.role === 'set') {
    return <DiamondsFourIcon size={16} color={COMPONENT_PURPLE} weight="fill" />
  }
  if (meta?.role === 'instance') {
    return <DiamondIcon size={16} color={COMPONENT_PURPLE} weight="fill" />
  }
  return (
    <button
      type="button"
      className="fiIconBtn"
      title="Create component"
      aria-label="Create component"
      onClick={() => {
        onComponentsChange(createComponentFromSelection(canvas, components))
        onChanged()
      }}
    >
      <DiamondsFourIcon size={16} />
    </button>
  )
}

export default function ComponentSection({
  canvas,
  object,
  components,
  onComponentsChange,
  onChanged,
}: Props) {
  const [adding, setAdding] = useState(false)
  const [draftName, setDraftName] = useState('Property')
  const [draftType, setDraftType] = useState<'boolean' | 'text' | 'instance'>('boolean')
  const [draftTarget, setDraftTarget] = useState('')
  if (!object) return null
  const meta = getMeta(object)
  if (!meta) return null
  const component = findComponent(components, meta.componentId)
  if (!component) return null
  const nodes = nodeChoices(canvas, object)

  const changeProperties = (properties: Record<string, string>) => {
    void setInstanceProperties(canvas, object, components, properties).then(onChanged)
  }

  // if the object is an instance, show the instance properties instead of the component properties
  if (meta.role === 'instance') {
    return (
      <div className="fiSection fiComponentSection">
        <div className="flex flex-row justify-between gap-2">
          <i className="text-xs text-gray-500 dark:text-gray-400">{component.name} instance</i>
          <div className="flex flex-row gap-1">
            <button type="button" className="fiIconBtn" title="Go to main component" onClick={() => { goToMain(canvas, object, components); onChanged() }}>
              <ArrowSquareOutIcon size={14} />
            </button>
            <button type="button" className="fiIconBtn" title="Detach instance" onClick={() => { detachInstance(canvas, object); onChanged() }}>
              <LinkBreakIcon size={14} />
            </button>
            <button type="button" className="fiIconBtn" title="Reset instance" onClick={() => { void resetInstance(canvas, object, components).then(onChanged) }}>
              <ArrowCounterClockwiseIcon size={14} />
            </button>
          </div>
        </div>
        <PropertyControls
          component={component}
          values={meta.properties}
          components={components}
          onChange={changeProperties}
        />
      </div>
    )
  }

  return (
    <div className="fiSection fiComponentSection">
      <div className="flex flex-row justify-between gap-2">
        <span className="text-xs text-gray-500 dark:text-gray-400">Properties</span>
        <div className="flex flex-row gap-1">
          <button
            type="button"
            className="fiIconBtn"
            title="Add variant"
            aria-label="Add variant"
            onClick={() => {
              void addVariantFromMain(canvas, components, object).then((next) => {
                onComponentsChange(next)
                onChanged()
              })
            }}
          >
            <span className="fiDiamondPlus">
              <DiamondIcon size={14} color={COMPONENT_PURPLE} />
              <PlusIcon size={8} />
            </span>
          </button>
          <button type="button" className="fiIconBtn" title="Add property" onClick={() => setAdding((value) => !value)}>
            <PlusIcon size={14} />
          </button>
        </div>
      </div>
      {component.properties.length === 0 && (
        <p className="fiModeHint">Add a variant to create Property 1.</p>
      )}
      {component.properties.map((property) => (
        <div key={property.id} className="fiPropRow">
          <span>{property.name}</span>
          <span className="fiVarUsageProps">
            {property.type === 'variant'
              ? (property.options ?? []).join(', ')
              : property.type}
          </span>
        </div>
      ))}
      {adding && (
        <div className="fiPropDraft">
          <input value={draftName} onChange={(event) => setDraftName(event.target.value)} />
          <select value={draftType} onChange={(event) => setDraftType(event.target.value as typeof draftType)}>
            <option value="boolean">Boolean</option>
            <option value="text">Text</option>
            <option value="instance">Instance</option>
          </select>
          <select value={draftTarget} onChange={(event) => setDraftTarget(event.target.value)}>
            <option value="">Layer</option>
            {nodes
              .filter((node) => {
                if (draftType !== 'text') return true
                const type = String(node.type || '').toLowerCase()
                return type === 'textbox' || type === 'i-text' || type === 'text' || type === 'note'
              })
              .map((node) => (
                <option key={node.id} value={node.id}>{node.name}</option>
              ))}
          </select>
          <button
            type="button"
            className="fiCompAdd"
            onClick={() => {
              onComponentsChange(replaceComponent(components, addComponentProperty(component, draftType, draftName, draftTarget || undefined)))
              setAdding(false)
              onChanged()
            }}
          >
            Add
          </button>
        </div>
      )}
    </div>
  )
}

function PropertyControls({
  component,
  values,
  components,
  onChange,
}: {
  component: DesignComponent
  values: Record<string, string>
  components: DesignComponent[]
  onChange: (next: Record<string, string>) => void
}) {
  if (component.properties.length === 0) return null
  const axis = variantProperty(component)
  return (
    <div className="fiPropList">
      {component.properties.map((property) => {
        const value = values[property.id] ?? (property.type === 'boolean' ? 'true' : '')
        const defaults = defaultPropertyValues(component, component.variants.find((item) => item.name === (values[variantProperty(component)?.id ?? ''] ?? '')) ?? component.variants[0])
        const dirty = property.type !== 'variant' && value !== (defaults[property.id] ?? (property.type === 'boolean' ? 'true' : ''))
        const reset = () => onChange({ ...values, [property.id]: defaults[property.id] ?? (property.type === 'boolean' ? 'true' : '') })
        return (
          <label key={property.id} className="fiPropRow">
            <span>
              {property.name}
              {dirty && (
                <button
                  type="button"
                  className="fiResetDot"
                  title="Reset"
                  aria-label={`Reset ${property.name}`}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    reset()
                  }}
                />
              )}
            </span>
            {property.type === 'variant' && (
              <select
                value={value || axis?.options?.[0] || ''}
                onChange={(event) => onChange({ ...values, [property.id]: event.target.value })}
              >
                {(property.options ?? []).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            )}
            {property.type === 'boolean' && (
              <input
                type="checkbox"
                checked={value !== 'false'}
                onChange={(event) => onChange({ ...values, [property.id]: event.target.checked ? 'true' : 'false' })}
              />
            )}
            {property.type === 'text' && (
              <input
                type="text"
                value={value}
                onChange={(event) => onChange({ ...values, [property.id]: event.target.value })}
              />
            )}
            {property.type === 'instance' && (
              <select
                value={value}
                onChange={(event) => onChange({ ...values, [property.id]: event.target.value })}
              >
                <option value="">Choose</option>
                {components.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            )}
          </label>
        )
      })}
    </div>
  )
}

'use client'

import React, { useEffect, useState } from 'react'
import type { Canvas } from 'fabric'
import {
  isVectorObject,
  type VectorObject,
} from '@/components/fabric-helper/vector/vector-network'
import { applyNetworkToPath } from '@/components/fabric-helper/vector/vector-network'
import BoundValueField from '@/components/playground/variables/BoundValueField'
import {
  getBoundVariableId,
  setPropertyBinding,
} from '@/components/playground/variables/bindings'
import type { DesignVariable } from '@/components/playground/variables/types'
import ComponentSection, { ComponentMark } from './ComponentSection'
import type { DesignComponent } from '@/components/playground/components/types'
import { ColorSwatch } from '@/components/colorPicker'
import { FiField } from '@/components/ui/fi-field'

type Props = {
  canvas: Canvas
  vector: VectorObject
  refreshKey: number
  onChanged: () => void
  variables: DesignVariable[]
  components: DesignComponent[]
  onComponentsChange: (next: DesignComponent[]) => void
}

export default function VectorInspector({
  canvas,
  vector,
  refreshKey,
  onChanged,
  variables,
  components,
  onComponentsChange,
}: Props) {
  const [name, setName] = useState(vector.name ?? 'Vector')
  const [stroke, setStroke] = useState(
    typeof vector.stroke === 'string' ? vector.stroke : '#171717'
  )
  const [fill, setFill] = useState(typeof vector.fill === 'string' ? vector.fill : '')
  const [useFill, setUseFill] = useState(Boolean(vector.fill && vector.fill !== ''))
  const [strokeWidth, setStrokeWidth] = useState(vector.strokeWidth ?? 2)
  const [closed, setClosed] = useState(Boolean(vector.vectorNetwork?.closed))
  const [nodeCount, setNodeCount] = useState(vector.vectorNetwork?.nodes.length ?? 0)
  const [bindTick, setBindTick] = useState(0)

  const sync = () => {
    setName(vector.name ?? 'Vector')
    setStroke(typeof vector.stroke === 'string' ? vector.stroke : '#171717')
    setFill(typeof vector.fill === 'string' && vector.fill ? vector.fill : '#d0d7de')
    setUseFill(Boolean(vector.fill && vector.fill !== '' && vector.fill !== 'transparent'))
    setStrokeWidth(vector.strokeWidth ?? 2)
    setClosed(Boolean(vector.vectorNetwork?.closed))
    setNodeCount(vector.vectorNetwork?.nodes.length ?? 0)
  }

  useEffect(() => {
    sync()
    const onMod = (e: { target?: unknown }) => {
      if (e.target === vector) sync()
    }
    canvas.on('object:modified', onMod)
    return () => {
      canvas.off('object:modified', onMod)
    }
  }, [canvas, vector, refreshKey])

  const apply = (patch: Record<string, unknown>) => {
    vector.set(patch)
    vector.setCoords()
    canvas.requestRenderAll()
    onChanged()
  }

  const bind = (propKey: string, variableId: string | null) => {
    setPropertyBinding(vector, propKey, variableId)
    setBindTick((n) => n + 1)
  }

  const boundId = (propKey: string) => {
    void bindTick
    return getBoundVariableId(vector, propKey)
  }

  const toggleClosed = (next: boolean) => {
    if (!vector.vectorNetwork) return
    const net = structuredClone(vector.vectorNetwork)
    net.closed = next
    applyNetworkToPath(vector, net)
    if (next && (!vector.fill || vector.fill === '')) {
      vector.set({ fill: fill || '#d0d7de' })
      setUseFill(true)
    }
    setClosed(next)
    canvas.requestRenderAll()
    onChanged()
  }

  return (
    <div className="fiRoot">
      <div className="fiHeader">
        <input
          className="fiTitle"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            vector.name = e.target.value
            onChanged()
          }}
        />
        <ComponentMark
          canvas={canvas}
          object={vector}
          components={components}
          onComponentsChange={onComponentsChange}
          onChanged={onChanged}
        />
      </div>
      <ComponentSection
        canvas={canvas}
        object={vector}
        components={components}
        onComponentsChange={onComponentsChange}
        onChanged={onChanged}
      />

      <div className="fiSection">
        <p className="fiLabel">Vector</p>
        <p className="fiModeHint">
          {nodeCount} anchors · {closed ? 'closed' : 'open'} path
        </p>
        <label className="fiCheck">
          <input
            type="checkbox"
            checked={closed}
            onChange={(e) => toggleClosed(e.target.checked)}
          />
          Closed path
        </label>
      </div>

      <div className="fiSection">
        <p className="fiLabel">Appearance</p>
        <div className="fiRow">
          <span className="fiLabel">Stroke</span>
          <ColorSwatch
            value={stroke}
            onChange={(paint) => {
              setStroke(paint)
              apply({ stroke: paint })
            }}
          />
        </div>
        <FiField fieldLabel="W">
          <BoundValueField
            value={strokeWidth}
            min={0}
            variables={variables}
            boundVariableId={boundId('strokeWidth')}
            onBind={(id) => bind('strokeWidth', id)}
            onApply={(v) => {
              setStrokeWidth(v)
              apply({ strokeWidth: v })
            }}
          />
        </FiField>
        <label className="fiCheck">
          <input
            type="checkbox"
            checked={useFill}
            onChange={(e) => {
              const on = e.target.checked
              setUseFill(on)
              apply({ fill: on ? fill || '#d0d7de' : '' })
            }}
          />
          Fill
        </label>
        {useFill && (
          <div className="fiRow">
            <ColorSwatch
              value={fill}
              onChange={(paint) => {
                setFill(paint)
                apply({ fill: paint })
              }}
            />
          </div>
        )}
      </div>

      <div className="fiSection">
        <p className="fiLabel">Edit</p>
        <p className="fiModeHint">
          Double-click the vector or use Bend / Cut / Paint in the vector toolbar.
        </p>
      </div>
    </div>
  )
}

export function useSelectedVector(canvas: Canvas, refreshKey: number): VectorObject | null {
  const [vec, setVec] = useState<VectorObject | null>(null)
  useEffect(() => {
    const sync = () => {
      const active = canvas.getActiveObject()
      setVec(isVectorObject(active) ? active : null)
    }
    canvas.on('selection:created', sync)
    canvas.on('selection:updated', sync)
    canvas.on('selection:cleared', sync)
    sync()
    return () => {
      canvas.off('selection:created', sync)
      canvas.off('selection:updated', sync)
      canvas.off('selection:cleared', sync)
    }
  }, [canvas, refreshKey])
  return vec
}

'use client'

import React, { useMemo, useState } from 'react'
import type { Canvas } from 'fabric'
import { DiamondIcon } from '@phosphor-icons/react'
import type { DesignComponent } from '@/components/playground/components/types'
import { COMPONENT_DRAG_TYPE, COMPONENT_PURPLE } from '@/components/playground/components/types'
import { filterComponents } from '@/components/playground/components/store'
import { placeInstance, viewportCenter } from '@/components/playground/components/instance'
import { FiInput } from '@/components/ui/fi-field'

type Props = {
  canvas: Canvas
  components: DesignComponent[]
  onPlaced: () => void
}

export default function AssetsPanel({ canvas, components, onPlaced }: Props) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => filterComponents(components, query), [components, query])

  const place = (component: DesignComponent) => {
    const center = viewportCenter(canvas)
    void placeInstance(canvas, component, { x: center.x, y: center.y }).then(onPlaced)
  }

  return (
    <div className="fiVarsPanel">
      <div className="fiVarsToolbar">
        <FiInput
          className="fiVarsSearch"
          type="text"
          placeholder="Search components…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="fiVarsList">
        {filtered.length === 0 ? (
          <p className="fiModeHint" style={{ padding: '8px 4px' }}>
            {components.length === 0
              ? 'Create a component from the selection in the right sidebar.'
              : 'No matches.'}
          </p>
        ) : (
          filtered.map((component) => (
            <button
              key={component.id}
              type="button"
              className="fiAssetRow"
              draggable
              title={`Place ${component.name}`}
              onDragStart={(event) => {
                event.dataTransfer.setData(COMPONENT_DRAG_TYPE, component.id)
                event.dataTransfer.effectAllowed = 'copy'
              }}
              onClick={() => place(component)}
            >
              {component.thumbnail ? (
                <img className="fiAssetThumb" src={component.thumbnail} alt="" />
              ) : (
                <span className="fiAssetThumb fiAssetThumbEmpty">
                  <DiamondIcon size={14} color={COMPONENT_PURPLE} />
                </span>
              )}
              <span className="fiAssetName">{component.name}</span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}

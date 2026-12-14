'use client'

import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { XIcon } from '@phosphor-icons/react'
import type { Canvas, FabricObject } from 'fabric'
import type { DesignVariable } from './types'
import { listVariableUsages, propLabel, type VariableUsage } from './bindings'

type Props = {
  canvas: Canvas
  variable: DesignVariable
  usages: VariableUsage[]
  onClose: () => void
}

export default function VariableUsagesModal({
  canvas,
  variable,
  usages,
  onClose,
}: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const selectUsage = (object: FabricObject) => {
    canvas.setActiveObject(object)
    object.setCoords()
    canvas.requestRenderAll()
    onClose()
  }

  return createPortal(
    <div className="fiVarModalRoot" role="presentation" onMouseDown={onClose}>
      <div
        className="fiGlass fiVarModal"
        role="dialog"
        aria-modal="true"
        aria-label={`Objects linked to ${variable.name}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="fiVarModalHeader">
          <p className="fiVarUsagesTitle">{variable.name}</p>
          <button
            type="button"
            className="fiIconBtn"
            title="Close"
            aria-label="Close"
            onClick={onClose}
          >
            <XIcon size={14} />
          </button>
        </div>
        <p className="fiModeHint">
          {usages.length === 0
            ? 'Nothing is linked to this variable yet.'
            : `${usages.length} linked ${usages.length === 1 ? 'object' : 'objects'}`}
        </p>
        {usages.length > 0 && (
          <ul className="fiVarUsagesList">
            {usages.map((usage, index) => (
              <li key={(usage.object as { id?: string }).id ?? `${usage.label}-${index}`}>
                <button
                  type="button"
                  className="fiVarUsageItem"
                  onClick={() => selectUsage(usage.object)}
                >
                  <span>{usage.label}</span>
                  <span className="fiVarUsageProps">
                    {usage.props.map(propLabel).join(', ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body
  )
}

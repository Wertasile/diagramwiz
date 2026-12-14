'use client'

import React from 'react'
import FabricPreviewIcon from '@/components/fabric/FabricPreviewIcon'
import ConnectorPreview from './ConnectorPreview'

export type DiagramToolPopupItem = {
  id: string
  label: string
  glyph?: string
}

type Props = {
  label: string
  items: DiagramToolPopupItem[]
  activeId: string
  onPick: (id: string) => void
  /** Render FabricPreviewIcon for each item (ignored when kind is connector). */
  useIcon?: boolean
  /** Render edge-style SVG previews instead of glyphs/icons. */
  kind?: 'shape' | 'connector'
  className?: string
  /** Align popup to the right edge of the trigger (avoids clipping on last strip button). */
  align?: 'start' | 'end'
}

/** Dropdown list of shapes / containers / arrows under the palette strip. */
export default function DiagramToolPopup({
  label,
  items,
  activeId,
  onPick,
  useIcon = true,
  kind = 'shape',
  className,
  align = 'start',
}: Props) {
  return (
    <div
      className={[
        'fiGlass fiDiagramToolPopup',
        align === 'end' ? 'isAlignEnd' : '',
        kind === 'connector' ? 'isConnector' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="listbox"
      aria-label={label}
    >
      <p className="fiDiagramToolPopupTitle">{label}</p>
      <div className="fiDiagramToolPopupList">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="option"
            className={
              item.id === activeId
                ? 'fiDiagramToolPopupItem fiDiagramToolPopupItemActive'
                : 'fiDiagramToolPopupItem'
            }
            title={item.label}
            aria-label={item.label}
            aria-selected={item.id === activeId}
            onClick={() => onPick(item.id)}
          >
            <span
              className={
                kind === 'connector'
                  ? 'fiDiagramToolPopupGlyph fiDiagramToolPopupGlyphWide'
                  : 'fiDiagramToolPopupGlyph'
              }
              aria-hidden
            >
              {kind === 'connector' ? (
                <ConnectorPreview id={item.id} />
              ) : useIcon && !item.glyph ? (
                <FabricPreviewIcon id={item.id} size={28} />
              ) : (
                <span>{item.glyph ?? '→'}</span>
              )}
            </span>
            <span className="fiDiagramToolPopupLabel">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

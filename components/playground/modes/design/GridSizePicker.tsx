'use client'

import React, { useEffect, useState } from 'react'
import { Columns2, Rows2 } from 'lucide-react'
import type { GridTrack } from './design-layout'
import { ensureTracks } from './design-layout'
import { FiInput } from '@/components/ui/fi-field'

const MAX = 8

type Props = {
  columns: number
  rows: number
  columnTracks: GridTrack[]
  rowTracks: GridTrack[]
  onApply: (next: {
    columns: number
    rows: number
    columnTracks: GridTrack[]
    rowTracks: GridTrack[]
  }) => void
  onClose: () => void
}

export default function GridSizePicker({
  columns,
  rows,
  columnTracks,
  rowTracks,
  onApply,
  onClose,
}: Props) {
  const [hoverCols, setHoverCols] = useState(columns)
  const [hoverRows, setHoverRows] = useState(rows)
  const [draftCols, setDraftCols] = useState(columns)
  const [draftRows, setDraftRows] = useState(rows)

  useEffect(() => {
    setHoverCols(columns)
    setHoverRows(rows)
    setDraftCols(columns)
    setDraftRows(rows)
  }, [columns, rows])

  const commit = (c: number, r: number) => {
    const nextC = Math.max(1, Math.min(MAX, Math.round(c) || 1))
    const nextR = Math.max(1, Math.min(MAX, Math.round(r) || 1))
    onApply({
      columns: nextC,
      rows: nextR,
      columnTracks: ensureTracks(nextC, columnTracks),
      rowTracks: ensureTracks(nextR, rowTracks),
    })
    onClose()
  }

  return (
    <div className="fiGridPicker" role="dialog" aria-label="Grid size">
      <div className="fiRow" style={{ gap: 6 }}>
        <FiInput
          fieldLabel={<Columns2 size={12} />}
          title="Columns"
          type="number"
          min={1}
          max={MAX}
          value={draftCols}
          onChange={(e) => setDraftCols(Number(e.target.value))}
          onBlur={() => commit(draftCols, draftRows)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(draftCols, draftRows)
          }}
        />
        <span className="text-xs text-muted-foreground">×</span>
        <FiInput
          fieldLabel={<Rows2 size={12} />}
          title="Rows"
          type="number"
          min={1}
          max={MAX}
          value={draftRows}
          onChange={(e) => setDraftRows(Number(e.target.value))}
          onBlur={() => commit(draftCols, draftRows)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(draftCols, draftRows)
          }}
        />
      </div>

      <div
        className="fiGridPickerBoard"
        onMouseLeave={() => {
          setHoverCols(draftCols)
          setHoverRows(draftRows)
        }}
      >
        {Array.from({ length: MAX * MAX }, (_, index) => {
          const col = (index % MAX) + 1
          const row = Math.floor(index / MAX) + 1
          const active = col <= hoverCols && row <= hoverRows
          return (
            <button
              key={index}
              type="button"
              className={active ? 'fiGridPickerCell fiGridPickerCellActive' : 'fiGridPickerCell'}
              onMouseEnter={() => {
                setHoverCols(col)
                setHoverRows(row)
                setDraftCols(col)
                setDraftRows(row)
              }}
              onClick={() => commit(col, row)}
              aria-label={`${col} by ${row}`}
            />
          )
        })}
      </div>
      <p className="fiModeHint" style={{ textAlign: 'center', margin: 0 }}>
        {hoverCols} × {hoverRows}
      </p>
    </div>
  )
}

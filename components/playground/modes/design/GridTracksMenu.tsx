'use client'

import React, { useEffect, useRef } from 'react'
import type { GridTrack, TrackSizing } from './design-layout'
import { FiInput } from '@/components/ui/fi-field'

type Props = {
  columnTracks: GridTrack[]
  rowTracks: GridTrack[]
  onTrackChange: (
    kind: 'columnTracks' | 'rowTracks',
    index: number,
    next: Partial<GridTrack>,
  ) => void
  onClose: () => void
}

function TrackRow({
  label,
  track,
  onChange,
}: {
  label: string
  track: GridTrack
  onChange: (next: Partial<GridTrack>) => void
}) {
  return (
    <div className="fiRow">
      <span className="fiModeHint" style={{ width: 28 }}>
        {label}
      </span>
      <select
        className="fiSelect"
        value={track.sizing}
        onChange={(e) => onChange({ sizing: e.target.value as TrackSizing })}
      >
        <option value="fr">Fr</option>
        <option value="percent">%</option>
        <option value="fixed">Fixed</option>
        <option value="hug">Hug</option>
      </select>
      {track.sizing !== 'hug' && (
        <FiInput
          fieldLabel={
            track.sizing === 'fr' ? 'fr' : track.sizing === 'percent' ? '%' : 'px'
          }
          type="number"
          min={track.sizing === 'fr' ? 0.1 : 0}
          step={track.sizing === 'fr' ? 0.1 : 1}
          value={track.value}
          onChange={(e) => onChange({ value: Number(e.target.value) || 0 })}
        />
      )}
    </div>
  )
}

export default function GridTracksMenu({
  columnTracks,
  rowTracks,
  onTrackChange,
  onClose,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div ref={rootRef} className="fiGridTracksMenu" role="dialog" aria-label="Grid tracks">
      <p className="fiModeHint" style={{ margin: 0 }}>
        Columns
      </p>
      {columnTracks.map((track, index) => (
        <TrackRow
          key={`col-${index}`}
          label={`C${index + 1}`}
          track={track}
          onChange={(next) => onTrackChange('columnTracks', index, next)}
        />
      ))}
      <p className="fiModeHint" style={{ margin: '6px 0 0' }}>
        Rows
      </p>
      {rowTracks.map((track, index) => (
        <TrackRow
          key={`row-${index}`}
          label={`R${index + 1}`}
          track={track}
          onChange={(next) => onTrackChange('rowTracks', index, next)}
        />
      ))}
    </div>
  )
}

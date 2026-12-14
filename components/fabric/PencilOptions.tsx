'use client'

import { Label } from '@/components/ui/label'
import { ColorSwatch } from '@/components/colorPicker'

type PencilOptionsProps = {
  width: number
  onWidthChange: (value: number) => void
  color: string
  onColorChange: (value: string) => void
}

/** Floating options bar shown while the pencil (free-draw) tool is active. */
export default function PencilOptions({
  width,
  onWidthChange,
  color,
  onColorChange,
}: PencilOptionsProps) {
  return (
    <div
      role="group"
      aria-label="Pencil options"
      className="fiGlass fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 px-3 py-2 text-sm"
      style={{ bottom: 'var(--fi-secondary-toolbar-offset)' }}
    >
      <div className="flex items-center gap-2">
        <Label htmlFor="pencil-size">Size</Label>
        <input
          id="pencil-size"
          type="range"
          min={1}
          max={48}
          value={width}
          onChange={(e) => onWidthChange(Number(e.target.value))}
          className="w-28 accent-primary"
        />
        <span className="w-6 text-muted-foreground tabular-nums">{width}</span>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor="pencil-color">Color</Label>
        <ColorSwatch value={color} onChange={onColorChange} />
      </div>
    </div>
  )
}

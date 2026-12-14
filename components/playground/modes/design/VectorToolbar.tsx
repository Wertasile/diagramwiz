'use client'

import React from 'react'
import {
  MousePointer2,
  Lasso,
  PaintBucket,
  Spline,
  Scissors,
  Eraser,
  X,
  MoreHorizontal,
} from 'lucide-react'
import type { VectorTool } from '@/components/fabric-helper/vector/vector-edit-session'
import { AppTooltip, IconButton } from '@/components/ui/app-tooltip'

type Props = {
  tool: VectorTool
  onToolChange: (tool: VectorTool) => void
  onClose: () => void
  visible: boolean
}

const TOOLS: { id: VectorTool; label: string; Icon: typeof MousePointer2 }[] = [
  { id: 'move', label: 'Move (V) — drag points; drag a segment to bend', Icon: MousePointer2 },
  { id: 'lasso', label: 'Lasso', Icon: Lasso },
  { id: 'paint', label: 'Paint bucket (B)', Icon: PaintBucket },
  { id: 'bend', label: 'Bend (⌘/Ctrl) — drag a segment or point', Icon: Spline },
  { id: 'cut', label: 'Cut', Icon: Scissors },
  { id: 'erase', label: 'Erase points', Icon: Eraser },
]

/** Figma-like floating vector edit toolbar (above main toolbar). */
export default function VectorToolbar({ tool, onToolChange, onClose, visible }: Props) {
  if (!visible) return null

  return (
    <div
      className="fiGlass fiMenuInline"
      role="toolbar"
      aria-label="Vector tools"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 'var(--fi-secondary-toolbar-offset)',
        transform: 'translateX(-50%)',
        zIndex: 1100,
        padding: 4,
        gap: 2,
      }}
    >
      {TOOLS.map(({ id, label, Icon }) => (
        <IconButton
          key={id}
          tooltip={label}
          active={tool === id}
          aria-pressed={tool === id}
          onClick={() => onToolChange(id)}
        >
          <Icon size={16} />
        </IconButton>
      ))}
      <div className="fiMenuDivider" />
      <IconButton tooltip="More" disabled>
        <MoreHorizontal size={16} />
      </IconButton>
      <IconButton tooltip="Done (Esc / Enter)" onClick={onClose}>
        <X size={16} />
      </IconButton>
    </div>
  )
}

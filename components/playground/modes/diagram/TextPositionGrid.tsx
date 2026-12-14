'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import {
  LABEL_ANCHORS,
  type LabelAnchor,
} from '@/components/fabric-helper/diagramwiz/families/containers/container-nodes'

type Props = {
  /** Null leaves every dot inactive (line is still in the stack). */
  value: LabelAnchor | null
  onChange: (next: LabelAnchor) => void
  disabled?: boolean
  /** Accessible name for the control group. */
  label?: string
}

const TITLES: Record<LabelAnchor, string> = {
  'top-left': 'Top left',
  'top-middle': 'Top middle',
  'top-right': 'Top right',
  'middle-left': 'Middle left',
  center: 'Center',
  'middle-right': 'Middle right',
  'bottom-left': 'Bottom left',
  'bottom-middle': 'Bottom middle',
  'bottom-right': 'Bottom right',
}

/** 3×3 circle grid for text/label position (same chrome as design FlexAlignGrid). */
export default function TextPositionGrid({
  value,
  onChange,
  disabled,
  label = 'Text position',
}: Props) {
  return (
    <div className="fiAlignGrid" role="group" aria-label={label}>
      {LABEL_ANCHORS.map((pos) => {
        const active = value === pos
        return (
          <button
            key={pos}
            type="button"
            disabled={disabled}
            className={cn('fiAlignDot', active && 'fiAlignDotActive')}
            title={TITLES[pos]}
            aria-label={TITLES[pos]}
            aria-pressed={active}
            onClick={() => onChange(pos)}
          />
        )
      })}
    </div>
  )
}

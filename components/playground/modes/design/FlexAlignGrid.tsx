'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import type { FrameLayout } from './design-layout'

type Axis = 'start' | 'center' | 'end'

type Props = {
  mode: 'column' | 'row'
  align: FrameLayout['align']
  justify: FrameLayout['justify']
  onChange: (next: { align: Axis; justify: Axis }) => void
}

const AXES: Axis[] = ['start', 'center', 'end']

function asAxis(value: string): Axis {
  if (value === 'center' || value === 'end') return value
  return 'start'
}

/**
 * 3×3 alignment control.
 * Row: justify = horizontal, align = vertical.
 * Column: justify = vertical, align = horizontal.
 */
export default function FlexAlignGrid({ mode, align, justify, onChange }: Props) {
  const horizontal = mode === 'row' ? asAxis(justify) : asAxis(align)
  const vertical = mode === 'row' ? asAxis(align) : asAxis(justify)

  const pick = (h: Axis, v: Axis) => {
    if (mode === 'row') onChange({ justify: h, align: v })
    else onChange({ justify: v, align: h })
  }

  return (
    <div className="fiAlignGrid" role="group" aria-label="Content alignment">
      {AXES.map((v) =>
        AXES.map((h) => {
          const active = horizontal === h && vertical === v
          return (
            <button
              key={`${h}-${v}`}
              type="button"
              className={cn('fiAlignDot', active && 'fiAlignDotActive')}
              title={`${v} / ${h}`}
              aria-pressed={active}
              onClick={() => pick(h, v)}
            />
          )
        })
      )}
    </div>
  )
}

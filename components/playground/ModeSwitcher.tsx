'use client'

import React from 'react'
import { FrameCornersIcon, GraphIcon, PencilSimpleIcon } from '@phosphor-icons/react'
import { AppTooltip } from '@/components/ui/app-tooltip'
import { MODE_LABELS, type PlaygroundMode } from './shared/types'

type Props = {
  mode: PlaygroundMode
  onChange: (mode: PlaygroundMode) => void
  /** embedded = fits sidebar/float dock; floating = legacy standalone (unused). */
  variant?: 'floating' | 'embedded'
}

const MODES: PlaygroundMode[] = ['design', 'draw', 'diagram']

const MODE_ICONS: Record<PlaygroundMode, typeof FrameCornersIcon> = {
  design: FrameCornersIcon,
  draw: PencilSimpleIcon,
  diagram: GraphIcon,
}

export default function ModeSwitcher({ mode, onChange }: Props) {
  return (
    <div className="fiTabContainer" role="group" aria-label="Workspace mode">
      {MODES.map((m) => {
        const Icon = MODE_ICONS[m]
        const active = mode === m
        const label = MODE_LABELS[m]
        return (
          <AppTooltip key={m} content={label}>
            <div
              className={active ? 'fiTabItem fiModeTab fiTabItemActive' : 'fiTabItem fiModeTab'}
              aria-pressed={active}
              aria-label={label}
              role="button"
              tabIndex={0}
              onClick={() => onChange(m)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onChange(m)
                }
              }}
            >
              <Icon size={14} />
            </div>
          </AppTooltip>
        )
      })}
    </div>
  )
}

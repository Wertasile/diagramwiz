'use client'

import React from 'react'
import { AppTooltip } from '@/components/ui/app-tooltip'
import { cn } from '@/lib/utils'

type Props = {
  active?: boolean
  title: string
  shortcut?: string
  onClick: () => void
  children: React.ReactNode
  className?: string
}

/** Bottom dock tool control with a visible keyboard hint under the icon. */
export function ToolDockButton({
  active,
  title,
  shortcut,
  onClick,
  children,
  className,
}: Props) {
  return (
    <AppTooltip content={title} shortcut={shortcut}>
      <button
        type="button"
        className={cn('fiToolBtn', active && 'isActive', className)}
        aria-label={shortcut ? `${title} (${shortcut})` : title}
        aria-pressed={active}
        onClick={onClick}
      >
        <span className="fiToolBtnIcon">{children}</span>
        <span className="fiToolBtnKey" aria-hidden>
          {shortcut || '\u00a0'}
        </span>
      </button>
    </AppTooltip>
  )
}

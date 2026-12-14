'use client'

import * as React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export type AppTooltipProps = {
  content?: React.ReactNode
  /** Optional keyboard shortcut hint shown beside the label. */
  shortcut?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  delayDuration?: number
  disabled?: boolean
  className?: string
  contentClassName?: string
  children: React.ReactElement
}

/**
 * Configurable tooltip wrapper for icon buttons and other compact controls.
 * Pass `disabled` or omit `content` to render children unchanged.
 */
export function AppTooltip({
  content,
  shortcut,
  side = 'top',
  align = 'center',
  delayDuration,
  disabled,
  className,
  contentClassName,
  children,
}: AppTooltipProps) {
  if (disabled || content == null || content === '') {
    return children
  }

  return (
    <Tooltip delayDuration={delayDuration}>
      <TooltipTrigger asChild className={className}>
        {children}
      </TooltipTrigger>
      <TooltipContent side={side} align={align} className={contentClassName}>
        <span className="inline-flex items-center gap-1.5">
          <span>{content}</span>
          {shortcut ? (
            <kbd className="fiTooltipShortcut rounded border border-background/30 bg-background/15 px-1 py-px font-mono text-[10px] leading-none opacity-90">
              {shortcut}
            </kbd>
          ) : null}
        </span>
      </TooltipContent>
    </Tooltip>
  )
}

export type { IconButtonProps } from '@/components/ui/icon-button'
/** @deprecated Prefer `@/components/ui/icon-button` — re-exported for existing imports. */
export { IconButton } from '@/components/ui/icon-button'

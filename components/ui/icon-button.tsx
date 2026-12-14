'use client'

import * as React from 'react'
import { AppTooltip, type AppTooltipProps } from '@/components/ui/app-tooltip'
import { cn } from '@/lib/utils'

export type IconButtonLayout = 'icon' | 'stack'

export type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Required for layout="icon"; optional for stack (uses label as fallback). */
  tooltip?: string
  shortcut?: string
  side?: AppTooltipProps['side']
  delayDuration?: number
  active?: boolean
  /** icon = square control; stack = icon above label (flex-col). */
  layout?: IconButtonLayout
  /** Visible label when layout="stack". */
  label?: string
  /** Leading icon / glyph. */
  icon?: React.ReactNode
}

/**
 * Theme-aware playground control: icon-only or icon+text stack.
 * Colors use CSS variables so light/dark stay correct.
 */
export function IconButton({
  tooltip,
  shortcut,
  side = 'top',
  delayDuration,
  active,
  layout = 'icon',
  label,
  icon,
  className,
  children,
  type = 'button',
  ...props
}: IconButtonProps) {
  const tip = tooltip ?? (layout === 'stack' ? label : undefined)
  const content = (
    <button
      type={type}
      className={cn(
        layout === 'stack' ? 'fiStackBtn' : 'fiIconBtn',
        active && (layout === 'stack' ? 'fiStackBtnActive' : 'fiIconBtnActive'),
        className,
      )}
      aria-label={tip || label}
      aria-pressed={active || undefined}
      {...props}
    >
      {layout === 'stack' ? (
        <>
          <span className="fiStackBtnIcon">{icon ?? children}</span>
          {label ? <span className="fiStackBtnLabel">{label}</span> : null}
        </>
      ) : (
        (icon ?? children)
      )}
    </button>
  )

  if (!tip) return content

  return (
    <AppTooltip content={tip} shortcut={shortcut} side={side} delayDuration={delayDuration}>
      {content}
    </AppTooltip>
  )
}

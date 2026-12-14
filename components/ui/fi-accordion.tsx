'use client'

import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type FiAccordionProps = {
  title: React.ReactNode
  /** Extra controls on the right of the header (not toggling). */
  end?: React.ReactNode
  /** When false, body stays open and the chevron is hidden. Default true. */
  collapsible?: boolean
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
  bodyClassName?: string
  children?: React.ReactNode
}

/**
 * Soft inspector accordion. Uses fiCollapse / fiCollapseBody tokens.
 */
export function FiAccordion({
  title,
  end,
  collapsible = true,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  className,
  bodyClassName,
  children,
}: FiAccordionProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen)
  const open = collapsible ? (openProp ?? uncontrolled) : true

  const setOpen = (next: boolean) => {
    if (!collapsible) return
    if (openProp === undefined) setUncontrolled(next)
    onOpenChange?.(next)
  }

  const endSlot = end ? (
    <span
      className="fiAccordionEndActions"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {end}
    </span>
  ) : null

  return (
    <div className={cn('fiAccordion', !collapsible && 'fiAccordionStatic', className)}>
      {collapsible ? (
        <button
          type="button"
          className="fiCollapse"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="fiAccordionTitle">{title}</span>
          <span className="fiAccordionEnd">
            {endSlot}
            <ChevronDown
              size={14}
              className={cn('fiAccordionChevron', open && 'fiAccordionChevronOpen')}
              aria-hidden
            />
          </span>
        </button>
      ) : (
        <div className="fiCollapse fiCollapseStatic">
          <span className="fiAccordionTitle">{title}</span>
          <span className="fiAccordionEnd">{endSlot}</span>
        </div>
      )}
      {open && children != null && children !== false ? (
        <div className={cn('fiCollapseBody', bodyClassName)}>{children}</div>
      ) : null}
    </div>
  )
}

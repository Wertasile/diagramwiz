'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type SecondaryButtonProps = React.ComponentProps<typeof Button>

/** Outline / muted CTA using theme secondary tokens. */
export function SecondaryButton({
  className,
  variant = 'secondary',
  ...props
}: SecondaryButtonProps) {
  return (
    <Button
      variant={variant}
      className={cn('fiSecondaryBtn', className)}
      {...props}
    />
  )
}

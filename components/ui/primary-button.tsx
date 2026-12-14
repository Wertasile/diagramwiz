'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type PrimaryButtonProps = React.ComponentProps<typeof Button>

/** Filled CTA using theme primary tokens. */
export function PrimaryButton({ className, variant = 'default', ...props }: PrimaryButtonProps) {
  return (
    <Button
      variant={variant}
      className={cn('fiPrimaryBtn', className)}
      {...props}
    />
  )
}

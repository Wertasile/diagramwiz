'use client'

import React, { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PrimaryButton } from '@/components/ui/primary-button'
import { SecondaryButton } from '@/components/ui/secondary-button'
import type { FamilyId } from '@/components/fabric-helper/diagramwiz/registry'
import {
  DIAGRAM_LIBRARY_CATALOG,
  writeEnabledLibraries,
} from './diagram-chrome-model'
import { cn } from '@/lib/utils'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  enabled: FamilyId[]
  onApply: (next: FamilyId[]) => void
}

export default function DiagramLibraryDialog({
  open,
  onOpenChange,
  enabled,
  onApply,
}: Props) {
  const [draft, setDraft] = useState<Set<FamilyId>>(() => new Set(enabled))

  useEffect(() => {
    if (open) setDraft(new Set(enabled))
  }, [open, enabled])

  const toggle = (id: FamilyId) => {
    setDraft((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        if (next.size <= 1) return prev
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const apply = () => {
    const next = DIAGRAM_LIBRARY_CATALOG.map((c) => c.id).filter((id) => draft.has(id))
    if (next.length === 0) return
    writeEnabledLibraries(next)
    onApply(next)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md" showCloseButton>
        <DialogHeader className="border-b border-border p-4 pb-3">
          <DialogTitle>More shapes</DialogTitle>
          <DialogDescription>
            Choose which diagram libraries appear in the sidebar. At least one must stay enabled.
          </DialogDescription>
        </DialogHeader>

        <div className="fiDiagramLibraryList max-h-[50vh] overflow-y-auto p-3">
          {DIAGRAM_LIBRARY_CATALOG.map((cat) => {
            const checked = draft.has(cat.id)
            const onlyOne = checked && draft.size === 1
            return (
              <label
                key={cat.id}
                className={cn(
                  'fiDiagramLibraryRow',
                  checked && 'fiDiagramLibraryRowActive',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={onlyOne}
                  onChange={() => toggle(cat.id)}
                />
                <span>{cat.label}</span>
              </label>
            )
          })}
        </div>

        <div className="flex justify-end gap-2 border-t border-border p-3">
          <SecondaryButton type="button" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="button" size="sm" onClick={apply}>
            Apply
          </PrimaryButton>
        </div>
      </DialogContent>
    </Dialog>
  )
}

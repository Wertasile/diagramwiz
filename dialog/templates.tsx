'use client'

import React, { useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FAMILY_LABELS,
  FAMILY_ORDER_ACTIVE,
  listActiveSamples,
  SAMPLE_FAMILY_TO_ID,
  type FamilyId,
} from '@/components/fabric-helper/diagramwiz'
import { cn } from '@/lib/utils'

export type TemplatesSectionId = 'all' | FamilyId

export const TEMPLATES_SECTIONS: { id: TemplatesSectionId; label: string; description: string }[] = [
  { id: 'all', label: 'All', description: 'Every active family' },
  ...FAMILY_ORDER_ACTIVE.map((id) => ({
    id,
    label: FAMILY_LABELS[id],
    description: `${FAMILY_LABELS[id]} samples`,
  })),
]

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (sampleId: string) => void
}

export function TemplatesDialog({ open, onOpenChange, onPick }: Props) {
  const [section, setSection] = useState<TemplatesSectionId>('all')
  const samples = useMemo(() => listActiveSamples(), [])

  const visible = useMemo(() => {
    if (section === 'all') return samples
    return samples.filter((s) => SAMPLE_FAMILY_TO_ID[s.family] === section)
  }, [samples, section])

  const grouped = useMemo(() => {
    if (section !== 'all') {
      return [[FAMILY_LABELS[section], visible] as const]
    }
    const map = new Map<string, typeof samples>()
    for (const s of samples) {
      const fid = SAMPLE_FAMILY_TO_ID[s.family]
      const title = (fid && FAMILY_LABELS[fid]) || s.family
      if (!map.has(title)) map.set(title, [])
      map.get(title)!.push(s)
    }
    return [...map.entries()]
  }, [samples, section, visible])

  const sectionsWithSamples = useMemo(() => {
    const counts = new Map<FamilyId, number>()
    for (const s of samples) {
      const fid = SAMPLE_FAMILY_TO_ID[s.family]
      if (!fid) continue
      counts.set(fid, (counts.get(fid) ?? 0) + 1)
    }
    return TEMPLATES_SECTIONS.filter(
      (item) => item.id === 'all' || (counts.get(item.id as FamilyId) ?? 0) > 0,
    )
  }, [samples])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl" showCloseButton>
        <DialogHeader className="border-b border-border p-4 pb-3">
          <DialogTitle>Templates</DialogTitle>
          <DialogDescription>
            Load a sample scene for an active diagram family. Replaces the current canvas.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-[min(72vh,560px)] max-h-[min(78vh,640px)]">
          <nav
            className="flex w-44 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-border bg-muted/30 p-2"
            aria-label="Template families"
          >
            {sectionsWithSamples.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn(
                  'rounded-md px-2.5 py-2 text-left transition-colors',
                  section === item.id
                    ? 'bg-background text-foreground shadow-sm ring-1 ring-foreground/10'
                    : 'text-muted-foreground hover:bg-background/70 hover:text-foreground',
                )}
                onClick={() => setSection(item.id)}
              >
                <div className="text-xs font-medium">{item.label}</div>
                <div className="mt-0.5 text-[0.65rem] leading-snug opacity-80">
                  {item.description}
                </div>
              </button>
            ))}
          </nav>

          <div className="min-w-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
            {grouped.length === 0 || visible.length === 0 ? (
              <p className="text-sm text-muted-foreground">No templates in this category.</p>
            ) : (
              grouped.map(([familyTitle, items]) => (
                <section key={familyTitle} className="space-y-2">
                  <h3 className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
                    {familyTitle}
                  </h3>
                  <ul className="space-y-1">
                    {items.map((s) => (
                      <li key={s.sampleId}>
                        <button
                          type="button"
                          className="flex w-full flex-col gap-0.5 rounded-md border border-transparent px-3 py-2 text-left transition-colors hover:border-border hover:bg-muted/50"
                          onClick={() => {
                            onPick(s.sampleId)
                            onOpenChange(false)
                          }}
                        >
                          <span className="text-sm font-medium">{s.title}</span>
                          {s.description ? (
                            <span className="text-xs text-muted-foreground leading-snug">
                              {s.description}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default TemplatesDialog

'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/seperator'
import { SettingsIcon, Focus, RotateCcw } from 'lucide-react'
import { Canvas } from 'fabric'
import React, { useEffect, useMemo, useState } from 'react'
import {
  type PlaygroundSettings,
  type SettingsSectionId,
  type TextSizingDefault,
  DEFAULT_PLAYGROUND_SETTINGS,
  SETTINGS_SECTIONS,
} from '@/components/fabric-helper/playground-settings'
import { resetViewport, zoomToFitContent } from '@/components/fabric-helper/viewport'
import type { PlaygroundMode } from '@/components/playground/shared/types'
import { cn } from '@/lib/utils'
import { AppTooltip } from '@/components/ui/app-tooltip'

type SettingsProps = {
  canvas: Canvas
  settings: PlaygroundSettings
  onSettingsChange: (next: PlaygroundSettings) => void
  /** Prefers the matching mode section when the dialog opens. */
  mode?: PlaygroundMode
}

function SettingRow({
  label,
  htmlFor,
  description,
  children,
}: {
  label: string
  htmlFor?: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 space-y-0.5">
        <Label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </Label>
        {description ? (
          <p className="text-xs text-muted-foreground leading-snug">{description}</p>
        ) : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </h3>
  )
}

function modeToSection(mode?: PlaygroundMode): SettingsSectionId {
  if (mode === 'design') return 'design'
  if (mode === 'draw') return 'draw'
  if (mode === 'diagram') return 'diagram'
  return 'all'
}

export function Settings({ canvas, settings, onSettingsChange, mode }: SettingsProps) {
  const [zoomPercent, setZoomPercent] = useState(() => Math.round(canvas.getZoom() * 100))
  const [section, setSection] = useState<SettingsSectionId>(() => modeToSection(mode))

  useEffect(() => {
    const syncZoom = () => setZoomPercent(Math.round(canvas.getZoom() * 100))
    syncZoom()
    canvas.on('after:render', syncZoom)
    return () => {
      canvas.off('after:render', syncZoom)
    }
  }, [canvas])

  const patch = (partial: Partial<PlaygroundSettings>) => {
    onSettingsChange({ ...settings, ...partial })
  }

  const handleResetDefaults = () => {
    onSettingsChange({ ...DEFAULT_PLAYGROUND_SETTINGS })
  }

  const show = useMemo(
    () => (id: SettingsSectionId) => section === 'all' || section === id,
    [section]
  )

  return (
    <Dialog>
      <AppTooltip content="Settings">
        <span className="inline-flex">
          <DialogTrigger
            render={
              <Button variant="outline" size="icon-sm" aria-label="Settings">
                <SettingsIcon />
              </Button>
            }
          />
        </span>
      </AppTooltip>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border p-4 pb-3">
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Customise each canvas mode. Changes save automatically in this browser.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-[min(72vh,560px)] max-h-[min(78vh,640px)]">
          <nav
            className="flex w-44 shrink-0 flex-col gap-0.5 border-r border-border bg-muted/30 p-2"
            aria-label="Settings sections"
          >
            {SETTINGS_SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn(
                  'rounded-md px-2.5 py-2 text-left transition-colors',
                  section === item.id
                    ? 'bg-background text-foreground shadow-sm ring-1 ring-foreground/10'
                    : 'text-muted-foreground hover:bg-background/70 hover:text-foreground'
                )}
                onClick={() => setSection(item.id)}
              >
                <div className="text-xs font-medium">{item.label}</div>
                <div className="mt-0.5 text-[0.65rem] leading-snug opacity-80">{item.description}</div>
              </button>
            ))}
          </nav>

          <div className="min-w-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
            {show('general') && (
              <section className="space-y-3">
                <SectionHeading>General canvas</SectionHeading>
                <SettingRow
                  label="Show grid"
                  htmlFor="setting-grid"
                  description="Dot grid behind the infinite canvas (design & diagram)"
                >
                  <Switch
                    id="setting-grid"
                    size="sm"
                    checked={settings.showGrid}
                    onCheckedChange={(checked) => patch({ showGrid: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Grid size"
                  htmlFor="setting-grid-size"
                  description="Spacing between dots (px)"
                >
                  <Input
                    id="setting-grid-size"
                    className="h-7 w-20"
                    type="number"
                    min={8}
                    max={64}
                    disabled={!settings.showGrid && !settings.drawShowGrid}
                    value={settings.gridSize}
                    onChange={(e) => patch({ gridSize: Number(e.target.value) })}
                  />
                </SettingRow>
                <SettingRow
                  label="Show minimap"
                  htmlFor="setting-minimap"
                  description="Overview map in the corner"
                >
                  <Switch
                    id="setting-minimap"
                    size="sm"
                    checked={settings.showMinimap}
                    onCheckedChange={(checked) => patch({ showMinimap: checked })}
                  />
                </SettingRow>
              </section>
            )}

            {show('general') && show('design') && section === 'all' && <Separator />}

            {show('design') && (
              <section className="space-y-3">
                <SectionHeading>Design canvas</SectionHeading>
                <SettingRow
                  label="Alignment guides"
                  htmlFor="setting-design-guides"
                  description="Red snap lines while dragging objects"
                >
                  <Switch
                    id="setting-design-guides"
                    size="sm"
                    checked={settings.designAlignmentGuides}
                    onCheckedChange={(checked) => patch({ designAlignmentGuides: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Guide snap distance"
                  htmlFor="setting-design-guide-distance"
                  description="How close edges must be to snap (px)"
                >
                  <Input
                    id="setting-design-guide-distance"
                    className="h-7 w-20"
                    type="number"
                    min={1}
                    max={40}
                    disabled={!settings.designAlignmentGuides}
                    value={settings.designAlignmentDistance}
                    onChange={(e) => patch({ designAlignmentDistance: Number(e.target.value) })}
                  />
                </SettingRow>
                <SettingRow
                  label="Frame labels"
                  htmlFor="setting-frame-labels"
                  description="Name chips above frames on the canvas"
                >
                  <Switch
                    id="setting-frame-labels"
                    size="sm"
                    checked={settings.designShowFrameLabels}
                    onCheckedChange={(checked) => patch({ designShowFrameLabels: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Clip new frames"
                  htmlFor="setting-frame-clip"
                  description="New frames start with Clip content on"
                >
                  <Switch
                    id="setting-frame-clip"
                    size="sm"
                    checked={settings.designDefaultClipContent}
                    onCheckedChange={(checked) => patch({ designDefaultClipContent: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Default text sizing"
                  htmlFor="setting-text-sizing"
                  description="Sizing mode for newly created textboxes"
                >
                  <select
                    id="setting-text-sizing"
                    className="h-7 rounded-md border border-input bg-transparent px-2 text-xs"
                    value={settings.designDefaultTextSizing}
                    onChange={(e) =>
                      patch({ designDefaultTextSizing: e.target.value as TextSizingDefault })
                    }
                  >
                    <option value="grow-height">Auto height</option>
                    <option value="grow-width">Auto width</option>
                    <option value="fixed">Fixed size</option>
                  </select>
                </SettingRow>
                <SettingRow
                  label="Delete empty textboxes"
                  htmlFor="setting-empty-text"
                  description="Remove a textbox after clearing typed content (new empty ones stay in Layers)"
                >
                  <Switch
                    id="setting-empty-text"
                    size="sm"
                    checked={settings.designDeleteEmptyTextboxes}
                    onCheckedChange={(checked) => patch({ designDeleteEmptyTextboxes: checked })}
                  />
                </SettingRow>
              </section>
            )}

            {show('design') && show('draw') && section === 'all' && <Separator />}

            {show('draw') && (
              <section className="space-y-3">
                <SectionHeading>Draw canvas</SectionHeading>
                <SettingRow
                  label="Brush width"
                  htmlFor="setting-brush"
                  description="Default stroke width for freehand drawing"
                >
                  <Input
                    id="setting-brush"
                    className="h-7 w-20"
                    type="number"
                    min={1}
                    max={24}
                    value={settings.brushWidth}
                    onChange={(e) => patch({ brushWidth: Number(e.target.value) })}
                  />
                </SettingRow>
                <SettingRow
                  label="Show grid in draw"
                  htmlFor="setting-draw-grid"
                  description="Keep the dot grid visible while drawing"
                >
                  <Switch
                    id="setting-draw-grid"
                    size="sm"
                    checked={settings.drawShowGrid}
                    onCheckedChange={(checked) => patch({ drawShowGrid: checked })}
                  />
                </SettingRow>
              </section>
            )}

            {show('draw') && show('diagram') && section === 'all' && <Separator />}

            {show('diagram') && (
              <section className="space-y-3">
                <SectionHeading>Diagramming canvas</SectionHeading>
                <SettingRow
                  label="Connector snap"
                  htmlFor="setting-snap"
                  description="Snap line endpoints to shape midpoints"
                >
                  <Switch
                    id="setting-snap"
                    size="sm"
                    checked={settings.connectorSnap}
                    onCheckedChange={(checked) => patch({ connectorSnap: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Connector snap distance"
                  htmlFor="setting-snap-distance"
                  description="How close endpoints must be to snap (px)"
                >
                  <Input
                    id="setting-snap-distance"
                    className="h-7 w-20"
                    type="number"
                    min={0}
                    max={40}
                    disabled={!settings.connectorSnap}
                    value={settings.snapDistance}
                    onChange={(e) => patch({ snapDistance: Number(e.target.value) })}
                  />
                </SettingRow>
                <SettingRow
                  label="Live grid snap"
                  htmlFor="setting-diagram-grid-snap"
                  description="Snap nodes to the grid while dragging in diagram mode"
                >
                  <Switch
                    id="setting-diagram-grid-snap"
                    size="sm"
                    checked={settings.diagramLiveGridSnap}
                    onCheckedChange={(checked) => patch({ diagramLiveGridSnap: checked })}
                  />
                </SettingRow>
              </section>
            )}

            {show('diagram') && show('viewport') && section === 'all' && <Separator />}

            {show('viewport') && (
              <section className="space-y-3">
                <SectionHeading>Viewport</SectionHeading>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Current zoom</span>
                  <span className="tabular-nums font-medium">{zoomPercent}%</span>
                </div>
                <SettingRow
                  label="Ctrl + scroll to zoom"
                  htmlFor="setting-zoom-ctrl"
                  description="When on, plain scroll pans; hold Ctrl to zoom. When off, scroll zooms."
                >
                  <Switch
                    id="setting-zoom-ctrl"
                    size="sm"
                    checked={settings.zoomRequiresCtrl}
                    onCheckedChange={(checked) => patch({ zoomRequiresCtrl: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Middle-click pan"
                  htmlFor="setting-middle-pan"
                  description="Hold the scroll wheel and drag to move around"
                >
                  <Switch
                    id="setting-middle-pan"
                    size="sm"
                    checked={settings.middleClickPan}
                    onCheckedChange={(checked) => patch({ middleClickPan: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Spacebar pan"
                  htmlFor="setting-space-pan"
                  description="Hold Space and drag to pan the canvas"
                >
                  <Switch
                    id="setting-space-pan"
                    size="sm"
                    checked={settings.spacebarPan}
                    onCheckedChange={(checked) => patch({ spacebarPan: checked })}
                  />
                </SettingRow>
                <div className="flex flex-col gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => resetViewport(canvas)}
                  >
                    <RotateCcw />
                    Reset view (100%)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => zoomToFitContent(canvas)}
                  >
                    <Focus />
                    Zoom to fit content
                  </Button>
                </div>
              </section>
            )}

            {show('viewport') && show('advanced') && section === 'all' && <Separator />}

            {show('advanced') && (
              <section className="space-y-3">
                <SectionHeading>Advanced</SectionHeading>
                <SettingRow
                  label="Persist on reload"
                  htmlFor="setting-persist"
                  description="Save pages, variables, and components in this browser"
                >
                  <Switch
                    id="setting-persist"
                    size="sm"
                    checked={settings.persistDocument}
                    onCheckedChange={(checked) => patch({ persistDocument: checked })}
                  />
                </SettingRow>
                <SettingRow
                  label="Undo history limit"
                  htmlFor="setting-history"
                  description="Maximum snapshots kept per page"
                >
                  <Input
                    id="setting-history"
                    className="h-7 w-20"
                    type="number"
                    min={10}
                    max={200}
                    value={settings.historyLimit}
                    onChange={(e) => patch({ historyLimit: Number(e.target.value) })}
                  />
                </SettingRow>
              </section>
            )}
          </div>
        </div>

        <DialogFooter className="border-t border-border p-4 sm:justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={handleResetDefaults}>
            Restore defaults
          </Button>
          <DialogClose render={<Button type="button" size="sm">Done</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

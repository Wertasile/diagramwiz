'use client'

import React, { useState } from 'react'
import type { Canvas, Polyline } from 'fabric'
import {
  Minus,
  Plus,
  Redo2,
  Undo2,
  Plus as PlusIcon,
  CrosshairIcon,
  LayoutIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/app-tooltip'
import FilesMenu from '@/components/fabric/FilesMenu'
import type { PlaygroundPage } from '@/components/fabric-helper/pages'
import { applyDefaultViewport } from '@/components/fabric-helper/viewport'
import TemplatesDialog from '@/dialog/templates'
import ModeSwitcher from '@/components/playground/ModeSwitcher'
import { Settings } from '@/dialog/settings'
import { ThemeToggle } from '@/components/theme-toggle'
import type { PlaygroundMode } from '@/components/playground/shared/types'
import type { PlaygroundSettings } from '@/components/fabric-helper/playground-settings'

type Props = {
  canvas: Canvas
  pages: PlaygroundPage[]
  activePageId: string
  zoomPercent: number
  canUndo: boolean
  canRedo: boolean
  onSelectPage: (id: string) => void
  onAddPage: () => void
  onRenamePage?: (id: string, name: string) => void
  onZoomIn: () => void
  onZoomOut: () => void
  onUndo: () => void
  onRedo: () => void
  onCanvasChanged?: () => void
  onConnectorEndpointDrag?: (line: Polyline, pointIndex: number) => void
  getExportDocument?: () => unknown
  onImportJsonText?: (text: string) => Promise<void>
  onClearPage?: () => void
  onLoadTemplate?: (sampleId: string) => void
  mode: PlaygroundMode
  onModeChange: (mode: PlaygroundMode) => void
  settings: PlaygroundSettings
  onSettingsChange: (next: PlaygroundSettings) => void
}

export default function BottomBar({
  canvas,
  pages,
  activePageId,
  zoomPercent,
  canUndo,
  canRedo,
  onSelectPage,
  onAddPage,
  onRenamePage,
  onZoomIn,
  onZoomOut,
  onUndo,
  onRedo,
  onCanvasChanged,
  onConnectorEndpointDrag,
  getExportDocument,
  onImportJsonText,
  onClearPage,
  onLoadTemplate,
  mode,
  onModeChange,
  settings,
  onSettingsChange,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [templatesOpen, setTemplatesOpen] = useState(false)

  const centreCanvas = () => {
    applyDefaultViewport(canvas)
  }

  const handlePickTemplate = (sampleId: string) => {
    setTemplatesOpen(false)
    onLoadTemplate?.(sampleId)
  }

  return (
    <div className="fiGlass fiBottomBar" role="toolbar" aria-label="Pages and document controls">
      <div className="fiBottomBarLeft">
        <div className="fiPageTabs">
          {pages.map((page) => {
            const active = page.id === activePageId
            if (editingId === page.id) {
              return (
                <input
                  key={page.id}
                  className="fiPageTabInput"
                  value={editValue}
                  autoFocus
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => {
                    const name = editValue.trim() || page.name
                    onRenamePage?.(page.id, name)
                    setEditingId(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                />
              )
            }
            return (
              <button
                key={page.id}
                type="button"
                className={active ? 'fiPageTab fiPageTabActive' : 'fiPageTab'}
                onClick={() => onSelectPage(page.id)}
                onDoubleClick={() => {
                  setEditingId(page.id)
                  setEditValue(page.name)
                }}
                title={page.name}
              >
                {page.name}
              </button>
            )
          })}
          <AppTooltip content="Add page">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Add page"
              onClick={onAddPage}
            >
              <PlusIcon size={14} />
            </Button>
          </AppTooltip>
        </div>

        <div className="fiBottomBarDivider" />
        <div className="fiBottomBarMode">
          <ModeSwitcher mode={mode} onChange={onModeChange} variant="embedded" />
        </div>
      </div>

      <div className="fiBottomBarCenter">
        <AppTooltip content="Zoom out">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom out"
            onClick={onZoomOut}
          >
            <Minus size={14} />
          </Button>
        </AppTooltip>
        <span className="fiZoomLabel">{zoomPercent}%</span>
        <AppTooltip content="Zoom in">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom in"
            onClick={onZoomIn}
          >
            <Plus size={14} />
          </Button>
        </AppTooltip>
        <div className="fiBottomBarDivider" />
        <AppTooltip content="Undo">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={onUndo}
          >
            <Undo2 size={14} />
          </Button>
        </AppTooltip>
        <AppTooltip content="Redo">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={onRedo}
          >
            <Redo2 size={14} />
          </Button>
        </AppTooltip>
      </div>

      <div className="fiBottomBarRight">
        <AppTooltip content="Templates">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Templates"
            onClick={() => setTemplatesOpen(true)}
          >
            <LayoutIcon size={14} />
          </Button>
        </AppTooltip>

        <AppTooltip content="Center canvas">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Center canvas"
            onClick={() => centreCanvas()}
          >
            <CrosshairIcon size={14} />
          </Button>
        </AppTooltip>

        <FilesMenu
          canvas={canvas}
          onCanvasChanged={onCanvasChanged}
          onConnectorEndpointDrag={onConnectorEndpointDrag}
          getExportDocument={getExportDocument}
          onImportJsonText={onImportJsonText}
          onClearPage={onClearPage}
        />

        <div className="fiBottomBarDivider" />
        <div className="fiBottomBarChrome">
          <Settings
            canvas={canvas}
            settings={settings}
            onSettingsChange={onSettingsChange}
            mode={mode}
          />
          <ThemeToggle />
        </div>
      </div>

      <TemplatesDialog
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        onPick={handlePickTemplate}
      />
    </div>
  )
}

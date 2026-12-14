'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { Canvas } from 'fabric'
import DiagramFloatingPalette, {
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from './DiagramFloatingPalette'
import { Button } from '@/components/ui/button'
import {
  PointerIcon,
  MoveRight,
  Type,
  LayoutTemplate,
  CircleHelp,
  X,
  Minus,
} from 'lucide-react'
import { TOOL_SHORTCUTS } from '../../shared/types'
import { ToolDockButton } from '../../shared/ToolDockButton'
import type { DragCreateKind } from '@/components/fabric-helper/drag-create'
import { AppTooltip } from '@/components/ui/app-tooltip'
import { armConnectorPreset } from '@/components/fabric-helper/connectors/placement'
import type { HeadKind } from '@/components/fabric-helper/connectors/elbow-connector'
import type { FamilyId } from '@/components/fabric-helper/diagramwiz/registry'
import {
  DEFAULT_CONTAINER_ID,
  DEFAULT_END_HEAD,
  DEFAULT_SHAPE_ID,
  DEFAULT_ENABLED_LIBRARIES,
  type DiagramPanelMode,
  connectorsForFamily,
  defaultConnectorIdForFamily,
  headsFromConnector,
  languageFromFamily,
  languageLabel,
  readEnabledLibraries,
} from './diagram-chrome-model'
import DiagramInspector from './DiagramInspector'

export type DiagramChromeProps = {
  canvas: Canvas
  refreshKey: number
  arrowMode: boolean
  createTool: DragCreateKind | null
  onSelect: () => void
  onArrow: () => void
  onText: () => void
  onAddShape: (id: string) => void
  onPlaceShape: (id: string) => void
  onLoadTemplate: (id: string) => void
}

export default function DiagramChrome({
  canvas,
  refreshKey,
  arrowMode,
  createTool,
  onSelect,
  onArrow,
  onText,
  onAddShape,
  onPlaceShape,
  onLoadTemplate,
}: DiagramChromeProps) {
  const selectActive = !arrowMode && !createTool

  const [activeSpecificFamily, setActiveSpecificFamily] = useState<FamilyId>(() => {
    const enabled = typeof window !== 'undefined' ? readEnabledLibraries() : DEFAULT_ENABLED_LIBRARIES
    return enabled[0] ?? 'erd'
  })
  const [activeShapeId, setActiveShapeId] = useState(DEFAULT_SHAPE_ID)
  const [activeContainerId, setActiveContainerId] = useState(DEFAULT_CONTAINER_ID)
  const [activeConnectorId, setActiveConnectorId] = useState(() =>
    defaultConnectorIdForFamily('erd'),
  )
  const [activeEndHead, setActiveEndHead] = useState<HeadKind>(DEFAULT_END_HEAD)
  const [panelMode, setPanelMode] = useState<DiagramPanelMode>('palette')
  const [helpOpen, setHelpOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const activeLanguage = languageFromFamily(activeSpecificFamily)

  useEffect(() => {
    setSidebarCollapsed(readSidebarCollapsed())
  }, [])

  const onSidebarCollapsedChange = useCallback((collapsed: boolean) => {
    setSidebarCollapsed(collapsed)
    writeSidebarCollapsed(collapsed)
  }, [])

  const connectors = useMemo(
    () => connectorsForFamily(activeSpecificFamily),
    [activeSpecificFamily],
  )

  const armConnector = useCallback((id: string) => {
    const heads = headsFromConnector(id)
    setActiveConnectorId(id)
    setActiveEndHead(heads.endHead)
    armConnectorPreset(id, { endHead: heads.endHead, startHead: heads.startHead })
  }, [])

  const onSpecificFamilyChange = useCallback(
    (family: FamilyId) => {
      setActiveSpecificFamily(family)
      armConnector(defaultConnectorIdForFamily(family))
    },
    [armConnector],
  )

  useEffect(() => {
    if (!connectors.some((c) => c.id === activeConnectorId)) {
      armConnector(defaultConnectorIdForFamily(activeSpecificFamily))
    }
  }, [activeSpecificFamily, connectors, activeConnectorId, armConnector])

  const onPickConnector = useCallback(
    (id: string) => {
      armConnector(id)
      onArrow()
    },
    [armConnector, onArrow],
  )

  void activeEndHead

  return (
    <>
      <div
        className={
          sidebarCollapsed
            ? 'fiDiagramDockColumn fiDiagramDockColumnCollapsed'
            : 'fiDiagramDockColumn'
        }
      >
        <DiagramFloatingPalette
          activeSpecificFamily={activeSpecificFamily}
          onSpecificFamilyChange={onSpecificFamilyChange}
          panelMode={panelMode}
          onAddShape={onAddShape}
          onPickConnector={onPickConnector}
          onLoadTemplate={(id) => {
            onLoadTemplate(id)
            setPanelMode('palette')
          }}
          onCloseTemplates={() => setPanelMode('palette')}
          collapsed={sidebarCollapsed}
          onCollapsedChange={onSidebarCollapsedChange}
          activeShapeId={activeShapeId}
          activeContainerId={activeContainerId}
          activeConnectorId={activeConnectorId}
          onActiveShapeChange={setActiveShapeId}
          onActiveContainerChange={setActiveContainerId}
        />
      </div>

      <DiagramInspector canvas={canvas} refreshKey={refreshKey} family={activeSpecificFamily} />

      <div className="fiDiagramHelp">
        <Button
          type="button"
          variant={helpOpen ? 'default' : 'ghost'}
          size="icon"
          className="fiGlass"
          title={`${languageLabel(activeLanguage)} help`}
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen((v) => !v)}
        >
          <CircleHelp />
        </Button>
        {helpOpen ? (
          <div className="fiGlass fiDiagramHelpPanel" role="dialog" aria-label="Diagram help">
            <div className="fiDiagramHelpPanelHeader">
              <p className="fiDiagramFloatTitle">{languageLabel(activeLanguage)} guide</p>
              <button type="button" className="fiDiagramFloatLink" onClick={() => setHelpOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <p className="fiDiagramFloatHint">
              Legend and guide for {languageLabel(activeLanguage)} diagrams coming soon.
            </p>
          </div>
        ) : null}
      </div>

      <div className="flex gap-2 fiToolbar">
        <div
          className="flex gap-2 fiGlass fiToolbarDiagram fiTabContainer backdrop-blur-lg"
          role="toolbar"
          style={{
            backgroundColor: 'color-mix(in oklab, var(--background) 50%, transparent)',
          }}
          aria-label="Diagram tools"
        >
          <ToolDockButton active={selectActive} title="Select" shortcut={TOOL_SHORTCUTS.select} onClick={onSelect}>
            <PointerIcon />
          </ToolDockButton>

          <div className="fiToolbarDivider" />

          <ToolDockButton title="Line" shortcut={TOOL_SHORTCUTS.line} onClick={() => onPlaceShape('line')}>
            <Minus />
          </ToolDockButton>
          <ToolDockButton active={arrowMode} title="Arrow" shortcut={TOOL_SHORTCUTS.arrow} onClick={onArrow}>
            <MoveRight />
          </ToolDockButton>
          <ToolDockButton active={createTool === 'textbox'} title="Text" shortcut={TOOL_SHORTCUTS.text} onClick={onText}>
            <Type />
          </ToolDockButton>

          <div className="fiToolbarDivider" />

          <AppTooltip content="Templates">
            <Button
              type="button"
              variant={panelMode === 'templates' ? 'default' : 'ghost'}
              size="icon-lg"
              aria-label="Templates"
              aria-pressed={panelMode === 'templates'}
              onClick={() =>
                setPanelMode((m) => (m === 'templates' ? 'palette' : 'templates'))
              }
            >
              <LayoutTemplate />
            </Button>
          </AppTooltip>
        </div>
      </div>
    </>
  )
}

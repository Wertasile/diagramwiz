'use client'

import React, { useEffect, useState } from 'react'
import type { Canvas } from 'fabric'
import Layer from '@/components/fabric/Layer'
import DesignSidebar from './DesignSidebar'
import { AppTooltip } from '@/components/ui/app-tooltip'
import { Separator } from '@/components/ui/seperator'
import {
  CursorIcon,
  SquareIcon,
  CircleIcon,
  TextTIcon,
  ChatIcon,
  NoteIcon,
  PenIcon,
  PencilIcon,
  StackIcon,
  DiamondsFourIcon,
  NutIcon,
} from '@phosphor-icons/react'
import { FrameIcon, PanelLeft, PanelLeftClose, PanelRight, PanelRightClose } from 'lucide-react'
import { TOOL_SHORTCUTS } from '../../shared/types'
import { ToolDockButton } from '../../shared/ToolDockButton'
import type { DragCreateKind } from '@/components/fabric-helper/drag-create'
import VariablesPanel from './VariablesPanel'
import AssetsPanel from './AssetsPanel'
import type { DesignVariable } from '@/components/playground/variables/types'
import type { DesignComponent } from '@/components/playground/components/types'
import type { DevicePreset } from './device-presets'
import type { PrototypeFlow } from '@/components/playground/prototype/types'
import type { InspectorTab } from './DesignSidebar'

const LEFT_COLLAPSED_KEY = 'design.leftCollapsed'
const RIGHT_COLLAPSED_KEY = 'design.rightCollapsed'

function readCollapsed(key: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function writeCollapsed(key: string, collapsed: boolean) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, collapsed ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export type DesignChromeProps = {
  canvas: Canvas
  refreshKey: number
  createTool: DragCreateKind | null
  penMode: boolean
  drawingMode: boolean
  onSelect: () => void
  onFrame: () => void
  onCreateFrameFromPreset: (preset: DevicePreset) => void
  onText: () => void
  onPlaceShape: (id: string) => void
  onVectorPen: () => void
  onVectorPencil: () => void
  handleFramesUpdated: () => void
  variables: DesignVariable[]
  onVariablesChange: (next: DesignVariable[]) => void
  components: DesignComponent[]
  onComponentsChange: (next: DesignComponent[]) => void
  prototypeFlows: PrototypeFlow[]
  onPrototypeFlowsChange: (next: PrototypeFlow[]) => void
  activePageId: string
  onInspectorTabChange?: (tab: InspectorTab) => void
  onBeforePresent?: () => void
}

export default function DesignChrome({
  canvas,
  refreshKey,
  createTool,
  penMode,
  drawingMode,
  onSelect,
  onFrame,
  onCreateFrameFromPreset,
  onText,
  onPlaceShape,
  onVectorPen,
  onVectorPencil,
  handleFramesUpdated,
  variables,
  onVariablesChange,
  components,
  onComponentsChange,
  prototypeFlows,
  onPrototypeFlowsChange,
  activePageId,
  onInspectorTabChange,
  onBeforePresent,
}: DesignChromeProps) {
  const selectActive = !createTool && !penMode && !drawingMode
  const [tab, setTab] = useState<'layers' | 'assets' | 'variables'>('layers')
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [rightCollapsed, setRightCollapsed] = useState(false)

  useEffect(() => {
    setLeftCollapsed(readCollapsed(LEFT_COLLAPSED_KEY))
    setRightCollapsed(readCollapsed(RIGHT_COLLAPSED_KEY))
  }, [])

  const toggleLeft = (next: boolean) => {
    setLeftCollapsed(next)
    writeCollapsed(LEFT_COLLAPSED_KEY, next)
  }

  const toggleRight = (next: boolean) => {
    setRightCollapsed(next)
    writeCollapsed(RIGHT_COLLAPSED_KEY, next)
  }

  return (
    <>
      <aside
        className={`fiGlass fiPanel fiPanelLeft${leftCollapsed ? ' fiPanelCollapsed' : ''}`}
        style={{ display: 'flex', flexDirection: 'column' }}
      >
        <div className="fiPanelRail">
          <AppTooltip content="Expand layers" side="right">
            <button
              type="button"
              className="fiIconBtn"
              aria-label="Expand left panel"
              onClick={() => toggleLeft(false)}
            >
              <PanelLeft size={16} />
            </button>
          </AppTooltip>
          <AppTooltip content="Layers" side="right">
            <button
              type="button"
              className={tab === 'layers' ? 'fiIconBtn fiIconBtnActive' : 'fiIconBtn'}
              aria-label="Layers"
              onClick={() => {
                setTab('layers')
                toggleLeft(false)
              }}
            >
              <StackIcon size={16} />
            </button>
          </AppTooltip>
          <AppTooltip content="Assets" side="right">
            <button
              type="button"
              className={tab === 'assets' ? 'fiIconBtn fiIconBtnActive' : 'fiIconBtn'}
              aria-label="Assets"
              onClick={() => {
                setTab('assets')
                toggleLeft(false)
              }}
            >
              <DiamondsFourIcon size={16} />
            </button>
          </AppTooltip>
          <AppTooltip content="Variables" side="right">
            <button
              type="button"
              className={tab === 'variables' ? 'fiIconBtn fiIconBtnActive' : 'fiIconBtn'}
              aria-label="Variables"
              onClick={() => {
                setTab('variables')
                toggleLeft(false)
              }}
            >
              <NutIcon size={16} />
            </button>
          </AppTooltip>
        </div>

        <div className="fiPanelCollapseBody">
          <div className="fiHeader" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className="fiTabContainer w-full">
              <AppTooltip content="Layers">
                <div
                  className={`fiTabItem ${tab === 'layers' ? 'fiTabItemActive' : ''}`}
                  onClick={() => setTab('layers')}
                  aria-label="Layers"
                >
                  <StackIcon size={14} />
                </div>
              </AppTooltip>
              <AppTooltip content="Assets">
                <div
                  className={`fiTabItem ${tab === 'assets' ? 'fiTabItemActive' : ''}`}
                  onClick={() => setTab('assets')}
                  aria-label="Assets"
                >
                  <DiamondsFourIcon size={14} />
                </div>
              </AppTooltip>
              <AppTooltip content="Variables">
                <div
                  className={`fiTabItem ${tab === 'variables' ? 'fiTabItemActive' : ''}`}
                  onClick={() => setTab('variables')}
                  aria-label="Variables"
                >
                  <NutIcon size={14} />
                </div>
              </AppTooltip>
            </div>
            <AppTooltip content="Collapse">
              <button
                type="button"
                className="fiIconBtn"
                aria-label="Collapse left panel"
                onClick={() => toggleLeft(true)}
              >
                <PanelLeftClose size={14} />
              </button>
            </AppTooltip>
          </div>

          {tab === 'layers' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <Layer
                canvas={canvas}
                components={components}
                onComponentsChange={onComponentsChange}
              />
            </div>
          )}
          {tab === 'assets' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <AssetsPanel
                canvas={canvas}
                components={components}
                onPlaced={handleFramesUpdated}
              />
            </div>
          )}
          {tab === 'variables' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <VariablesPanel
                canvas={canvas}
                variables={variables}
                onChange={onVariablesChange}
              />
            </div>
          )}
        </div>
      </aside>

      <aside
        className={`fiGlass fiPanel fiPanelRight${rightCollapsed ? ' fiPanelCollapsed' : ''}`}
      >
        <div className="fiPanelRail">
          <AppTooltip content="Expand inspector" side="left">
            <button
              type="button"
              className="fiIconBtn"
              aria-label="Expand right panel"
              onClick={() => toggleRight(false)}
            >
              <PanelRight size={16} />
            </button>
          </AppTooltip>
        </div>
        <div className="fiPanelCollapseBody">
          <div className="fiHeader" style={{ display: 'flex', justifyContent: 'flex-end', paddingBottom: 0 }}>
            <AppTooltip content="Collapse">
              <button
                type="button"
                className="fiIconBtn"
                aria-label="Collapse right panel"
                onClick={() => toggleRight(true)}
              >
                <PanelRightClose size={14} />
              </button>
            </AppTooltip>
          </div>
          <DesignSidebar
            canvas={canvas}
            refreshKey={refreshKey}
            handleFramesUpdated={handleFramesUpdated}
            variables={variables}
            components={components}
            onComponentsChange={onComponentsChange}
            createTool={createTool}
            onCreateFrameFromPreset={onCreateFrameFromPreset}
            prototypeFlows={prototypeFlows}
            onPrototypeFlowsChange={onPrototypeFlowsChange}
            activePageId={activePageId}
            onInspectorTabChange={onInspectorTabChange}
            onBeforePresent={onBeforePresent}
          />
        </div>
      </aside>

      <div className="fiGlass fiToolbar">
        <ToolDockButton active={selectActive} title="Select" shortcut={TOOL_SHORTCUTS.select} onClick={onSelect}>
          <CursorIcon />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'frame'} title="Frame — click & drag" shortcut={TOOL_SHORTCUTS.frame} onClick={onFrame}>
          <FrameIcon />
        </ToolDockButton>
        <Separator orientation="vertical" className="mx-1 data-vertical:h-8 self-center" />
        <ToolDockButton active={createTool === 'rectangle'} title="Rectangle — click & drag" shortcut={TOOL_SHORTCUTS.rectangle} onClick={() => onPlaceShape('rectangle')}>
          <SquareIcon />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'circle'} title="Ellipse — click & drag" shortcut={TOOL_SHORTCUTS.ellipse} onClick={() => onPlaceShape('circle')}>
          <CircleIcon />
        </ToolDockButton>
        <ToolDockButton active={penMode} title="Pen — Esc finishes; double-click a path to edit points" shortcut={TOOL_SHORTCUTS.vectorPen} onClick={onVectorPen}>
          <PenIcon />
        </ToolDockButton>
        <ToolDockButton active={drawingMode} title="Vector pencil" shortcut={TOOL_SHORTCUTS.vectorPencil} onClick={onVectorPencil}>
          <PencilIcon />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'textbox'} title="Text — click & drag" shortcut={TOOL_SHORTCUTS.text} onClick={onText}>
          <TextTIcon />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'comment'} title="Comment — click & drag" shortcut={TOOL_SHORTCUTS.comment} onClick={() => onPlaceShape('comment')}>
          <ChatIcon />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'stickyNote'} title="Sticky — click & drag" shortcut={TOOL_SHORTCUTS.sticky} onClick={() => onPlaceShape('stickyNote')}>
          <NoteIcon />
        </ToolDockButton>
      </div>
    </>
  )
}

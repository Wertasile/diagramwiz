'use client'

import React, { useEffect, useState } from 'react'
import { FabricObject, type Canvas } from 'fabric'
import { CodeIcon, DeviceMobileIcon, SelectionIcon } from '@phosphor-icons/react'
import { AppTooltip } from '@/components/ui/app-tooltip'
import FrameInspector from './FrameInspector'
import DevicePresetsPanel from './DevicePresetsPanel'
import type { DevicePreset } from './device-presets'
import type { DesignVariable } from '@/components/playground/variables/types'
import type { DesignComponent } from '@/components/playground/components/types'
import type { PrototypeFlow } from '@/components/playground/prototype/types'
import PrototypeInspector from '@/components/playground/prototype/PrototypeInspector'
import CodeInspector from '@/components/playground/codegen/CodeInspector'
import type { DragCreateKind } from '@/components/fabric-helper/drag-create'

type Props = {
  canvas: Canvas
  refreshKey: number
  handleFramesUpdated: () => void
  variables: DesignVariable[]
  components: DesignComponent[]
  onComponentsChange: (next: DesignComponent[]) => void
  createTool?: DragCreateKind | null
  onCreateFrameFromPreset?: (preset: DevicePreset) => void
  prototypeFlows?: PrototypeFlow[]
  onPrototypeFlowsChange?: (next: PrototypeFlow[]) => void
  activePageId?: string
  onInspectorTabChange?: (tab: InspectorTab) => void
  onBeforePresent?: () => void
}

export type InspectorTab = 'selection' | 'prototype' | 'motion' | 'code'

function useSelectedObject(canvas: Canvas, refreshKey: number) {
  const [object, setObject] = useState<FabricObject | null>(null)
  useEffect(() => {
    const sync = (candidate?: FabricObject) => {
      const id = (candidate as { id?: string } | undefined)?.id
      if (!candidate || id?.startsWith('__')) {
        setObject(null)
        return
      }
      setObject(candidate)
    }
    const onSel = (e: { selected?: FabricObject[] }) => sync(e.selected?.[0])
    const onClear = () => setObject(null)
    canvas.on('selection:created', onSel)
    canvas.on('selection:updated', onSel)
    canvas.on('selection:cleared', onClear)
    sync(canvas.getActiveObject() ?? undefined)
    return () => {
      canvas.off('selection:created', onSel)
      canvas.off('selection:updated', onSel)
      canvas.off('selection:cleared', onClear)
    }
  }, [canvas, refreshKey])
  return object
}

export default function DesignSidebar({
  canvas,
  refreshKey,
  handleFramesUpdated,
  variables,
  components,
  onComponentsChange,
  createTool = null,
  onCreateFrameFromPreset,
  prototypeFlows = [],
  onPrototypeFlowsChange,
  activePageId = '',
  onInspectorTabChange,
  onBeforePresent,
}: Props) {
  const selected = useSelectedObject(canvas, refreshKey)
  const [tab, setTab] = useState<InspectorTab>('selection')

  const setInspectorTab = (next: InspectorTab) => {
    setTab(next)
    onInspectorTabChange?.(next)
  }

  if (createTool === 'frame' && onCreateFrameFromPreset) {
    return <DevicePresetsPanel onSelectPreset={onCreateFrameFromPreset} />
  }

  return (
    <div className="fiInspector">
      <div className="fiHeader">
        <div className="fiTabContainer w-full">
          <AppTooltip content="Selection">
            <div
              className={`fiTabItem ${tab === 'selection' ? 'fiTabItemActive' : ''}`}
              onClick={() => setInspectorTab('selection')}
              aria-label="Selection"
            >
              <SelectionIcon size={14} />
            </div>
          </AppTooltip>
          <AppTooltip content="App Flow">
            <div
              className={`fiTabItem ${tab === 'prototype' ? 'fiTabItemActive' : ''}`}
              onClick={() => setInspectorTab('prototype')}
              aria-label="App Flow"
            >
              <DeviceMobileIcon size={14} />
            </div>
          </AppTooltip>
          <AppTooltip content="Code">
            <div
              className={`fiTabItem ${tab === 'code' ? 'fiTabItemActive' : ''}`}
              onClick={() => setInspectorTab('code')}
              aria-label="Code"
            >
              <CodeIcon size={14} />
            </div>
          </AppTooltip>
        </div>
      </div>

      <div className="fiInspectorBody">
        {tab === 'selection' && selected && (
          <FrameInspector
            canvas={canvas}
            frame={selected}
            refreshKey={refreshKey}
            onChanged={handleFramesUpdated}
            variables={variables}
            components={components}
            onComponentsChange={onComponentsChange}
          />
        )}
        {tab === 'selection' && !selected && (
          <div className="fiSection">
            <p className="fiModeHint">Select an object to edit it.</p>
          </div>
        )}
        {tab === 'prototype' && (
          <PrototypeInspector
            canvas={canvas}
            selected={selected}
            refreshKey={refreshKey}
            onChanged={handleFramesUpdated}
            onBeforePresent={onBeforePresent}
            variables={variables}
            prototypeFlows={prototypeFlows}
            onPrototypeFlowsChange={onPrototypeFlowsChange ?? (() => {})}
            activePageId={activePageId}
          />
        )}
        {tab === 'code' && (
          <CodeInspector canvas={canvas} selected={selected} refreshKey={refreshKey} />
        )}
      </div>
    </div>
  )
}

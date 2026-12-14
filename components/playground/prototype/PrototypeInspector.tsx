'use client'

import React, { useMemo, useState } from 'react'
import type { Canvas, FabricObject } from 'fabric'
import { PlusIcon, PlayIcon, TrashIcon } from '@phosphor-icons/react'
import { useRouter } from 'next/navigation'
import type { DesignVariable } from '@/components/playground/variables/types'
import { isDesignFrame } from '@/components/playground/modes/design/design-frames'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import InteractionEditor from './InteractionEditor'
import {
  getPrototypeInteractions,
  getPrototypeOverflow,
  listDesignFrames,
  setPrototypeInteractions,
  setPrototypeOverflow,
} from './object-interactions'
import {
  actionSummary,
  createFlowId,
  createInteractionId,
  defaultAction,
  defaultTrigger,
  triggerSummary,
  type PrototypeFlow,
  type PrototypeInteraction,
  type PrototypeOverflow,
} from './types'

type Props = {
  canvas: Canvas
  selected: FabricObject | null
  refreshKey: number
  onChanged: () => void
  onBeforePresent?: () => void
  variables: DesignVariable[]
  prototypeFlows: PrototypeFlow[]
  onPrototypeFlowsChange: (next: PrototypeFlow[]) => void
  activePageId: string
}

const OVERFLOW_OPTIONS: { id: PrototypeOverflow; label: string }[] = [
  { id: 'noScrolling', label: 'No scrolling' },
  { id: 'verticalScrolling', label: 'Vertical scrolling' },
  { id: 'horizontalScrolling', label: 'Horizontal scrolling' },
  { id: 'both', label: 'Horizontal and vertical scrolling' },
]

export default function PrototypeInspector({
  canvas,
  selected,
  refreshKey,
  onChanged,
  onBeforePresent,
  variables,
  prototypeFlows,
  onPrototypeFlowsChange,
  activePageId,
}: Props) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const frames = useMemo(() => listDesignFrames(canvas), [canvas, refreshKey])
  const interactions = getPrototypeInteractions(selected)
  const editing = interactions.find((i) => i.id === editingId) ?? null
  const isFrame = isDesignFrame(selected)

  const persistInteractions = (next: PrototypeInteraction[]) => {
    if (!selected) return
    setPrototypeInteractions(selected, next, canvas)
    onChanged()
  }

  const addInteraction = () => {
    if (!selected) return
    const next: PrototypeInteraction = {
      id: createInteractionId(),
      trigger: defaultTrigger('onClick'),
      action: defaultAction('navigateTo'),
    }
    persistInteractions([...interactions, next])
    setEditingId(next.id)
  }

  const updateInteraction = (updated: PrototypeInteraction) => {
    persistInteractions(interactions.map((i) => (i.id === updated.id ? updated : i)))
  }

  const deleteInteraction = (id: string) => {
    persistInteractions(interactions.filter((i) => i.id !== id))
    if (editingId === id) setEditingId(null)
  }

  const addFlow = () => {
    if (!selected || !isFrame) return
    const id = ensureObjectId(selected)
    const name = `Flow ${prototypeFlows.length + 1}`
    onPrototypeFlowsChange([
      ...prototypeFlows,
      { id: createFlowId(), name, startFrameId: id },
    ])
  }

  const present = () => {
    const frameId =
      (selected && isFrame ? ensureObjectId(selected) : null) ||
      prototypeFlows[0]?.startFrameId ||
      frames[0]?.id
    if (!frameId) return
    const flow = prototypeFlows.find((f) => f.startFrameId === frameId)
    const params = new URLSearchParams({
      pageId: activePageId,
      frameId,
    })
    if (flow) params.set('flowId', flow.id)
    onChanged()
    onBeforePresent?.()
    router.push(`/playground/prototype?${params.toString()}`)
  }

  return (
    <div className="relative flex flex-col gap-0">
      <div className="fiHeader flex flex-row items-center justify-between gap-2 border-b border-neutral-700">
        <p className="fiTitle">
          {selected ? (selected as { name?: string }).name ?? 'Prototype' : 'Prototype'}
        </p>
        <button
          type="button"
          className="fiIconBtn"
          title="Present"
          onClick={present}
          disabled={!frames.length}
        >
          <PlayIcon size={14} weight="fill" />
        </button>
      </div>

      <div className="fiSection">
        <div className="mb-1 flex items-center justify-between">
          <p className="fiLabel" style={{ margin: 0 }}>
            Flow starting point
          </p>
          <button
            type="button"
            className="fiIconBtn"
            title="Add flow starting point"
            disabled={!isFrame}
            onClick={addFlow}
          >
            <PlusIcon size={14} />
          </button>
        </div>
        {prototypeFlows.length === 0 ? (
          <p className="fiModeHint text-xs">Select a frame and click + to set a flow start.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {prototypeFlows.map((flow) => {
              const frameName = frames.find((f) => f.id === flow.startFrameId)?.name ?? flow.startFrameId
              return (
                <li key={flow.id} className="fiTabItem w-full justify-between text-left">
                  <span className="truncate text-xs">
                    {flow.name} → {frameName}
                  </span>
                  <button
                    type="button"
                    className="opacity-60 hover:opacity-100"
                    onClick={() =>
                      onPrototypeFlowsChange(prototypeFlows.filter((f) => f.id !== flow.id))
                    }
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="fiSection">
        <div className="mb-1 flex items-center justify-between">
          <p className="fiLabel" style={{ margin: 0 }}>
            Interactions
          </p>
          <button
            type="button"
            className="fiIconBtn"
            disabled={!selected}
            onClick={addInteraction}
            title="Add interaction"
          >
            <PlusIcon size={14} />
          </button>
        </div>
        {!selected ? (
          <p className="fiModeHint text-xs">Select an object to add interactions.</p>
        ) : interactions.length === 0 ? (
          <p className="fiModeHint text-xs">No interactions. Click + to add one.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {interactions.map((item) => (
              <li key={item.id} className="flex gap-1">
                <button
                  type="button"
                  className={`rounded-md p-2 w-full justify-between flex items-start gap-0.5 text-left border border-transparent hover:border-[color:var(--fi-danger)] hover:bg-[color-mix(in_oklab,var(--fi-danger)_12%,transparent)] ${
                    editingId === item.id ? 'bg-neutral-700 dark:bg-neutral-300' : ''
                  }`}
                  onClick={() => setEditingId(item.id)}
                >
                  <span className="text-xs">{triggerSummary(item.trigger)}</span>
                  <span className="text-[10px] opacity-60">{actionSummary(item.action)}</span>
                </button>
                <button type="button" className="fiIconBtn opacity-60 hover:opacity-100" onClick={() => deleteInteraction(item.id)} title="Delete">
                  <TrashIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isFrame && selected && (
        <div className="fiSection">
          <p className="fiLabel">Scroll behavior</p>
          <p className="mb-1 text-[10px] opacity-60">Overflow</p>
          <label className="fiSelect">
            <select
              value={getPrototypeOverflow(selected)}
              onChange={(e) => {
                setPrototypeOverflow(selected, e.target.value as PrototypeOverflow, canvas)
                onChanged()
              }}
            >
              {OVERFLOW_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="fiSection">
        <button
          type="button"
          className="fiTabItem w-full"
          onClick={() => setShowSettings((v) => !v)}
        >
          {showSettings ? 'Hide' : 'Show'} prototype settings
        </button>
        {showSettings && (
          <div className="mt-2 flex flex-col gap-2 text-xs opacity-80">
            <p>Flows and interactions are saved with the document.</p>
            <p>Use Present to open the device preview for the selected or starting frame.</p>
          </div>
        )}
      </div>

      {/* THIS IS THE SMALL MODAL TO EDIT THE INTERACTIONS */}
      {editing && selected && (
        <InteractionEditor
          interaction={editing}
          frames={frames.map((f) => ({ id: f.id, name: f.name }))}
          variables={variables}
          onChange={updateInteraction}
          onClose={() => setEditingId(null)}
          onDelete={() => deleteInteraction(editing.id)}
        />
      )}
    </div>
  )
}

'use client'

import React from 'react'
import type { DesignVariable } from '@/components/playground/variables/types'
import {
  ACTION_GROUPS,
  DEFAULT_TRANSITION,
  TRIGGER_OPTIONS,
  defaultAction,
  defaultTrigger,
  type PrototypeAction,
  type PrototypeInteraction,
  type PrototypeTransitionKind,
  type PrototypeTrigger,
} from './types'
import { TrashIcon, XIcon } from '@phosphor-icons/react'
import { FiInput, FiSelect } from '@/components/ui/fi-field'

type FrameOption = { id: string; name: string }

type Props = {
  interaction: PrototypeInteraction
  frames: FrameOption[]
  variables: DesignVariable[]
  onChange: (next: PrototypeInteraction) => void
  onClose: () => void
  onDelete: () => void
}

const TRANSITIONS: { id: PrototypeTransitionKind; label: string }[] = [
  { id: 'instant', label: 'Instant' },
  { id: 'dissolve', label: 'Dissolve' },
  { id: 'slideLeft', label: 'Slide left' },
  { id: 'slideRight', label: 'Slide right' },
  { id: 'slideUp', label: 'Slide up' },
  { id: 'slideDown', label: 'Slide down' },
  { id: 'push', label: 'Push' },
  { id: 'smartAnimate', label: 'Smart animate' },
]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="fiLabel">
        {label}
      </p>
      {children}
    </div>
  )
}

export default function InteractionEditor({
  interaction,
  frames,
  variables,
  onChange,
  onClose,
  onDelete,
}: Props) {
  const setTrigger = (trigger: PrototypeTrigger) => onChange({ ...interaction, trigger })
  const setAction = (action: PrototypeAction) => onChange({ ...interaction, action })

  const action = interaction.action
  const trigger = interaction.trigger

  return (
    <div
      className="fiGlass absolute z-50 flex w-72 flex-col gap-3 rounded-lg p-3 shadow-xl"
      style={{
        top: 72,
        right: 12,
        background: 'var(--fi-panel-bg, #1e1e1e)',
        border: '1px solid rgba(255,255,255,0.08)',
        color: 'inherit',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="fiTitle">
          Interaction
        </div>
        <div className="flex gap-1">
          <button type="button" className="fiIconBtn" onClick={onDelete} title="Delete">
            <TrashIcon />
          </button>
          <button type="button" className="fiIconBtn" onClick={onClose} title="Close">
            <XIcon />
          </button>
        </div>
      </div>

      <Field label="Trigger">
        <FiSelect
          className="w-full"
          selectClassName=""
          value={trigger.type}
          onChange={(e) => setTrigger(defaultTrigger(e.target.value as PrototypeTrigger['type']))}
        >
          {TRIGGER_OPTIONS.map((t) => (
            <option key={t.type} value={t.type}>
              {t.label}
            </option>
          ))}
        </FiSelect>
      </Field>

      {trigger.type === 'afterDelay' && (
        <Field label="Delay">
          <FiInput
            className="w-full"
            type="number"
            min={0}
            step={50}
            value={trigger.delayMs}
            onChange={(e) =>
              setTrigger({ type: 'afterDelay', delayMs: Math.max(0, Number(e.target.value) || 0) })
            }
          />
        </Field>
      )}

      {trigger.type === 'key' && (
        <Field label="Key">
          <FiInput
            className="w-full"
            value={trigger.key}
            onChange={(e) => setTrigger({ type: 'key', key: e.target.value })}
          />
        </Field>
      )}

      <Field label="Action">
        <FiSelect
          className="w-full"
          selectClassName=""
          value={action.type}
          onChange={(e) => setAction(defaultAction(e.target.value as PrototypeAction['type']))}
        >
          {ACTION_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.actions.map((a) => (
                <option key={a.type} value={a.type}>
                  {a.label}
                </option>
              ))}
            </optgroup>
          ))}
        </FiSelect>
      </Field>

      {(action.type === 'navigateTo' ||
        action.type === 'changeTo' ||
        action.type === 'openOverlay' ||
        action.type === 'swapOverlay') && (
        <Field label="Destination">
          <FiSelect
            className="w-full"
            selectClassName=""
            value={action.targetFrameId}
            onChange={(e) => setAction({ ...action, targetFrameId: e.target.value })}
          >
            <option value="">Select frame…</option>
            {frames.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </FiSelect>
        </Field>
      )}

      {action.type === 'scrollTo' && (
        <Field label="Scroll target id">
          <FiInput
            className="w-full"
            value={action.targetObjectId}
            onChange={(e) => setAction({ ...action, targetObjectId: e.target.value })}
            placeholder="objectId"
          />
        </Field>
      )}

      {action.type === 'openLink' && (
        <>
          <Field label="URL">
            <FiInput
              className="w-full"
              value={action.url}
              onChange={(e) => setAction({ ...action, url: e.target.value })}
            />
          </Field>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={action.newTab !== false}
              onChange={(e) => setAction({ ...action, newTab: e.target.checked })}
            />
            Open in new tab
          </label>
        </>
      )}

      {(action.type === 'setVariable' || action.type === 'setVariableMode') && (
        <Field label="Variable">
          <FiSelect
            className="w-full"
            selectClassName=""
            value={action.variableId}
            onChange={(e) => setAction({ ...action, variableId: e.target.value })}
          >
            <option value="">Select variable…</option>
            {variables.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </FiSelect>
        </Field>
      )}

      {action.type === 'setVariable' && (
        <Field label="Value">
          <FiInput
            className="w-full"
            value={String(action.value ?? '')}
            onChange={(e) => {
              const raw = e.target.value
              const v = variables.find((x) => x.id === action.variableId)
              let value: string | number | boolean = raw
              if (v?.type === 'number') value = Number(raw) || 0
              if (v?.type === 'boolean') value = raw === 'true'
              setAction({ ...action, value })
            }}
          />
        </Field>
      )}

      {action.type === 'setVariableMode' && (
        <Field label="Mode id">
          <FiInput
            className="w-full"
            value={action.modeId}
            onChange={(e) => setAction({ ...action, modeId: e.target.value })}
          />
        </Field>
      )}

      {action.type === 'conditional' && (
        <>
          <Field label="If variable">
            <FiSelect
              className="w-full"
              selectClassName=""
              value={action.if.variableId}
              onChange={(e) =>
                setAction({
                  ...action,
                  if: { ...action.if, variableId: e.target.value },
                })
              }
            >
              <option value="">Select…</option>
              {variables.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </FiSelect>
          </Field>
          <Field label="Operator">
            <FiSelect
              className="w-full"
              selectClassName=""
              value={action.if.op}
              onChange={(e) =>
                setAction({
                  ...action,
                  if: { ...action.if, op: e.target.value as typeof action.if.op },
                })
              }
            >
              <option value="eq">Equals</option>
              <option value="neq">Not equals</option>
              <option value="gt">Greater than</option>
              <option value="gte">Greater or equal</option>
              <option value="lt">Less than</option>
              <option value="lte">Less or equal</option>
              <option value="truthy">Truthy</option>
              <option value="falsy">Falsy</option>
            </FiSelect>
          </Field>
          <Field label="Compare value">
            <FiInput
              className="w-full"
              value={String(action.if.value ?? '')}
              onChange={(e) =>
                setAction({
                  ...action,
                  if: { ...action.if, value: e.target.value },
                })
              }
            />
          </Field>
        </>
      )}

      {action.type === 'openOverlay' && (
        <Field label="Position">
          <FiSelect
            className="w-full"
            selectClassName=""
            value={action.position ?? 'center'}
            onChange={(e) =>
              setAction({
                ...action,
                position: e.target.value as NonNullable<typeof action.position>,
              })
            }
          >
            <option value="center">Center</option>
            <option value="topLeft">Top left</option>
            <option value="topCenter">Top center</option>
            <option value="topRight">Top right</option>
            <option value="bottomLeft">Bottom left</option>
            <option value="bottomCenter">Bottom center</option>
            <option value="bottomRight">Bottom right</option>
          </FiSelect>
        </Field>
      )}

      {action.type === 'setPlayhead' && (
        <Field label="Time (ms)">
          <FiInput
            className="w-full"
            type="number"
            min={0}
            value={action.timeMs}
            onChange={(e) => setAction({ ...action, timeMs: Number(e.target.value) || 0 })}
          />
        </Field>
      )}

      {'transition' in action && action.transition && (
        <Field label="Transition">
          <FiSelect
            className="w-full"
            selectClassName=""
            value={action.transition.kind}
            onChange={(e) =>
              setAction({
                ...action,
                transition: {
                  ...(action.transition ?? DEFAULT_TRANSITION),
                  kind: e.target.value as PrototypeTransitionKind,
                },
              } as PrototypeAction)
            }
          >
            {TRANSITIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </FiSelect>
        </Field>
      )}
    </div>
  )
}

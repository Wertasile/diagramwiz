'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { HashIcon } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AppTooltip } from '@/components/ui/app-tooltip'
import { filterVariables, findVariableById } from './store'
import type { DesignVariable, VariableType } from './types'

type Props = {
  value: number
  onApply: (next: number) => void
  variables: DesignVariable[]
  boundVariableId?: string | null
  onBind: (variableId: string | null) => void
  disabled?: boolean
  /** Compatible variable types shown in the picker (default: number). */
  acceptTypes?: VariableType[]
  title?: string
  min?: number
  max?: number
}

function formatNumber(n: number) {
  if (!Number.isFinite(n)) return ''
  // Prefer compact display without trailing zeros noise
  return String(Math.round(n * 1000) / 1000)
}

export default function BoundValueField({
  value,
  onApply,
  variables,
  boundVariableId,
  onBind,
  disabled,
  acceptTypes = ['number'],
  title,
  min,
  max,
}: Props) {
  const bound = findVariableById(variables, boundVariableId)
  const [draft, setDraft] = useState(() =>
    bound ? `{${bound.name}}` : formatNumber(value)
  )
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (focused) return
    if (bound) setDraft(`{${bound.name}}`)
    else setDraft(formatNumber(value))
  }, [value, bound, bound?.name, boundVariableId, focused])

  const options = useMemo(
    () => filterVariables(variables, { type: acceptTypes }),
    [variables, acceptTypes]
  )

  const clamp = (n: number) => {
    let next = n
    if (typeof min === 'number') next = Math.max(min, next)
    if (typeof max === 'number') next = Math.min(max, next)
    return next
  }

  const commitRaw = (text: string) => {
    const trimmed = text.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const name = trimmed.slice(1, -1).trim().toLowerCase()
      const match = options.find((v) => v.name.toLowerCase() === name)
      if (match && typeof match.value === 'number') {
        onBind(match.id)
        onApply(clamp(match.value))
        const shown = `{${match.name}}`
        setDraft(shown)
        return shown
      }
    }
    const n = Number(trimmed)
    if (!Number.isFinite(n)) {
      const shown = bound ? `{${bound.name}}` : formatNumber(value)
      setDraft(shown)
      return shown
    }
    const next = clamp(n)
    onBind(null)
    onApply(next)
    const shown = formatNumber(next)
    setDraft(shown)
    return shown
  }

  return (
    <div className={`fiBoundInput${bound ? ' fiBoundInputLinked' : ''}`} title={title}>
      <input
        type="text"
        inputMode="decimal"
        disabled={disabled}
        value={draft}
        onFocus={() => {
          setFocused(true)
          if (bound) setDraft(formatNumber(value))
        }}
        onBlur={(e) => {
          setFocused(false)
          const shown = commitRaw(e.currentTarget.value)
          if (shown != null) e.currentTarget.value = shown
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur()
          }
        }}
      />
      <DropdownMenu>
        <AppTooltip content={bound ? `Bound to ${bound.name}` : 'Use variable'}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={`fiVarBtn${bound ? ' fiVarBtnActive' : ''}`}
              disabled={disabled}
              aria-label="Use variable"
              onClick={(e) => e.stopPropagation()}
            >
              <HashIcon size={12} weight={bound ? 'bold' : 'regular'} />
            </button>
          </DropdownMenuTrigger>
        </AppTooltip>
        <DropdownMenuContent align="end" className="z-[1300] min-w-40">
          <DropdownMenuLabel>Variables</DropdownMenuLabel>
          {options.length === 0 ? (
            <DropdownMenuItem disabled>No number variables</DropdownMenuItem>
          ) : (
            options.map((v) => (
              <DropdownMenuItem
                key={v.id}
                onSelect={() => {
                  const n = typeof v.value === 'number' ? v.value : Number(v.value)
                  if (!Number.isFinite(n)) return
                  onBind(v.id)
                  onApply(clamp(n))
                  setDraft(`{${v.name}}`)
                }}
              >
                <span className="truncate">{v.name}</span>
                <span className="ml-auto text-muted-foreground tabular-nums">
                  {String(v.value)}
                </span>
              </DropdownMenuItem>
            ))
          )}
          {bound && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => {
                  onBind(null)
                  setDraft(formatNumber(value))
                }}
              >
                Unbind
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

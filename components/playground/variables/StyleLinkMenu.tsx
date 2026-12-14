'use client'

import React, { useMemo } from 'react'
import { LinkSimpleIcon } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AppTooltip } from '@/components/ui/app-tooltip'
import { colorFillLabel, colorFillSwatch } from '@/components/color-fill'
import { filterVariables, findVariableById } from './store'
import type { ColourSetVariable, DesignVariable, TextStyleVariable, VariableType } from './types'

type Props = {
  variables: DesignVariable[]
  acceptTypes: VariableType[]
  boundVariableId?: string | null
  onBind: (variableId: string | null) => void
  onApply: (variable: DesignVariable) => void
  title?: string
  menuLabel?: string
  emptyLabel?: string
  disabled?: boolean
}

function textStylePreview(v: TextStyleVariable) {
  const { fontFamily, fontSize, fontWeight } = v.value
  return `${fontFamily} · ${fontSize}px · ${fontWeight}`
}

function colourPreview(v: ColourSetVariable) {
  return colorFillLabel(v.value)
}

export default function StyleLinkMenu({
  variables,
  acceptTypes,
  boundVariableId,
  onBind,
  onApply,
  title,
  menuLabel = 'Styles',
  emptyLabel = 'No styles yet',
  disabled,
}: Props) {
  const bound = findVariableById(variables, boundVariableId)
  const options = useMemo(
    () => filterVariables(variables, { type: acceptTypes }),
    [variables, acceptTypes],
  )

  const tip = bound ? `Linked to ${bound.name}` : title ?? 'Link style'

  return (
    <DropdownMenu>
      <AppTooltip content={tip}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`fiVarBtn${bound ? ' fiVarBtnActive' : ''}`}
            disabled={disabled}
            aria-label={tip}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <LinkSimpleIcon size={12} weight={bound ? 'bold' : 'regular'} />
          </button>
        </DropdownMenuTrigger>
      </AppTooltip>
      <DropdownMenuContent align="end" className="z-[1300] min-w-48">
        <DropdownMenuLabel>{menuLabel}</DropdownMenuLabel>
        {options.length === 0 ? (
          <DropdownMenuItem disabled>{emptyLabel}</DropdownMenuItem>
        ) : (
          options.map((v) => (
            <DropdownMenuItem
              key={v.id}
              className={bound?.id === v.id ? 'fiStyleLinkItemActive' : undefined}
              onSelect={() => {
                onBind(v.id)
                onApply(v)
              }}
            >
              {v.type === 'colour-set' ? (
                <span
                  className="fiStyleSwatch"
                  style={{ background: colorFillSwatch(v.value, '#000000') }}
                  aria-hidden
                />
              ) : null}
              <span className="min-w-0 flex-1 truncate">
                <span className="block truncate">{v.name}</span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {v.type === 'text-style'
                    ? textStylePreview(v)
                    : v.type === 'colour-set'
                      ? colourPreview(v)
                      : String(v.value)}
                </span>
              </span>
            </DropdownMenuItem>
          ))
        )}
        {bound && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => onBind(null)}
            >
              Unlink
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

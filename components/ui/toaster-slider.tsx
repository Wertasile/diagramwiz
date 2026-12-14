'use client'

import React, { useRef } from 'react'

export type ToasterStop = {
  id: string
  label: string
  value: number
}

type Props = {
  stops: ToasterStop[]
  /** Current value in the same units as the stops. Values between stops sit between them. */
  value: number
  onChange: (value: number) => void
  disabled?: boolean
  label?: string
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

/** Slot-and-knob slider. Dragging snaps to the labeled stops. */
export default function ToasterSlider({ stops, value, onChange, disabled, label }: Props) {
  const slotRef = useRef<HTMLDivElement>(null)
  const count = Math.max(stops.length, 1)
  const min = stops[0]?.value ?? 0
  const max = stops[count - 1]?.value ?? min
  const nearest = stops.reduce((best, stop, index) => {
    return Math.abs(stop.value - value) < Math.abs(stops[best].value - value) ? index : best
  }, 0)
  const knobIndex = (() => {
    if (count <= 1 || value <= min) return 0
    for (let i = 0; i < count - 1; i++) {
      const start = stops[i].value
      const end = stops[i + 1].value
      if (value <= end) {
        const t = clamp((value - start) / (end - start || 1), 0, 1)
        return i + t
      }
    }
    return count - 1
  })()

  const valueAt = (clientX: number) => {
    const slot = slotRef.current
    if (!slot || count === 0) return stops[0]?.value ?? 0
    const rect = slot.getBoundingClientRect()
    const t = clamp((clientX - rect.left) / rect.width, 0, 1)
    const index = Math.round(t * (count - 1))
    return stops[index].value
  }

  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    onChange(valueAt(event.clientX))
    const move = (ev: PointerEvent) => onChange(valueAt(ev.clientX))
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const step = (direction: number) => {
    if (disabled) return
    const next = clamp(nearest + direction, 0, count - 1)
    onChange(stops[next].value)
  }

  return (
    <div
      className={`fiToaster${disabled ? ' isDisabled' : ''}`}
      role="slider"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={stops[nearest]?.label}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
          event.preventDefault()
          step(1)
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
          event.preventDefault()
          step(-1)
        }
      }}
    >
      <div ref={slotRef} className="fiToasterSlot" onPointerDown={drag}>
        <div
          className="fiToasterKnob"
          style={{
            width: `${100 / count}%`,
            left: `${(knobIndex / count) * 100}%`,
          }}
        />
        {stops.map((stop) => (
          <span key={stop.id} className={`fiToasterMark${stop.id === stops[nearest]?.id ? ' isActive' : ''}`}>
            {stop.label}
          </span>
        ))}
      </div>
    </div>
  )
}

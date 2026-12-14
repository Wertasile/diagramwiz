'use client'

import React from 'react'
import {
  DEVICE_CATEGORY_LABELS,
  DEVICE_PRESETS,
  type DeviceCategory,
  type DevicePreset,
} from './device-presets'

type Props = {
  onSelectPreset: (preset: DevicePreset) => void
}

const CATEGORIES: DeviceCategory[] = ['phone', 'tablet', 'desktop']

export default function DevicePresetsPanel({ onSelectPreset }: Props) {
  return (
    <div className="fiInspector">
      <div className="fiHeader">
        <p className="fiLabel" style={{ margin: 0, padding: '4px 0' }}>
          Frame presets
        </p>
      </div>
      <div className="fiInspectorBody">
        {CATEGORIES.map((category) => {
          const items = DEVICE_PRESETS.filter((p) => p.category === category)
          return (
            <div key={category} className="fiSection">
              <p className="fiLabel">{DEVICE_CATEGORY_LABELS[category]}</p>
              <div className="flex flex-col gap-0.5">
                {items.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="fiTabItem w-full justify-between text-left"
                    onClick={() => onSelectPreset(preset)}
                  >
                    <span className="truncate">{preset.label}</span>
                    <span className="shrink-0 text-[10px] opacity-50">
                      {preset.width} × {preset.height}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

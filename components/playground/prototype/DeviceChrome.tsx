'use client'

import React from 'react'
import type { DeviceApparatus } from '@/components/playground/modes/design/device-presets'

type Props = {
  apparatus: DeviceApparatus
  width: number
  height: number
  notch?: boolean
  children: React.ReactNode
  overflow?: 'hidden' | 'auto' | 'scroll'
  overflowX?: 'hidden' | 'auto'
  overflowY?: 'hidden' | 'auto'
}

/** Outer chrome size including bezel / laptop base (design px before fit-scale). */
export function estimateChromeOuterSize(
  apparatus: DeviceApparatus,
  screenW: number,
  screenH: number
) {
  if (apparatus === 'laptop') {
    return {
      width: screenW + 160,
      height: screenH + 14 + 14 + 10 + 8 + 12 + 20,
    }
  }
  if (apparatus === 'phone') {
    const bezel = 12
    return { width: screenW + bezel * 2 + 4, height: screenH + bezel * 2 + 4 }
  }
  if (apparatus === 'tablet') {
    const bezel = 16
    return { width: screenW + bezel * 2 + 4, height: screenH + bezel * 2 + 4 }
  }
  // desktop monitor
  return { width: screenW + 24, height: screenH + 6 + 12 + 8 + 16 }
}

export default function DeviceChrome({
  apparatus,
  width,
  height,
  notch = false,
  children,
  overflow = 'hidden',
  overflowX,
  overflowY,
}: Props) {
  if (apparatus === 'laptop') {
    return (
      <div className="flex flex-col items-center">
        <div
          className="relative rounded-t-xl border border-neutral-500 bg-neutral-800 shadow-2xl"
          style={{ padding: 10, paddingTop: 14 }}
        >
          {notch && (
            <div
              className="absolute left-1/2 top-0 z-10 -translate-x-1/2 rounded-b-md bg-neutral-900"
              style={{ width: Math.min(120, width * 0.12), height: 10 }}
            />
          )}
          <div
            className="relative overflow-hidden rounded-sm bg-black"
            style={{
              width,
              height,
              overflow,
              overflowX: overflowX ?? overflow,
              overflowY: overflowY ?? overflow,
            }}
          >
            {children}
          </div>
        </div>
        <div
          className="relative rounded-b-2xl bg-gradient-to-b from-neutral-400 to-neutral-500"
          style={{ width: width + 80, height: 14 }}
        />
        <div
          className="rounded-b-3xl bg-neutral-500"
          style={{ width: width + 160, height: 10, marginTop: -2 }}
        />
        <div
          className="mt-3 rounded-lg border border-neutral-400/40 bg-neutral-400/30"
          style={{ width: Math.min(280, width * 0.35), height: 8 }}
        />
      </div>
    )
  }

  if (apparatus === 'phone' || apparatus === 'tablet') {
    const radius = apparatus === 'phone' ? 36 : 24
    const bezel = apparatus === 'phone' ? 12 : 16
    return (
      <div
        className="relative bg-neutral-900 shadow-2xl"
        style={{
          padding: bezel,
          borderRadius: radius,
          border: '2px solid #3f3f46',
        }}
      >
        {notch && apparatus === 'phone' && (
          <div
            className="absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-black"
            style={{ width: 90, height: 22 }}
          />
        )}
        <div
          className="relative bg-black"
          style={{
            width,
            height,
            borderRadius: radius - bezel,
            overflow,
            overflowX: overflowX ?? overflow,
            overflowY: overflowY ?? overflow,
          }}
        >
          {children}
        </div>
        {apparatus === 'phone' && (
          <div
            className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/30"
            style={{ width: 100, height: 4 }}
          />
        )}
      </div>
    )
  }

  // desktop monitor
  return (
    <div className="flex flex-col items-center">
      <div className="rounded-lg border border-neutral-600 bg-neutral-800 p-3 shadow-2xl">
        <div
          className="bg-black"
          style={{
            width,
            height,
            overflow,
            overflowX: overflowX ?? overflow,
            overflowY: overflowY ?? overflow,
          }}
        >
          {children}
        </div>
      </div>
      <div className="mt-1 h-3 w-16 bg-neutral-600" />
      <div className="h-2 w-40 rounded-sm bg-neutral-500" />
    </div>
  )
}

'use client'

import React from 'react'
import type { HeadKind } from '@/components/fabric-helper/connectors/elbow-connector'
import { getEdgeStyle } from '@/components/fabric-helper/diagramwiz/edge-styles'

function HeadGlyph({ kind, at }: { kind: HeadKind; at: 'start' | 'end' }) {
  if (kind === 'none') return null
  const flip = at === 'start'
  const x = flip ? 6 : 58
  const dir = flip ? 1 : -1
  if (kind === 'hollow_diamond' || kind === 'filled_diamond') {
    const fill = kind === 'filled_diamond' ? 'currentColor' : 'none'
    return (
      <polygon
        points={`${x},10 ${x + dir * 6},14 ${x + dir * 12},10 ${x + dir * 6},6`}
        fill={fill}
        stroke="currentColor"
        strokeWidth="1.5"
      />
    )
  }
  if (kind === 'circle' || kind === 'dot') {
    return (
      <circle
        cx={x + dir * 4}
        cy={10}
        r={3}
        fill={kind === 'dot' ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
      />
    )
  }
  if (kind === 'crow_one' || kind === 'cf_one') {
    return (
      <line
        x1={x + dir * 3}
        y1={5}
        x2={x + dir * 3}
        y2={15}
        stroke="currentColor"
        strokeWidth="1.5"
      />
    )
  }
  if (kind === 'cf_zero_one' || kind === 'cf_zero_many') {
    return (
      <g>
        <circle
          cx={x + dir * 3}
          cy={10}
          r={2.8}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {kind === 'cf_zero_many' ? (
          <polyline
            points={`${x + dir * 11},5 ${x + dir * 5},10 ${x + dir * 11},15`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        ) : (
          <line
            x1={x + dir * 8}
            y1={5}
            x2={x + dir * 8}
            y2={15}
            stroke="currentColor"
            strokeWidth="1.5"
          />
        )}
      </g>
    )
  }
  if (kind === 'crow_many' || kind === 'cf_one_many') {
    return (
      <polyline
        points={`${x + dir * 9},5 ${x},10 ${x + dir * 9},15`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    )
  }
  const fill = kind === 'filled' ? 'currentColor' : 'none'
  return (
    <polygon
      points={`${x},10 ${x + dir * 9},5 ${x + dir * 9},15`}
      fill={fill}
      stroke="currentColor"
      strokeWidth="1.5"
    />
  )
}

/** Compact SVG preview of a connector preset (heads + dash). */
export default function ConnectorPreview({
  id,
  className,
}: {
  id: string
  className?: string
}) {
  const style = getEdgeStyle(id)
  const start = style?.startHead ?? 'none'
  const end = style?.endHead ?? 'filled'
  const dash = style?.dash?.join(' ') ?? undefined
  const x1 = start === 'none' ? 4 : 16
  const x2 = end === 'none' ? 60 : 48

  return (
    <svg
      className={className}
      viewBox="0 0 64 20"
      width="56"
      height="18"
      aria-hidden
    >
      <g style={{ color: 'currentColor' }}>
        <HeadGlyph kind={start} at="start" />
        <line
          x1={x1}
          y1={10}
          x2={x2}
          y2={10}
          stroke="currentColor"
          strokeWidth={1.8}
          strokeDasharray={dash}
          strokeLinecap="round"
        />
        <HeadGlyph kind={end} at="end" />
      </g>
    </svg>
  )
}

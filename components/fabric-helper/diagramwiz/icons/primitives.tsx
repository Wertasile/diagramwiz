'use client'

import React from 'react'

export const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinejoin: 'round' as const,
}

/** Soft fills follow light/dark via CSS vars on :root / .dark */
export const soft = {
  blue: { fill: 'var(--dw-soft-blue-fill)', stroke: 'var(--dw-soft-blue-stroke)' },
  grey: { fill: 'var(--dw-soft-grey-fill)', stroke: 'var(--dw-soft-grey-stroke)' },
  teal: { fill: 'var(--dw-soft-teal-fill)', stroke: 'var(--dw-soft-teal-stroke)' },
  ink: 'var(--dw-soft-ink)',
  muted: 'var(--dw-soft-muted)',
  surface: 'var(--dw-soft-surface)',
}

export function ShapeIcon({
  children,
  viewBox = '0 0 40 32',
  className,
}: {
  children: React.ReactNode
  viewBox?: string
  className?: string
}) {
  return (
    <svg viewBox={viewBox} aria-hidden="true" className={className}>
      {children}
    </svg>
  )
}

/** Short-key geometry primitives reused via `ComponentDef.icon`. */
export const PRIMITIVE_ICONS: Record<string, React.ReactNode> = {
  rect: (
    <ShapeIcon>
      <rect x="6" y="6" width="28" height="20" rx="1" {...strokeProps} />
    </ShapeIcon>
  ),
  roundRect: (
    <ShapeIcon>
      <rect x="6" y="6" width="28" height="20" rx="6" {...strokeProps} />
    </ShapeIcon>
  ),
  pill: (
    <ShapeIcon>
      <rect x="4" y="9" width="32" height="14" rx="7" {...strokeProps} />
    </ShapeIcon>
  ),
  diamond: (
    <ShapeIcon>
      <polygon points="20,3 36,16 20,29 4,16" {...strokeProps} />
    </ShapeIcon>
  ),
  hexagon: (
    <ShapeIcon>
      <polygon points="10,6 30,6 36,16 30,26 10,26 4,16" {...strokeProps} />
    </ShapeIcon>
  ),
  parallelogram: (
    <ShapeIcon>
      <polygon points="10,8 36,8 30,24 4,24" {...strokeProps} />
    </ShapeIcon>
  ),
  trapezoid: (
    <ShapeIcon>
      <polygon points="4,8 36,8 30,24 10,24" {...strokeProps} />
    </ShapeIcon>
  ),
  triangle: (
    <ShapeIcon>
      <polygon points="20,4 34,28 6,28" {...strokeProps} />
    </ShapeIcon>
  ),
  triangleDown: (
    <ShapeIcon>
      <polygon points="6,4 34,4 20,28" {...strokeProps} />
    </ShapeIcon>
  ),
  circle: (
    <ShapeIcon>
      <circle cx="20" cy="16" r="11" {...strokeProps} />
    </ShapeIcon>
  ),
  ellipse: (
    <ShapeIcon>
      <ellipse cx="20" cy="16" rx="14" ry="10" {...strokeProps} />
    </ShapeIcon>
  ),
  cylinder: (
    <ShapeIcon>
      <ellipse cx="20" cy="8" rx="12" ry="4" {...strokeProps} />
      <path d="M8 8v14c0 2.2 5.4 4 12 4s12-1.8 12-4V8" {...strokeProps} />
      <path d="M8 15c0 2.2 5.4 4 12 4s12-1.8 12-4" {...strokeProps} />
    </ShapeIcon>
  ),
  document: (
    <ShapeIcon>
      <path d="M6 4h28v18q-7 6-14 2t-14 2z" {...strokeProps} />
    </ShapeIcon>
  ),
  delay: (
    <ShapeIcon>
      <path d="M6 6h14a10 10 0 0 1 0 20H6z" {...strokeProps} />
    </ShapeIcon>
  ),
  subroutine: (
    <ShapeIcon>
      <rect x="5" y="6" width="30" height="20" {...strokeProps} />
      <line x1="10" y1="6" x2="10" y2="26" {...strokeProps} />
      <line x1="30" y1="6" x2="30" y2="26" {...strokeProps} />
    </ShapeIcon>
  ),
  cloud: (
    <ShapeIcon>
      <path
        d="M10 22c-4 0-6-3-4-5 0-4 5-6 8-3 2-4 9-2 8 3 4 1 3 5-1 5z"
        {...strokeProps}
      />
    </ShapeIcon>
  ),
  note: (
    <ShapeIcon>
      <path d="M6 6h22l6 6v14H6zM28 6v6h6" {...strokeProps} />
    </ShapeIcon>
  ),
  actor: (
    <ShapeIcon>
      <circle cx="20" cy="8" r="4" {...strokeProps} />
      <path d="M20 12v10M14 16h12M14 28l6-6 6 6" {...strokeProps} strokeLinecap="round" />
    </ShapeIcon>
  ),
  forkJoin: (
    <ShapeIcon>
      <rect x="6" y="13" width="28" height="6" {...strokeProps} />
    </ShapeIcon>
  ),
  storedData: (
    <ShapeIcon>
      <path d="M8 6c-3 5-3 15 0 20h24c3-5 3-15 0-20z" {...strokeProps} />
    </ShapeIcon>
  ),
  display: (
    <ShapeIcon>
      <path d="M8 6h18a8 8 0 0 1 0 20H8L4 16z" {...strokeProps} />
    </ShapeIcon>
  ),
  manualInput: (
    <ShapeIcon>
      <polygon points="6,12 34,6 34,26 6,26" {...strokeProps} />
    </ShapeIcon>
  ),
  internalStorage: (
    <ShapeIcon>
      <rect x="6" y="6" width="28" height="20" {...strokeProps} />
      <line x1="12" y1="6" x2="12" y2="26" {...strokeProps} />
      <line x1="6" y1="12" x2="34" y2="12" {...strokeProps} />
    </ShapeIcon>
  ),
  pentagon: (
    <ShapeIcon>
      <polygon points="8,6 32,6 32,18 20,28 8,18" {...strokeProps} />
    </ShapeIcon>
  ),
  hourglass: (
    <ShapeIcon>
      <polygon points="8,4 32,4 22,16 32,28 8,28 18,16" {...strokeProps} />
    </ShapeIcon>
  ),
  package: (
    <ShapeIcon>
      <path d="M6 10h28v16H6zM6 10h12V6H6z" {...strokeProps} />
    </ShapeIcon>
  ),
  frame: (
    <ShapeIcon>
      <rect x="5" y="5" width="30" height="22" rx="2" strokeDasharray="4 3" {...strokeProps} />
    </ShapeIcon>
  ),
  wedge: (
    <ShapeIcon>
      <path d="M20 16 L20 4 A12 12 0 0 1 32 16 Z" {...strokeProps} />
    </ShapeIcon>
  ),
  connector: (
    <ShapeIcon>
      <line x1="6" y1="16" x2="28" y2="16" {...strokeProps} strokeLinecap="round" />
      <polyline points="22,10 30,16 22,22" {...strokeProps} />
    </ShapeIcon>
  ),
  cross: (
    <ShapeIcon>
      <line x1="12" y1="8" x2="28" y2="24" {...strokeProps} />
      <line x1="28" y1="8" x2="12" y2="24" {...strokeProps} />
    </ShapeIcon>
  ),
  text: (
    <ShapeIcon>
      <path d="M10 8h20M20 8v16M14 24h12" {...strokeProps} strokeLinecap="round" />
    </ShapeIcon>
  ),
  line: (
    <ShapeIcon>
      <line x1="6" y1="26" x2="34" y2="6" {...strokeProps} strokeLinecap="round" />
    </ShapeIcon>
  ),
  loopStart: (
    <ShapeIcon>
      <polygon points="12,6 28,6 34,12 34,26 6,26 6,12" {...strokeProps} />
    </ShapeIcon>
  ),
  loopEnd: (
    <ShapeIcon>
      <polygon points="6,6 34,6 34,20 28,26 12,26 6,20" {...strokeProps} />
    </ShapeIcon>
  ),
  multidocument: (
    <ShapeIcon>
      <path d="M8 8h22v14q-5 4-11 1t-11 1zM5 5h20M2 2h18" {...strokeProps} />
    </ShapeIcon>
  ),
  brace: (
    <ShapeIcon>
      <path d="M28 4c-8 0-6 8-16 12 10 4 8 12 16 12" {...strokeProps} />
    </ShapeIcon>
  ),
  polygon: (
    <ShapeIcon>
      <polygon points="20,4 34,14 28,28 12,28 6,14" {...strokeProps} />
    </ShapeIcon>
  ),
  swimlane: (
    <ShapeIcon viewBox="0 0 48 36">
      <rect x="3" y="3" width="42" height="30" rx="2" fill={soft.grey.fill} stroke={soft.grey.stroke} strokeWidth="1.5" />
      <rect x="3" y="3" width="10" height="30" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="13" y1="18" x2="45" y2="18" stroke={soft.grey.stroke} strokeWidth="1.25" />
      <text x="8" y="20" fontSize="5" fill={soft.ink} textAnchor="middle" transform="rotate(-90 8 20)">
        Lane
      </text>
    </ShapeIcon>
  ),
  subgraph: (
    <ShapeIcon viewBox="0 0 48 36">
      <rect
        x="4"
        y="6"
        width="40"
        height="26"
        rx="2"
        fill="none"
        stroke={soft.blue.stroke}
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
      <rect x="8" y="2" width="18" height="8" rx="1" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="17" y="8" fontSize="5" fill={soft.ink} textAnchor="middle">
        Group
      </text>
    </ShapeIcon>
  ),
}

export const DEFAULT_ICON = PRIMITIVE_ICONS.rect

'use client'

import React from 'react'
import { ShapeIcon, soft } from '../../../../icons/primitives'

/** Sequence-specific mocks (lifelines / participants mostly reuse primitives via `icon`). */
export const SEQ_ICONS: Record<string, React.ReactNode> = {
  'seq.fragment': (
    <ShapeIcon viewBox="0 0 48 36">
      <rect x="3" y="5" width="42" height="28" fill="none" stroke={soft.ink} strokeWidth="1.5" />
      <path d="M3 5h16l4 5H3z" fill={soft.grey.fill} stroke={soft.ink} strokeWidth="1.25" />
      <text x="10" y="12" fontSize="5.5" fill={soft.ink} textAnchor="middle">
        alt
      </text>
      <line x1="3" y1="22" x2="45" y2="22" stroke={soft.ink} strokeWidth="1" strokeDasharray="3 2" />
    </ShapeIcon>
  ),
}

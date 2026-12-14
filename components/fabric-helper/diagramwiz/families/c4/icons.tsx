'use client'

import React from 'react'
import { ShapeIcon, soft } from '../../icons/primitives'

const c4Box = (
  <ShapeIcon viewBox="0 0 44 36">
    <rect x="4" y="4" width="36" height="28" rx="4" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
    <text x="22" y="16" fontSize="5.5" fontWeight="600" fill={soft.ink} textAnchor="middle">
      System
    </text>
    <text x="22" y="24" fontSize="4" fill={soft.muted} textAnchor="middle">
      [Software System]
    </text>
  </ShapeIcon>
)

export const C4_ICONS: Record<string, React.ReactNode> = {
  'c4.software_system': c4Box,
}

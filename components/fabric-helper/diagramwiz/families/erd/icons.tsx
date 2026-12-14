'use client'

import React from 'react'
import { ShapeIcon, soft } from '../../icons/primitives'

export const ERD_ICONS: Record<string, React.ReactNode> = {
  'erd.table_entity': (
    <ShapeIcon viewBox="0 0 52 42">
      <rect x="3" y="2" width="46" height="38" fill={soft.surface} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <rect x="3" y="2" width="46" height="11" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <text x="26" y="10" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Entity
      </text>
      <line x1="3" y1="21" x2="49" y2="21" stroke={soft.blue.stroke} strokeWidth="1" />
      <line x1="3" y1="30" x2="49" y2="30" stroke={soft.blue.stroke} strokeWidth="1" />
      <text x="6" y="19" fontSize="4.5" fill={soft.ink}>
        PK id : int
      </text>
      <text x="6" y="28" fontSize="4.5" fill={soft.ink}>
        name : text
      </text>
      <text x="6" y="37" fontSize="4.5" fill={soft.ink}>
        type : varchar
      </text>
    </ShapeIcon>
  ),
}

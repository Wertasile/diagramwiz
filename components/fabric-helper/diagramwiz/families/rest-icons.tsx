'use client'

import React from 'react'
import { ShapeIcon, soft } from '../icons/primitives'

export const REST_ICONS: Record<string, React.ReactNode> = {
  'kan.board': (
    <ShapeIcon viewBox="0 0 52 36">
      <rect x="2" y="2" width="48" height="32" rx="2" fill={soft.grey.fill} stroke={soft.grey.stroke} strokeWidth="1.25" />
      {[0, 1, 2].map((i) => {
        const x = 5 + i * 15
        return (
          <g key={i}>
            <rect x={x} y="8" width="13" height="23" rx="1.5" fill={soft.surface} stroke={soft.grey.stroke} strokeWidth="1" />
            <rect x={x + 1.5} y="14" width="10" height="7" rx="1" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="0.8" />
          </g>
        )
      })}
    </ShapeIcon>
  ),
  'kan.column': (
    <ShapeIcon viewBox="0 0 36 40">
      <rect x="4" y="2" width="28" height="36" rx="2" fill={soft.surface} stroke={soft.grey.stroke} strokeWidth="1.5" />
      <text x="18" y="12" fontSize="5.5" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Column
      </text>
      <rect x="7" y="16" width="22" height="10" rx="1.5" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1" />
    </ShapeIcon>
  ),
  'kan.backlog': (
    <ShapeIcon viewBox="0 0 36 40">
      <rect x="4" y="2" width="28" height="36" rx="2" fill={soft.surface} stroke={soft.grey.stroke} strokeWidth="1.5" />
      <text x="18" y="12" fontSize="5.5" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Column
      </text>
      <rect x="7" y="16" width="22" height="10" rx="1.5" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1" />
    </ShapeIcon>
  ),
  'kan.card': (
    <ShapeIcon viewBox="0 0 44 36">
      <rect x="3" y="3" width="38" height="30" rx="2" fill={soft.surface} stroke={soft.grey.stroke} strokeWidth="1.5" />
      <text x="7" y="13" fontSize="5.5" fontWeight="600" fill={soft.ink}>
        Task title
      </text>
      <text x="7" y="21" fontSize="4.5" fill={soft.ink}>
        Description
      </text>
      <text x="7" y="29" fontSize="4" fill={soft.muted}>
        label · A
      </text>
    </ShapeIcon>
  ),
  'gantt.chart': (
    <ShapeIcon viewBox="0 0 52 36">
      <rect x="2" y="2" width="48" height="32" rx="2" fill={soft.surface} stroke={soft.grey.stroke} strokeWidth="1.25" />
      <rect x="2" y="2" width="48" height="8" fill={soft.grey.fill} stroke={soft.grey.stroke} strokeWidth="1.25" />
      <rect x="14" y="13" width="22" height="5" rx="1" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1" />
      <rect x="18" y="21" width="16" height="5" rx="1" fill={soft.teal.fill} stroke={soft.teal.stroke} strokeWidth="1" />
      <line x1="36" y1="2" x2="36" y2="34" stroke="#e07a5f" strokeWidth="1.25" />
    </ShapeIcon>
  ),
  'gantt.today': (
    <ShapeIcon>
      <line x1="20" y1="4" x2="20" y2="28" stroke="#e07a5f" strokeWidth="2" />
      <polygon points="20,4 24,9 16,9" fill="#e07a5f" />
    </ShapeIcon>
  ),
  'tl.timeline': (
    <ShapeIcon viewBox="0 0 52 36">
      <line x1="4" y1="18" x2="48" y2="18" stroke={soft.ink} strokeWidth="1.75" />
      {[10, 22, 34, 44].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="18" r="3.5" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.25" />
          <text x={x} y="28" fontSize="4" fill={soft.ink} textAnchor="middle">
            {['’18', '’20', '’22', 'Now'][i]}
          </text>
        </g>
      ))}
    </ShapeIcon>
  ),
}

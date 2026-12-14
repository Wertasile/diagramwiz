'use client'

import React from 'react'
import { ShapeIcon, soft } from '../../../../icons/primitives'

export const CLS_ICONS: Record<string, React.ReactNode> = {
  'cls.class': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Class
      </text>
    </ShapeIcon>
  ),
  'cls.class_attrs': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="4" y1="14" x2="44" y2="14" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Class
      </text>
      <text x="8" y="28" fontSize="5" fill={soft.ink}>
        + attr
      </text>
    </ShapeIcon>
  ),
  'cls.interface': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="4" y1="14" x2="44" y2="14" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <line x1="4" y1="26" x2="44" y2="26" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Interface
      </text>
      <text x="8" y="22" fontSize="5" fill={soft.ink}>
        + field
      </text>
      <text x="8" y="34" fontSize="5" fill={soft.ink}>
        + op()
      </text>
    </ShapeIcon>
  ),
  'cls.interface_attrs': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="4" y1="14" x2="44" y2="14" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Interface
      </text>
      <text x="8" y="28" fontSize="5" fill={soft.ink}>
        + field
      </text>
    </ShapeIcon>
  ),
  'cls.enumeration': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="4" y1="14" x2="44" y2="14" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <line x1="4" y1="26" x2="44" y2="26" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Enum
      </text>
      <text x="8" y="22" fontSize="5" fill={soft.ink}>
        VALUE_A
      </text>
      <text x="8" y="34" fontSize="5" fill={soft.ink}>
        + values()
      </text>
    </ShapeIcon>
  ),
  'cls.enumeration_literals': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="4" y1="14" x2="44" y2="14" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Enum
      </text>
      <text x="8" y="28" fontSize="5" fill={soft.ink}>
        VALUE_A
      </text>
    </ShapeIcon>
  ),
  'cls.data_type': (
    <ShapeIcon viewBox="0 0 48 40">
      <rect x="4" y="2" width="40" height="36" fill={soft.blue.fill} stroke={soft.blue.stroke} strokeWidth="1.5" />
      <line x1="4" y1="14" x2="44" y2="14" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <line x1="4" y1="26" x2="44" y2="26" stroke={soft.blue.stroke} strokeWidth="1.25" />
      <text x="24" y="11" fontSize="6" fontWeight="600" fill={soft.ink} textAnchor="middle">
        Class
      </text>
      <text x="8" y="22" fontSize="5" fill={soft.ink}>
        + attr
      </text>
      <text x="8" y="34" fontSize="5" fill={soft.ink}>
        + method()
      </text>
    </ShapeIcon>
  ),
  'cls.package': (
    <ShapeIcon>
      <path
        d="M6 10h28v16H6zM6 10h12V6H6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </ShapeIcon>
  ),
}

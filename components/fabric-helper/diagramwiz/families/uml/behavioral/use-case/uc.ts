import { THEME } from '../../../../theme'
import * as G from '../../../../geometries'
import { addActorNode, addFrameNode, addLabeledShape } from '../../../../node-factory'
import type { ComponentDef } from '../../../../types'

export const UC_COMPONENTS: ComponentDef[] = [
  {
    id: 'uc.actor',
    family: ['uc'],
    kind: 'N',
    label: 'Actor',
    icon: 'actor',
    create: (canvas, options = {}, explicit) =>
      addActorNode(canvas, explicit ?? options.label ?? 'Actor', options, 'uc.actor'),
  },
  {
    id: 'uc.use_case',
    family: ['uc'],
    kind: 'N',
    label: 'Use Case',
    icon: 'ellipse',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoEllipse(options.width ?? 240, options.height ?? 100, G.pairStyle(THEME.blue)),
        options,
        explicit ?? options.label ?? 'Use Case',
        'uc.use_case',
      ),
  },
  {
    id: 'uc.use_case_extend',
    family: ['uc'],
    kind: 'N',
    label: 'Use Case Extend',
    icon: 'ellipse',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoEllipse(options.width ?? 240, options.height ?? 100, G.pairStyle(THEME.blue)),
        options,
        explicit ?? options.label ?? 'Use Case Extend',
        'uc.use_case_extend',
      ),
  },
  {
    id: 'uc.oval_container',
    family: ['uc'],
    kind: 'C',
    label: 'Oval Container',
    icon: 'oval',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoEllipse(options.width ?? 100, options.height ?? 240, G.pairStyle(THEME.blue)),
        options,
        explicit ?? options.label ?? 'Oval Container',
        'uc.oval_container',
      ),
  },
  {
    id: 'uc.system_boundary',
    family: ['uc'],
    kind: 'C',
    label: 'System',
    icon: 'frame',
    create: (canvas, options = {}, explicit) =>
      addFrameNode(
        canvas,
        explicit ?? options.label ?? 'System',
        { ...options, width: options.width ?? 300, height: options.height ?? 220 },
        'uc.system_boundary',
        false,
      ),
  },
  {
    id: 'uc.package',
    family: ['uc'],
    kind: 'C',
    label: 'Package',
    icon: 'package',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoPackage(options.width ?? 220, options.height ?? 160),
        options,
        explicit ?? options.label ?? 'Package',
        'uc.package',
      ),
  },
]


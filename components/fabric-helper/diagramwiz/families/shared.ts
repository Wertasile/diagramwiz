import { THEME } from '../theme'
import * as G from '../geometries'
import {
  addActorNode,
  addFrameNode,
  addLabeledShape,
  makeText,
  addCompoundNode,
} from '../node-factory'
import {
  addFragmentShape,
  addGridSwimlaneShape,
  addHorizontalSwimlaneShape,
  addLabeledContainerShape,
  addVerticalSwimlaneShape,
} from './containers/container-nodes'
import { Rect } from 'fabric'
import type { ComponentDef } from '../types'

export const SHARED_COMPONENTS: ComponentDef[] = [
  {
    id: 'shared.note',
    family: ['shared'],
    kind: 'N',
    label: 'Note',
    icon: 'note',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoNote(options.width ?? 140, options.height ?? 70),
        options,
        explicit ?? options.label ?? 'Note',
        'shared.note',
        12,
      ),
  },
  {
    id: 'shared.actor',
    family: ['shared'],
    kind: 'N',
    label: 'Actor',
    icon: 'actor',
    create: (canvas, options = {}, explicit) =>
      addActorNode(canvas, explicit ?? options.label ?? 'Actor', options, 'shared.actor'),
  },
  {
    id: 'shared.cylinder',
    family: ['shared'],
    kind: 'N',
    label: 'Cylinder',
    icon: 'cylinder',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoCylinder(options.width ?? 80, options.height ?? 70, G.pairStyle(THEME.teal)),
        options,
        explicit ?? options.label ?? 'Data',
        'shared.cylinder',
      ),
  },
  {
    id: 'shared.cloud',
    family: ['shared'],
    kind: 'N',
    label: 'Cloud',
    icon: 'cloud',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoCloud(options.width ?? 120, options.height ?? 80),
        options,
        explicit ?? options.label ?? 'Cloud',
        'shared.cloud',
      ),
  },
  {
    id: 'shared.pill',
    family: ['shared'],
    kind: 'N',
    label: 'Pill',
    icon: 'pill',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoPill(options.width ?? 120, options.height ?? 40, G.pairStyle(THEME.blue)),
        options,
        explicit ?? options.label ?? 'Label',
        'shared.pill',
      ),
  },
  {
    id: 'shared.frame',
    family: ['shared'],
    kind: 'C',
    label: 'Frame',
    palette: false,
    create: (canvas, options = {}, explicit) =>
      addFrameNode(canvas, explicit ?? options.label ?? 'Boundary', options, 'shared.frame', true),
  },
  {
    id: 'shared.container_rect',
    family: ['shared'],
    kind: 'C',
    label: 'Container',
    preview: 'icon',
    description: 'Labeled rectangle container with configurable title position',
    create: (canvas, options = {}, explicit) =>
      addLabeledContainerShape(canvas, {
        ...options,
        label: explicit ?? options.label ?? 'Container',
      }),
  },
  {
    id: 'shared.fragment',
    family: ['shared'],
    kind: 'C',
    label: 'Fragment',
    preview: 'icon',
    description: 'Sequence fragment with operator label (alt, opt, loop, …)',
    create: (canvas, options = {}) => addFragmentShape(canvas, options, 'opt', 'plain'),
  },
  {
    id: 'shared.fragment_split',
    family: ['shared'],
    kind: 'C',
    label: 'Fragment (split)',
    preview: 'icon',
    description: 'Sequence fragment split into two sections by a dashed divider',
    create: (canvas, options = {}) => addFragmentShape(canvas, options, 'par', 'split'),
  },
  {
    id: 'shared.swimlane_v',
    family: ['shared'],
    kind: 'C',
    label: 'Vertical Swimlane',
    preview: 'icon',
    description: 'Vertical swimlanes — add or remove lanes from the inspector',
    create: (canvas, options = {}) => addVerticalSwimlaneShape(canvas, options),
  },
  {
    id: 'shared.swimlane_h',
    family: ['shared'],
    kind: 'C',
    label: 'Horizontal Swimlane',
    preview: 'icon',
    description: 'Horizontal swimlanes — add or remove lanes from the inspector',
    create: (canvas, options = {}) => addHorizontalSwimlaneShape(canvas, options),
  },
  {
    id: 'shared.swimlane_grid',
    family: ['shared'],
    kind: 'C',
    label: 'Grid Swimlane',
    preview: 'icon',
    description: 'N×M swimlane grid — add or remove rows and columns',
    create: (canvas, options = {}) => addGridSwimlaneShape(canvas, options),
  },
  {
    id: 'shared.swimlane',
    family: ['shared'],
    kind: 'C',
    label: 'Swimlane',
    palette: false,
    create: (canvas, options = {}) => addVerticalSwimlaneShape(canvas, options),
  },
  {
    id: 'shared.badge',
    family: ['shared'],
    kind: 'M',
    label: 'Badge',
    icon: 'pill',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoPill(options.width ?? 36, options.height ?? 22, G.pairStyle(THEME.orange)),
        options,
        explicit ?? options.label ?? 'PK',
        'shared.badge',
        10,
      ),
  },
  {
    id: 'shared.text',
    family: ['shared'],
    kind: 'L',
    label: 'Text',
    icon: 'text',
    create: (canvas, options = {}, explicit) => {
      const w = options.width ?? 120
      const h = options.height ?? 28
      const hit = new Rect({
        left: 0,
        top: 0,
        width: w,
        height: h,
        fill: 'transparent',
        stroke: '',
      })
      const text = makeText(explicit ?? options.label ?? 'Text', 0, 0, w, h, {
        fontSize: options.fontSize ?? 13,
        textAlign: 'left',
      })
      return addCompoundNode(canvas, [hit, text], options, 'shared.text')
    },
  },
  {
    id: 'shared.title',
    family: ['shared'],
    kind: 'L',
    label: 'Title',
    icon: 'text',
    create: (canvas, options = {}, explicit) => {
      const w = options.width ?? 200
      const h = options.height ?? 28
      const hit = new Rect({ left: 0, top: 0, width: w, height: h, fill: 'transparent', stroke: '' })
      const text = makeText(explicit ?? options.label ?? 'Diagram title', 0, 0, w, h, {
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
      })
      return addCompoundNode(canvas, [hit, text], options, 'shared.title')
    },
  },
  {
    id: 'shared.legend',
    family: ['shared']  ,
    kind: 'S',
    label: 'Legend',
    icon: 'frame',
    create: (canvas, options = {}) => {
      const w = options.width ?? 140
      const h = options.height ?? 90
      const box = G.geoRect(w, h, G.pairStyle(THEME.grey), 6)
      const title = makeText('Legend', 8, 6, w - 16, 18, { fontWeight: 'bold', fontSize: 12 })
      const row1 = makeText('■ Series A', 8, 28, w - 16, 18, { fontSize: 11 })
      const row2 = makeText('■ Series B', 8, 48, w - 16, 18, { fontSize: 11 })
      return addCompoundNode(canvas, [box, title, row1, row2], options, 'shared.legend')
    },
  },
]

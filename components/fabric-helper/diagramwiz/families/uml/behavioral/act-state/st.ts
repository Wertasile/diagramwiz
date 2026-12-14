// Shared UML state machine + activity diagram components (one family: `st`).

import { Circle, Group, Line, Polyline, Rect } from 'fabric'
import { THEME } from '../../../../theme'
import * as G from '../../../../geometries'
import { addCompoundNode, addLabeledShape, addShape, makeText } from '../../../../node-factory'
import type { ComponentDef } from '../../../../types'

export const ST_COMPONENTS: ComponentDef[] = [
  {
    id: 'st.initial',
    family: ['st'],
    kind: 'N',
    label: 'Initial',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 60
      return addShape(
        canvas,
        new Circle({
          left: 0,
          top: 0,
          radius: d / 2,
          fill: THEME.ink,
          stroke: THEME.ink,
          strokeWidth: 3,
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.initial',
      )
    },
  },
  {
    id: 'st.final',
    family: ['st'],
    kind: 'N',
    label: 'Final',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 60
      const outer = new Circle({
        radius: d / 2,
        fill: 'transparent',
        stroke: THEME.ink,
        strokeWidth: 3,
        originX: 'center',
        originY: 'center',
      })
      const inner = new Circle({
        radius: d * 0.28,
        fill: THEME.ink,
        stroke: THEME.ink,
        strokeWidth: 3,
        originX: 'center',
        originY: 'center',
      })
      return addShape(
        canvas,
        new Group([outer, inner]),
        { ...options, allowText: options.allowText ?? false },
        'st.final',
      )
    },
  },
  {
    id: 'st.entry_point',
    family: ['st'],
    kind: 'N',
    label: 'Initial',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 60
      return addShape(
        canvas,
        new Circle({
          left: 0,
          top: 0,
          radius: d / 2,
          fill: THEME.ink,
          stroke: THEME.ink,
          strokeWidth: 3,
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.entry_point',
      )
    },
  },
  {
    id: 'st.exit_point',
    family: ['st'],
    kind: 'N',
    label: 'Exit Point',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 60
      return addShape(
        canvas,
        new Group([
          new Circle({
            left: 0,
            top: 0,
            radius: d / 2,
            fill: '#fff',
            stroke: THEME.ink,
            strokeWidth: 3,
          }),
          new Polyline(
            [{ x: 0, y: 0 }, { x: d*0.75, y: d*0.75 },]
            , { stroke: THEME.ink, strokeWidth: 3, closed: false, left: 0, top: 0 }),
          new Polyline(
            [{ x: 0, y: d }, { x: d*0.75, y: d*0.25 }], 
            { stroke: THEME.ink, strokeWidth: 3, 
              closed: false, left: 0, top: 0 }
          ),
        ], {  }),
        { ...options, allowText: options.allowText ?? false },
        'st.exit_point',
      )
    },
  },
  // {
  //   id: 'st.state',
  //   family: ['st'],
  //   kind: 'N',
  //   label: 'State',
  //   icon: 'roundRect',
  //   create: (canvas, options = {}, explicit) => {
  //     const w = options.width ?? 120
  //     const h = options.height ?? 56
  //     const stroke = THEME.blue.stroke
  //     const fill = THEME.blue.fill
  //     const nameH = 28
  //     const rect = G.geoRoundRect(w, h, { fill, stroke }, 14)
  //     const divider = new Line([8, nameH, w - 8, nameH], { stroke, strokeWidth: 1 })
  //     const name = makeText(explicit ?? options.label ?? 'State', 6, 4, w - 12, nameH - 6, {
  //       fontWeight: 'bold',
  //       textAlign: 'center',
  //       fontSize: 12,
  //     })
  //     const body = makeText('entry /\ndo /', 8, nameH + 2, w - 16, h - nameH - 6, { fontSize: 10 })
  //     return addCompoundNode(canvas, [rect, divider, name, body], options, 'st.state')
  //   },
  // },
  {
    id: 'st.node',
    family: ['st'],
    kind: 'C',
    label: 'State/Activity Node',
    icon: 'roundRect',
    create: (canvas, options = {}, explicit) => {
      addLabeledShape(
        canvas,
        G.geoRoundRect(options.width ?? 240, options.height ?? 160, { fill: 'rgba(234,241,253,0.35)', stroke: THEME.blue.stroke }, 12),
        options,
        explicit ?? options.label ?? 'State/Activity Node',
        'st.state',
        12,
      )
    },
  },
  {
    id: 'st.choice',
    family: ['st'],
    kind: 'N',
    label: 'Choice',
    icon: 'diamond',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        G.geoDiamond(options.width ?? 90, options.height ?? 90, 
          { fill: '#fff', stroke: THEME.ink, strokeWidth: 3 }
        ),
        { ...options, allowText: options.allowText ?? false },
        'st.choice',
      ),
  },
  {
    id: 'st.junction',
    family: ['st'],
    kind: 'N',
    label: 'Junction',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 60
      return addShape(
        canvas,
        new Circle({
          left: 0,
          top: 0,
          radius: d / 2,
          fill: 'transparent',
          stroke: THEME.ink,
          strokeWidth: 3,
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.junction',
      )
    },
  },
  {
    id: 'st.horizontal_fork_join',
    family: ['st'],
    kind: 'N',
    label: 'Horizontal Fork/Join',
    icon: 'forkJoin',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Rect({
          left: 0,
          top: 0,
          width: options.width ?? 80,
          height: options.height ?? 8,
          fill: THEME.ink,
          stroke: THEME.ink,
          strokeWidth: 0,
          rx: 2,
          ry: 2,
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.horizontal_fork_join',
      )
  },
  {
    id: 'st.vertical_fork_join',
    family: ['st'],
    kind: 'N',
    label: 'Vertical Fork/Join',
    icon: 'forkJoin',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Rect({
          left: 0,
          top: 0,
          width: options.width ?? 8,
          height: options.height ?? 80,
          fill: THEME.ink,
          stroke: THEME.ink,
          strokeWidth: 0,
          rx: 2,
          ry: 2
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.vertical_fork_join',
      ),
  },

  {
    id: 'st.shallow_history',
    family: ['st'],
    kind: 'N',
    label: 'Shallow History',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 24
      return addShape(
        canvas,
        new Circle({
          left: 0,
          top: 0,
          radius: d / 2,
          fill: THEME.ink,
          stroke: THEME.ink,
          strokeWidth: 0,
          
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.shallow_history',
      )
    },
  },
  {
    id: 'st.deep_history',
    family: ['st'],
    kind: 'N',
    label: 'Deep History',
    icon: 'circle',
    create: (canvas, options = {}) => {
      const d = options.width ?? 24
      return addShape(
        canvas,
        new Circle({
          left: 0,
          top: 0,
          radius: d / 2,
          fill: '#fff',
          stroke: THEME.ink,
          strokeWidth: 1.5,
        }),
        { ...options, allowText: options.allowText ?? false },
        'st.deep_history',
      )
    },
  },
  {
    id: 'st.terminate',
    family: ['st'],
    kind: 'N',
    label: 'Terminate',
    icon: 'cross',
    create: (canvas, options = {}) => {
      const d = options.width ?? 20
      return addShape(
        canvas,
        new Group([
          new Line([2, 2, d - 2, d - 2], { stroke: THEME.ink, strokeWidth: 2 }),
          new Line([d - 2, 2, 2, d - 2], { stroke: THEME.ink, strokeWidth: 2 }),
        ]),
        { ...options, allowText: options.allowText ?? false },
        'st.terminate',
      )
    },
  },
]


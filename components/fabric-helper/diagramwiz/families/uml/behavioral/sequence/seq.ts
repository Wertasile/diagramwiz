import { Circle, Group, Line, Path, Polyline, Rect } from 'fabric'
import { THEME } from '../../../../theme'
import * as G from '../../../../geometries'
import {
  addActorNode,
  addCompoundNode,
  addFrameNode,
  addLabeledShape,
  addShape,
  makeText,
} from '../../../../node-factory'
import { addFragmentShape } from '../../../containers/container-nodes'
import type { ComponentDef, CreateOptions } from '../../../../types'

function participant(
  canvas: Parameters<ComponentDef['create']>[0],
  options: CreateOptions,
  label: string,
  shapeKind: string,
  headerStyle: { fill: string; stroke: string },
  headerBuilder?: (w: number, h: number) => ReturnType<typeof G.geoRect>,
) {
  const hw = options.width ?? 160
  const hh = 40
  const life = 220
  const header =
    headerBuilder?.(hw, hh) ??
    G.geoRect(hw, hh, { fill: headerStyle.fill, stroke: headerStyle.stroke }, 4)
  const lifeline = new Line([hw / 2, hh, hw / 2, hh + life], {
    stroke: THEME.grey.stroke,
    strokeWidth: 1.25,
    strokeDashArray: [6, 5],
  })
  const text = makeText(label, 4, 8, hw - 8, hh - 12, {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: 'bold',
  })
  return addCompoundNode(canvas, [header, lifeline, text], options, shapeKind)
}

export const SEQ_COMPONENTS: ComponentDef[] = [
  {
    id: 'seq.actor',
    family: ['seq'],
    kind: 'N',
    label: 'Actor',
    icon: 'actor',
    create: (canvas, options = {}, explicit) => {
      const label = explicit ?? options.label ?? 'Actor'
      const fig = addActorNode(canvas, label, { ...options, left: options.left, top: options.top }, 'seq.actor')
      return fig
    },
  },
  {
    id: 'seq.participant',
    family: ['seq'],
    kind: 'N',
    label: 'Participant',
    icon: 'rect',
    create: (canvas, options = {}, explicit) =>
      participant(
        canvas,
        options,
        explicit ?? options.label ?? 'Participant',
        'seq.participant',
        THEME.blue,
      ),
  },
  {
    id: 'seq.boundary_object',
    family: ['seq'],
    kind: 'N',
    label: 'Boundary Object',
    icon: 'circle',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Path('M 0 10 L 0 70 M 0 40 L 20 40 A 1 1 0 0 0 110 40 A 1 1 0 0 0 20 40 Z', {
          fill: THEME.grey.fill,
          stroke: THEME.grey.stroke,
          strokeWidth: 1.25,
        }),
        options,
        'seq.boundary_object',
      ),
  },
  {
    id: 'seq.entity_object',
    family: ['seq'],
    kind: 'N',
    label: 'Entity Object',
    icon: 'circle',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Path('M 15 90 L 75 90 L 45 90 A 1 1 -90 0 0 45 0 A 1 1 -90 0 0 45 90', {
          fill: THEME.grey.fill,
          stroke: THEME.grey.stroke,
          strokeWidth: 1.25,
        }),
        options,
        'seq.entity_object',
      ),
  },
  {
    id: 'seq.control_object',
    family: ['seq'],
    kind: 'M',
    label: 'Control Object',
    icon: 'line',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Path('M 60 0 L 45 10 L 60 20 M 45 10 A 1 1 0 0 0 45 100 A 1 1 0 0 0 45 10 Z', {
          fill: THEME.grey.fill,
          stroke: THEME.grey.stroke,
          strokeWidth: 1.25,
        }),
        options,
        'seq.control_object',
      ),
  },
  {
    id: 'seq.activation',
    family: ['seq'],
    kind: 'M',
    label: 'Activation',
    icon: 'rect',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Rect({
          left: 0,
          top: 0,
          width: options.width ?? 12,
          height: options.height ?? 70,
          fill: THEME.blue.fill,
          stroke: THEME.blue.stroke,
          strokeWidth: 1,
        }),
        options,
        'seq.activation',
      ),
  },
  {
    id: 'seq.lifeline',
    family: ['seq'],
    kind: 'N',
    label: 'Lifeline',
    icon: 'line',
    create: (canvas, options = {}, explicit) =>
      addShape(canvas, new Polyline([{ x: 0, y: 0 }, { x: 0, y: options.height ?? 260 }], {
        stroke: THEME.grey.stroke,
        strokeWidth: 1.25,
        strokeDashArray: [6, 5],
      }), options, 'seq.lifeline'),
  },
  {
    id: 'seq.boundary_lifeline',
    family: ['seq'],
    kind: 'N',
    label: 'Boundary Object',
    icon: 'circle',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Group([
          new Path('M 0 10 L 0 70 M 0 40 L 20 40 A 1 1 0 0 0 110 40 A 1 1 0 0 0 20 40 Z', {
            fill: THEME.grey.fill,
            stroke: THEME.grey.stroke,
            strokeWidth: 1.25,
          }),
          new Polyline([{ x: 65, y: 90 }, { x: 65, y: options.height ?? 260 }], {
            stroke: THEME.grey.stroke,
            strokeWidth: 1.25,
            strokeDashArray: [6, 5],
          }),
        ]),
        options,
        'seq.boundary_object',
      ),
  },
  {
    id: 'seq.entity_lifeline',
    family: ['seq'],
    kind: 'N',
    label: 'Entity Lifeline',
    icon: 'circle',
    create: (canvas, options = {}) =>
      addShape(canvas, new Polyline([{ x: 0, y: 0 }, { x: 0, y: options.height ?? 260 }], {
        stroke: THEME.grey.stroke,
        strokeWidth: 1.25,
        strokeDashArray: [6, 5],
      }), options, 'seq.entity_lifeline'),
  },
  {
    id: 'seq.control_lifeline',
    family: ['seq'],
    kind: 'N',
    label: 'Control Lifeline',
    icon: 'line',
    create: (canvas, options = {}) =>
      addShape(
        canvas,
        new Group([
          new Path('M 60 0 L 45 10 L 60 20 M 45 10 A 1 1 0 0 0 45 100 A 1 1 0 0 0 45 10 Z', {
            fill: THEME.grey.fill,
            stroke: THEME.grey.stroke,
            strokeWidth: 1.25,
          }),
          new Polyline([{ x: 45, y: 100 }, { x: 45, y: options.height ?? 260 }], {
            stroke: THEME.grey.stroke,
            strokeWidth: 1.25,
            strokeDashArray: [6, 5],
          }),
        ]),
        options,
        'seq.control_lifeline',
      ),
  },
]

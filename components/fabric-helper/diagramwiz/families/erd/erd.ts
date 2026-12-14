import { FabricObject, type Group } from 'fabric'
import { getFlowchartLabel } from '../../../flowchart-node'
import { THEME } from '../../theme'
import * as G from '../../geometries'
import { addLabeledShape, addFrameNode } from '../../node-factory'
import type { ComponentDef, CreateOptions } from '../../types'
import {
  createERDTable,
  ERD_TABLE_DEFAULT_VARIANT,
  ERD_TABLE_VARIANTS,
} from '../../erd-table'

const blue = () => G.pairStyle(THEME.blue)

export const ERD_COMPONENTS: ComponentDef[] = [
  n('erd.entity', 'Entity', 'rect', (o) => G.geoRect(o.w, o.h, blue()), 260, 180),
  {
    id: 'erd.weak_entity',
    family: ['erd'],
    kind: 'N',
    label: 'Weak Entity',
    icon: 'rect',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoDoubleRect(options.width ?? 260, options.height ?? 180, blue()),
        options,
        explicit ?? options.label ?? 'Weak Entity',
        'erd.weak_entity',
      ),
  },
  {
    id: 'erd.associative_entity',
    family: ['erd'],
    kind: 'N',
    label: 'Associative Entity',
    icon: 'diamond',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoAssociativeEntity(options.width ?? 260, options.height ?? 180, blue()),
        options,
        explicit ?? options.label ?? 'Assoc',
        'erd.associative_entity',
        14,
      ),
  },
  n('erd.relationship', 'Relationship', 'diamond', (o) => G.geoDiamond(o.w, o.h, blue()), 100, 60),
  {
    id: 'erd.identifying_relationship',
    family: ['erd'],
    kind: 'N',
    label: 'Identifying Relationship',
    icon: 'diamond',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoDoubleDiamond(options.width ?? 260, options.height ?? 180, blue()),
        options,
        explicit ?? options.label ?? 'Identifying',
        'erd.identifying_relationship',
        14,
      ),
  },
  n('erd.attribute', 'Attribute', 'ellipse', (o) => G.geoEllipse(o.w, o.h, blue()), 90, 40),
  {
    id: 'erd.key_attribute',
    family: ['erd'],
    kind: 'N',
    label: 'Key Attribute',
    icon: 'ellipse',
    create: (canvas, options = {}, explicit) => {
      const node = addLabeledShape(
        canvas,
        G.geoEllipse(options.width ?? 100, options.height ?? 40, blue()),
        options,
        explicit ?? options.label ?? 'PK key',
        'erd.key_attribute',
        12,
      )
      const label = getFlowchartLabel(node as Group)
      label?.set({ underline: true })
      return node
    },
  },
  {
    id: 'erd.multivalued_attribute',
    family: ['erd'],
    kind: 'N',
    label: 'Multivalued Attribute',
    icon: 'ellipse',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoDoubleEllipse(options.width ?? 260, options.height ?? 180, blue()),
        options,
        explicit ?? options.label ?? 'attribute',
        'erd.multivalued_attribute',
        14,
      ),
  },
  {
    id: 'erd.derived_attribute',
    family: ['erd'] ,
    kind: 'N',
    label: 'Derived Attribute',
    icon: 'ellipse',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoEllipse(options.width ?? 260, options.height ?? 180, {
          ...blue(),
          strokeDashArray: [5, 4],
        }),
        options,
        explicit ?? options.label ?? '/derived',
        'erd.derived_attribute',
        14,
      ),
  },
  {
    // Design-frame ERD table — default 3-column variant; others via inspector.
    id: 'erd.table_entity',
    family: ['erd'],
    kind: 'N',
    label: 'Entity (table)',
    preview: 'icon',
    variants: ERD_TABLE_VARIANTS.map((v) => ({ id: v.id, label: v.label })),
    defaultVariant: ERD_TABLE_DEFAULT_VARIANT,
    create: (canvas, options = {}, explicit) =>
      createERDTable(
        canvas,
        {
          ...options,
          props: {
            ...(options.props ?? {}),
            variant: (options.props?.variant as string | undefined) ?? ERD_TABLE_DEFAULT_VARIANT,
          },
        },
        explicit
      ),
  },
  {
    id: 'erd.schema_boundary',
    family: ['erd'],
    kind: 'C',
    label: 'Schema boundary',
    icon: 'frame',
    preview: 'icon',
    create: (canvas, options = {}, explicit) =>
      addFrameNode(canvas, explicit ?? options.label ?? 'Schema', options, 'erd.schema_boundary'),
  },
  k('erd.chen_line', 'Chen link'),
  k('erd.relationship_line', 'Relationship line'),
]

function n(
  id: string,
  label: string,
  icon: string,
  build: (o: { w: number; h: number }) => import('fabric').FabricObject,
  w: number,
  h: number,
): ComponentDef {
  return {
    id,
    family: ['erd'] ,
    kind: 'N',
    label,
    icon,
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        build({ w: options.width ?? w, h: options.height ?? h }),
        options,
        explicit ?? options.label ?? label,
        id,
      ),
  }
}

function k(id: string, label: string): ComponentDef {
  return { id, family: ['erd'], kind: 'K', label, icon: 'connector', edgeStyle: id, create: () => null }
}

import { C4_THEME, THEME } from '../../theme'
import { c4Style, geoCloud, geoCylinder, geoEllipse, geoPill, geoRoundRect, pairStyle } from '../../geometries/shared'
import { geoC4Backend, geoC4Component, geoC4Directory, geoC4Person, geoC4Ui } from './c4geometries'
import { addActorNode, addC4Shape, addFrameNode, addLabeledShape } from '../../node-factory'
import type { C4ThemeSlot } from '../../geometries/shared'
import type { ComponentDef, CreateOptions } from '../../types'

const TYPE: Record<string, string> = {
  'c4.software_system': '[Software System]',
  'c4.statement_store': '[Container: Database]',
  'c4.backend': '[Container]',
  'c4.container': '[Container]',
  'c4.component': '[Component]',
  'c4.ui': '[Container: Web Browser]',
  'c4.directory': '[Directory]',
  'c4.database': '[Container: Database]',
}

function box(
  id: string,
  label: string,
  slot: C4ThemeSlot,
  w = 160,
  h = 80,
): ComponentDef {
  return {
    id,
    family: ['c4'],
    kind: 'N',
    label,
    create: (canvas, options: CreateOptions = {}, explicit) =>
      addC4Shape(
        canvas,
        geoRoundRect(options.width ?? w, options.height ?? h, c4Style(slot, C4_THEME[slot]), 8),
        options,
        {
          title: explicit ?? options.label ?? label,
          subtitle: TYPE[id] ?? `[${label}]`,
          description: 'Description',
          shapeKind: id,
          themeFamily: 'c4',
          themeSlot: slot,
          fontSize: 12,
        },
      ),
  }
}

export const C4_COMPONENTS: ComponentDef[] = [
  {
    id: 'c4.person',
    family: ['c4'],
    kind: 'N',
    label: 'Person',
    icon: 'actor',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoC4Person(options.width ?? 260, options.height ?? 174, c4Style('person', C4_THEME.person)),
        options,
        {
          title: explicit ?? options.label ?? 'Person',
          subtitle: TYPE['c4.person'],
          shapeKind: 'c4.person',
          themeFamily: 'c4',
          themeSlot: 'person',
          fontSize: 12,
        },
      ),
  },
  box('c4.software_system', 'Software System', 'system', 260, 174),
  {
    id: 'c4.backend',
    family: ['c4'],
    kind: 'C',
    label: 'Backend',
    icon: 'backend',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoC4Backend(options.width ?? 260, options.height ?? 174, {
          ...c4Style('container', C4_THEME.container),
          fill: 'transparent',
          strokeWidth: 2,
        }),
        options,
        {
          title: explicit ?? options.label ?? 'Backend',
          subtitle: TYPE['c4.backend'],
          shapeKind: 'c4.backend',
          themeFamily: 'c4',
          themeSlot: 'container',
        },
      ),
  },
  {
    id: 'c4.container',
    family: ['c4'],
    kind: 'N',
    label: 'Container',
    icon: 'container',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoCylinder(options.width ?? 260, options.height ?? 200, c4Style('container', C4_THEME.container), 0.75),
        options,
        {
          title: explicit ?? options.label ?? 'Container',
          subtitle: TYPE['c4.container'],
          shapeKind: 'c4.container',
          themeFamily: 'c4',
          themeSlot: 'container',
        },
      ),
  },
  {
    id: 'c4.component',
    family: ['c4'],
    kind: 'N',
    label: 'Component',
    icon: 'component',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoC4Component(options.width ?? 260, options.height ?? 174, c4Style('component', C4_THEME.component)),
        options,
        {
          title: explicit ?? options.label ?? 'Component',
          subtitle: TYPE['c4.component'],
          shapeKind: 'c4.component',
          themeFamily: 'c4',
          themeSlot: 'component',
          fontSize: 14,
        },
      ),
  },
  {
    id: 'c4.ui',
    family: ['c4'],
    kind: 'N',
    label: 'UI',
    icon: 'ui',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoC4Ui(
          options.width ?? 260,
          options.height ?? 174,
          c4Style('component', C4_THEME.component, {
            stroke: options.stroke ?? C4_THEME.component.stroke,
            fill: options.fill ?? C4_THEME.component.fill,
          }),
        ),
        options,
        {
          title: explicit ?? options.label ?? 'UI',
          subtitle: TYPE['c4.ui'],
          shapeKind: 'c4.ui',
          themeFamily: 'c4',
          themeSlot: 'component',
          fontSize: 14,
        },
      ),
  },
  {
    id: 'c4.directory',
    family: ['c4'],
    kind: 'N',
    label: 'Directory',
    icon: 'directory',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoC4Directory(options.width ?? 260, options.height ?? 174, c4Style('directory', C4_THEME.directory)),
        options,
        {
          title: explicit ?? options.label ?? 'Directory',
          subtitle: TYPE['c4.directory'],
          shapeKind: 'c4.directory',
          themeFamily: 'c4',
          themeSlot: 'container',
        },
      ),
  },
  {
    id: 'c4.database',
    family: ['c4'],
    kind: 'N',
    label: 'Database',
    icon: 'cylinder',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoCylinder(options.width ?? 260, options.height ?? 200, c4Style('container', C4_THEME.container)),
        options,
        {
          title: explicit ?? options.label ?? 'Database',
          subtitle: TYPE['c4.database'],
          shapeKind: 'c4.database',
          themeFamily: 'c4',
          themeSlot: 'container',
        },
      ),
  },
  {
    id: 'c4.infrastructure_node',
    family: ['c4'],
    kind: 'N',
    label: 'Infrastructure Node',
    icon: 'infrastructure',
    create: (canvas, options = {}, explicit) =>
      addC4Shape(
        canvas,
        geoEllipse(options.width ?? 260, options.height ?? 174, c4Style('container', C4_THEME.container)),
        options,
        {
          title: explicit ?? options.label ?? 'Infrastructure Node',
          subtitle: TYPE['c4.infrastructure_node'],
          shapeKind: 'c4.infrastructure_node',
          themeFamily: 'c4',
          themeSlot: 'container',
        },
      ),
  },
  
]

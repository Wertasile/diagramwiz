import { UML_CLS_THEME } from '../../../../theme'
import {
  addLabeledShape,
  addUmlClassShape,
} from '../../../../node-factory'
import { geoUmlPackage, umlStyle } from '../../umlgeometries'
import type { ComponentDef } from '../../../../types'

export const CLS_COMPONENTS: ComponentDef[] = [
  {
    id: 'cls.class',
    family: ['cls'],
    kind: 'N',
    label: 'Class',
    preview: 'icon',
    description: 'Class with properties and methods',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'ClassName',
        stereotype: 'class',
        themeSlot: 'class',
        compartments: 3,
        shapeKind: 'cls.class',
        attributes: ['+ id: string'],
        operations: ['+ save(): void'],
      }),
  },
  {
    id: 'cls.class_attrs',
    family: ['cls'],
    kind: 'N',
    label: 'Class (properties)',
    preview: 'icon',
    description: 'Class with properties only',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'ClassName',
        stereotype: 'class',
        themeSlot: 'class',
        compartments: 2,
        shapeKind: 'cls.class_attrs',
        attributes: ['+ id: string'],
        operations: [],
      }),
  },
  {
    id: 'cls.interface',
    family: ['cls'],
    kind: 'N',
    label: 'Interface',
    preview: 'icon',
    description: 'Interface with properties and operations',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'Interface',
        stereotype: 'interface',
        themeSlot: 'interface',
        compartments: 3,
        shapeKind: 'cls.interface',
        attributes: ['+ id: string'],
        operations: ['+ operation(): void'],
      }),
  },
  {
    id: 'cls.interface_attrs',
    family: ['cls'],
    kind: 'N',
    label: 'Interface (properties)',
    preview: 'icon',
    description: 'Interface with properties only',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'Interface',
        stereotype: 'interface',
        themeSlot: 'interface',
        compartments: 2,
        shapeKind: 'cls.interface_attrs',
        attributes: ['+ field: Type'],
        operations: [],
      }),
  },
  {
    id: 'cls.enumeration',
    family: ['cls'],
    kind: 'N',
    label: 'Enumeration',
    preview: 'icon',
    description: 'Enumeration with literals and operations',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'Enum',
        stereotype: 'enumeration',
        themeSlot: 'enumeration',
        compartments: 3,
        shapeKind: 'cls.enumeration',
        attributes: ['VALUE_A'],
        operations: ['+ values(): Enum[]'],
      }),
  },
  {
    id: 'cls.enumeration_literals',
    family: ['cls'],
    kind: 'N',
    label: 'Enumeration (literals)',
    preview: 'icon',
    description: 'Enumeration with literals only',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'Enum',
        stereotype: 'enumeration',
        themeSlot: 'enumeration',
        compartments: 2,
        shapeKind: 'cls.enumeration_literals',
        attributes: ['VALUE_A', 'VALUE_B'],
        operations: [],
      }),
  },
  {
    id: 'cls.data_type',
    family: ['cls'],
    kind: 'N',
    label: 'Structured Data Type',
    preview: 'icon',
    create: (canvas, options = {}, explicit) =>
      addUmlClassShape(canvas, options, {
        name: explicit ?? options.label ?? 'DataType',
        stereotype: 'dataType',
        themeSlot: 'structured',
        compartments: 2,
        shapeKind: 'cls.data_type',
        attributes: ['value: string'],
        operations: [],
      }),
  },
  {
    id: 'cls.package',
    family: ['cls'],
    kind: 'C',
    label: 'Package',
    preview: 'icon',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        geoUmlPackage(
          options.width ?? 180,
          options.height ?? 100,
          umlStyle('package', UML_CLS_THEME.package),
        ),
        options,
        explicit ?? options.label ?? 'Package',
        'cls.package',
      ),
  },
]

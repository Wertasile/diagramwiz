// Shared UML state machine + activity diagram components (one family: `st`).

import { Circle, Group, Line, Path, Polyline, Rect } from 'fabric'
import { THEME, UML_CMPNT_DPLY_THEME } from '../../../../theme'
import * as G from '../../../../geometries'
import { addCompoundNode, addLabeledShape, addShape, makeText } from '../../../../node-factory'
import type { ComponentDef } from '../../../../types'

export const CMPNT_DEPLOYMENT_COMPONENTS: ComponentDef[] = [
  {
    id: 'cmpnt_dply.component_node',
    family: ['cmpnt_dply'],
    kind: 'C',
    label: 'Component Node',
    icon: 'roundRect',
    create: (canvas, options = {}, explicit) => {
        const w = options.width ?? 240;
        const h = options.height ?? 160;
        const fill = options.fill ?? UML_CMPNT_DPLY_THEME.component_node.fill;
        const stroke = options.stroke ?? UML_CMPNT_DPLY_THEME.component_node.stroke;
        const strokeWidth = options.strokeWidth ?? 3;
        const group = new Group([
            G.geoRect(w, h, { fill, stroke, strokeWidth }, 8),
            G.geoRect(w * 0.1, h * 0.1, { fill, stroke, strokeWidth }).set({
                left: -10,
                top: 0.33 * h,
            }),
            G.geoRect(w * 0.1, h * 0.1, { fill, stroke, strokeWidth }).set({
                left: -10,
                top: 0.66 * h,
            }),
        ])
        addLabeledShape(
            canvas,
            group,
            options,
            explicit ?? options.label ?? 'Component Node',
            'cmpnt_dply.component_node',
            12,
        )
    },
  },
  {
    id: 'cmpnt_dply.component_node_alt',
    family: ['cmpnt_dply'],
    kind: 'C',
    label: 'Component Node Alt',
    icon: 'roundRect',
    create: (canvas, options = {}, explicit) => {
        const w = options.width ?? 240;
        const h = options.height ?? 160;
        const fill = options.fill ?? UML_CMPNT_DPLY_THEME.component_node.fill;
        const stroke = options.stroke ?? UML_CMPNT_DPLY_THEME.component_node.stroke;
        const strokeWidth = options.strokeWidth ?? 3;
        const childGroup = new Group([
            G.geoRect(w * 0.20, h * 0.25, { fill, stroke, strokeWidth }).set({
            }),
            G.geoRect(w * 0.05, h * 0.05, { fill, stroke, strokeWidth }).set({
                left: -10,
                top: 0.05 * h,
            }),
            G.geoRect(w * 0.05, h * 0.05, { fill, stroke, strokeWidth }).set({
                left: -10,
                top: 0.15 * h,
            }),
        ])
        const group = new Group([
            G.geoRect(w, h, { fill, stroke, strokeWidth }, 8),
            childGroup.set({
                left: 0.8 * w,
                top: 0.2 * h,
            }),
        ])
        addLabeledShape(
            canvas,
            group,
            options,
            explicit ?? options.label ?? 'Component Node Alt',
            'cmpnt_dply.component_node_alt',
            12,
        )
    },
  },
  {
    id: 'cmpnt_dply.start',
    family: ['cmpnt_dply'],
    kind: 'N',
    label: 'Start',
    icon: 'roundRect',
    create: (canvas, options = {}) => {
      addShape(
        canvas,
        G.geoCircle(60 , { fill: 'transparent', stroke: THEME.blue.stroke, strokeWidth: 3 }),
        options,
        'cmpnt_dply.start',
      )
    },
  },
  {
    id: 'cmpnt_dply.req_interface',
    family: ['cmpnt_dply'],
    kind: 'N',
    label: 'Required Interface',
    icon: 'interface',
    create: (canvas, options = {}) => {
      addShape(
        canvas,
        createRequiredInterface(options.width ?? 60),
        options,
        'cmpnt_dply.req_interface',
      )
    },
  },

  {
    id: 'cmpnt_dply.provided_interface',
    family: ['cmpnt_dply'],
    kind: 'N',
    label: 'Provided Interface',
    icon: 'interface',
    create: (canvas, options = {}) => {
      addShape(
        canvas,
        createProvidedInterface(options.width ?? 60),
        options,
        'cmpnt_dply.provided_interface',
      );
    },
  },
  {
    id: 'cmpnt_dply.assembly',
    family: ['cmpnt_dply'],
    kind: 'N',
    label: 'Assembly',
    icon: 'assembly',
    create: (canvas, options = {}) => {
        addShape(
            canvas,
            new Group([
                createRequiredInterface(options.width ?? 60),
                createProvidedInterface(options.width ?? 50),
            ]),
            options,
            'cmpnt_dply.assembly',
        )
    },
  },
  {
    id: 'cmpnt_dply.node',
    family: ['cmpnt_dply'],
    kind: 'N',
    label: 'Node',
    icon: 'node',
    create: (canvas, options = {}) => {
        addShape(
            canvas,
            new Group([
                G.geoRect(240, 160, { fill: 'transparent', stroke: THEME.ink, strokeWidth: 3 }).set({
                    left: 0,
                    top: 0,
                }),
            ]),
            options,
            'cmpnt_dply.node',
        )
    },
  },
  {
    id: 'cmpnt_dply.artifact',
    family: ['cmpnt_dply'],
    kind: 'N',
    label: 'Artifact',
    icon: 'artifact',
    create: (canvas, options = {}, explicit) => {
        const folderPath = "M 10 4 H 4 C 2.9 4 2 4.9 2 6 V 18 C 2 19.1 2.9 20 4 20 H 20 C 21.1 20 22 19.1 22 18 V 8 C 22 6.9 21.1 6 20 6 H 12 L 10 4 Z";

        const folderIcon = new Path(folderPath, {
            fill: 'transparent',
            stroke: THEME.blue.stroke,
            strokeWidth: 1.5,
        });

        const w = options.width ?? 240;
        const h = options.height ?? 160;
        const fill = options.fill ?? UML_CMPNT_DPLY_THEME.component_node.fill;
        const stroke = options.stroke ?? UML_CMPNT_DPLY_THEME.component_node.stroke;
        const strokeWidth = options.strokeWidth ?? 3;
        const group = new Group([
            G.geoRect(w, h, { fill, stroke, strokeWidth }, 8),
            folderIcon.set({
                left: 0.85 * w,
                top: 0.2 * h,
            }),
        ])
        addLabeledShape(
            canvas,
            group,
            options,
            explicit ?? options.label ?? 'Artifact Node',
            'cmpnt_dply.artifact',
            12,
        )
    },
  },


]

const createRequiredInterface = (width: number) => {
    const r = width ?? 100; // Radius
    const k = 0.5522847498; // Circular kappa constant: 4/3 * tan(π/8)
    const c = r * k; // Control point offset
    
    // 1. M 0 0             : Start at top of the semicircle (0, 0)
    // 2. C ...             : Top-right quarter-circle to rightmost midpoint (r, r)
    // 3. C ...             : Bottom-right quarter-circle to bottom (0, 2r)
    // 4. M ${r} ${r}       : Lift pen and move to the middle of the right curve (r, r)
    // 5. L ${r * 2} ${r}   : Draw a straight horizontal line right by length r to (2r, r)
    const pathData = [
      `M 0 0`,
      `C ${c} 0, ${r} ${r - c}, ${r} ${r}`,
      `C ${r} ${r + c}, ${c} ${r * 2}, 0 ${r * 2}`,
      `M ${r} ${r}`,
      `L ${r * 2} ${r}`
    ].join(' ');
    
    const customShape = new Path(pathData, {
      fill: 'transparent',
      stroke: THEME.ink,
      strokeWidth: 3,
    });
    return customShape;
}

const createProvidedInterface = (width: number) => {
    const r = width ?? 100; // Radius
    const k = 0.5522847498; // Circular kappa constant: 4/3 * tan(π/8)
    const c = r * k; // Control point offset

    const pathData = [
        // 1. Full circle (4 cubic Bézier quarter-circles starting at top center (0, 0))
        `M 0 0`,
        `C ${c} 0, ${r} ${r - c}, ${r} ${r}`,         // Top -> Right peak (r, r)
        `C ${r} ${r + c}, ${c} ${r * 2}, 0 ${r * 2}`, // Right peak -> Bottom (0, 2r)
        `C ${-c} ${r * 2}, ${-r} ${r + c}, ${-r} ${r}`, // Bottom -> Left peak (-r, r)
        `C ${-r} ${r - c}, ${-c} 0, 0 0`,             // Left peak -> Top (0, 0)
        `Z`,
      
        // 3. Left line: starts at (-1.5r, r), extends right by r/2 to attach to left peak (-r, r)
        `M ${-r * 1.5} ${r}`,
        `L ${-r} ${r}`
      ].join(' ');

    const customShape = new Path(pathData, {
      fill: 'transparent',
      stroke: THEME.ink,
      strokeWidth: 3,
    });
    return customShape;
}


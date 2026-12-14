import type { Canvas } from 'fabric'
import { Rect, Textbox } from 'fabric'
import { THEME } from '../theme'
import * as G from '../geometries'
import { addLabeledShape, addCompoundNode, addFrameNode, makeText } from '../node-factory'
import { addVerticalSwimlaneShape } from './containers/container-nodes'
import type { ComponentDef, CreateOptions } from '../types'
import type { LabelPadding } from '@/components/fabric-helper/flowchart-node'
import { VIEWPORT_SIZE_SCALE } from '@/components/fabric-helper/viewport'

const blue = () => G.pairStyle(THEME.blue)
const teal = () => G.pairStyle(THEME.teal)
const orange = () => G.pairStyle(THEME.orange)

const sz = (n: number) => Math.round(n * VIEWPORT_SIZE_SCALE)

/** Shorthand for per-shape label gutters (scale-1; layout multiplies by glyph scale). */
const pad = (top: number, right: number, bottom: number, left: number): LabelPadding => ({
  top,
  right,
  bottom,
  left,
})

function simple(
  id: string,
  label: string,
  icon: string,
  build: (opts: CreateOptions) => Parameters<typeof addLabeledShape>[1],
  w: number,
  h: number,
  extras?: {
    fontSize?: number
    labelPadding?: LabelPadding
    labelPlacement?: 'inside' | 'below'
    showPlaceholder?: boolean
  },
): ComponentDef {
  const baseW = sz(w)
  const baseH = sz(h)
  const baseFont = extras?.fontSize != null ? sz(extras.fontSize) : undefined
  return {
    id,
    family: ['flow'],
    kind: 'N',
    label,
    icon,
    create: (canvas, options = {}, explicit) => {
      const width = options.width ?? baseW
      const height = options.height ?? baseH
      const shape = build({ ...options, width, height })
      return addLabeledShape(
        canvas,
        shape,
        {
          ...options,
          width,
          height,
          labelPadding: options.labelPadding ?? extras?.labelPadding,
          labelPlacement: options.labelPlacement ?? extras?.labelPlacement,
          showPlaceholder: options.showPlaceholder ?? extras?.showPlaceholder,
        },
        explicit ?? options.label ?? label,
        id,
        baseFont ?? (height < sz(40) ? sz(13) : sz(THEME.fontSize)),
      )
    },
  }
}

export const FLOW_COMPONENTS: ComponentDef[] = [
  simple('flow.process', 'Process', 'rect', (o) => G.geoRect(o.width!, o.height!, blue()), 120, 60),
  simple(
    'flow.decision',
    'Decision',
    'diamond',
    (o) => G.geoDiamond(o.width!, o.height!, orange()),
    120,
    80,
    { labelPadding: pad(22, 28, 22, 28) },
  ),
  simple('flow.terminator', 'Start / End', 'pill', (o) => G.geoPill(o.width!, o.height!, teal()), 120, 48, {
    labelPadding: pad(10, 22, 10, 22),
  }),
  // Slanted sides — clear left/right so text stays inside the parallelogram.
  simple(
    'flow.io',
    'Input / Output',
    'parallelogram',
    (o) => G.geoParallelogram(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(14, 26, 14, 26) },
  ),
  // Vertical side bars — keep text between them.
  simple(
    'flow.predefined_process',
    'Predefined Process',
    'subroutine',
    (o) => G.geoSubroutine(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(14, 28, 14, 28) },
  ),
  simple(
    'flow.document',
    'Document',
    'document',
    (o) => G.geoDocument(o.width!, o.height!, blue()),
    100,
    70,
    { labelPadding: pad(14, 14, 26, 14) },
  ),
  {
    id: 'flow.multi_document',
    family: ['flow'],
    kind: 'N',
    label: 'Multiple Documents',
    icon: 'multidocument',
    create: (canvas, options = {}, explicit) => {
      const w = options.width ?? 110
      const h = options.height ?? 80
      return addLabeledShape(
        canvas,
        G.geoMultiDocument(w, h, blue()),
        { ...options, labelPadding: options.labelPadding ?? pad(18, 16, 28, 16) },
        explicit ?? options.label ?? 'Documents',
        'flow.multi_document',
      )
    },
  },
  simple(
    'flow.database',
    'Database',
    'cylinder',
    (o) => G.geoCylinder(o.width!, o.height!, teal()),
    80,
    70,
    { labelPadding: pad(22, 14, 22, 14) },
  ),
  // Concave bows on both sides.
  simple(
    'flow.stored_data',
    'Stored Data',
    'storedData',
    (o) => G.geoStoredData(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(14, 28, 14, 28) },
  ),
  // Slanted top — bias padding toward the cut corner.
  simple(
    'flow.manual_input',
    'Manual Input',
    'manualInput',
    (o) => G.geoManualInput(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(24, 14, 14, 20) },
  ),
  simple(
    'flow.manual_operation',
    'Manual Operation',
    'trapezoid',
    (o) => G.geoInvertedTrapezoid(o.width!, o.height!, orange()),
    120,
    60,
    { labelPadding: pad(14, 24, 18, 24) },
  ),
  simple(
    'flow.preparation',
    'Preparation',
    'hexagon',
    (o) => G.geoHexagon(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(14, 28, 14, 28) },
  ),
  // Flat body + large right curve — need generous right gutter.
  simple(
    'flow.delay',
    'Delay',
    'delay',
    (o) => G.geoDelay(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(14, 40, 14, 14) },
  ),
  // Left tip + right half-ellipse.
  simple(
    'flow.display',
    'Display',
    'display',
    (o) => G.geoDisplay(o.width!, o.height!, blue()),
    120,
    60,
    { labelPadding: pad(14, 36, 14, 28) },
  ),
  // Divider chrome on top + left.
  simple(
    'flow.internal_storage',
    'Internal Storage',
    'internalStorage',
    (o) => G.geoInternalStorage(o.width!, o.height!, blue()),
    100,
    60,
    { labelPadding: pad(26, 14, 14, 26) },
  ),
  {
    id: 'flow.sequential_storage',
    family: ['flow'],
    kind: 'N',
    label: 'Sequential Storage',
    icon: 'circle',
    create: (canvas, options = {}, explicit) => {
      const d = options.width ?? 60
      return addLabeledShape(
        canvas,
        G.geoSequentialStorage(d, blue()),
        {
          ...options,
          labelPlacement: options.labelPlacement ?? 'below',
          showPlaceholder: options.showPlaceholder ?? false,
        },
        explicit ?? options.label ?? 'Tape',
        'flow.sequential_storage',
        11,
      )
    },
  },
  simple(
    'flow.on_page_connector',
    'On-page Connector',
    'circle',
    (o) => G.geoCircle(o.width ?? 36, blue()),
    36,
    36,
    { fontSize: 12, labelPlacement: 'below', showPlaceholder: false },
  ),
  simple(
    'flow.off_page_connector',
    'Off-page Connector',
    'pentagon',
    (o) => G.geoOffPage(o.width!, o.height!, blue()),
    40,
    50,
    { fontSize: 11, labelPlacement: 'below', showPlaceholder: false },
  ),
  simple(
    'flow.merge',
    'Merge',
    'triangleDown',
    (o) => G.geoTriangleDown(o.width!, o.height!, blue()),
    50,
    45,
    { fontSize: 10, labelPlacement: 'below', showPlaceholder: false },
  ),
  simple(
    'flow.extract',
    'Extract',
    'triangle',
    (o) => G.geoTriangleUp(o.width!, o.height!, blue()),
    50,
    45,
    { fontSize: 10, labelPlacement: 'below', showPlaceholder: false },
  ),
  {
    id: 'flow.sort',
    family: ['flow'],
    kind: 'N',
    label: 'Sort',
    icon: 'diamond',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoSort(options.width ?? 60, options.height ?? 60, orange()),
        {
          ...options,
          labelPlacement: options.labelPlacement ?? 'below',
          showPlaceholder: options.showPlaceholder ?? false,
        },
        explicit ?? options.label ?? 'Sort',
        'flow.sort',
        11,
      ),
  },
  simple(
    'flow.collate',
    'Collate',
    'hourglass',
    (o) => G.geoHourglass(o.width!, o.height!, blue()),
    40,
    60,
    { fontSize: 10, labelPlacement: 'below', showPlaceholder: false },
  ),
  {
    id: 'flow.summing_junction',
    family: ['flow'],
    kind: 'N',
    label: 'Summing Junction',
    icon: 'circle',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoSummingJunction(options.width ?? 40, blue()),
        {
          ...options,
          labelPlacement: options.labelPlacement ?? 'below',
          showPlaceholder: options.showPlaceholder ?? false,
        },
        explicit ?? options.label ?? 'Sum',
        'flow.summing_junction',
        10,
      ),
  },
  {
    id: 'flow.or',
    family: ['flow'],
    kind: 'N',
    label: 'Or',
    icon: 'circle',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoOrJunction(options.width ?? 40, blue()),
        {
          ...options,
          labelPlacement: options.labelPlacement ?? 'below',
          showPlaceholder: options.showPlaceholder ?? false,
        },
        explicit ?? options.label ?? 'Or',
        'flow.or',
        10,
      ),
  },
  simple(
    'flow.loop_limit_start',
    'Loop Limit (start)',
    'loopStart',
    (o) => G.geoLoopLimitStart(o.width!, o.height!, blue()),
    120,
    50,
    { labelPadding: pad(18, 20, 14, 20) },
  ),
  simple(
    'flow.loop_limit_end',
    'Loop Limit (end)',
    'loopEnd',
    (o) => G.geoLoopLimitEnd(o.width!, o.height!, blue()),
    120,
    50,
    { labelPadding: pad(14, 20, 18, 20) },
  ),
  {
    id: 'flow.annotation',
    family: ['flow'],
    kind: 'N',
    label: 'Annotation',
    icon: 'note',
    create: (canvas: Canvas, options: CreateOptions = {}, explicit?: string) => {
      const h = options.height ?? 70
      const w = options.width ?? 140
      const bracket = G.geoAnnotationBracket(h)
      const text = makeText(explicit ?? options.label ?? 'Comment', 16, 8, w - 20, h - 16, {
        fontSize: 14,
        textAlign: 'left',
      })
      const hit = new Rect({
        left: 0,
        top: 0,
        width: w,
        height: h,
        fill: 'transparent',
        stroke: '',
        selectable: false,
        evented: false,
      })
      return addCompoundNode(canvas, [hit, bracket, text], options, 'flow.annotation')
    },
  },
  {
    id: 'flow.branch_label',
    family: ['flow'],
    kind: 'L',
    label: 'Branch label',
    icon: 'pill',
    create: (canvas, options = {}, explicit) =>
      addLabeledShape(
        canvas,
        G.geoPill(options.width ?? 56, options.height ?? 28, G.pairStyle(THEME.grey)),
        options,
        explicit ?? options.label ?? 'Yes',
        'flow.branch_label',
        12,
      ),
  },
  {
    id: 'flow.swimlane',
    family: ['flow'],
    kind: 'C',
    label: 'Swimlane',
    palette: false,
    create: (canvas, options = {}) => addVerticalSwimlaneShape(canvas, options),
  },
  {
    id: 'flow.subgraph',
    family: ['flow'],
    kind: 'C',
    label: 'Subgraph',
    create: (canvas, options = {}, explicit) =>
      addFrameNode(canvas, explicit ?? options.label ?? 'Group', options, 'flow.subgraph', true),
  },
  // Connector presets (K) — create is a no-op marker; placement uses edgeStyle
  edge('flow.arrow', 'Directed arrow', 'filled'),
  edge('flow.line', 'Undirected line', 'none'),
  edge('flow.dashed', 'Dashed connector', 'open', [6, 4]),
]

function edge(id: string, label: string, _end: string, _dash?: number[]): ComponentDef {
  return {
    id,
    family: ['flow'],
    kind: 'K',
    label,
    icon: 'connector',
    edgeStyle: id,
    create: () => {
      // K items are started via connector tool / edge catalog, not dropped as nodes.
      return null
    },
  }
}

// silence unused import if tree-shaken
void Textbox

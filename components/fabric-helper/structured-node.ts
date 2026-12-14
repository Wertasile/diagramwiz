/**
 * Declarative section/column → CompSpec compiler for design-frame diagram nodes.
 * ERD tables (and future families) emit CompSpec trees without hand-nesting layout.
 */
import type { CompSpec, CompStyle, CompMeta } from '@/components/fabric-helper/design-composition'
import type { TextSizing } from '@/components/fabric-helper/text-sizing'
import { getActiveGridSize, snapToGrid } from '@/components/fabric-helper/grid-snap'

export type StructuredColumnWidth =
  | { mode: 'fixed'; px: number }
  | { mode: 'fill' }

export type StructuredColumn = {
  id: string
  width: StructuredColumnWidth
  textSizing?: TextSizing
  align?: 'left' | 'center' | 'right'
  fontSize?: number
  fontWeight?: string | number
  meta?: CompMeta
  /** Seed width for fill columns before layout assigns fill. */
  seedWidth?: number
}

export type StructuredSection =
  | {
      id: string
      role: string
      name?: string
      kind: 'header'
      style?: CompStyle
      textStyle?: CompStyle
      meta?: CompMeta
    }
  | {
      id: string
      role: string
      name?: string
      kind: 'rows'
      columns: StructuredColumn[]
      style?: CompStyle
      meta?: CompMeta
      /** Show trailing add-row control bar. */
      showAddRow?: boolean
      addRowRole?: string
      addRowMeta?: CompMeta
    }

export type StructuredNodeDef = {
  name?: string
  role?: string
  minWidth: number
  maxWidth?: number
  style?: CompStyle
  sections: StructuredSection[]
  meta?: CompMeta
}

export type StructuredRowData = Record<string, string | undefined>

export type StructuredNodeData = {
  headerText?: string
  rows?: StructuredRowData[]
}

/** Diagram-mode size snap (falls back to 20 when grid is inactive/1px design grid). */
export function diagramSnapSize(n: number, min = 0): number {
  const raw = getActiveGridSize()
  const size = raw > 1 ? raw : 20
  return Math.max(min, snapToGrid(n, size))
}

/** Ceil to next diagram grid step (for hug heights). */
export function diagramCeilSize(n: number, min = 0): number {
  const raw = getActiveGridSize()
  const size = raw > 1 ? raw : 20
  if (n <= min) return min
  return Math.max(min, Math.ceil(n / size) * size)
}

export function makeStructuredRowSpec(
  columns: StructuredColumn[],
  cells: StructuredRowData,
  index: number,
  opts?: {
    role?: string
    name?: string
    minHeight?: number
    meta?: CompMeta
    lockedPart?: boolean
    ink?: string
  }
): CompSpec {
  const minHeight = opts?.minHeight ?? 28
  const ink = opts?.ink ?? '#1B2B48'
  const children: CompSpec[] = []
  columns.forEach((col, colIndex) => {
    if (colIndex > 0) {
      children.push({
        type: 'rect',
        role: `col-divider-${index}-${colIndex}`,
        name: 'Column Divider',
        lockedPart: true,
        style: {
          width: 1,
          height: minHeight - 8,
          fill: ink,
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 0.28,
        },
        axisSize: {
          widthMode: 'fixed',
          heightMode: 'fill',
          minWidth: 1,
          maxWidth: 1,
          minHeight: minHeight - 10,
        },
        meta: {
          structuredColumnDivider: true,
          structuredRowIndex: index,
        },
      })
    }
    const fixedPx = col.width.mode === 'fixed' ? col.width.px : null
    const w = fixedPx ?? col.seedWidth ?? 120
    const text = cells[col.id] ?? ''
    children.push({
      type: 'textbox' as const,
      role: `${col.id}-${index}`,
      name: `${col.id} ${index + 1}`,
      text,
      sizing: col.textSizing ?? (fixedPx != null ? 'fixed' : 'grow-height'),
      lockedPart: opts?.lockedPart ?? true,
      verticalAlign: 'top',
      // Fill/name columns clip so long tokens cannot paint into neighbors.
      ...(fixedPx == null ? { clipContent: true as const } : {}),
      style: {
        fontSize: col.fontSize ?? 11,
        fontWeight: col.fontWeight ?? 'normal',
        textAlign: col.align ?? (fixedPx != null ? 'center' : 'left'),
        fill: ink,
        width: w,
        height: minHeight - 6,
      },
      axisSize:
        fixedPx != null
          ? {
              widthMode: 'fixed' as const,
              heightMode: 'hug' as const,
              minWidth: fixedPx,
              maxWidth: fixedPx,
              minHeight: minHeight - 6,
            }
          : {
              widthMode: 'fill' as const,
              heightMode: 'hug' as const,
              minHeight: minHeight - 6,
            },
      meta: {
        ...(col.meta ?? {}),
        structuredColumnId: col.id,
        structuredRowIndex: index,
      },
    })
  })

  return {
    type: 'frame',
    role: opts?.role ?? `row-${index}`,
    name: opts?.name ?? `Row ${index + 1}`,
    lockedPart: opts?.lockedPart ?? true,
    layout: {
      mode: 'row',
      // Gap keeps name text off the column dividers.
      gapX: 8,
      paddingTop: 4,
      paddingBottom: 4,
      paddingLeft: 8,
      paddingRight: 8,
      widthMode: 'fill',
      heightMode: 'hug',
      // Top-align so wrapped name rows don't vertically center key/type.
      align: 'start',
      justify: 'start',
      showGridLines: false,
      clipContent: true,
    },
    style: {
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      width: 200,
      height: minHeight,
    },
    axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight },
    meta: {
      ...(opts?.meta ?? {}),
      structuredRowIndex: index,
    },
    children,
  }
}

/** Compact + control — nest under a node with `skipAutoLayout` and position outside the stroke. */
export function makeAddRowControlSpec(
  role: string,
  meta?: CompMeta,
  stroke = '#4A6FA5'
): CompSpec {
  const size = 18
  return {
    type: 'frame',
    role,
    name: 'Add Row',
    lockedPart: true,
    layout: {
      mode: 'column',
      align: 'center',
      justify: 'center',
      widthMode: 'fixed',
      heightMode: 'fixed',
      showGridLines: false,
      clipContent: false,
    },
    style: {
      fill: '#FFFFFF',
      stroke,
      strokeWidth: 1.25,
      rx: size / 2,
      width: size,
      height: size,
    },
    axisSize: {
      widthMode: 'fixed',
      heightMode: 'fixed',
      minWidth: size,
      maxWidth: size,
      minHeight: size,
      maxHeight: size,
    },
    meta: { ...(meta ?? {}), structuredAddRow: true },
    children: [
      {
        type: 'textbox',
        name: 'Add Glyph',
        text: '+',
        sizing: 'fixed',
        lockedPart: true,
        style: {
          fontSize: 14,
          fontWeight: '600',
          textAlign: 'center',
          fill: stroke,
          width: size - 4,
          height: size - 4,
        },
        axisSize: {
          widthMode: 'fixed',
          heightMode: 'fixed',
          minWidth: size - 4,
          maxWidth: size - 4,
          minHeight: size - 4,
          maxHeight: size - 4,
        },
        meta: { structuredControlGlyph: true, editable: false },
      },
    ],
  }
}

function makeAddRowBarSpec(
  role: string,
  meta?: CompMeta,
  stroke = '#4A6FA5'
): CompSpec {
  return {
    type: 'frame',
    role: `${role}Bar`,
    name: 'Add Row Bar',
    lockedPart: true,
    layout: {
      mode: 'row',
      justify: 'end',
      align: 'center',
      widthMode: 'fill',
      heightMode: 'hug',
      paddingTop: 2,
      paddingBottom: 2,
      paddingRight: 6,
      paddingLeft: 6,
      showGridLines: false,
      clipContent: false,
    },
    style: { fill: 'transparent', stroke: 'transparent', strokeWidth: 0, width: 160, height: 22 },
    axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 22 },
    meta: { ...(meta ?? {}), structuredAddRowBar: true },
    children: [makeAddRowControlSpec(role, meta, stroke)],
  }
}

/** Compile a structured node definition + data into a root CompSpec. */
export function structuredNodeToCompSpec(
  def: StructuredNodeDef,
  data: StructuredNodeData = {}
): CompSpec {
  const minWidth = diagramSnapSize(def.minWidth, def.minWidth)
  const maxWidth = def.maxWidth != null ? diagramSnapSize(def.maxWidth) : undefined
  const seedWidth = Math.min(maxWidth ?? minWidth + 40, Math.max(minWidth, minWidth + 20))
  const headerText = data.headerText ?? 'Table'
  const rows = data.rows ?? []

  const children: CompSpec[] = def.sections.map((section) => {
    if (section.kind === 'header') {
      return {
        type: 'frame' as const,
        role: section.role,
        name: section.name ?? 'Header',
        lockedPart: true,
        layout: {
          mode: 'column' as const,
          gapY: 0,
          paddingTop: 6,
          paddingBottom: 6,
          paddingLeft: 8,
          paddingRight: 8,
          widthMode: 'fill' as const,
          heightMode: 'hug' as const,
          align: 'center' as const,
          justify: 'center' as const,
          showGridLines: false,
          clipContent: false,
        },
        style: {
          fill: '#d6e4f7',
          stroke: 'transparent',
          strokeWidth: 0,
          width: seedWidth,
          height: 40,
          ...(section.style ?? {}),
        },
        axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 32 },
        meta: section.meta,
        children: [
          {
            type: 'textbox' as const,
            role: `${section.role}Text`,
            name: 'Title',
            text: headerText,
            sizing: 'grow-height' as const,
            lockedPart: true,
            style: {
              fontSize: 13,
              fontWeight: 'bold',
              textAlign: 'center',
              fill: '#1B2B48',
              width: seedWidth - 16,
              height: 22,
              ...(section.textStyle ?? {}),
            },
            axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 18 },
            meta: { structuredHeaderText: true },
          },
        ],
      }
    }

    const stroke =
      typeof def.style?.stroke === 'string' ? def.style.stroke : '#4A6FA5'
    // No horizontal row dividers — they used the table stroke (blue) and only
    // existed between rows created at build time, so added rows looked inconsistent.
    const rowChildren: CompSpec[] = rows.map((row, index) =>
      makeStructuredRowSpec(section.columns, row, index, {
        role: `row-${section.role}-${index}`,
        name: `Row ${index + 1}`,
        meta: { structuredBodyRole: section.role, erdTableRole: 'row' },
      })
    )
    if (section.showAddRow) {
      rowChildren.push(
        makeAddRowBarSpec(
          section.addRowRole ?? `addRow-${section.role}`,
          { ...(section.addRowMeta ?? {}), structuredAddRowBar: true },
          stroke
        )
      )
    }

    return {
      type: 'frame' as const,
      role: section.role,
      name: section.name ?? 'Body',
      lockedPart: true,
      layout: {
        mode: 'column' as const,
        gapY: 0,
        paddingTop: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        paddingRight: 0,
        widthMode: 'fill' as const,
        heightMode: 'hug' as const,
        align: 'stretch' as const,
        justify: 'start' as const,
        showGridLines: false,
        clipContent: false,
      },
      style: {
        fill: '#FFFFFF',
        stroke: 'transparent',
        strokeWidth: 0,
        width: seedWidth,
        height: 40,
        ...(section.style ?? {}),
      },
      axisSize: { widthMode: 'fill', heightMode: 'hug', minHeight: 28 },
      meta: section.meta,
      children: rowChildren,
    }
  })

  return {
    type: 'frame',
    role: def.role ?? 'structuredRoot',
    name: headerText || def.name || 'Structured Node',
    layout: {
      mode: 'column',
      gapX: 0,
      gapY: 0,
      paddingTop: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      paddingRight: 0,
      // Fixed width so nested row `fill` columns share remaining space (no spill).
      widthMode: 'fixed',
      heightMode: 'hug',
      minWidth,
      maxWidth: maxWidth ?? null,
      align: 'stretch',
      justify: 'start',
      showGridLines: false,
      clipContent: true,
    },
    style: {
      fill: '#FFFFFF',
      stroke: '#4A6FA5',
      strokeWidth: 2,
      rx: 0,
      width: seedWidth,
      height: 80,
      ...(def.style ?? {}),
    },
    meta: def.meta,
    // No header/body horizontal divider — header fill already separates sections.
    children,
  }
}

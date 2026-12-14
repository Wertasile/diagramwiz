/**
 * Flowchart insert API.
 *
 * Thin, categorised surface over `diagram-node-library.ts`. Keeps the existing
 * `FLOWCHART_ADDERS` / `isFlowchartId` contract used by the Shapes sidebar,
 * cursor placement, and connector quick-add. Every symbol goes through
 * `createFlowchartNode`, so nodes stay `flowchartNode`-tagged and connectable.
 */

import type { Canvas } from 'fabric'
import type { ShapeOptions } from './object-utils'
import {
  DIAGRAM_ADDERS,
  DIAGRAM_SYMBOLS,
  addDiagramSymbol,
  type DiagramNodeOptions,
} from './diagram-node-library'

export {
  DIAGRAM_CATEGORY_LABELS,
  DIAGRAM_CATEGORY_ORDER,
  DIAGRAM_SYMBOLS,
  SHAPEKIND_TO_SYMBOL_KEY,
  addBySymbolKey,
  isDiagramSymbolId,
  parseSymbolKey,
  toSymbolKey,
  type DiagramId,
  type ParsedSymbolKey,
} from './diagram-node-library'

type FlowchartAdder = (canvas: Canvas, options?: ShapeOptions) => unknown

const flowchartAdders = DIAGRAM_ADDERS.flowchart
const flowchartSymbols = DIAGRAM_SYMBOLS.flowchart

/** Wrap a library adder so callers can keep passing plain ShapeOptions. */
const wrap =
  (id: string): FlowchartAdder =>
  (canvas, options = {}) =>
    flowchartAdders[id](canvas, options as DiagramNodeOptions)

// ---------------------------------------------------------------------------
// Core flowchart (existing sidebar set)
// ---------------------------------------------------------------------------

export const addProcess = wrap('process')
export const addDecision = wrap('decision')
export const addTerminator = wrap('terminator')
export const addInputOutput = wrap('inputOutput')
export const addDocument = wrap('document')
export const addDatabase = wrap('database')
export const addManualInput = wrap('manualInput')
export const addPreparation = wrap('preparation')
export const addConnector = wrap('connector')
export const addDelay = wrap('delay')
export const addLogicalOR = wrap('logicalOR')
export const addLogicalAND = wrap('logicalAND')
export const addYES = wrap('yes')
export const addNO = wrap('no')

// ---------------------------------------------------------------------------
// Extended flowchart symbols (from DiagramWiz palette)
// ---------------------------------------------------------------------------

export const addSubroutine = wrap('subroutine')
export const addStoredData = wrap('storedData')
export const addMultiDocument = wrap('multiDocument')
export const addManualFile = wrap('manualFile')
export const addOffPageConnector = wrap('offPageConnector')
export const addMerge = wrap('merge')
export const addExtract = wrap('extract')
export const addInternalStorage = wrap('internalStorage')
export const addDisplay = wrap('display')
export const addAnnotation = wrap('annotation')
export const addCloud = wrap('cloud')
export const addJunction = wrap('junction')

// ---------------------------------------------------------------------------
// Registry — every flowchart symbol key is a valid sidebar / placement id
// ---------------------------------------------------------------------------

export type FlowchartId = keyof typeof flowchartSymbols

/** Insert by id (used by placement + sidebar). */
export const FLOWCHART_ADDERS: Record<FlowchartId, FlowchartAdder> = Object.fromEntries(
  (Object.keys(flowchartSymbols) as FlowchartId[]).map((id) => [id, wrap(id)])
) as Record<FlowchartId, FlowchartAdder>

export const isFlowchartId = (id: string): id is FlowchartId => id in FLOWCHART_ADDERS

/** Human-readable label for a flowchart symbol (sidebar / layers). */
export const getFlowchartLabel = (id: FlowchartId): string =>
  flowchartSymbols[id]?.label || id

/** Ordered ids for building the insert menu (core first, then extended). */
export const FLOWCHART_SIDEBAR_ORDER: FlowchartId[] = [
  // Core
  'process',
  'decision',
  'terminator',
  'inputOutput',
  'document',
  'database',
  'manualInput',
  'preparation',
  'connector',
  'delay',
  'logicalOR',
  'logicalAND',
  'yes',
  'no',
  // Extended
  'subroutine',
  'storedData',
  'multiDocument',
  'manualFile',
  'offPageConnector',
  'merge',
  'extract',
  'internalStorage',
  'display',
  'annotation',
  'cloud',
  'junction',
]

/** Escape hatch: insert any DiagramWiz flowchart symbol with full options. */
export const addFlowchartSymbol = (
  canvas: Canvas,
  id: FlowchartId,
  options: DiagramNodeOptions = {},
  label?: string
) => addDiagramSymbol(canvas, 'flowchart', id, options, label)

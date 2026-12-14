/**
 * ERD table public API — design-frame implementation lives in families/erd/erd-table-node.
 * Re-exports keep existing imports (PlaygroundShell, canvas-io, bake-dimensions) stable.
 */
export {
  addErdTableRow,
  attachERDTableBehavior,
  bakeErdTableScale,
  createERDTable,
  createErdTableNode,
  enterErdTableTextEdit,
  ERD_TABLE_DEFAULT_VARIANT,
  ERD_TABLE_VARIANTS,
  getERDCell,
  getERDTableCellAnchor,
  isERDTable,
  isLegacyErdTableGroup,
  lockErdTableChildren,
  reflowERDTable,
  reflowErdTableNode,
  reflowErdTableNodeDeferred,
  removeErdTableRow,
  setErdPlusVisible,
  setErdTableVariant,
  setupErdTableEditing,
  updateERDTableCell,
  type CreateErdTableOptions,
  type ErdTableNode,
  type ErdTableVariantId,
  type ERDTableCellKind,
  type ERDTableKey,
  type ERDTableRow,
} from './families/erd/erd-table-node'

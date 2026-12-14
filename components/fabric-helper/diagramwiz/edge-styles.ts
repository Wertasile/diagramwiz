import type { HeadKind } from '../connectors/elbow-connector'

export type EdgeStyle = {
  id: string
  startHead: HeadKind
  endHead: HeadKind
  dash: number[] | null
  label?: string
}

/** Spec §6.2 edge component → line style. */
export const EDGE_STYLES: Record<string, EdgeStyle> = {
  'flow.arrow': { id: 'flow.arrow', startHead: 'none', endHead: 'filled', dash: null },
  'flow.line': { id: 'flow.line', startHead: 'none', endHead: 'none', dash: null },
  'flow.dashed': { id: 'flow.dashed', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'cls.association': { id: 'cls.association', startHead: 'none', endHead: 'none', dash: null },
  'cls.directed_association': {
    id: 'cls.directed_association',
    startHead: 'none',
    endHead: 'open',
    dash: null,
  },
  'cls.dependency': { id: 'cls.dependency', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'cls.generalization': {
    id: 'cls.generalization',
    startHead: 'none',
    endHead: 'hollow_triangle',
    dash: null,
  },
  'cls.realization': {
    id: 'cls.realization',
    startHead: 'none',
    endHead: 'hollow_triangle',
    dash: [5, 3],
  },
  'cls.aggregation': {
    id: 'cls.aggregation',
    startHead: 'none',
    endHead: 'hollow_diamond',
    dash: null,
  },
  'cls.composition': {
    id: 'cls.composition',
    startHead: 'none',
    endHead: 'filled_diamond',
    dash: null,
  },
  'arch.flow': { id: 'arch.flow', startHead: 'none', endHead: 'filled', dash: null },
  'arch.bidirectional': {
    id: 'arch.bidirectional',
    startHead: 'filled',
    endHead: 'filled',
    dash: null,
  },
  'arch.dependency': { id: 'arch.dependency', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'arch.event_link': { id: 'arch.event_link', startHead: 'none', endHead: 'filled', dash: [2, 3] },
  'arch.request_response': {
    id: 'arch.request_response',
    startHead: 'none',
    endHead: 'filled',
    dash: null,
  },
  'blk.arrow': { id: 'blk.arrow', startHead: 'none', endHead: 'filled', dash: null },
  'blk.bidirectional': {
    id: 'blk.bidirectional',
    startHead: 'filled',
    endHead: 'filled',
    dash: null,
  },
  'blk.line': { id: 'blk.line', startHead: 'none', endHead: 'none', dash: null },
  'blk.dependency': { id: 'blk.dependency', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'blk.bus': { id: 'blk.bus', startHead: 'none', endHead: 'none', dash: null },
  'st.transition': { id: 'st.transition', startHead: 'none', endHead: 'open', dash: null },
  'c4.relationship': { id: 'c4.relationship', startHead: 'none', endHead: 'filled', dash: null },
  'evm.link': { id: 'evm.link', startHead: 'none', endHead: 'filled', dash: null },
  'gantt.dependency': { id: 'gantt.dependency', startHead: 'none', endHead: 'filled', dash: null },
  'req.contains': { id: 'req.contains', startHead: 'circle_plus', endHead: 'none', dash: null },
  'req.derives': { id: 'req.derives', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'req.satisfies': { id: 'req.satisfies', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'req.verifies': { id: 'req.verifies', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'req.refines': { id: 'req.refines', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'req.traces': { id: 'req.traces', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'req.copies': { id: 'req.copies', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'uc.association': { id: 'uc.association', startHead: 'none', endHead: 'none', dash: null },
  'uc.include': { id: 'uc.include', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'uc.extend': { id: 'uc.extend', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'uc.generalization': {
    id: 'uc.generalization',
    startHead: 'none',
    endHead: 'hollow_triangle',
    dash: null,
  },
  'erd.relationship_line': {
    id: 'erd.relationship_line',
    startHead: 'cf_one',
    endHead: 'cf_zero_many',
    dash: null,
  },
  'erd.chen_line': { id: 'erd.chen_line', startHead: 'none', endHead: 'none', dash: null },
  'mm.branch_link': { id: 'mm.branch_link', startHead: 'none', endHead: 'none', dash: null },
  'mm.crosslink': { id: 'mm.crosslink', startHead: 'none', endHead: 'open', dash: [4, 3] },
  'git.edge': { id: 'git.edge', startHead: 'none', endHead: 'none', dash: null },
  'tl.relation': { id: 'tl.relation', startHead: 'none', endHead: 'filled', dash: null },
  'tree.connector': { id: 'tree.connector', startHead: 'none', endHead: 'none', dash: null },
  'seq.msg_sync': { id: 'seq.msg_sync', startHead: 'none', endHead: 'filled', dash: null },
  'seq.msg_async': { id: 'seq.msg_async', startHead: 'none', endHead: 'open', dash: null },
  'seq.msg_return': { id: 'seq.msg_return', startHead: 'none', endHead: 'open', dash: [6, 4] },
  'seq.msg_self': { id: 'seq.msg_self', startHead: 'none', endHead: 'filled', dash: null },
  'seq.msg_create': { id: 'seq.msg_create', startHead: 'none', endHead: 'open', dash: [6, 4] },
  'seq.msg_found': { id: 'seq.msg_found', startHead: 'dot', endHead: 'filled', dash: null },
  'seq.msg_lost': { id: 'seq.msg_lost', startHead: 'none', endHead: 'dot', dash: null },
  'cyn.transition': { id: 'cyn.transition', startHead: 'none', endHead: 'open', dash: [5, 3] },
  'wm.link': { id: 'wm.link', startHead: 'none', endHead: 'none', dash: null },
}

export function getEdgeStyle(id: string): EdgeStyle | null {
  return EDGE_STYLES[id] ?? null
}

/** Connector palette entries (K presets grouped). */
export const CONNECTOR_PRESET_IDS = [
  'flow.arrow',
  'flow.line',
  'flow.dashed',
  'cls.generalization',
  'cls.realization',
  'cls.aggregation',
  'cls.composition',
  'cls.dependency',
  'cls.association',
  'cls.directed_association',
  'erd.relationship_line',
  'erd.chen_line',
  'uc.include',
  'uc.extend',
  'uc.generalization',
  'st.transition',
  'c4.relationship',
  'seq.msg_sync',
  'seq.msg_async',
  'seq.msg_return',
  'req.contains',
] as const

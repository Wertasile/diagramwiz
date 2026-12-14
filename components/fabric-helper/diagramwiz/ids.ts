import type { FamilyId } from './types'

/** Map legacy / alternate ids → canonical `family.component` ids. */
export const COMPONENT_ALIASES: Record<string, string> = {
  // Bare flowchart keys
  process: 'flow.process',
  decision: 'flow.decision',
  terminator: 'flow.terminator',
  inputOutput: 'flow.io',
  document: 'flow.document',
  database: 'flow.database',
  manualInput: 'flow.manual_input',
  preparation: 'flow.preparation',
  connector: 'flow.on_page_connector',
  delay: 'flow.delay',
  logicalOR: 'flow.or',
  logicalAND: 'flow.summing_junction',
  subroutine: 'flow.predefined_process',
  storedData: 'flow.stored_data',
  multiDocument: 'flow.multi_document',
  manualFile: 'flow.manual_operation',
  offPageConnector: 'flow.off_page_connector',
  merge: 'flow.merge',
  extract: 'flow.extract',
  internalStorage: 'flow.internal_storage',
  display: 'flow.display',
  annotation: 'flow.annotation',
  cloud: 'shared.cloud',
  junction: 'st.junction',
  yes: 'flow.branch_label',
  no: 'flow.branch_label',

  // Colon-style diagram:symbol (old sidebar)
  'flowchart:process': 'flow.process',
  'flowchart:decision': 'flow.decision',
  'flowchart:terminator': 'flow.terminator',
  'flowchart:inputOutput': 'flow.io',
  'flowchart:document': 'flow.document',
  'flowchart:database': 'flow.database',
  'flowchart:manualInput': 'flow.manual_input',
  'flowchart:preparation': 'flow.preparation',
  'flowchart:connector': 'flow.on_page_connector',
  'flowchart:delay': 'flow.delay',
  'flowchart:subroutine': 'flow.predefined_process',
  'flowchart:storedData': 'flow.stored_data',
  'flowchart:multiDocument': 'flow.multi_document',
  'flowchart:manualFile': 'flow.manual_operation',
  'flowchart:offPageConnector': 'flow.off_page_connector',
  'flowchart:merge': 'flow.merge',
  'flowchart:extract': 'flow.extract',
  'flowchart:internalStorage': 'flow.internal_storage',
  'flowchart:display': 'flow.display',
  'flowchart:annotation': 'flow.annotation',
  'flowchart:cloud': 'shared.cloud',
  'flowchart:junction': 'st.junction',
  'flowchart:logicalOR': 'flow.or',
  'flowchart:logicalAND': 'flow.summing_junction',
  'flowchart:yes': 'flow.branch_label',
  'flowchart:no': 'flow.branch_label',

  // Old DiagramId:symbol → new
  'class:classBox': 'cls.class',
  'class:classAttrs': 'cls.class_attrs',
  'class:abstractClass': 'cls.abstract_class',
  'class:interface': 'cls.interface',
  'class:interfaceAttrs': 'cls.interface_attrs',
  'class:enum': 'cls.enumeration',
  'class:enumLiterals': 'cls.enumeration_literals',
  'class:dataType': 'cls.data_type',
  'class:simpleClass': 'cls.simple_class',

  'sequence:participant': 'seq.participant',
  'sequence:actor': 'seq.actor',
  'sequence:database': 'seq.database',
  'sequence:activation': 'seq.activation',
  'sequence:lifeline': 'seq.lifeline',
  'sequence:note': 'seq.note',
  'entityRelationship:entity': 'erd.entity',
  'entityRelationship:weakEntity': 'erd.weak_entity',
  'entityRelationship:attribute': 'erd.attribute',
  'entityRelationship:keyAttribute': 'erd.key_attribute',
  'entityRelationship:relationship': 'erd.relationship',
  'entityRelationship:associativeEntity': 'erd.associative_entity',

  'state:node': 'st.node',
  'state:entry_point': 'st.entry_point',
  'state:exit_point': 'st.exit_point',
  'state:junction': 'st.junction',
  'state:initial': 'st.initial',
  'state:final': 'st.final',
  'state:choice': 'st.choice',
  'state:composite': 'st.composite',
  'state:horizontal_fork_join': 'st.horizontal_fork_join',
  'state:vertical_fork_join': 'st.vertical_fork_join',
  'state:shallow_history': 'st.shallow_history',
  'state:deep_history': 'st.deep_history',

  'usecase:actor': 'uc.actor',
  'usecase:useCase': 'uc.use_case',
  'usecase:useCaseExtend': 'uc.use_case_extend',
  'usecase:OvalContainer': 'uc.oval_container',
  'usecase:RectangleContainer': 'uc.rectangle_container',

  'componentDeployment:componentNode': 'cmpnt_dply.component_node',
  'componentDeployment:componentNodeAlt': 'cmpnt_dply.component_node_alt',
  'componentDeployment:providedInterface': 'cmpnt_dply.provided_interface',
  'componentDeployment:requiredInterface': 'cmpnt_dply.required_interface',
  'componentDeployment:assembly': 'cmpnt_dply.assembly',
  'componentDeployment:start': 'cmpnt_dply.start',
  'componentDeployment:node': 'cmpnt_dply.node',
  'componentDeployment:artifact': 'cmpnt_dply.artifact',

  'c4:person': 'c4.person',
  'c4:system': 'c4.software_system',
  'c4:container': 'c4.container',
  'c4:component': 'c4.component',
  'c4:ui': 'c4.ui',
  'c4:database': 'c4.database',
  'c4:directory': 'c4.directory',
  'c4:backend': 'c4.backend',
  'c4:infrastructure_node': 'c4.infrastructure_node',

  'architecture:database': 'arch.database',
  'architecture:cloud': 'arch.cloud',
  'useCase:actor': 'uc.actor',
  'useCase:useCase': 'uc.use_case',
  'mindmap:root': 'mm.root',
  'zenUML:participant': 'zen.participant',
}

/** Old DiagramId → FamilyId */
export const DIAGRAM_TO_FAMILY: Record<string, FamilyId> = {
  flowchart: 'flow',
  class: 'cls',
  sequence: 'seq',
  entityRelationship: 'erd',
  state: 'st',
  componentDeployment: 'cmpnt_dply',
  mindmap: 'mm',
  architecture: 'arch',
  block: 'blk',
  c4: 'c4',
  cynefin: 'cyn',
  eventModeling: 'evm',
  gantt: 'gantt',
  git: 'git',
  ishikawa: 'ish',
  kanban: 'kan',
  packet: 'pkt',
  pie: 'pie',
  quadrant: 'quad',
  radar: 'radar',
  railroadABNF: 'rr',
  railroadEBNF: 'rr',
  railroadIR: 'rr',
  railroadPEG: 'rr',
  requirement: 'req',
  sankey: 'snk',
  timeline: 'tl',
  treeView: 'tree',
  treemap: 'tmap',
  useCase: 'uc',
  userJourney: 'ujm',
  venn: 'venn',
  wardleyMaps: 'wm',
  xy: 'xy',
  zenUML: 'zen',
}

export function resolveComponentId(id: string): string {
  if (COMPONENT_ALIASES[id]) return COMPONENT_ALIASES[id]
  // flowchart:foo already handled; try diagram:symbol → family.symbol heuristic
  const colon = id.indexOf(':')
  if (colon > 0) {
    const diagram = id.slice(0, colon)
    const symbol = id.slice(colon + 1)
    const family = DIAGRAM_TO_FAMILY[diagram]
    if (family) {
      const snake = symbol.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '')
      return `${family}.${snake}`
    }
  }
  return id
}

export function isCanonicalComponentId(id: string): boolean {
  return /^[a-z]+\.[a-z0-9_]+$/i.test(id)
}

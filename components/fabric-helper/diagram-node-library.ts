/**
 * DiagramWiz - reusable Fabric.js diagram symbol library.
 *
 * Integration assumptions:
 *   - `./object-utils` exports `addObjectToCanvas`, `DEFAULT_SHAPE_OPTIONS`, and `ShapeOptions`.
 *   - `./flowchart-node` exports `createFlowchartNode(shape, config)` and groups a base shape + label.
 *   - Fabric.js v6-style named imports are available from `fabric`.
 *
 * This is a symbol palette, not an auto-layout engine. Symbols are independently
 * draggable. Connections/relationships should be modelled as separate connector
 * objects so DiagramWiz can later add endpoint snapping, routing, and reattachment.
 */

// THESE ARE THE SYMBOLS THAT ARE USED IN THE DIAGRAM WIZARD i.e. THE SYMBOLS THAT ARE DISPLAYED IN THE INSERT MENU

import {
  Canvas,
  Circle,
  Ellipse,
  Group,
  Line,
  Path,
  Polygon,
  Rect,
  Textbox,
  Triangle,
} from 'fabric'
import { addObjectToCanvas, DEFAULT_SHAPE_OPTIONS, type ShapeOptions } from './object-utils'
import { createFlowchartNode } from './flowchart-node'
import { styleFromPair, THEME } from './diagramwiz/theme'
import { VIEWPORT_SIZE_SCALE } from '@/components/fabric-helper/viewport'
import {
  addByComponentId,
  getComponent,
  isDiagramwizId,
  SHAPEKIND_TO_COMPONENT_ID,
  resolveComponentId,
} from './diagramwiz/registry'

const themedBase = () => ({
  ...DEFAULT_SHAPE_OPTIONS,
  ...styleFromPair(THEME.blue),
  originX: 'left' as const,
  originY: 'top' as const,
  strokeUniform: true,
})

type Geometry =
  | 'rect' | 'roundRect' | 'pill' | 'diamond' | 'hexagon' | 'parallelogram'
  | 'parallelogramReverse' | 'trapezoid' | 'triangle' | 'invertedTriangle'
  | 'circle' | 'ellipse' | 'cylinder' | 'document' | 'delay' | 'subroutine'
  | 'cloud' | 'note' | 'wedge' | 'hourglass' | 'leftBrace' | 'rightBrace'
  | 'actor' | 'forkJoin' | 'storedData' | 'manualFile' | 'multidocument' | 'pentagon'

export type DiagramNodeOptions = ShapeOptions & {
  width?: number
  height?: number
  fontSize?: number
  left?: number
  top?: number
  label?: string
}

// THESE ARE THE CATEGORIES OF MODELLING SUCH AS UML AS MORE
export type DiagramCategory = 'general' | 'uml' | 'c4' | 'erd' | 'math' | 'ux' | 'tree'

// ALL DIAGRAMS THAT ARE AVAILABLE IN THE DIAGRAM WIZARD
export type DiagramId =
  | 'flowchart' | 'class' | 'sequence' | 'entityRelationship' | 'state' | 'mindmap' | 'componentDeployment'
  | 'architecture' | 'block' | 'c4' | 'cynefin' | 'eventModeling' | 'gantt' | 'git'
  | 'ishikawa' | 'kanban' | 'packet' | 'pie' | 'quadrant' | 'radar'
  | 'railroadABNF' | 'railroadEBNF' | 'railroadIR' | 'railroadPEG' | 'requirement'
  | 'sankey' | 'timeline' | 'treeView' | 'treemap' | 'useCase' | 'userJourney' | 'venn'
  | 'wardleyMaps' | 'xy' | 'zenUML'

// THE TYPE OF THE DIAGRAM ADDER FUNCTION
export type DiagramAdder = (
  canvas: Canvas,
  options?: DiagramNodeOptions,
  label?: string,
) => unknown

export interface SymbolDefinition {
  geometry: Geometry
  label: string
  width: number
  height: number
  fontSize?: number
  shapeKind?: string
}

const sz = (n: number) => Math.round(n * VIEWPORT_SIZE_SCALE)

const def = (
  geometry: Geometry,
  label: string,
  width = 220,
  height = 104,
  shapeKind?: string,
  fontSize = 18,
): SymbolDefinition => ({
  geometry,
  label,
  width: sz(width),
  height: sz(height),
  shapeKind,
  fontSize: sz(fontSize),
})

const rect = (label: string, width = 220, height = 104, shapeKind?: string) => def('rect', label, width, height, shapeKind)
const round = (label: string, width = 220, height = 104, shapeKind?: string) => def('roundRect', label, width, height, shapeKind)
const ellipse = (label: string, width = 220, height = 110, shapeKind?: string) => def('ellipse', label, width, height, shapeKind)
const diamond = (label: string, width = 180, height = 150, shapeKind?: string) => def('diamond', label, width, height, shapeKind)
const circle = (label: string, diameter = 80, shapeKind?: string) => def('circle', label, diameter, diameter, shapeKind)

/** Palette definitions. Keys become IDs in the DiagramWiz insert menu. */
export const DIAGRAM_SYMBOLS: Record<DiagramId, Record<string, SymbolDefinition>> = {
  flowchart: {
    process: rect('Process', 200, 100, 'process'),
    decision: diamond('Decision', 180, 160, 'decision'),
    terminator: def('pill', 'Start / End', 220, 100, 'terminator'),
    inputOutput: def('parallelogram', 'Input / Output', 210, 100, 'inputOutput'),
    document: def('document', 'Document', 200, 130, 'document'),
    database: def('cylinder', 'Database', 180, 140, 'database'),
    manualInput: def('parallelogramReverse', 'Manual Input', 210, 100, 'manualInput'),
    preparation: def('hexagon', 'Preparation', 210, 100, 'preparation'),
    connector: circle('', 72, 'connector'),
    delay: def('delay', 'Delay', 200, 100, 'delay'),
    logicalOR: circle('+', 88, 'logicalOR'),
    logicalAND: circle('&', 88, 'logicalAND'),
    yes: round('YES', 120, 56, 'yes'),
    no: round('NO', 120, 56, 'no'),
    subroutine: def('subroutine', 'Subroutine', 220, 108, 'subroutine'),
    storedData: def('storedData', 'Stored Data', 220, 104, 'storedData'),
    multiDocument: def('multidocument', 'Documents', 210, 130, 'multiDocument'),
    manualFile: def('manualFile', 'Manual File', 200, 110, 'manualFile'),
    offPageConnector: def('pentagon' as Geometry, 'Off-page', 100, 100, 'offPageConnector'),
    merge: def('triangle', 'Merge', 100, 72, 'merge'),
    extract: def('triangle', 'Extract', 100, 72, 'extract'),
    internalStorage: def('storedData', 'Internal Storage', 210, 104, 'internalStorage'),
    display: def('trapezoid', 'Display', 200, 100, 'display'),
    annotation: def('note', 'Annotation', 220, 120, 'annotation'),
    cloud: def('cloud', 'Cloud', 200, 130, 'cloud'),
    junction: circle('', 28, 'junction'),
  },
  class: {
    classBox: rect('Class', 220, 140, 'uml-class'),
    classAttrs: rect('Class (properties)', 220, 110, 'uml-class-attrs'),
    abstractClass: def('roundRect', '<<abstract>>\nClass', 220, 130, 'uml-abstract-class'),
    interface: def('roundRect', '<<interface>>\nInterface', 220, 130, 'uml-interface'),
    interfaceAttrs: def('roundRect', 'Interface (properties)', 220, 110, 'uml-interface-attrs'),
    enum: rect('<<enumeration>>\nEnum', 220, 140, 'uml-enum'),
    enumLiterals: rect('Enumeration (literals)', 220, 110, 'uml-enum-literals'),
    dataType: rect('Structured Data Type', 220, 110, 'uml-data-type'),
    simpleClass: round('Simple Class', 160, 70, 'uml-simple-class'),
  },
  sequence: {
    participant: rect('Participant', 200, 80, 'sequence-participant'),
    actor: def('actor', 'Actor', 140, 140, 'sequence-actor'),
    boundary: round('<<boundary>>\nBoundary', 220, 96, 'sequence-boundary'),
    control: round('<<control>>\nControl', 150, 66, 'sequence-control'),
    entity: round('<<entity>>\nEntity', 150, 66, 'sequence-entity'),
    database: def('cylinder', 'Database', 120, 76, 'sequence-database'),
    activation: rect('', 14, 70, 'sequence-activation'),
    lifeline: def('rect', 'Lifeline', 2, 180, 'sequence-lifeline'),
    altFrame: def('rect', 'alt [condition]', 260, 140, 'sequence-alt'),
    optFrame: def('rect', 'opt [condition]', 240, 110, 'sequence-opt'),
    loopFrame: def('rect', 'loop [condition]', 260, 140, 'sequence-loop'),
    parFrame: def('rect', 'par', 260, 140, 'sequence-par'),
    criticalFrame: def('rect', 'critical', 260, 140, 'sequence-critical'),
    note: def('note', 'Note', 150, 70, 'sequence-note'),
    destroyMarker: circle('X', 24, 'sequence-destroy'),
    messageAnchor: circle('', 12, 'sequence-message-anchor'),
  },
  entityRelationship: {
    entity: rect('Entity', 170, 86, 'er-entity'),
    weakEntity: rect('Weak Entity', 170, 86, 'er-weak-entity'),
    attribute: ellipse('attribute', 130, 62, 'er-attribute'),
    keyAttribute: ellipse('PK attribute', 145, 62, 'er-key-attribute'),
    multivaluedAttribute: ellipse('attribute', 145, 68, 'er-multivalued-attribute'),
    derivedAttribute: ellipse('/derived', 140, 62, 'er-derived-attribute'),
    relationship: diamond('Relationship', 130, 90, 'er-relationship'),
    identifyingRelationship: diamond('Identifying', 145, 95, 'er-identifying-relationship'),
    associativeEntity: rect('Associative Entity', 180, 86, 'er-associative-entity'),
    cardinalityOne: rect('1', 34, 28, 'er-cardinality'),
    cardinalityZeroOrOne: rect('0..1', 48, 28, 'er-cardinality'),
    cardinalityMany: rect('N', 34, 28, 'er-cardinality'),
    cardinalityOneOrMany: rect('1..N', 48, 28, 'er-cardinality'),
  },
  state: {
    node: round('Node', 190, 100, 'state-node'),
    composite: round('Composite State', 190, 100, 'state-composite'),
    entry_point: circle('Entry Point', 24, 'entry_point'),
    exit_point: circle('Exit Point', 24, 'exit_point'),
    initial: circle('Initial', 24, 'state-initial'),
    final: circle('Final', 24, 'state-final'),
    choice: diamond('Choice', 76, 68, 'state-choice'),
    junction: circle('Junction', 18, 'state-junction'),
    horizontal_fork_join: def('forkJoin', 'Horizontal Fork Join', 120, 12, 'state-horizontal_fork_join'),
    vertical_fork_join: def('forkJoin', 'Vertical Fork Join', 120, 12, 'state-vertical_fork_join'),
    shallow_history: circle('Shallow History', 34, 'state-shallow_history'),
    deep_history: circle('Deep History', 34, 'state-deep_history'),
  },
  componentDeployment: {
    componentNode: rect('Component Node', 220, 140, 'component-deployment-component-node'),
    componentNodeAlt: rect('Component Node Alt', 220, 140, 'component-deployment-component-node-alt'),
    providedInterface: rect('Provided Interface', 220, 140, 'component-deployment-provided-interface'),
    requiredInterface: rect('Required Interface', 220, 140, 'component-deployment-required-interface'),
    assembly: rect('Assembly', 220, 140, 'component-deployment-assembly'),
    start: rect('Start', 220, 140, 'component-deployment-start'),
    node: rect('Node', 220, 140, 'component-deployment-node'),
    artifact: rect('Artifact', 220, 140, 'component-deployment-artifact'),
  },
  mindmap: {
    root: def('pill', 'Central Topic', 180, 76, 'mindmap-root'),
    mainTopic: round('Main Topic', 160, 62, 'mindmap-main-topic'),
    subtopic: round('Subtopic', 140, 54, 'mindmap-subtopic'),
    leaf: round('Idea', 120, 48, 'mindmap-leaf'),
    floatingTopic: def('note', 'Floating Topic', 150, 72, 'mindmap-floating-topic'),
    boundary: def('roundRect', 'Topic Boundary', 240, 170, 'mindmap-boundary'),
  },
  architecture: {
    system: round('System', 170, 78, 'architecture-system'),
    subsystem: round('Subsystem', 160, 72, 'architecture-subsystem'),
    service: round('Service', 145, 68, 'architecture-service'),
    microservice: round('Microservice', 155, 68, 'architecture-microservice'),
    client: round('Client', 140, 64, 'architecture-client'),
    webApp: round('Web App', 150, 68, 'architecture-web-app'),
    mobileApp: round('Mobile App', 150, 68, 'architecture-mobile-app'),
    api: round('API', 120, 60, 'architecture-api'),
    server: def('rect', 'Server', 150, 82, 'architecture-server'),
    loadBalancer: def('trapezoid', 'Load Balancer', 160, 70, 'architecture-load-balancer'),
    database: def('cylinder', 'Database', 120, 88, 'architecture-database'),
    cache: def('cylinder', 'Cache', 120, 76, 'architecture-cache'),
    queue: rect('Message Queue', 155, 68, 'architecture-queue'),
    topic: def('hexagon', 'Topic', 145, 64, 'architecture-topic'),
    objectStorage: def('cylinder', 'Object Storage', 150, 82, 'architecture-object-storage'),
    externalSystem: def('cloud', 'External System', 165, 92, 'architecture-external-system'),
    user: def('actor', 'User', 100, 100, 'architecture-user'),
    firewall: def('hexagon', 'Firewall', 145, 68, 'architecture-firewall'),
    gateway: def('hexagon', 'Gateway', 145, 68, 'architecture-gateway'),
    network: def('cloud', 'Network', 165, 92, 'architecture-network'),
    cloud: def('cloud', 'Cloud', 150, 88, 'architecture-cloud'),
    file: def('note', 'File', 120, 75, 'architecture-file'),
    component: def('subroutine', 'Component', 155, 78, 'architecture-component'),
    containerBoundary: def('roundRect', 'Container Boundary', 260, 190, 'architecture-boundary'),
  },
  block: {
    block: rect('Block', 170, 84, 'block-definition'),
    part: rect('part : Type', 155, 68, 'block-part'),
    valueType: round('Value Type', 145, 62, 'block-value-type'),
    reference: round('Reference', 145, 62, 'block-reference'),
    constraint: def('note', '{ constraint }', 170, 82, 'block-constraint'),
    requirement: rect('Requirement', 180, 78, 'block-requirement'),
    port: rect('port', 52, 28, 'block-port'),
    proxyPort: rect('proxyPort', 72, 30, 'block-proxy-port'),
    package: def('note', 'Package', 160, 94, 'block-package'),
    actor: def('actor', 'Actor', 100, 100, 'block-actor'),
    itemFlow: def('parallelogram', 'Item Flow', 140, 62, 'block-item-flow'),
  },
  c4: {
    person: def('actor', 'Person', 115, 105, 'c4-person'),
    system: round('Software System', 175, 84, 'c4-system'),
    container: round('Container', 165, 80, 'c4-container'),
    ui: round('UI', 155, 74, 'c4-ui'),
    component: round('Component', 155, 74, 'c4-component'),
    database: def('cylinder', 'Database', 130, 86, 'c4-database'),
    directory: round('Directory', 130, 86, 'c4-directory'),
    backend: round('Backend', 130, 86, 'c4-backend'),
    infrastructureNode: round('Infrastructure Node', 130, 86, 'c4-infrastructure-node'),
  },
  cynefin: {
    obviousDomain: rect('Obvious\nSense - Categorise - Respond', 210, 115, 'cynefin-obvious'),
    complicatedDomain: rect('Complicated\nSense - Analyse - Respond', 210, 115, 'cynefin-complicated'),
    complexDomain: rect('Complex\nProbe - Sense - Respond', 210, 115, 'cynefin-complex'),
    chaoticDomain: rect('Chaotic\nAct - Sense - Respond', 210, 115, 'cynefin-chaotic'),
    disorder: circle('Disorder', 110, 'cynefin-disorder'),
    domainLabel: round('Domain', 120, 40, 'cynefin-domain-label'),
    practice: def('note', 'Practice / Policy', 160, 72, 'cynefin-practice'),
  },
  eventModeling: {
    actor: def('actor', 'Actor', 95, 96, 'event-actor'),
    command: def('roundRect', 'Command', 155, 64, 'event-command'),
    domainEvent: def('parallelogram', 'Domain Event', 170, 66, 'event-domain-event'),
    readModel: rect('Read Model / View', 170, 76, 'event-read-model'),
    automation: def('hexagon', 'Automation / Policy', 175, 72, 'event-automation'),
    externalSystem: def('cloud', 'External System', 165, 84, 'event-external-system'),
    hotspot: circle('!', 40, 'event-hotspot'),
    swimlane: def('roundRect', 'Swimlane', 260, 150, 'event-swimlane'),
    boundary: def('roundRect', 'Bounded Context', 260, 180, 'event-boundary'),
    userView: rect('User View', 165, 72, 'event-user-view'),
  },
  gantt: {
    task: round('Task', 170, 34, 'gantt-task'),
    summaryTask: rect('Summary Task', 190, 36, 'gantt-summary-task'),
    milestone: diamond('Milestone', 58, 58, 'gantt-milestone'),
    projectPhase: def('roundRect', 'Project Phase', 240, 42, 'gantt-phase'),
    todayMarker: def('rect', 'Today', 3, 130, 'gantt-today-marker'),
    dependencyAnchor: circle('', 12, 'gantt-dependency-anchor'),
    label: rect('Task Label', 135, 30, 'gantt-label'),
  },
  git: {
    commit: circle('C', 42, 'git-commit'),
    mergeCommit: circle('M', 48, 'git-merge-commit'),
    branchLabel: round('feature/name', 140, 34, 'git-branch-label'),
    tag: def('leftBrace', 'v1.0.0', 86, 36, 'git-tag'),
    remote: def('cloud', 'Remote', 140, 78, 'git-remote'),
    repository: def('cylinder', 'Repository', 145, 88, 'git-repository'),
    stash: def('note', 'Stash', 115, 66, 'git-stash'),
    cherryPick: circle('C', 42, 'git-cherry-pick'),
    rebase: circle('R', 42, 'git-rebase'),
    branchLane: def('rect', 'Branch Lane', 300, 44, 'git-branch-lane'),
  },
  ishikawa: {
    effect: rect('Effect', 150, 78, 'ishikawa-effect'),
    majorCause: def('parallelogram', 'Major Cause', 145, 62, 'ishikawa-major-cause'),
    cause: round('Cause', 130, 54, 'ishikawa-cause'),
    subCause: round('Sub-cause', 125, 46, 'ishikawa-subcause'),
    categoryPeople: round('People', 120, 44, 'ishikawa-category'),
    categoryProcess: round('Process', 120, 44, 'ishikawa-category'),
    categoryEquipment: round('Equipment', 120, 44, 'ishikawa-category'),
    categoryMaterial: round('Material', 120, 44, 'ishikawa-category'),
    categoryMeasurement: round('Measurement', 140, 44, 'ishikawa-category'),
    categoryEnvironment: round('Environment', 140, 44, 'ishikawa-category'),
  },
  kanban: {
    board: def('roundRect', 'Kanban Board', 300, 220, 'kanban-board'),
    column: def('roundRect', 'Column', 180, 200, 'kanban-column'),
    card: def('roundRect', 'Card\nDescription', 155, 90, 'kanban-card'),
    swimlane: def('rect', 'Swimlane', 620, 110, 'kanban-swimlane'),
    label: round('Label', 86, 28, 'kanban-label'),
    assignee: circle('A', 28, 'kanban-assignee'),
    dueDate: round('Due date', 86, 28, 'kanban-due-date'),
    blocker: def('hexagon', 'Blocked', 105, 42, 'kanban-blocker'),
  },
  packet: {
    packet: rect('Packet', 260, 90, 'packet-frame'),
    ethernetHeader: rect('Ethernet Header', 120, 70, 'packet-ethernet-header'),
    ipHeader: rect('IP Header', 120, 70, 'packet-ip-header'),
    tcpHeader: rect('TCP Header', 120, 70, 'packet-tcp-header'),
    udpHeader: rect('UDP Header', 120, 70, 'packet-udp-header'),
    payload: rect('Payload', 150, 70, 'packet-payload'),
    checksum: rect('Checksum', 100, 70, 'packet-checksum'),
    bitField: rect('Field\n0..15', 90, 76, 'packet-bit-field'),
    reservedBits: def('rect', 'Reserved', 80, 70, 'packet-reserved-bits'),
    protocolLayer: rect('Protocol Layer', 200, 50, 'packet-layer'),
  },
  pie: {
    chartFrame: def('rect', 'Pie Chart', 260, 240, 'pie-chart-frame'),
    slice: def('wedge', 'Slice', 100, 100, 'pie-slice'),
    legendItem: round('Category — 25%', 160, 34, 'pie-legend-item'),
    dataLabel: round('Label 25%', 110, 32, 'pie-data-label'),
    donutHole: circle('', 54, 'pie-donut-hole'),
  },
  quadrant: {
    quadrantFrame: def('rect', 'Quadrant Matrix', 300, 240, 'quadrant-frame'),
    topLeft: rect('Top Left', 140, 110, 'quadrant-cell'),
    topRight: rect('Top Right', 140, 110, 'quadrant-cell'),
    bottomLeft: rect('Bottom Left', 140, 110, 'quadrant-cell'),
    bottomRight: rect('Bottom Right', 140, 110, 'quadrant-cell'),
    point: circle('', 18, 'quadrant-point'),
    axisLabel: round('Axis Label', 120, 30, 'quadrant-axis-label'),
  },
  radar: {
    radarFrame: def('circle', 'Radar Chart', 260, 260, 'radar-frame'),
    dataPoint: circle('', 12, 'radar-data-point'),
    legendItem: round('Series A', 120, 30, 'radar-legend-item'),
    axisLabel: round('Axis', 80, 28, 'radar-axis-label'),
    ring: circle('', 180, 'radar-ring'),
  },
  railroadABNF: {
    terminal: def('roundRect', '"terminal"', 105, 42, 'railroad-terminal'),
    nonterminal: rect('rule-name', 120, 42, 'railroad-nonterminal'),
    sequence: rect('Sequence', 120, 42, 'railroad-sequence'),
    alternation: diamond('Alternative', 112, 70, 'railroad-alternation'),
    repetition: def('roundRect', 'Repeat', 100, 42, 'railroad-repetition'),
    optional: def('roundRect', '[ optional ]', 130, 42, 'railroad-optional'),
    rule: rect('rule = expression', 190, 48, 'railroad-rule'),
  },
  railroadEBNF: {
    terminal: def('roundRect', '"terminal"', 105, 42, 'railroad-terminal'),
    nonterminal: rect('nonterminal', 120, 42, 'railroad-nonterminal'),
    sequence: rect('Sequence', 120, 42, 'railroad-sequence'),
    alternation: diamond('Alternative', 112, 70, 'railroad-alternation'),
    repetition: def('roundRect', '{ repeat }', 120, 42, 'railroad-repetition'),
    optional: def('roundRect', '[ optional ]', 130, 42, 'railroad-optional'),
    rule: rect('rule ::= expression', 190, 48, 'railroad-rule'),
  },
  railroadIR: {
    terminal: def('roundRect', 'Terminal', 105, 42, 'railroad-terminal'),
    nonterminal: rect('Nonterminal', 120, 42, 'railroad-nonterminal'),
    sequence: rect('Sequence', 120, 42, 'railroad-sequence'),
    choice: diamond('Choice', 100, 70, 'railroad-choice'),
    repeat: def('roundRect', 'Repeat', 100, 42, 'railroad-repeat'),
    optional: def('roundRect', 'Optional', 110, 42, 'railroad-optional'),
    rule: rect('Rule', 150, 48, 'railroad-rule'),
  },
  railroadPEG: {
    terminal: def('roundRect', "'terminal'", 105, 42, 'railroad-terminal'),
    nonterminal: rect('RuleName', 120, 42, 'railroad-nonterminal'),
    sequence: rect('Sequence', 120, 42, 'railroad-sequence'),
    orderedChoice: diamond('Ordered Choice', 130, 76, 'railroad-ordered-choice'),
    zeroOrMore: def('roundRect', 'Zero or more', 130, 42, 'railroad-zero-more'),
    oneOrMore: def('roundRect', 'One or more', 130, 42, 'railroad-one-more'),
    optional: def('roundRect', 'Optional', 110, 42, 'railroad-optional'),
    rule: rect('Rule <- Expression', 190, 48, 'railroad-rule'),
  },
  requirement: {
    requirement: rect('REQ-001\nRequirement', 190, 100, 'requirement'),
    functional: rect('Functional Requirement', 190, 90, 'requirement-functional'),
    interface: rect('Interface Requirement', 190, 90, 'requirement-interface'),
    performance: rect('Performance Requirement', 200, 90, 'requirement-performance'),
    constraint: def('note', 'Constraint', 170, 82, 'requirement-constraint'),
    verification: round('Verification', 145, 58, 'requirement-verification'),
    testCase: round('Test Case', 145, 58, 'requirement-test-case'),
    stakeholder: def('actor', 'Stakeholder', 100, 100, 'requirement-stakeholder'),
    package: def('roundRect', 'Requirement Package', 240, 165, 'requirement-package'),
    satisfy: round('«satisfy»', 100, 32, 'requirement-relation'),
    derive: round('«deriveReqt»', 110, 32, 'requirement-relation'),
    refine: round('«refine»', 100, 32, 'requirement-relation'),
  },
  sankey: {
    node: rect('Node', 130, 60, 'sankey-node'),
    source: rect('Source', 130, 60, 'sankey-source'),
    target: rect('Target', 130, 60, 'sankey-target'),
    flowBand: def('parallelogram', 'Flow / value', 180, 38, 'sankey-flow-band'),
    category: round('Category', 120, 36, 'sankey-category'),
    valueLabel: round('42 units', 90, 28, 'sankey-value'),
  },
  timeline: {
    event: round('Event', 145, 56, 'timeline-event'),
    milestone: diamond('Milestone', 56, 56, 'timeline-milestone'),
    period: def('roundRect', 'Period', 210, 34, 'timeline-period'),
    dateMarker: def('rect', 'Date', 3, 70, 'timeline-date-marker'),
    callout: def('note', 'Callout', 150, 76, 'timeline-callout'),
    lane: def('rect', 'Lane', 280, 70, 'timeline-lane'),
  },
  treeView: {
    root: round('Root', 135, 50, 'tree-root'),
    folder: def('note', 'Folder', 135, 62, 'tree-folder'),
    file: def('note', 'file.ts', 135, 58, 'tree-file'),
    node: round('Node', 125, 46, 'tree-node'),
    collapsed: round('+ Folder', 135, 46, 'tree-collapsed'),
    expanded: round('- Folder', 135, 46, 'tree-expanded'),
  },
  treemap: {
    parentTile: rect('Parent Tile', 220, 150, 'treemap-parent'),
    tile: rect('Tile', 110, 74, 'treemap-tile'),
    smallTile: rect('Small Tile', 70, 52, 'treemap-small-tile'),
    label: rect('Label / Value', 110, 42, 'treemap-label'),
  },
  useCase: {
    actor: def('actor', 'Actor', 100, 100, 'usecase-actor'),
    useCase: ellipse('Use Case', 170, 82, 'usecase-ellipse'),
    useCaseExtend: ellipse('Use Case Extend', 240, 100, 'usecase-extend'),
    ovalContainer: ellipse('Oval Container', 100, 240, 'usecase-oval-container'),
    systemBoundary: def('roundRect', 'System', 300, 220, 'usecase-boundary'),
    package: def('roundRect', 'Package', 220, 160, 'usecase-package'),
  },
  userJourney: {
    stage: round('Stage', 160, 46, 'journey-stage'),
    action: round('User Action', 160, 60, 'journey-action'),
    touchpoint: rect('Touchpoint', 160, 58, 'journey-touchpoint'),
    thought: def('note', 'User Thought', 170, 76, 'journey-thought'),
    emotionPositive: circle('+', 34, 'journey-positive-emotion'),
    emotionNeutral: circle('=', 34, 'journey-neutral-emotion'),
    emotionNegative: circle('−', 34, 'journey-negative-emotion'),
    painPoint: def('hexagon', 'Pain Point', 140, 58, 'journey-pain-point'),
    opportunity: def('hexagon', 'Opportunity', 150, 58, 'journey-opportunity'),
    lane: def('roundRect', 'Persona / Lane', 300, 120, 'journey-lane'),
  },
  venn: {
    set: circle('Set A', 180, 'venn-set'),
    setB: circle('Set B', 180, 'venn-set'),
    setC: circle('Set C', 180, 'venn-set'),
    intersectionLabel: round('A ∩ B', 100, 30, 'venn-intersection-label'),
    label: round('Set Label', 100, 30, 'venn-label'),
  },
  wardleyMaps: {
    component: round('Component', 140, 48, 'wardley-component'),
    activity: round('User Need', 145, 48, 'wardley-activity'),
    anchor: circle('', 14, 'wardley-anchor'),
    evolutionGenesis: round('Genesis', 100, 34, 'wardley-evolution-label'),
    evolutionCustom: round('Custom', 100, 34, 'wardley-evolution-label'),
    evolutionProduct: round('Product', 100, 34, 'wardley-evolution-label'),
    evolutionCommodity: round('Commodity', 120, 34, 'wardley-evolution-label'),
    inertia: def('note', 'Inertia', 120, 60, 'wardley-inertia'),
    climaticPattern: def('note', 'Climate / Pattern', 150, 66, 'wardley-climate'),
  },
  xy: {
    plotFrame: def('rect', 'XY Plot', 300, 240, 'xy-frame'),
    point: circle('', 12, 'xy-point'),
    seriesPoint: circle('', 14, 'xy-series-point'),
    xAxisLabel: round('X Axis', 100, 30, 'xy-axis-label'),
    yAxisLabel: round('Y Axis', 100, 30, 'xy-axis-label'),
    tickLabel: round('0', 34, 24, 'xy-tick-label'),
    legendItem: round('Series A', 120, 30, 'xy-legend-item'),
    trendLine: def('rect', 'Trend Line', 180, 3, 'xy-trend-line'),
  },
  zenUML: {
    participant: rect('Participant', 145, 48, 'zenuml-participant'),
    actor: def('actor', 'Actor', 95, 95, 'zenuml-actor'),
    database: def('cylinder', 'Database', 120, 76, 'zenuml-database'),
    activation: rect('', 14, 68, 'zenuml-activation'),
    loopFrame: def('rect', 'loop (condition)', 260, 140, 'zenuml-loop'),
    altFrame: def('rect', 'if (condition)', 260, 140, 'zenuml-alt'),
    optFrame: def('rect', 'opt', 240, 100, 'zenuml-opt'),
    parFrame: def('rect', 'par', 260, 140, 'zenuml-par'),
    tryFrame: def('rect', 'try / catch / finally', 280, 170, 'zenuml-try'),
    comment: def('note', 'Comment', 150, 68, 'zenuml-comment'),
  },
}

/** Sidebar menu → diagram packs shown under that menu. */
export const DIAGRAM_CATEGORY: Record<DiagramCategory, DiagramId[]> = {
  general: ['flowchart'],
  uml: ['class', 'sequence', 'state', 'useCase', 'mindmap', 'architecture', 'block'],
  c4: ['c4'],
  erd: ['entityRelationship'],
  math: ['venn', 'xy'],
  ux: ['userJourney'],
  tree: ['treeView', 'treemap', 'userJourney'],
}

function getGeometry(geometry: Geometry, width: number, height: number) {
  const base = themedBase()
  const common = { ...base, left: 0, top: 0, width, height }
  const poly = (points: { x: number; y: number }[]) => new Polygon(points, common)
  switch (geometry) {
    case 'rect': return new Rect({ ...common, rx: 0, ry: 0 })
    case 'roundRect': return new Rect({ ...common, rx: 12, ry: 12 })
    case 'pill': return new Rect({ ...common, rx: height / 2, ry: height / 2 })
    case 'diamond': return poly([{ x: width / 2, y: 0 }, { x: width, y: height / 2 }, { x: width / 2, y: height }, { x: 0, y: height / 2 }])
    case 'hexagon': {
      const s = Math.min(width * 0.2, height * 0.28)
      return poly([{ x: s, y: 0 }, { x: width - s, y: 0 }, { x: width, y: height / 2 }, { x: width - s, y: height }, { x: s, y: height }, { x: 0, y: height / 2 }])
    }
    case 'parallelogram': {
      const s = Math.min(36, width * 0.2)
      return poly([{ x: s, y: 0 }, { x: width, y: 0 }, { x: width - s, y: height }, { x: 0, y: height }])
    }
    case 'parallelogramReverse': {
      const s = Math.min(36, width * 0.2)
      return poly([{ x: 0, y: 0 }, { x: width - s, y: 0 }, { x: width, y: height }, { x: s, y: height }])
    }
    case 'trapezoid': {
      const s = Math.min(36, width * 0.2)
      return poly([{ x: s, y: 0 }, { x: width - s, y: 0 }, { x: width, y: height }, { x: 0, y: height }])
    }
    case 'triangle': return poly([{ x: width / 2, y: 0 }, { x: width, y: height }, { x: 0, y: height }])
    case 'invertedTriangle': return poly([{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width / 2, y: height }])
    case 'circle': {
      const r = Math.min(width, height) / 2
      return new Circle({ ...base, left: 0, top: 0, radius: r })
    }
    case 'ellipse': return new Ellipse({ ...base, left: 0, top: 0, rx: width / 2, ry: height / 2 })
    case 'cylinder': {
      const ry = Math.min(18, height * 0.16)
      return new Path(`M 0 ${ry} A ${width / 2} ${ry} 0 0 1 ${width} ${ry} L ${width} ${height - ry} A ${width / 2} ${ry} 0 0 1 0 ${height - ry} Z M 0 ${ry} A ${width / 2} ${ry} 0 0 0 ${width} ${ry}`, { ...base, left: 0, top: 0 })
    }
    case 'document': return new Path(`M 0 0 L ${width} 0 L ${width} ${height - 22} Q ${width * 0.76} ${height + 10} ${width * 0.5} ${height - 10} Q ${width * 0.22} ${height - 28} 0 ${height - 10} Z`, { ...base, left: 0, top: 0 })
    case 'delay': return new Path(`M 0 0 L ${width / 2} 0 A ${height / 2} ${height / 2} 0 0 1 ${width / 2} ${height} L 0 ${height} Z`, { ...base, left: 0, top: 0 })
    case 'subroutine': return new Path(`M 0 0 L ${width} 0 L ${width} ${height} L 0 ${height} Z M 16 0 L 16 ${height} M ${width - 16} 0 L ${width - 16} ${height}`, { ...base, left: 0, top: 0 })
    case 'cloud': return new Path(`M ${width * .18} ${height * .78} C ${width * .02} ${height * .78} 0 ${height * .58} ${width * .12} ${height * .48} C ${width * .08} ${height * .24} ${width * .31} ${height * .1} ${width * .47} ${height * .26} C ${width * .58} ${height * -.01} ${width * .9} ${height * .12} ${width * .87} ${height * .38} C ${width * 1.07} ${height * .46} ${width} ${height * .78} ${width * .82} ${height * .78} Z`, { ...base, left: 0, top: 0 })
    case 'note': return new Path(`M 0 0 L ${width - 24} 0 L ${width} 24 L ${width} ${height} L 0 ${height} Z M ${width - 24} 0 L ${width - 24} 24 L ${width} 24`, { ...base, left: 0, top: 0 })
    case 'wedge': return new Path(`M ${width / 2} ${height / 2} L ${width / 2} 0 A ${width / 2} ${height / 2} 0 0 1 ${width} ${height / 2} Z`, { ...base, left: 0, top: 0 })
    case 'hourglass': return poly([{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width * .58, y: height / 2 }, { x: width, y: height }, { x: 0, y: height }, { x: width * .42, y: height / 2 }])
    case 'leftBrace': return new Path(`M ${width} 0 C ${width * .45} 0 ${width * .55} ${height * .25} 0 ${height * .5} C ${width * .55} ${height * .75} ${width * .45} ${height} ${width} ${height}`, { ...base, left: 0, top: 0, fill: '', stroke: THEME.ink })
    case 'rightBrace': return new Path(`M 0 0 C ${width * .55} 0 ${width * .45} ${height * .25} ${width} ${height * .5} C ${width * .45} ${height * .75} ${width * .55} ${height} 0 ${height}`, { ...base, left: 0, top: 0, fill: '', stroke: THEME.ink })
    case 'forkJoin': return new Rect({ ...base, left: 0, top: 0, width, height: Math.max(12, height), rx: 0, ry: 0, fill: THEME.ink, stroke: THEME.ink })
    case 'storedData': return new Path(`M 0 0 L ${width - 22} 0 L ${width} ${height / 2} L ${width - 22} ${height} L 0 ${height} Z`, { ...base, left: 0, top: 0 })
    case 'manualFile': return poly([{ x: 0, y: 0 }, { x: width, y: height / 2 }, { x: 0, y: height }])
    case 'pentagon': return poly([{ x: width / 2, y: 0 }, { x: width, y: height * 0.38 }, { x: width * 0.82, y: height }, { x: width * 0.18, y: height }, { x: 0, y: height * 0.38 }])
    case 'multidocument': return new Path(`M 14 10 L ${width - 10} 10 L ${width - 10} ${height - 28} Q ${width * .7} ${height - 6} ${width * .4} ${height - 24} Q ${width * .2} ${height - 8} 14 ${height - 24} Z M 7 5 L ${width - 16} 5 L ${width - 16} ${height - 32} M 0 0 L ${width - 24} 0 L ${width - 24} ${height - 36}`, { ...base, left: 0, top: 0 })
    case 'actor': {
      // Compact actor placeholder; use addActorSymbol for the full stick-figure variant.
      return new Rect({ ...common, rx: 12, ry: 12 })
    }
  }
}


/** Adds a base shape with a label through the same helper as the existing flowchart nodes. */
function makeSymbolAdder(definition: SymbolDefinition): DiagramAdder {
  return (canvas, options = {}, explicitLabel) => {
    const opts = options as DiagramNodeOptions
    const {
      left,
      top,
      width: widthOverride,
      height: heightOverride,
      fontSize: fontSizeOverride,
      label: labelOverride,
      ...style
    } = opts
    const width = typeof widthOverride === 'number' ? widthOverride : definition.width
    const height = typeof heightOverride === 'number' ? heightOverride : definition.height
    const shape = getGeometry(definition.geometry, width, height)
    if (Object.keys(style).length) shape.set(style as any)
    const node = createFlowchartNode(shape as Parameters<typeof createFlowchartNode>[0], {
      label: explicitLabel ?? labelOverride ?? definition.label,
      left: typeof left === 'number' ? left : 80,
      top: typeof top === 'number' ? top : 80,
      fontSize: fontSizeOverride ?? definition.fontSize ?? 16,
      shapeKind: definition.shapeKind ?? definition.geometry,
    })
    return addObjectToCanvas(canvas, node)
  }
}

/** All basic symbol adders, indexed by diagram type and palette ID. */
export const DIAGRAM_ADDERS: Record<DiagramId, Record<string, DiagramAdder>> = Object.fromEntries(
  Object.entries(DIAGRAM_SYMBOLS).map(([diagramId, symbols]) => [
    diagramId,
    Object.fromEntries(Object.entries(symbols).map(([symbolId, symbolDefinition]) => [symbolId, makeSymbolAdder(symbolDefinition)])),
  ]),
) as Record<DiagramId, Record<string, DiagramAdder>>

/** Generic insertion API, suitable for a dynamic toolbar or command palette. */
export function addDiagramSymbol(
  canvas: Canvas,
  diagram: DiagramId,
  symbol: string,
  options: DiagramNodeOptions = {},
  label?: string,
) {
  const adder = DIAGRAM_ADDERS[diagram]?.[symbol]
  if (!adder) throw new Error(`Unknown DiagramWiz symbol: ${diagram}.${symbol}`)
  return adder(canvas, options, label)
}

/** Returns symbol IDs for building the insert menu. */
export function getDiagramSymbolIds(diagram: DiagramId): string[] {
  return Object.keys(DIAGRAM_SYMBOLS[diagram] ?? {})
}

/** Human titles for each diagram pack in the Insert sidebar. */
export const DIAGRAM_CATEGORY_LABELS: Record<DiagramId, string> = {
  flowchart: 'Flowchart',
  class: 'Class',
  sequence: 'Sequence',
  entityRelationship: 'Entity Relationship',
  state: 'State',
  mindmap: 'Mind Map',
  architecture: 'Architecture',
  block: 'Block',
  c4: 'C4',
  cynefin: 'Cynefin',
  eventModeling: 'Event Modeling',
  componentDeployment: 'Component Deployment',
  gantt: 'Gantt',
  git: 'Git',
  ishikawa: 'Ishikawa',
  kanban: 'Kanban',
  packet: 'Packet',
  pie: 'Pie',
  quadrant: 'Quadrant',
  radar: 'Radar',
  railroadABNF: 'Railroad ABNF',
  railroadEBNF: 'Railroad EBNF',
  railroadIR: 'Railroad IR',
  railroadPEG: 'Railroad PEG',
  requirement: 'Requirement',
  sankey: 'Sankey',
  timeline: 'Timeline',
  treeView: 'Tree View',
  treemap: 'Treemap',
  useCase: 'Use Case',
  userJourney: 'User Journey',
  venn: 'Venn',
  wardleyMaps: 'Wardley Maps',
  xy: 'XY',
  zenUML: 'ZenUML',
}

/** Stable sidebar / placement id: `diagram:symbol`. */
export const toSymbolKey = (diagram: DiagramId, symbol: string) => `${diagram}:${symbol}`

export type ParsedSymbolKey = { diagram: DiagramId; symbol: string }

/**
 * Parse a composite id. Bare flowchart keys (e.g. `process`) resolve as
 * `flowchart:process` so older callers keep working.
 */
export function parseSymbolKey(id: string): ParsedSymbolKey | null {
  const colon = id.indexOf(':')
  if (colon > 0) {
    const diagram = id.slice(0, colon)
    const symbol = id.slice(colon + 1)
    if (isDiagramId(diagram) && DIAGRAM_SYMBOLS[diagram]?.[symbol]) {
      return { diagram, symbol }
    }
    return null
  }
  if (DIAGRAM_SYMBOLS.flowchart?.[id]) {
    return { diagram: 'flowchart', symbol: id }
  }
  return null
}

export const isDiagramSymbolId = (id: string): boolean =>
  isDiagramwizId(id) || parseSymbolKey(id) !== null

/** Insert by spec id (`flow.process`), composite (`flowchart:process`), or bare flowchart key. */
export function addBySymbolKey(
  canvas: Canvas,
  id: string,
  options: DiagramNodeOptions = {},
  label?: string,
) {
  if (isDiagramwizId(id)) {
    return addByComponentId(canvas, id, options, label)
  }
  const parsed = parseSymbolKey(id)
  if (!parsed) throw new Error(`Unknown DiagramWiz symbol key: ${id}`)
  // Prefer new registry via alias resolution
  const resolved = resolveComponentId(id)
  if (getComponent(resolved)) return addByComponentId(canvas, resolved, options, label)
  return addDiagramSymbol(canvas, parsed.diagram, parsed.symbol, options, label)
}

/** Map object `shapeKind` → sidebar / placement id. */
export const SHAPEKIND_TO_SYMBOL_KEY: Record<string, string> = (() => {
  const map: Record<string, string> = { ...SHAPEKIND_TO_COMPONENT_ID }
  for (const [diagram, symbols] of Object.entries(DIAGRAM_SYMBOLS) as [DiagramId, Record<string, SymbolDefinition>][]) {
    for (const [symbol, def] of Object.entries(symbols)) {
      const kind = def.shapeKind ?? def.geometry
      if (kind && !map[kind]) map[kind] = toSymbolKey(diagram, symbol)
    }
  }
  return map
})()

/** Ordered category ids for the Insert sidebar. */
export const DIAGRAM_CATEGORY_ORDER = Object.keys(DIAGRAM_CATEGORY_LABELS) as DiagramId[]

// -----------------------------------------------------------------------------
// Compound symbols: multiple Fabric objects grouped as one draggable object.
// These are intentionally separate from basic node adders because they contain
// independently editable labels/compartments and need richer data than one label.
// -----------------------------------------------------------------------------

type CompoundOptions = ShapeOptions & {
  left?: number
  top?: number
  width?: number
  height?: number
  fill?: string
  stroke?: string
  strokeWidth?: number
  textColor?: string
  fontSize?: number
  shapeKind?: string
}

function colors(options: CompoundOptions) {
  return {
    fill: options.fill ?? THEME.blue.fill,
    stroke: options.stroke ?? THEME.blue.stroke,
    strokeWidth: options.strokeWidth ?? THEME.strokeWidth,
    textColor: options.textColor ?? THEME.ink,
  }
}

function makeText(text: string, left: number, top: number, width: number, height: number, options: {
  fill: string; fontSize?: number; fontWeight?: string | number; textAlign?: 'left' | 'center' | 'right';
  fontFamily?: string; underline?: boolean; fontStyle?: string;
}) {
  return new Textbox(text, {
    left, top, width, height,
    fontSize: options.fontSize ?? 14,
    fontFamily: options.fontFamily ?? 'Arial',
    fontWeight: options.fontWeight ?? 'normal',
    textAlign: options.textAlign ?? 'left',
    fill: options.fill,
    underline: options.underline ?? false,
    fontStyle: (options.fontStyle ?? 'normal') as 'normal' | 'italic' | 'oblique',
    splitByGrapheme: false,
    editable: true,
    selectable: true,
    evented: true,
  })
}

function addCompound(canvas: Canvas, objects: any[], options: CompoundOptions = {}) {
  // Width/height/fill/stroke describe child geometry and must not overwrite the
  // calculated bounds or styling of the containing Group.
  const groupOptions = { ...options } as Record<string, unknown>
  const left = typeof groupOptions.left === 'number' ? groupOptions.left : 80
  const top = typeof groupOptions.top === 'number' ? groupOptions.top : 80
  const shapeKind = groupOptions.shapeKind
  ;['left', 'top', 'width', 'height', 'fill', 'stroke', 'strokeWidth', 'textColor', 'fontSize', 'shapeKind']
    .forEach((key) => { delete groupOptions[key] })
  const group = new Group(objects, {
    left,
    top,
    subTargetCheck: true,
    interactive: true,
    ...groupOptions,
  } as any)
  if (typeof shapeKind === 'string') (group as any).set('shapeKind', shapeKind)
  return addObjectToCanvas(canvas, group)
}

export interface ClassNodeData {
  name?: string
  stereotype?: string
  attributes?: string[]
  methods?: string[]
  abstract?: boolean
}

/** UML class with title, attributes and methods in separate text objects. */
export function addClassBox(canvas: Canvas, data: ClassNodeData = {}, options: CompoundOptions = {}) {
  const width = options.width ?? 190
  const headerH = 42
  const rowH = 30
  const attributes = data.attributes ?? ['+ id: string', '+ name: string']
  const methods = data.methods ?? ['+ save(): void']
  const height = options.height ?? headerH + Math.max(1, attributes.length) * rowH + Math.max(1, methods.length) * rowH
  const c = colors(options)
  const objects: any[] = [new Rect({ ...themedBase(), left: 0, top: 0, width, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth, rx: 0, ry: 0 })]
  objects.push(new Line([0, headerH, width, headerH], { stroke: c.stroke, strokeWidth: c.strokeWidth }))
  const attrEnd = headerH + Math.max(1, attributes.length) * rowH
  objects.push(new Line([0, attrEnd, width, attrEnd], { stroke: c.stroke, strokeWidth: c.strokeWidth }))
  const title = `${data.stereotype ? `<<${data.stereotype}>>\n` : ''}${data.abstract ? '{abstract} ' : ''}${data.name ?? 'ClassName'}`
  objects.push(makeText(title, 7, 5, width - 14, headerH - 8, { fill: c.textColor, fontSize: options.fontSize ?? 15, fontWeight: 'bold', textAlign: 'center' }))
  objects.push(makeText(attributes.length ? attributes.join('\n') : ' ', 9, headerH + 4, width - 18, Math.max(1, attributes.length) * rowH - 5, { fill: c.textColor, fontSize: 13 }))
  objects.push(makeText(methods.length ? methods.join('\n') : ' ', 9, attrEnd + 4, width - 18, Math.max(1, methods.length) * rowH - 5, { fill: c.textColor, fontSize: 13 }))
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'uml-class' })
}

export interface EntityNodeData {
  name?: string
  fields?: Array<{ name: string; type?: string; key?: 'PK' | 'FK' | 'UK' | '' }>
}

/** ER/database entity with a header and row-by-row field labels. */
export function addEntityTable(canvas: Canvas, data: EntityNodeData = {}, options: CompoundOptions = {}) {
  const width = options.width ?? 200
  const fields = data.fields ?? [
    { name: 'id', type: 'uuid', key: 'PK' as const },
    { name: 'name', type: 'text' },
    { name: 'owner_id', type: 'uuid', key: 'FK' as const },
  ]
  const headerH = 38
  const rowH = 30
  const height = options.height ?? headerH + fields.length * rowH
  const c = colors(options)
  const objects: any[] = [new Rect({ ...themedBase(), left: 0, top: 0, width, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth })]
  objects.push(new Rect({ ...themedBase(), left: 0, top: 0, width, height: headerH, fill: options.fill ?? '#e8eef8', stroke: c.stroke, strokeWidth: c.strokeWidth }))
  objects.push(makeText(data.name ?? 'TableName', 7, 4, width - 14, headerH - 6, { fill: c.textColor, fontSize: 15, fontWeight: 'bold', textAlign: 'center' }))
  fields.forEach((field, index) => {
    const y = headerH + index * rowH
    objects.push(new Line([0, y, width, y], { stroke: c.stroke, strokeWidth: 1 }))
    const prefix = field.key ? `${field.key}  ` : ''
    const suffix = field.type ? ` : ${field.type}` : ''
    objects.push(makeText(`${prefix}${field.name}${suffix}`, 8, y + 4, width - 16, rowH - 6, { fill: c.textColor, fontSize: 12 }))
  })
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'er-entity-table' })
}

export interface RequirementNodeData {
  id?: string
  title?: string
  description?: string
  status?: string
  kind?: string
}

/** SysML-like requirement card with distinct ID/title/body/status text objects. */
export function addRequirementCard(canvas: Canvas, data: RequirementNodeData = {}, options: CompoundOptions = {}) {
  const width = options.width ?? 220
  const height = options.height ?? 132
  const c = colors(options)
  const headerH = 32
  const statusH = 24
  const objects: any[] = [new Rect({ ...themedBase(), left: 0, top: 0, width, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth })]
  objects.push(new Rect({ ...themedBase(), left: 0, top: 0, width, height: headerH, fill: options.fill ?? '#edf2ff', stroke: c.stroke, strokeWidth: c.strokeWidth }))
  objects.push(makeText(data.id ?? 'REQ-001', 8, 4, width - 16, headerH - 5, { fill: c.textColor, fontSize: 12, fontWeight: 'bold' }))
  objects.push(makeText(data.title ?? 'Requirement title', 8, headerH + 5, width - 16, 24, { fill: c.textColor, fontSize: 14, fontWeight: 'bold' }))
  objects.push(makeText(data.description ?? 'Requirement description', 8, headerH + 30, width - 16, height - headerH - statusH - 34, { fill: c.textColor, fontSize: 12 }))
  objects.push(new Line([0, height - statusH, width, height - statusH], { stroke: c.stroke, strokeWidth: 1 }))
  objects.push(makeText(`${data.kind ?? 'Functional'}  •  ${data.status ?? 'Draft'}`, 8, height - statusH + 3, width - 16, statusH - 5, { fill: c.textColor, fontSize: 11 }))
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'sysml-requirement' })
}

/** Packet frame made from labelled, adjacent fields; width can be distributed per field. */
export function addPacketHeader(canvas: Canvas, fields: string[] = ['Source Port', 'Destination Port', 'Length', 'Checksum'], options: CompoundOptions = {}) {
  const width = options.width ?? 420
  const height = options.height ?? 76
  const c = colors(options)
  const objects: any[] = []
  const cellW = width / Math.max(1, fields.length)
  fields.forEach((field, index) => {
    objects.push(new Rect({ ...themedBase(), left: index * cellW, top: 0, width: cellW, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth }))
    objects.push(makeText(field, index * cellW + 4, 4, cellW - 8, height - 8, { fill: c.textColor, fontSize: options.fontSize ?? 12, textAlign: 'center' }))
  })
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'packet-header' })
}

/** Kanban card with separate title, description and metadata. */
export function addKanbanCard(canvas: Canvas, data: { title?: string; description?: string; assignee?: string; tag?: string } = {}, options: CompoundOptions = {}) {
  const width = options.width ?? 190
  const height = options.height ?? 112
  const c = colors(options)
  const objects: any[] = [new Rect({ ...themedBase(), left: 0, top: 0, width, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth, rx: 8, ry: 8 })]
  objects.push(makeText(data.title ?? 'Task title', 10, 8, width - 20, 25, { fill: c.textColor, fontSize: 14, fontWeight: 'bold' }))
  objects.push(makeText(data.description ?? 'Short task description', 10, 34, width - 20, 39, { fill: c.textColor, fontSize: 12 }))
  objects.push(new Line([8, height - 30, width - 8, height - 30], { stroke: c.stroke, strokeWidth: 1 }))
  objects.push(makeText(`${data.tag ?? 'label'}   •   ${data.assignee ?? 'Unassigned'}`, 10, height - 25, width - 20, 20, { fill: c.textColor, fontSize: 10 }))
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'kanban-card' })
}

/** Simple layered actor icon; useful for C4, use-case, sequence, and journey palettes. */
export function addActorSymbol(canvas: Canvas, label = 'Actor', options: CompoundOptions = {}) {
  const width = options.width ?? 90
  const height = options.height ?? 110
  const c = colors(options)
  const headR = 11
  const cx = width / 2
  const objects: any[] = [
    new Circle({ ...themedBase(), left: cx - headR, top: 4, radius: headR, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth }),
    new Line([cx, 26, cx, 62], { stroke: c.stroke, strokeWidth: c.strokeWidth }),
    new Line([cx - 18, 39, cx + 18, 39], { stroke: c.stroke, strokeWidth: c.strokeWidth }),
    new Line([cx, 62, cx - 17, 82], { stroke: c.stroke, strokeWidth: c.strokeWidth }),
    new Line([cx, 62, cx + 17, 82], { stroke: c.stroke, strokeWidth: c.strokeWidth }),
    makeText(label, 0, 86, width, 22, { fill: c.textColor, fontSize: options.fontSize ?? 13, textAlign: 'center' }),
  ]
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'actor-symbol' })
}

/** Sequence lifeline: dashed vertical line independent from the participant node. */
export function addSequenceLifeline(canvas: Canvas, x = 200, y = 140, length = 260, options: { stroke?: string; strokeWidth?: number; dash?: number[] } = {}) {
  const line = new Line([x, y, x, y + length], {
    stroke: options.stroke ?? '#64748b',
    strokeWidth: options.strokeWidth ?? 1.5,
    strokeDashArray: options.dash ?? [6, 5],
    selectable: true,
    evented: true,
  })
  ;(line as any).set('shapeKind', 'sequence-lifeline')
  return addObjectToCanvas(canvas, line)
}

export interface ConnectorOptions {
  label?: string
  stroke?: string
  strokeWidth?: number
  dashed?: boolean
  arrowStart?: boolean
  arrowEnd?: boolean
  labelFontSize?: number
}

/**
 * Adds a movable connector segment. Endpoints are canvas coordinates, not node IDs.
 * Build snapping/reattachment separately in the editor's connector model.
 */
export function addDiagramConnector(
  canvas: Canvas,
  from: { x: number; y: number },
  to: { x: number; y: number },
  options: ConnectorOptions = {},
) {
  const stroke = options.stroke ?? '#475569'
  const strokeWidth = options.strokeWidth ?? 2
  const objects: any[] = [new Line([from.x, from.y, to.x, to.y], {
    stroke,
    strokeWidth,
    strokeDashArray: options.dashed ? [7, 5] : undefined,
    selectable: true,
    evented: true,
  })]
  const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI + 90
  const makeHead = (point: { x: number; y: number }, rotation: number) => new Triangle({
    left: point.x,
    top: point.y,
    width: 12,
    height: 14,
    originX: 'center',
    originY: 'center',
    angle: rotation,
    fill: stroke,
    stroke,
    strokeWidth: 1,
  })
  if (options.arrowEnd) objects.push(makeHead(to, angle))
  if (options.arrowStart) objects.push(makeHead(from, angle + 180))
  if (options.label) {
    const mx = (from.x + to.x) / 2
    const my = (from.y + to.y) / 2
    objects.push(makeText(options.label, mx - 65, my - 14, 130, 26, {
      fill: stroke,
      fontSize: options.labelFontSize ?? 12,
      textAlign: 'center',
    }))
  }
  const group = new Group(objects, { subTargetCheck: true, interactive: true } as any)
  ;(group as any).set('shapeKind', 'diagram-connector')
  return addObjectToCanvas(canvas, group)
}

/** Editable 2x2 quadrant frame; use quadrant labels/points as separate symbols. */
export function addQuadrantFrame(canvas: Canvas, labels: [string, string, string, string] = ['Prioritise', 'Invest', 'Defer', 'Avoid'], options: CompoundOptions = {}) {
  const width = options.width ?? 300
  const height = options.height ?? 240
  const c = colors(options)
  const objects: any[] = [new Rect({ ...themedBase(), left: 0, top: 0, width, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth })]
  objects.push(new Line([width / 2, 0, width / 2, height], { stroke: c.stroke, strokeWidth: c.strokeWidth }))
  objects.push(new Line([0, height / 2, width, height / 2], { stroke: c.stroke, strokeWidth: c.strokeWidth }))
  const cellW = width / 2
  const cellH = height / 2
  ;[
    [labels[0], 0, 0], [labels[1], cellW, 0], [labels[2], 0, cellH], [labels[3], cellW, cellH],
  ].forEach(([label, x, y]) => {
    objects.push(makeText(String(label), Number(x) + 8, Number(y) + 5, cellW - 16, 24, { fill: c.textColor, fontSize: 12, fontWeight: 'bold', textAlign: 'center' }))
  })
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'quadrant-frame' })
}

/** Add a basic Venn set as an ellipse; overlapping is controlled by the user's placement. */
export function addVennSet(canvas: Canvas, label = 'Set A', options: CompoundOptions = {}) {
  const width = options.width ?? 180
  const height = options.height ?? 180
  const c = colors(options)
  const objects: any[] = [new Ellipse({ ...themedBase(), left: 0, top: 0, rx: width / 2, ry: height / 2, fill: options.fill ?? 'rgba(59,130,246,0.15)', stroke: c.stroke, strokeWidth: c.strokeWidth })]
  objects.push(makeText(label, 12, 12, width - 24, 24, { fill: c.textColor, fontSize: options.fontSize ?? 14, fontWeight: 'bold', textAlign: 'center' }))
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'venn-set' })
}

/** Radar/chart scaffold. Axis spokes and rings are editable child objects within one group. */
export function addRadarFrame(canvas: Canvas, axes = ['A', 'B', 'C', 'D', 'E', 'F'], options: CompoundOptions = {}) {
  const size = options.width ?? options.height ?? 260
  const c = colors(options)
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.38
  const objects: any[] = []
  for (let ring = 1; ring <= 4; ring++) {
    const points = Array.from({ length: 48 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 48
      return { x: cx + Math.cos(a) * r * ring / 4, y: cy + Math.sin(a) * r * ring / 4 }
    })
    objects.push(new Polygon(points, { fill: '', stroke: c.stroke, strokeWidth: 1, selectable: true, evented: true }))
  }
  axes.forEach((axis, index) => {
    const angle = -Math.PI / 2 + Math.PI * 2 * index / axes.length
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    objects.push(new Line([cx, cy, x, y], { stroke: c.stroke, strokeWidth: 1 }))
    objects.push(makeText(axis, x - 30, y - 11, 60, 22, { fill: c.textColor, fontSize: 11, textAlign: 'center' }))
  })
  return addCompound(canvas, objects, { ...options, width: size, height: size, fill: '', stroke: c.stroke, shapeKind: options.shapeKind ?? 'radar-frame' })
}

/** XY plot scaffold with axes, no data series. */
export function addXYPlotFrame(canvas: Canvas, options: CompoundOptions = {}) {
  const width = options.width ?? 300
  const height = options.height ?? 240
  const c = colors(options)
  const padL = 34
  const padR = 14
  const padT = 14
  const padB = 30
  const x0 = padL
  const y0 = height - padB
  const x1 = width - padR
  const y1 = padT
  const objects: any[] = [new Rect({ ...themedBase(), left: 0, top: 0, width, height, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth })]
  objects.push(new Line([x0, y0, x1, y0], { stroke: c.stroke, strokeWidth: 1.5 }))
  objects.push(new Line([x0, y0, x0, y1], { stroke: c.stroke, strokeWidth: 1.5 }))
  for (let i = 1; i < 5; i++) {
    const x = x0 + (x1 - x0) * i / 5
    const y = y0 - (y0 - y1) * i / 5
    objects.push(new Line([x, y1, x, y0], { stroke: c.stroke, strokeWidth: 0.5, strokeDashArray: [3, 4] }))
    objects.push(new Line([x0, y, x1, y], { stroke: c.stroke, strokeWidth: 0.5, strokeDashArray: [3, 4] }))
  }
  objects.push(makeText('X', x1 - 10, y0 + 4, 22, 20, { fill: c.textColor, fontSize: 11 }))
  objects.push(makeText('Y', 6, y1 - 3, 22, 20, { fill: c.textColor, fontSize: 11 }))
  return addCompound(canvas, objects, { ...options, width, height, shapeKind: options.shapeKind ?? 'xy-plot-frame' })
}

/** Add one pie wedge; rotate/duplicate it to build a full pie or donut chart. */
export function addPieSlice(canvas: Canvas, options: CompoundOptions & { startAngle?: number; endAngle?: number } = {}) {
  const width = options.width ?? 120
  const height = options.height ?? 120
  const startAngle = options.startAngle ?? -90
  const endAngle = options.endAngle ?? 30
  const cx = width / 2
  const cy = height / 2
  const radius = Math.min(width, height) / 2
  const toPoint = (angle: number) => ({
    x: cx + radius * Math.cos(angle * Math.PI / 180),
    y: cy + radius * Math.sin(angle * Math.PI / 180),
  })
  const start = toPoint(startAngle)
  const end = toPoint(endAngle)
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0
  const c = colors(options)
  const slice = new Path(`M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y} Z`, {
    ...themedBase(),
    left: 0,
    top: 0,
    fill: options.fill ?? '#60a5fa',
    stroke: c.stroke,
    strokeWidth: c.strokeWidth,
    angle: 0,
  })
  const group = new Group([slice], { left: options.left ?? 80, top: options.top ?? 80 })
  ;(group as any).set('shapeKind', 'pie-slice')
  return addObjectToCanvas(canvas, group)
}

/** Wardley-map component marker with a short custom label. */
export function addWardleyComponent(canvas: Canvas, label = 'Component', options: CompoundOptions = {}) {
  return makeSymbolAdder(def('roundRect', label, options.width ?? 140, options.height ?? 44, 'wardley-component'))(canvas, options, label)
}

/** Adds a timeline event with a dot and editable label in one group. */
export function addTimelineEvent(canvas: Canvas, label = 'Event', options: CompoundOptions = {}) {
  const width = options.width ?? 165
  const height = options.height ?? 58
  const c = colors(options)
  const objects: any[] = [new Circle({ ...themedBase(), left: 0, top: 6, radius: 8, fill: options.fill ?? c.stroke, stroke: c.stroke, strokeWidth: 1 })]
  objects.push(new Line([8, 14, width, 14], { stroke: c.stroke, strokeWidth: 1.5 }))
  objects.push(makeText(label, 18, 20, width - 22, height - 22, { fill: c.textColor, fontSize: options.fontSize ?? 13 }))
  return addCompound(canvas, objects, { ...options, width, height })
}

/** Mermaid/draw.io-style rail-road terminal primitive. */
export function addRailroadTerminal(canvas: Canvas, label = '"terminal"', options: DiagramNodeOptions = {}) {
  return makeSymbolAdder(def('pill', label, options.width ?? 112, options.height ?? 42, 'railroad-terminal', 13))(canvas, options, label)
}

/** Common direct aliases for frequently used palette buttons. */
export const addFlowchartProcess = DIAGRAM_ADDERS.flowchart.process
export const addFlowchartDecision = DIAGRAM_ADDERS.flowchart.decision
export const addFlowchartTerminator = DIAGRAM_ADDERS.flowchart.terminator
export const addUMLClass = DIAGRAM_ADDERS.class.classBox
export const addSequenceParticipant = DIAGRAM_ADDERS.sequence.participant
export const addEREntity = DIAGRAM_ADDERS.entityRelationship.entity
export const addState = DIAGRAM_ADDERS.state.state
export const addMindmapTopic = DIAGRAM_ADDERS.mindmap.mainTopic
export const addArchitectureService = DIAGRAM_ADDERS.architecture.service
export const addC4Container = DIAGRAM_ADDERS.c4.container
export const addEventModelingCommand = DIAGRAM_ADDERS.eventModeling.command
export const addGanttTask = DIAGRAM_ADDERS.gantt.task
export const addGitCommit = DIAGRAM_ADDERS.git.commit
export const addIshikawaCause = DIAGRAM_ADDERS.ishikawa.cause
export const addKanbanCardSymbol = DIAGRAM_ADDERS.kanban.card
export const addPacketField = DIAGRAM_ADDERS.packet.bitField
export const addRequirement = DIAGRAM_ADDERS.requirement.requirement
export const addSankeyNode = DIAGRAM_ADDERS.sankey.node
export const addTimelineMilestone = DIAGRAM_ADDERS.timeline.milestone
export const addTreeNode = DIAGRAM_ADDERS.treeView.node
export const addTreemapTile = DIAGRAM_ADDERS.treemap.tile
export const addUseCase = DIAGRAM_ADDERS.useCase.useCase
export const addJourneyTouchpoint = DIAGRAM_ADDERS.userJourney.touchpoint
export const addVennSetSymbol = DIAGRAM_ADDERS.venn.set
export const addWardleyMapNode = DIAGRAM_ADDERS.wardleyMaps.component
export const addXYPoint = DIAGRAM_ADDERS.xy.point
export const addZenUMLParticipant = DIAGRAM_ADDERS.zenUML.participant

/** Type guard for persisted documents or imported JSON. */
export function isDiagramId(value: string): value is DiagramId {
  return Object.prototype.hasOwnProperty.call(DIAGRAM_SYMBOLS, value)
}

/**
 * Implementation notes:
 * - Relationships are deliberately separate from nodes; use addDiagramConnector as a starter.
 * - Sequence lifelines and chart frames are compound/connector primitives, not semantic node types.
 * - Persist `diagramId`, `symbolId`, `shapeKind`, and object properties on each inserted object.
 * - Consider a future custom Fabric class for semantic metadata, connectors, and migration-safe JSON.
 */

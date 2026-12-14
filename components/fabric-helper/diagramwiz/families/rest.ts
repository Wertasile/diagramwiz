/**
 * Remaining DiagramWiz families — faithful enough N/C/M/L (+ static S) for Insert palette.
 */
import { Circle, Group, Line, Path, Rect } from 'fabric'
import { THEME, EVM_THEME } from '../theme'
import * as G from '../geometries'
import {
  addActorNode,
  addCompoundNode,
  addFrameNode,
  addLabeledShape,
  addShape,
  makeText,
} from '../node-factory'
import type { ComponentDef, CreateOptions, FamilyId } from '../types'
import { VIEWPORT_SIZE_SCALE } from '@/components/fabric-helper/viewport'

const blue = () => G.pairStyle(THEME.blue)
const teal = () => G.pairStyle(THEME.teal)
const orange = () => G.pairStyle(THEME.orange)
const purple = () => G.pairStyle(THEME.purple)
const grey = () => G.pairStyle(THEME.grey)

/** Enlarge palette defaults so nodes read clearly at the default zoom. */
const sz = (n: number) => Math.round(n * VIEWPORT_SIZE_SCALE)

function R(
  family: FamilyId[],
  id: string,
  label: string,
  icon: string,
  kind: ComponentDef['kind'],
  create: ComponentDef['create'],
): ComponentDef {
  return { id, family, kind, label, icon, create }
}

function round(
  family: FamilyId[],
  id: string,
  label: string,
  w: number,
  h: number,
  style = blue(),
  rx = 10,
): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'roundRect', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoRoundRect(options.width ?? W, options.height ?? H, style, rx),
      options,
      explicit ?? options.label ?? label,
      id,
    ),
  )
}

function rect(
  family: FamilyId[],
  id: string,
  label: string,
  w: number,
  h: number,
  style = blue(),
): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'rect', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoRect(options.width ?? W, options.height ?? H, style),
      options,
      explicit ?? options.label ?? label,
      id,
    ),
  )
}

function pill(
  family: FamilyId[],
  id: string,
  label: string,
  w: number,
  h: number,
  style = purple(),
): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'pill', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoPill(options.width ?? W, options.height ?? H, style),
      options,
      explicit ?? options.label ?? label,
      id,
    ),
  )
}

function cyl(
  family: FamilyId[],
  id: string,
  label: string,
  w = 120,
  h = 80,
  style = teal(),
): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'cylinder', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoCylinder(options.width ?? W, options.height ?? H, style),
      options,
      explicit ?? options.label ?? label,
      id,
    ),
  )
}

function cloud(
  family: FamilyId[],
  id: string,
  label: string,
  w = 160,
  h = 90,
): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'cloud', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoCloud(options.width ?? W, options.height ?? H),
      options,
      explicit ?? options.label ?? label,
      id,
    ),
  )
}

function note(family: FamilyId[], id: string, label: string): ComponentDef {
  return R(family, id, label, 'note', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoNote(options.width ?? sz(140), options.height ?? sz(70)),
      options,
      explicit ?? options.label ?? label,
      id,
      14,
    ),
  )
}

function frame(family: FamilyId[], id: string, label: string, dashed = true): ComponentDef {
  return R(family, id, label, 'frame', 'C', (canvas, options = {}, explicit) =>
    addFrameNode(canvas, explicit ?? options.label ?? label, options, id, dashed),
  )
}

function actor(family: FamilyId[], id: string, label: string): ComponentDef {
  return R(family, id, label, 'actor', 'N', (canvas, options = {}, explicit) =>
    addActorNode(canvas, explicit ?? options.label ?? label, options, id),
  )
}

function k(family: FamilyId[], id: string, label: string): ComponentDef {
  return { id, family: family, kind: 'K', label, icon: 'connector', edgeStyle: id, create: () => null }
}

function hex(family: FamilyId[], id: string, label: string, w = 140, h = 58): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'hexagon', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoHexagon(options.width ?? W, options.height ?? H, orange()),
      options,
      explicit ?? options.label ?? label,
      id,
    ),
  )
}

function diamond(family: FamilyId[], id: string, label: string, w = 56, h = 56): ComponentDef {
  const W = sz(w)
  const H = sz(h)
  return R(family, id, label, 'diamond', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoDiamond(options.width ?? W, options.height ?? H, orange()),
      options,
      explicit ?? options.label ?? label,
      id,
      14,
    ),
  )
}

function circ(family: FamilyId[], id: string, label: string, d = 36, text?: string): ComponentDef {
  const D = sz(d)
  return R(family, id, label, 'circle', 'N', (canvas, options = {}, explicit) =>
    addLabeledShape(
      canvas,
      G.geoCircle(options.width ?? D, blue()),
      options,
      explicit ?? options.label ?? text ?? label,
      id,
      14,
    ),
  )
}

/* ---- Mind map ---- */
export const MM_COMPONENTS: ComponentDef[] = [
  pill(['mm'], 'mm.root', 'Central Topic', 180, 70, purple()),
  pill(['mm'], 'mm.branch', 'Main branch', 120, 36, blue()),
  pill(['mm'], 'mm.subbranch', 'Sub-branch', 110, 32, teal()),
  R(['mm'], 'mm.leaf', 'Leaf', 'text', 'N', (canvas, options = {}, explicit) => {
    const w = options.width ?? 100
    const line = new Line([0, 18, w, 18], { stroke: THEME.purple.stroke, strokeWidth: 2 })
    const text = makeText(explicit ?? options.label ?? 'Detail', 0, 0, w, 16, {
      fontSize: 12,
      textAlign: 'center',
    })
    return addCompoundNode(canvas, [line, text], options, 'mm.leaf')
  }),
  note(['mm'], 'mm.floating', 'Floating topic'),
  frame(['mm'], 'mm.boundary', 'Topic boundary'),
  k(['mm'], 'mm.branch_link', 'Branch link'),
  k(['mm'], 'mm.crosslink', 'Cross-link'),
]

/* ---- Architecture ---- */
export const ARCH_COMPONENTS: ComponentDef[] = [
  // Distinct visuals only — drop near-identical round clones (api/identity/monitoring/… → service)
  round(['arch'], 'arch.system', 'System', 170, 78),
  round(['arch'], 'arch.service', 'Service', 145, 68),
  round(['arch'], 'arch.web_app', 'Web App', 150, 68),
  round(['arch'], 'arch.client', 'Client', 140, 64),
  rect(['arch']   , 'arch.server', 'Server', 150, 82),
  R(['arch'], 'arch.load_balancer', 'Load Balancer', 'trapezoid', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoTrapezoid(o.width ?? 160, o.height ?? 70, blue()), o, e ?? 'Load Balancer', 'arch.load_balancer'),
  ),
  cyl(['arch'], 'arch.database', 'Database'),
  cyl(['arch'], 'arch.cache', 'Cache', 120, 76),
  rect(['arch'], 'arch.queue', 'Message Queue', 155, 68),
  hex(['arch'], 'arch.gateway', 'Gateway'),
  cloud(['arch'], 'arch.cloud', 'Cloud'),
  cloud(['arch'], 'arch.external_system', 'External System'),
  actor(['arch'], 'arch.user', 'User'),
  R(['arch'], 'arch.component', 'Component', 'subroutine', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoSubroutine(o.width ?? 155, o.height ?? 78, blue()), o, e ?? 'Component', 'arch.component'),
  ),
  frame(['arch']  , 'arch.zone', 'Zone'),
  // Aliases kept for sample JSON / old ids
  { ...round(['arch'], 'arch.subsystem', 'Subsystem', 160, 72), palette: false },
  { ...round(['arch'], 'arch.microservice', 'Microservice', 155, 68), palette: false },
  { ...round(['arch'], 'arch.mobile_app', 'Mobile App', 150, 68), palette: false },
  { ...round(['arch'], 'arch.api', 'API', 120, 60), palette: false },
  { ...round(['arch'], 'arch.identity', 'Identity', 140, 64), palette: false },
  { ...round(['arch'], 'arch.monitoring', 'Monitoring', 145, 64), palette: false },
  { ...hex(['arch'], 'arch.topic', 'Topic'), palette: false },
  { ...cyl(['arch'], 'arch.object_storage', 'Object Storage', 150, 82), palette: false },
  { ...cloud(['arch'], 'arch.external_api', 'External API'), palette: false },
  { ...hex(['arch'], 'arch.firewall', 'Firewall'), palette: false },
  { ...cloud(['arch'], 'arch.network', 'Network'), palette: false },
  { ...note(['arch'], 'arch.file', 'File'), palette: false },
  { ...frame(['arch'], 'arch.container_boundary', 'Container Boundary'), palette: false },
  k(['arch'], 'arch.flow', 'Flow'),
  k(['arch'], 'arch.bidirectional', 'Bidirectional'),
  k(['arch'], 'arch.dependency', 'Dependency'),
  k(['arch'], 'arch.event_link', 'Event link'),
  k(['arch'], 'arch.request_response', 'Request/Response'),
]

/* ---- Block ---- */
export const BLK_COMPONENTS: ComponentDef[] = [
  rect(['blk'], 'blk.block', 'Block', 170, 84),
  rect(['blk'], 'blk.part', 'Part', 155, 68),
  round(['blk'], 'blk.value_type', 'Value Type', 145, 62),
  round(['blk'], 'blk.reference', 'Reference', 145, 62),
  note(['blk'], 'blk.constraint', '{ constraint }'),
  rect(['blk'], 'blk.requirement', 'Requirement', 180, 78),
  rect(['blk'], 'blk.port', 'port', 52, 28, grey()),
  rect(['blk'], 'blk.proxy_port', 'proxyPort', 72, 30, grey()),
  note(['blk']    , 'blk.package', 'Package'),
  actor(['blk'], 'blk.actor', 'Actor'),
  R(['blk'], 'blk.item_flow', 'Item Flow', 'parallelogram', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoParallelogram(o.width ?? 140, o.height ?? 62, blue()), o, e ?? 'Item Flow', 'blk.item_flow'),
  ),
  circ(['blk'], 'blk.junction', 'Junction', 14, ''),
  frame(['blk'], 'blk.group', 'Group'),
  k(['blk'], 'blk.arrow', 'Arrow'),
  k(['blk'], 'blk.bidirectional', 'Bidirectional'),
  k(['blk'], 'blk.line', 'Line'),
  k(['blk'], 'blk.dependency', 'Dependency'),
  k(['blk'] , 'blk.bus', 'Bus'),
]

/* ---- Cynefin ---- */
export const CYN_COMPONENTS: ComponentDef[] = [
  // Standard layout: Complex TL, Complicated TR, Chaotic BL, Clear BR
  rect(['cyn'], 'cyn.complex', 'Complex\nProbe-Sense-Respond', 210, 115, purple()),
  rect(['cyn'], 'cyn.complicated', 'Complicated\nSense-Analyse-Respond', 210, 115, blue()),
  rect(['cyn'], 'cyn.chaotic', 'Chaotic\nAct-Sense-Respond', 210, 115, orange()),
  rect(['cyn'], 'cyn.clear', 'Clear\nSense-Categorise-Respond', 210, 115, teal()),
  circ(['cyn'], 'cyn.confusion', 'Disorder', 110, 'Disorder'),
  round(['cyn'], 'cyn.domain_label', 'Domain', 120, 40, grey()),
  note(['cyn'], 'cyn.practice', 'Practice / Policy'),
  round(['cyn'], 'cyn.item', 'Situation', 100, 36, grey()),
  k(['cyn'], 'cyn.transition', 'Transition'),
]

/* ---- Event modeling ---- */
export const EVM_COMPONENTS: ComponentDef[] = [
  actor(['evm'], 'evm.actor', 'Actor'),
  round(['evm'], 'evm.command', 'Command', 155, 64, {
    fill: EVM_THEME.command.fill,
    stroke: EVM_THEME.command.stroke,
  }),
  R(['evm'], 'evm.event', 'Domain Event', 'parallelogram', 'N', (c, o = {}, e) =>
    addLabeledShape(
      c,
      G.geoParallelogram(o.width ?? 170, o.height ?? 66, {
        fill: EVM_THEME.event.fill,
        stroke: EVM_THEME.event.stroke,
      }),
      o,
      e ?? 'Domain Event',
      'evm.event',
    ),
  ),
  R(['evm'], 'evm.error_event', 'Error Event', 'parallelogram', 'N', (c, o = {}, e) =>
    addLabeledShape(
      c,
      G.geoParallelogram(o.width ?? 160, o.height ?? 60, G.pairStyle(THEME.red)),
      o,
      e ?? 'Error',
      'evm.error_event',
    ),
  ),
  rect(['evm'], 'evm.read_model', 'Read Model', 170, 76, {
    fill: EVM_THEME.readModel.fill,
    stroke: EVM_THEME.readModel.stroke,
  }),
  hex(['evm'], 'evm.automation', 'Automation'),
  cloud(['evm'], 'evm.external_system', 'External System'),
  circ(['evm'], 'evm.hotspot', 'Hotspot', 40, '!'),
  frame(['evm'], 'evm.lane', 'Swimlane'),
  frame(['evm'], 'evm.boundary', 'Bounded Context'),
  rect(['evm'], 'evm.screen', 'User View', 165, 72, {
    fill: EVM_THEME.screen.fill,
    stroke: EVM_THEME.screen.stroke,
  }),
  k(['evm'], 'evm.link', 'Link'),
]

/* ---- Gantt (static) ---- */
export const GANTT_COMPONENTS: ComponentDef[] = [
  R(['gantt'], 'gantt.chart', 'Gantt chart', 'ganttChart', 'S', (c, o = {}) => {
    const w = o.width ?? 360
    const h = o.height ?? 180
    const frame = G.geoRect(w, h, grey())
    const header = G.geoRect(w, 28, { fill: THEME.blue.fill, stroke: THEME.blue.stroke })
    const title = makeText(o.label ?? 'Project plan', 10, 6, w - 20, 18, {
      fontWeight: 'bold',
      fontSize: 12,
    })
    const rows = [0.35, 0.55, 0.4, 0.7].map((frac, i) => {
      const barW = (w - 100) * frac
      const y = 44 + i * 32
      const label = makeText(['Design', 'Build', 'Test', 'Launch'][i], 8, y, 72, 20, { fontSize: 10 })
      const bar = G.geoRoundRect(barW, 18, i === 1 ? purple() : blue(), 4).set({
        left: 88,
        top: y,
      })
      return [label, bar]
    })
    const today = G.geoRect(2, h - 36, { fill: THEME.red.stroke, stroke: THEME.red.stroke }).set({
      left: w * 0.62,
      top: 32,
    })
    return addCompoundNode(
      c,
      [frame, header, title, today as never, ...rows.flat() as never[]],
      o,
      'gantt.chart',
    )
  }),
  round(['gantt'], 'gantt.task', 'Task', 170, 34, blue(), 4),
  rect(['gantt'], 'gantt.summary', 'Summary Task', 190, 36, purple()),
  diamond(['gantt'], 'gantt.milestone', 'Milestone'),
  R(['gantt'], 'gantt.today', 'Today', 'ganttToday', 'M', (c, o = {}) =>
    addShape(
      c,
      G.geoRect(3, o.height ?? 130, { fill: THEME.red.stroke, stroke: THEME.red.stroke }),
      o,
      'gantt.today',
    ),
  ),
  { ...round(['gantt'], 'gantt.section', 'Project Phase', 240, 42, teal()), palette: false },
  { ...circ(['gantt'], 'gantt.dependency_anchor', '', 12, ''), palette: false },
  { ...rect(['gantt'], 'gantt.label', 'Task Label', 135, 30, grey()), palette: false },
  { ...frame(['gantt'], 'gantt.axis', 'Gantt axis', false), palette: false },
  { ...frame(['gantt'], 'gantt.table', 'Task table', false), palette: false },
  {
    ...R(['gantt'], 'gantt.weekend', 'Weekend band', 'rect', 'M', (c, o = {}) =>
      addShape(
        c,
        G.geoRect(o.width ?? 40, o.height ?? 120, {
          fill: 'rgba(138,148,166,0.2)',
          stroke: 'transparent',
        }),
        o,
        'gantt.weekend',
      ),
    ),
    palette: false,
  },
  k(['gantt'], 'gantt.dependency', 'Dependency'),
]

/* ---- Git ---- */
export const GIT_COMPONENTS: ComponentDef[] = [
  circ(['git'], 'git.commit', 'Commit', 42, 'C'),
  circ(['git'], 'git.merge_commit', 'Merge', 48, 'M'),
  circ(['git'], 'git.cherry_pick', 'Cherry-pick', 42, 'C'),
  circ(['git'], 'git.reverse', 'Revert', 42, 'R'),
  circ(['git'], 'git.rebase', 'Rebase', 42, 'R'),
  round(['git'], 'git.branch_label', 'feature/name', 140, 34, teal(), 12),
  R(['git'], 'git.tag', 'Tag', 'brace', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoPill(o.width ?? 86, o.height ?? 36, orange()), o, e ?? 'v1.0.0', 'git.tag', 11),
  ),
  cloud(['git'], 'git.remote', 'Remote', 140, 78),
  cyl(['git'], 'git.repository', 'Repository', 145, 88),
  note(['git'], 'git.stash', 'Stash'),
  rect(['git'], 'git.branch', 'Branch Lane', 300, 44, grey()),
  circ(['git'], 'git.head', 'HEAD', 28, 'H'),
  k(['git'], 'git.edge', 'Edge'),
]

/* ---- Ishikawa static ---- */
export const ISH_COMPONENTS: ComponentDef[] = [
  rect(['ish'], 'ish.effect', 'Effect', 150, 78, orange()),
  R(['ish'], 'ish.spine', 'Spine', 'line', 'M', (c, o = {}) =>
    addShape(
      c,
      new Line([0, 0, o.width ?? 360, 0], { stroke: THEME.ink, strokeWidth: 3 }),
      o,
      'ish.spine',
    ),
  ),
  round(['ish'], 'ish.category', 'Category', 120, 44, blue()),
  R(['ish'], 'ish.bone', 'Bone', 'line', 'M', (c, o = {}) =>
    addShape(
      c,
      new Line([0, 40, o.width ?? 100, 0], { stroke: THEME.grey.stroke, strokeWidth: 2 }),
      o,
      'ish.bone',
    ),
  ),
  R(['ish'], 'ish.major_cause', 'Major Cause', 'parallelogram', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoParallelogram(o.width ?? 145, o.height ?? 62, blue()), o, e ?? 'Major Cause', 'ish.major_cause'),
  ),
  round(['ish'], 'ish.cause', 'Cause', 130, 54, teal()),
  round(['ish'], 'ish.subcause', 'Sub-cause', 125, 46, grey()),
  round(['ish'], 'ish.root', 'Root cause', 130, 50, orange()),
  // 4P / 6M category presets
  ...['People', 'Process', 'Product', 'Place', 'Equipment', 'Material', 'Measurement', 'Environment'].map(
    (name) => round(['ish'], `ish.cat_${name.toLowerCase()}`, name, 120, 44, blue()),
  ),
]

/* ---- Kanban (premade board + card; chips hidden from palette) ---- */
function kanCardObjects(w: number, h: number, title: string, desc = 'Description', meta = 'label • Unassigned') {
  return [
    G.geoRoundRect(w, h, grey(), 8),
    makeText(title, 10, 8, w - 20, 22, { fontWeight: 'bold', fontSize: 13 }),
    makeText(desc, 10, 34, w - 20, 30, { fontSize: 11 }),
    makeText(meta, 10, h - 22, w - 20, 16, { fontSize: 10 }),
  ]
}

export const KAN_COMPONENTS: ComponentDef[] = [
  R(['kan'], 'kan.board', 'Kanban board', 'kanbanBoard', 'C', (c, o = {}) => {
    const w = o.width ?? 420
    const h = o.height ?? 260
    // Large boards from samples are empty containers; Insert uses a premade starter.
    if (w >= 500 || o.props?.empty) {
      return addFrameNode(c, o.label ?? 'Board', { ...o, width: w, height: h }, 'kan.board', false)
    }
    const colW = (w - 24) / 3
    const board = G.geoRoundRect(w, h, { fill: '#e8ecf1', stroke: THEME.grey.stroke }, 8)
    const title = makeText(o.label ?? 'Sprint board', 12, 8, w - 24, 20, {
      fontWeight: 'bold',
      fontSize: 13,
    })
    const cols = ['Backlog', 'In progress', 'Done'].map((name, i) => {
      const x = 8 + i * (colW + 4)
      const col = G.geoRoundRect(colW, h - 40, { fill: '#fff', stroke: THEME.grey.stroke }, 6).set({
        left: x,
        top: 32,
      })
      const head = makeText(name, x + 8, 38, colW - 16, 18, { fontSize: 11, fontWeight: 'bold' })
      const card = G.geoRoundRect(colW - 16, 48, grey(), 6).set({ left: x + 8, top: 64 })
      const cardT = makeText('Task', x + 14, 72, colW - 28, 16, { fontSize: 11 })
      return [col, head, card, cardT]
    })
    return addCompoundNode(c, [board, title, ...cols.flat() as never[]], o, 'kan.board')
  }),
  R(['kan'], 'kan.column', 'Column', 'kanbanColumn', 'C', (c, o = {}, e) => {
    const w = o.width ?? 180
    const h = o.height ?? 220
    const col = G.geoRoundRect(w, h, { fill: '#fff', stroke: THEME.grey.stroke }, 6)
    const head = makeText(e ?? o.label ?? 'Column', 10, 8, w - 20, 22, {
      fontWeight: 'bold',
      fontSize: 12,
    })
    const card = G.geoRoundRect(w - 16, 56, grey(), 6).set({ left: 8, top: 36 })
    return addCompoundNode(c, [col, head, card as never], o, 'kan.column')
  }),
  R(['kan'], 'kan.backlog', 'Backlog', 'kanbanColumn', 'C', (c, o = {}, e) => {
    const w = o.width ?? 180
    const h = o.height ?? 220
    const col = G.geoRoundRect(w, h, { fill: '#fff', stroke: THEME.grey.stroke }, 6)
    const head = makeText(e ?? o.label ?? 'Backlog', 10, 8, w - 20, 22, {
      fontWeight: 'bold',
      fontSize: 12,
    })
    return addCompoundNode(c, [col, head], o, 'kan.backlog')
  }),
  R(['kan'], 'kan.card', 'Task card', 'kanbanCard', 'N', (c, o = {}, e) => {
    const w = o.width ?? 155
    const h = o.height ?? 90
    const title = e ?? o.label ?? 'Task title'
    const desc =
      (o.props?.desc as string | undefined) ??
      (Array.isArray(o.props?.labels)
        ? (o.props!.labels as Array<[string, string]>).map(([n]) => n).join(', ')
        : 'Description')
    const meta =
      (o.props?.meta as string | undefined) ??
      ([o.props?.id, o.props?.who].filter(Boolean).join(' · ') || 'label • Unassigned')
    return addCompoundNode(c, kanCardObjects(w, h, title, desc, meta) as never[], o, 'kan.card')
  }),
  round(['kan'], 'kan.label', 'Label', 86, 28, orange(), 10),
  { ...rect(['kan'], 'kan.swimlane', 'Swimlane', 620, 110, grey()), palette: false },
  { ...circ(['kan'], 'kan.assignee', 'A', 28, 'A'), palette: false },
  { ...round(['kan'], 'kan.due_date', 'Due date', 86, 28, grey(), 10), palette: false },
  { ...hex(['kan'], 'kan.blocker', 'Blocked', 105, 42), palette: false },
]

/* ---- Packet static ---- */
export const PKT_COMPONENTS: ComponentDef[] = [
  frame(['pkt'], 'pkt.frame', 'Packet', false),
  rect(['pkt'], 'pkt.field', 'Field\n0..15', 90, 76, blue()),
  rect(['pkt'], 'pkt.ethernet_header', 'Ethernet Header', 120, 70),
  rect(['pkt'], 'pkt.ip_header', 'IP Header', 120, 70),
  rect(['pkt'], 'pkt.tcp_header', 'TCP Header', 120, 70),
  rect(['pkt'], 'pkt.udp_header', 'UDP Header', 120, 70),
  rect(['pkt'], 'pkt.payload', 'Payload', 150, 70, teal()),
  rect(['pkt'], 'pkt.checksum', 'Checksum', 100, 70, orange()),
  rect(['pkt'], 'pkt.reserved', 'Reserved', 80, 70, grey()),
  rect(['pkt'], 'pkt.flags', 'Flags', 80, 70, purple()),
  rect(['pkt'], 'pkt.variable', 'Variable', 100, 70, teal()),
  rect(['pkt'], 'pkt.protocol_layer', 'Protocol Layer', 200, 50),
  R(['pkt'], 'pkt.ruler', 'Bit ruler', 'rect', 'M', (c, o = {}) => {
    const w = o.width ?? 320
    const objs: import('fabric').FabricObject[] = [
      new Line([0, 12, w, 12], { stroke: THEME.ink, strokeWidth: 1 }),
    ]
    for (let i = 0; i <= 16; i++) {
      const x = (w / 16) * i
      objs.push(new Line([x, 4, x, 20], { stroke: THEME.ink, strokeWidth: 1 }))
      objs.push(makeText(String(i), x - 6, 22, 16, 14, { fontSize: 9, textAlign: 'center' }))
    }
    return addCompoundNode(c, objs, o, 'pkt.ruler')
  }),
]

/* ---- Charts static ---- */
export const PIE_COMPONENTS: ComponentDef[] = [
  R(['pie'], 'pie.chart', 'Pie chart', 'wedge', 'S', (c, o = {}) => staticPie(c, o, false)),
  R(['pie'], 'pie.donut', 'Donut chart', 'wedge', 'S', (c, o = {}) => staticPie(c, o, true)),
  { ...round(['pie'], 'pie.legend_item', 'Category — 25%', 160, 34, grey()), palette: false },
  { ...round(['pie'], 'pie.data_label', 'Label 25%', 110, 32, grey()), palette: false },
  {
    ...R(['pie'], 'pie.total_label', 'Total', 'circle', 'L', (c, o = {}, e) =>
      addLabeledShape(c, G.geoCircle(o.width ?? 54, grey()), o, e ?? '100%', 'pie.total_label', 11),
    ),
    palette: false,
  },
  {
    ...R(['pie'], 'pie.leader_line', 'Leader', 'line', 'M', (c, o = {}) =>
      addShape(c, new Line([0, 0, 40, 20], { stroke: THEME.ink, strokeWidth: 1 }), o, 'pie.leader_line'),
    ),
    palette: false,
  },
  {
    ...R(['pie'], 'pie.title', 'Pie title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'Pie Chart', 0, 0, 160, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'pie.title'),
    ),
    palette: false,
  },
  {
    ...R(['pie'], 'pie.legend', 'Legend', 'frame', 'S', (c, o = {}) =>
      addFrameNode(c, 'Legend', { ...o, width: 140, height: 90 }, 'pie.legend', false),
    ),
    palette: false,
  },
]

function staticPie(canvas: Parameters<ComponentDef['create']>[0], options: CreateOptions, donut: boolean) {
  const d = options.width ?? 200
  const r = d / 2
  const colors = [THEME.blue.fill, THEME.teal.fill, THEME.orange.fill, THEME.purple.fill]
  const strokes = [THEME.blue.stroke, THEME.teal.stroke, THEME.orange.stroke, THEME.purple.stroke]
  const slices = [0.3, 0.25, 0.25, 0.2]
  let a0 = -Math.PI / 2
  const objs: import('fabric').FabricObject[] = []
  slices.forEach((frac, i) => {
    const a1 = a0 + frac * Math.PI * 2
    const x0 = r + Math.cos(a0) * r
    const y0 = r + Math.sin(a0) * r
    const x1 = r + Math.cos(a1) * r
    const y1 = r + Math.sin(a1) * r
    const large = frac > 0.5 ? 1 : 0
    objs.push(
      new Path(`M ${r} ${r} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`, {
        fill: colors[i],
        stroke: strokes[i],
        strokeWidth: 1,
      }),
    )
    a0 = a1
  })
  if (donut) {
    objs.push(
      new Circle({
        left: r * 0.45,
        top: r * 0.45,
        radius: r * 0.35,
        fill: '#fff',
        stroke: THEME.grey.stroke,
      }),
    )
  }
  return addCompoundNode(canvas, objs, options, donut ? 'pie.donut' : 'pie.chart')
}

export const QUAD_COMPONENTS: ComponentDef[] = [
  R(['quad'], 'quad.plot', 'Quadrant Matrix', 'rect', 'S', (c, o = {}) => {
    const w = o.width ?? 300
    const h = o.height ?? 240
    const frame = G.geoRect(w, h, grey())
    const v = new Line([w / 2, 0, w / 2, h], { stroke: THEME.ink, strokeWidth: 1.25 })
    const hz = new Line([0, h / 2, w, h / 2], { stroke: THEME.ink, strokeWidth: 1.25 })
    return addCompoundNode(c, [frame, v, hz], o, 'quad.plot')
  }),
  rect(['quad'], 'quad.region', 'Region', 140, 110, blue()),
  circ(['quad'], 'quad.point', 'Point', 18, ''),
  round(['quad'], 'quad.axis_label', 'Axis Label', 120, 30, grey()),
  {
    ...R(['quad'], 'quad.title', 'Title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'Quadrant', 0, 0, 200, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'quad.title'),
    ),
    palette: false,
  },
  R(['quad'], 'quad.axis_x', 'X Axis', 'line', 'M', (c, o = {}) =>
    addShape(c, new Line([0, 0, o.width ?? 280, 0], { stroke: THEME.ink, strokeWidth: 1.5 }), o, 'quad.axis_x'),
  ),
  R(['quad'], 'quad.axis_y', 'Y Axis', 'line', 'M', (c, o = {}) =>
    addShape(c, new Line([0, o.height ?? 220, 0, 0], { stroke: THEME.ink, strokeWidth: 1.5 }), o, 'quad.axis_y'),
  ),
  R(['quad'], 'quad.midlines', 'Midlines', 'line', 'M', (c, o = {}) => {
    const w = o.width ?? 300
    const h = o.height ?? 240
    return addShape(
      c,
      new Group([
        new Line([w / 2, 0, w / 2, h], { stroke: THEME.grey.stroke, strokeWidth: 1, strokeDashArray: [4, 4] }),
        new Line([0, h / 2, w, h / 2], { stroke: THEME.grey.stroke, strokeWidth: 1, strokeDashArray: [4, 4] }),
      ]),
      o,
      'quad.midlines',
    )
  }),
]

export const RADAR_COMPONENTS: ComponentDef[] = [
  R(['radar']   , 'radar.chart', 'Radar Chart', 'circle', 'S', (c, o = {}) => {
    const d = o.width ?? 220
    const r = d / 2
    const objs: import('fabric').FabricObject[] = []
    ;[1, 0.66, 0.33].forEach((s) => {
      objs.push(
        new Circle({
          left: r - r * s,
          top: r - r * s,
          radius: r * s,
          fill: 'transparent',
          stroke: THEME.grey.stroke,
          strokeWidth: 1,
        }),
      )
    })
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
      objs.push(
        new Line([r, r, r + Math.cos(a) * r, r + Math.sin(a) * r], {
          stroke: THEME.grey.stroke,
          strokeWidth: 1,
        }),
      )
    }
    return addCompoundNode(c, objs, o, 'radar.chart')
  }),
  circ(['radar'], 'radar.data_point', 'Point', 12, ''),
  { ...round(['radar'], 'radar.legend_item', 'Series A', 120, 30, grey()), palette: false },
  round(['radar'], 'radar.axis_label', 'Axis', 80, 28, grey()),
  R(['radar'], 'radar.series', 'Series', 'polygon', 'S', (c, o = {}) => {
    const d = o.width ?? 160
    const r = d / 2
    const pts = [0, 1, 2, 3, 4].map((i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
      const rr = r * (0.5 + (i % 3) * 0.15)
      return { x: r + Math.cos(a) * rr, y: r + Math.sin(a) * rr }
    })
    return addShape(
      c,
      new Path(ptsToPath(pts), {
        fill: 'rgba(31,95,168,0.25)',
        stroke: THEME.blue.stroke,
        strokeWidth: 1.5,
      }),
      o,
      'radar.series',
    )
  }),
  {
    ...R(['radar'], 'radar.title', 'Title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'Radar', 0, 0, 160, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'radar.title'),
    ),
    palette: false,
  },
  {
    ...R(['radar'], 'radar.legend', 'Legend', 'frame', 'S', (c, o = {}) =>
      addFrameNode(c, 'Legend', { ...o, width: 120, height: 70 }, 'radar.legend', false),
    ),
    palette: false,
  },
  R(['radar'], 'radar.ring', 'Ring', 'circle', 'M', (c, o = {}) =>
    addShape(
      c,
      new Circle({
        left: 0,
        top: 0,
        radius: (o.width ?? 180) / 2,
        fill: 'transparent',
        stroke: THEME.grey.stroke,
      }),
      o,
      'radar.ring',
    ),
  ),
]

function ptsToPath(pts: { x: number; y: number }[]) {
  return `M ${pts.map((p) => `${p.x} ${p.y}`).join(' L ')} Z`
}

/* ---- Railroad (shared across dialects) ---- */
export const RR_COMPONENTS: ComponentDef[] = [
  round(['rr'], 'rr.terminal', '"terminal"', 105, 42, teal(), 16),
  rect(['rr'], 'rr.nonterminal', 'rule-name', 120, 42, blue()),
  rect(['rr'], 'rr.sequence', 'Sequence', 120, 42, grey()),
  diamond(['rr'], 'rr.choice', 'Choice', 112, 70),
  diamond(['rr'], 'rr.alternation', 'Alternative', 112, 70),
  diamond(['rr'], 'rr.ordered_choice', 'Ordered Choice', 130, 76),
  round(['rr'], 'rr.optional', '[ optional ]', 130, 42, orange()),
  round(['rr'], 'rr.repetition', 'Repeat', 100, 42, purple()),
  round(['rr'], 'rr.zero_or_more', 'Zero or more', 130, 42, purple()),
  round(['rr'], 'rr.one_or_more', 'One or more', 130, 42, purple()),
  rect(['rr'], 'rr.rule', 'rule = expression', 190, 48),
  circ(['rr'], 'rr.start', 'Start', 28, '▶'),
  circ(['rr'], 'rr.end', 'End', 28, '■'),
]

/* ---- Requirement ---- */
export const REQ_COMPONENTS: ComponentDef[] = [
  R(['req'], 'req.requirement', 'Requirement', 'rect', 'N', (c, o = {}, e) => reqCard(c, o, e ?? 'REQ-001', 'Requirement')),
  R(['req'], 'req.functional', 'Functional', 'rect', 'N', (c, o = {}, e) => reqCard(c, o, 'REQ-F', e ?? 'Functional Requirement')),
  R(['req'], 'req.interface', 'Interface Req', 'rect', 'N', (c, o = {}, e) => reqCard(c, o, 'REQ-I', e ?? 'Interface Requirement')),
  R(['req'], 'req.performance', 'Performance', 'rect', 'N', (c, o = {}, e) => reqCard(c, o, 'REQ-P', e ?? 'Performance Requirement')),
  note(['req'], 'req.constraint', 'Constraint'),
  round(['req'], 'req.verification', 'Verification', 145, 58, teal()),
  round(['req'], 'req.test_case', 'Test Case', 145, 58, blue()),
  actor(['req'], 'req.stakeholder', 'Stakeholder'),
  frame(['req'], 'req.package', 'Requirement Package'),
  rect(['req'], 'req.element', 'Element', 140, 60, grey()),
  round(['req'], 'req.satisfy', '«satisfy»', 100, 32, grey()),
  round(['req'], 'req.derive', '«deriveReqt»', 110, 32, grey()),
  round(['req'], 'req.refine', '«refine»', 100, 32, grey()),
  k(['req'], 'req.contains', 'Contains'),
  k(['req'], 'req.derives', 'Derives'),
  k(['req'], 'req.satisfies', 'Satisfies'),
  k(['req'], 'req.verifies', 'Verifies'),
  k(['req'], 'req.refines', 'Refines'),
  k(['req'], 'req.traces', 'Traces'),
  k(['req'], 'req.copies', 'Copies'),
]

function reqCard(
  canvas: Parameters<ComponentDef['create']>[0],
  options: CreateOptions,
  id: string,
  title: string,
) {
  const w = options.width ?? 200
  const h = options.height ?? 120
  const stroke = THEME.purple.stroke
  const box = G.geoRect(w, h, { fill: THEME.purple.fill, stroke })
  const header = new Rect({
    left: 0,
    top: 0,
    width: w,
    height: 28,
    fill: '#edf2ff',
    stroke,
    strokeWidth: THEME.strokeWidth,
  })
  return addCompoundNode(
    canvas,
    [
      box,
      header,
      makeText(id, 8, 5, w - 16, 20, { fontSize: 11, fontWeight: 'bold' }),
      makeText(title, 8, 34, w - 16, 24, { fontSize: 13, fontWeight: 'bold' }),
      makeText('Description…', 8, 60, w - 16, 30, { fontSize: 11 }),
      makeText('Functional • Draft', 8, h - 22, w - 16, 16, { fontSize: 10 }),
    ],
    options,
    'req.requirement',
  )
}

/* ---- Sankey / Timeline / Tree / Treemap / Journey / Venn / Wardley / XY / Zen ---- */
export const SNK_COMPONENTS: ComponentDef[] = [
  rect(['snk'], 'snk.node', 'Node', 130, 60),
  rect(['snk'], 'snk.source', 'Source', 130, 60, teal()),
  rect(['snk'], 'snk.target', 'Target', 130, 60, orange()),
  R(['snk'], 'snk.link', 'Flow band', 'parallelogram', 'S', (c, o = {}, e) =>
    addLabeledShape(c, G.geoParallelogram(o.width ?? 180, o.height ?? 28, blue()), o, e ?? 'Flow', 'snk.link', 11),
  ),
  round(['snk'], 'snk.category', 'Category', 120, 36, grey()),
  round(['snk'], 'snk.value_label', '42 units', 90, 28, grey()),
  {
    ...R(['snk'], 'snk.title', 'Title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'Sankey', 0, 0, 160, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'snk.title'),
    ),
    palette: false,
  },
]

export const TL_COMPONENTS: ComponentDef[] = [
  R(['tl'], 'tl.timeline', 'Timeline', 'timeline', 'S', (c, o = {}) => {
    const w = o.width ?? 420
    const h = o.height ?? 120
    const axis = new Line([20, h / 2, w - 20, h / 2], { stroke: THEME.ink, strokeWidth: 2 })
    const events = [0.15, 0.4, 0.65, 0.85].map((t, i) => {
      const x = 20 + t * (w - 40)
      const dot = new Circle({
        left: x - 5,
        top: h / 2 - 5,
        radius: 5,
        fill: THEME.blue.fill,
        stroke: THEME.blue.stroke,
      })
      const label = makeText(['Start', 'Launch', 'Scale', 'Now'][i], x - 28, h / 2 + 12, 56, 16, {
        fontSize: 10,
        textAlign: 'center',
      })
      return [dot, label]
    })
    const title = makeText(o.label ?? 'Company timeline', 8, 8, w - 16, 18, {
      fontWeight: 'bold',
      fontSize: 12,
    })
    return addCompoundNode(c, [title, axis, ...events.flat() as never[]], o, 'tl.timeline')
  }),
  round(['tl'], 'tl.event', 'Event', 145, 56, blue()),
  diamond(['tl'], 'tl.milestone', 'Milestone'),
  round(['tl'], 'tl.period', 'Period', 210, 34, teal(), 4),
  {
    ...R(['tl'], 'tl.date_marker', 'Date', 'rect', 'M', (c, o = {}) =>
      addShape(c, G.geoRect(3, o.height ?? 70, { fill: THEME.ink, stroke: THEME.ink }), o, 'tl.date_marker'),
    ),
    palette: false,
  },
  { ...note(['tl'], 'tl.callout', 'Callout'), palette: false },
  { ...rect(['tl'], 'tl.lane', 'Lane', 280, 70, grey()), palette: false },
  { ...frame(['tl'], 'tl.section', 'Section', false), palette: false },
  {
    ...R(['tl'], 'tl.axis', 'Timeline axis', 'line', 'S', (c, o = {}) =>
      addShape(c, new Line([0, 0, o.width ?? 400, 0], { stroke: THEME.ink, strokeWidth: 2 }), o, 'tl.axis'),
    ),
    palette: false,
  },
  k(['tl'], 'tl.relation', 'Relation'),
]

export const TREE_COMPONENTS: ComponentDef[] = [
  // Indented-list default look
  R(['tree'], 'tree.root', 'Root', 'roundRect', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoRoundRect(o.width ?? 160, o.height ?? 36, purple(), 6), o, e ?? '📁 Root', 'tree.root', 12),
  ),
  R(['tree'], 'tree.node', 'Node', 'roundRect', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoRoundRect(o.width ?? 150, o.height ?? 32, blue(), 6), o, e ?? '  📁 Folder', 'tree.node', 12),
  ),
  R(['tree'], 'tree.leaf', 'Leaf', 'roundRect', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoRoundRect(o.width ?? 150, o.height ?? 30, grey(), 6), o, e ?? '    📄 file.ts', 'tree.leaf', 12),
  ),
  R(['tree'], 'tree.link_node', 'Link node', 'roundRect', 'N', (c, o = {}, e) =>
    addLabeledShape(c, G.geoRoundRect(o.width ?? 150, o.height ?? 30, teal(), 6), o, e ?? '  🔗 link', 'tree.link_node', 12),
  ),
  note(['tree'], 'tree.folder', 'Folder'),
  note(['tree'], 'tree.file', 'file.ts'),
  round(['tree'], 'tree.collapsed', '+ Folder', 135, 46, grey()),
  round(['tree'], 'tree.expanded', '- Folder', 135, 46, grey()),
  k(['tree'], 'tree.connector', 'Connector'),
]

export const TMAP_COMPONENTS: ComponentDef[] = [
  rect(['tmap'], 'tmap.parent', 'Parent Tile', 220, 150, blue()),
  rect(['tmap'], 'tmap.tile', 'Tile', 110, 74, teal()),
  rect(['tmap'], 'tmap.small_tile', 'Small Tile', 70, 52, orange()),
  rect(['tmap'], 'tmap.label', 'Label / Value', 110, 42, grey()),
  R(['tmap'], 'tmap.chart', 'Treemap', 'rect', 'S', (c, o = {}) => {
    const w = o.width ?? 280
    const h = o.height ?? 200
    const outer = G.geoRect(w, h, grey())
    const a = G.geoRect(w * 0.55, h, { fill: THEME.blue.fill, stroke: THEME.blue.stroke })
    const b = G.geoRect(w * 0.45, h * 0.55, { fill: THEME.teal.fill, stroke: THEME.teal.stroke }).set({
      left: w * 0.55,
      top: 0,
    })
    const d = G.geoRect(w * 0.45, h * 0.45, { fill: THEME.orange.fill, stroke: THEME.orange.stroke }).set({
      left: w * 0.55,
      top: h * 0.55,
    })
    return addCompoundNode(c, [outer, a, b as never, d as never], o, 'tmap.chart')
  }),
  frame(['tmap'], 'tmap.group', 'Group', false),
  rect(['tmap'], 'tmap.leaf', 'Leaf tile', 90, 60, purple()),
  {
    ...R(['tmap'], 'tmap.title', 'Title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'Treemap', 0, 0, 160, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'tmap.title'),
    ),
    palette: false,
  },
]

export const UJM_COMPONENTS: ComponentDef[] = [
  round(['ujm'], 'ujm.persona', 'Persona', 140, 48, purple()),
  round(['ujm'], 'ujm.stage', 'Stage', 160, 46, blue()),
  round(['ujm'], 'ujm.action', 'User Action', 160, 60, teal()),
  rect(['ujm'], 'ujm.touchpoint', 'Touchpoint', 160, 58, grey()),
  note(['ujm'], 'ujm.thought', 'User Thought'),
  circ(['ujm'], 'ujm.emotion_positive', '+', 34, '+'),
  circ(['ujm'], 'ujm.emotion_neutral', '=', 34, '='),
  circ(['ujm'], 'ujm.emotion_negative', '−', 34, '−'),
  hex(['ujm'], 'ujm.pain_point', 'Pain Point'),
  hex(['ujm'], 'ujm.opportunity', 'Opportunity'),
  frame(['ujm'], 'ujm.lane', 'Persona / Lane'),
  frame(['ujm'], 'ujm.rows', 'Journey rows', false),
  R(['ujm'], 'ujm.curve', 'Emotion curve', 'line', 'S', (c, o = {}) => {
    const w = o.width ?? 320
    const path = new Path(`M 0 40 Q ${w * 0.25} 10 ${w * 0.5} 35 T ${w} 20`, {
      fill: '',
      stroke: THEME.purple.stroke,
      strokeWidth: 2,
    })
    return addShape(c, path, o, 'ujm.curve')
  }),
]

export const VENN_COMPONENTS: ComponentDef[] = [
  R(['venn'], 'venn.set', 'Set A', 'circle', 'S', (c, o = {}, e) =>
    addLabeledShape(
      c,
      new Circle({
        left: 0,
        top: 0,
        radius: (o.width ?? 160) / 2,
        fill: 'rgba(31,95,168,0.25)',
        stroke: THEME.blue.stroke,
        strokeWidth: 1.5,
      }),
      o,
      e ?? 'Set A',
      'venn.set',
    ),
  ),
  R(['venn'], 'venn.set_b', 'Set B', 'circle', 'S', (c, o = {}, e) =>
    addLabeledShape(
      c,
      new Circle({
        left: 0,
        top: 0,
        radius: (o.width ?? 160) / 2,
        fill: 'rgba(15,123,123,0.25)',
        stroke: THEME.teal.stroke,
        strokeWidth: 1.5,
      }),
      o,
      e ?? 'Set B',
      'venn.set_b',
    ),
  ),
  R(['venn'], 'venn.set_c', 'Set C', 'circle', 'S', (c, o = {}, e) =>
    addLabeledShape(
      c,
      new Circle({
        left: 0,
        top: 0,
        radius: (o.width ?? 160) / 2,
        fill: 'rgba(229,138,31,0.25)',
        stroke: THEME.orange.stroke,
        strokeWidth: 1.5,
      }),
      o,
      e ?? 'Set C',
      'venn.set_c',
    ),
  ),
  round(['venn'], 'venn.region_label', 'A ∩ B', 100, 30, grey()),
  round(['venn'], 'venn.label', 'Set Label', 100, 30, grey()),
  {
    ...R(['venn'], 'venn.title', 'Title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'Venn', 0, 0, 160, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'venn.title'),
    ),
    palette: false,
  },
]

export const WM_COMPONENTS: ComponentDef[] = [
  R(['wm'], 'wm.canvas', 'Wardley canvas', 'rect', 'S', (c, o = {}) => {
    const w = o.width ?? 360
    const h = o.height ?? 280
    const frame = G.geoRect(w, h, grey())
    const axis = new Line([40, h - 30, w - 20, h - 30], { stroke: THEME.ink, strokeWidth: 1.5 })
    const yax = new Line([40, 20, 40, h - 30], { stroke: THEME.ink, strokeWidth: 1.5 })
    const labels = makeText('Genesis → Commodity', 50, h - 26, 200, 16, { fontSize: 10 })
    return addCompoundNode(c, [frame, axis, yax, labels], o, 'wm.canvas')
  }),
  round(['wm'], 'wm.component', 'Component', 140, 48, blue()),
  round(['wm'], 'wm.activity', 'User Need', 145, 48, purple()),
  circ(['wm'], 'wm.anchor', '', 14, ''),
  round(['wm'], 'wm.evolution_genesis', 'Genesis', 100, 34, grey()),
  round(['wm'], 'wm.evolution_custom', 'Custom', 100, 34, grey()),
  round(['wm'], 'wm.evolution_product', 'Product', 100, 34, grey()),
  round(['wm'], 'wm.evolution_commodity', 'Commodity', 120, 34, grey()),
  note(['wm'], 'wm.inertia', 'Inertia'),
  note(['wm'], 'wm.climatic', 'Climate / Pattern'),
  R(['wm'], 'wm.evolution', 'Evolution axis', 'line', 'M', (c, o = {}) =>
    addShape(c, new Line([0, 0, o.width ?? 280, 0], { stroke: THEME.ink, strokeWidth: 1.5 }), o, 'wm.evolution'),
  ),
  k(['wm'], 'wm.link', 'Link'),
]

export const XY_COMPONENTS: ComponentDef[] = [
  R(['xy'], 'xy.chart', 'XY Plot', 'rect', 'S', (c, o = {}) => {
    const w = o.width ?? 300
    const h = o.height ?? 220
    const frame = G.geoRect(w, h, grey())
    const x = new Line([30, h - 30, w - 10, h - 30], { stroke: THEME.ink, strokeWidth: 1.5 })
    const y = new Line([30, 10, 30, h - 30], { stroke: THEME.ink, strokeWidth: 1.5 })
    const bars = [0.4, 0.7, 0.55, 0.85, 0.6].map((v, i) =>
      G.geoRect(28, (h - 50) * v, { fill: THEME.blue.fill, stroke: THEME.blue.stroke }).set({
        left: 50 + i * 45,
        top: h - 30 - (h - 50) * v,
      }),
    )
    return addCompoundNode(c, [frame, x, y, ...(bars as never[])], o, 'xy.chart')
  }),
  circ(['xy'], 'xy.point', 'Point', 12, ''),
  circ(['xy'], 'xy.marker', 'Marker', 14, ''),
  round(['xy'], 'xy.axis_label', 'X Axis', 100, 30, grey()),
  round(['xy'], 'xy.tick_label', '0', 34, 24, grey()),
  { ...round(['xy'], 'xy.legend_item', 'Series A', 120, 30, grey()), palette: false },
  R(['xy'], 'xy.trend_line', 'Trend', 'line', 'M', (c, o = {}) =>
    addShape(c, new Line([0, 20, o.width ?? 180, 0], { stroke: THEME.orange.stroke, strokeWidth: 2 }), o, 'xy.trend_line'),
  ),
  R(['xy'], 'xy.axis', 'Axis', 'line', 'M', (c, o = {}) =>
    addShape(c, new Line([0, 0, o.width ?? 260, 0], { stroke: THEME.ink, strokeWidth: 1.5 }), o, 'xy.axis'),
  ),
  R(['xy'], 'xy.line_series', 'Line series', 'line', 'S', (c, o = {}) =>
    addShape(
      c,
      new Path('M 0 40 L 40 20 L 80 28 L 120 10 L 160 18', { fill: '', stroke: THEME.teal.stroke, strokeWidth: 2 }),
      o,
      'xy.line_series',
    ),
  ),
  R(['xy'], 'xy.bar_series', 'Bar series', 'rect', 'S', (c, o = {}) =>
    addShape(c, G.geoRect(o.width ?? 40, o.height ?? 80, blue()), o, 'xy.bar_series'),
  ),
  {
    ...R(['xy'], 'xy.legend', 'Legend', 'frame', 'S', (c, o = {}) =>
      addFrameNode(c, 'Legend', { ...o, width: 120, height: 70 }, 'xy.legend', false),
    ),
    palette: false,
  },
  {
    ...R(['xy'], 'xy.title', 'Title', 'text', 'L', (c, o = {}, e) =>
      addCompoundNode(c, [makeText(e ?? 'XY Chart', 0, 0, 160, 24, { fontSize: 16, fontWeight: 'bold', textAlign: 'center' })], o, 'xy.title'),
    ),
    palette: false,
  },
]

export const ZEN_COMPONENTS: ComponentDef[] = [
  rect(['zen'], 'zen.participant', 'Participant', 145, 48),
  actor(['zen'], 'zen.actor', 'Actor'),
  cyl(['zen'], 'zen.database', 'Database', 120, 76),
  R(['zen'], 'zen.activation', 'Activation', 'rect', 'M', (c, o = {}) =>
    addShape(
      c,
      G.geoRect(o.width ?? 14, o.height ?? 68, { fill: THEME.blue.fill, stroke: THEME.blue.stroke }),
      o,
      'zen.activation',
    ),
  ),
  frame(['zen'], 'zen.loop', 'loop (condition)', false),
  frame(['zen'], 'zen.alt', 'if (condition)', false),
  frame(['zen'], 'zen.opt', 'opt', false),
  frame(['zen'], 'zen.par', 'par', false),
  frame(['zen'], 'zen.try', 'try / catch / finally', false),
  note(['zen'], 'zen.comment', 'Comment'),
]

export const REST_ALL: ComponentDef[] = [
  ...MM_COMPONENTS,
  ...ARCH_COMPONENTS,
  ...BLK_COMPONENTS,
  ...CYN_COMPONENTS,
  ...EVM_COMPONENTS,
  ...GANTT_COMPONENTS,
  ...GIT_COMPONENTS,
  ...ISH_COMPONENTS,
  ...KAN_COMPONENTS,
  ...PKT_COMPONENTS,
  ...PIE_COMPONENTS,
  ...QUAD_COMPONENTS,
  ...RADAR_COMPONENTS,
  ...RR_COMPONENTS,
  ...REQ_COMPONENTS,
  ...SNK_COMPONENTS,
  ...TL_COMPONENTS,
  ...TREE_COMPONENTS,
  ...TMAP_COMPONENTS,
  ...UJM_COMPONENTS,
  ...VENN_COMPONENTS,
  ...WM_COMPONENTS,
  ...XY_COMPONENTS,
  ...ZEN_COMPONENTS,
]

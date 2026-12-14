# DiagramWiz — Component Specification (Corrected & Categorised)

Corrected version of "DiagramWiz Visual Node & Diagram Component Reference". Written to be given directly to a coding agent. Implementation-agnostic: it describes **what each symbol is and how it looks**, not how to code it.

---

## 0. How to read this document

### 0.1 Kinds (every item has exactly one)

| Code | Kind | Meaning | Gets a palette entry? |
|---|---|---|---|
| **N** | Node | Self-contained shape with a label | Yes |
| **C** | Container | Frame/boundary/lane that holds other items | Yes |
| **K** | Connector | Line between two items; has endpoints, arrowheads, optional label | Yes |
| **L** | Label | Free text anchored to a node/connector/chart | Yes (as text variants) |
| **M** | Marker | Small symbol decorating or sitting on another item | Yes |
| **S** | Scaffold | Chart or axis structure whose geometry is derived from data/config | Yes (as a chart builder) |
| **P** | Property | A style/config option or text row of another component. **Not a palette item** | No — property panel |
| **PRESET** | Template | Pre-assembled set of other components | No — template gallery |

### 0.2 Table columns

| Column | Meaning |
|---|---|
| **ID** | Stable ID, `family.component`. Never rename once created. |
| **Name** | Human-readable palette name |
| **Kind** | Code from 0.1 |
| **Visual spec** | Geometry, fill/stroke, internal structure — what makes it recognisable |
| **Text / ports / notes** | Where the label goes, default size, attachment points, editable properties |

### 0.3 Conventions

- **Sample scenes** (section 6, files `DiagramWiz_Samples.json` / `.pdf`) show every family assembled into a realistic starter diagram.

- **Default theme tokens** (all user-overridable): ink `#1B2B48`; blue stroke `#1F5FA8` / fill `#EAF1FD`; teal stroke `#0F7B7B` / fill `#E3F6F4`; orange stroke `#E58A1F` / fill `#FFF1DC`; purple stroke `#6B4FA3` / fill `#F1ECFA`; grey stroke `#8A94A6` / fill `#F3F4F6`. Stroke 1.5 px. Sans-serif 12–14 px.
- **Sizes** are defaults in px (`W×H`). Labels must fit and stay editable; shapes resize, internal proportions scale with them.
- **Ports** = connector attachment points. "4 ports" = top, right, bottom, left midpoints unless stated.
- "Shared" items (`shared.*`, section 2) are reused by many families — build once.
- Where a formal standard exists (ISO 5807, UML, SysML, Chen/crow's-foot ERD, C4, railroad grammar notation), the standard wins over the PDF's thumbnail.

---

## 1. Audit summary — what was wrong with the original PDF

1. **Wrong descriptions copy-pasted from other families.** Examples: flowchart "Merge/Extract/Sort/Collate/Summing Junction" and block-diagram "Junction" and every railroad "Start/End" were described as "a state-machine pseudostate"; C4 "Component" was described as "a capability in a value chain"; UML "Optional stereotype" and Event Modeling "Decision/Business Rule" as "a grammar construct".
2. **Placeholder thumbnails.** About two-thirds of entries show a generic image (the family's overview picture, a yellow sticky note, or an orange "rel" circle) rather than the symbol. Those images are **not usable as visual targets**; this spec replaces them with written geometry.
3. **Properties listed as components.** Gantt start date/duration, Kanban card fields, Packet field name/width, Pie colour mapping, Block layout grid, C4 "views", Ishikawa "6M/4P" templates, etc. are properties or presets, not shapes.
4. **Duplicates.** Four railroad diagrams repeat the same 10 shapes; ZenUML repeats Sequence; Sequence repeated Participant header/Participant group; Architecture had four near-identical boundaries; Pie/Quadrant/XY/Treemap each repeated "chart title/legend/tooltip" as separate entries; many "relationship" variants were the same line.
5. **Six notation errors** in thumbnails: Manual Operation (drawn upright, must be inverted trapezoid); Display (drawn as a monitor, must be the ISO display shape); Internal Storage and Sequential Storage (both drawn as cylinders); Junction in state diagrams (drawn as a rounded box, must be a small filled circle); Terminate state (drawn as a rounded box, must be an X); Cynefin quadrants in the wrong positions.
6. **Missing standard elements** (added, marked *(add)*): ERD relationship diamond and Chen attributes; sequence found/lost messages and fragment types; UML association class and lollipop/socket; flowchart loop-limit; railroad skip/comment.

Net effect: 739 listed entries → reconciled counts in Appendix B at the end.

---

## 2. Shared primitives (build once, reuse everywhere)

### 2.1 Line routing and style (used by every connector, `K`)

| Option | Values |
|---|---|
| Routing | `straight`, `orthogonal` (elbow, 8 px rounded corners optional), `curved` (cubic) |
| Dash | `solid`, `dashed` (6/4), `dotted` (2/3) |
| Width | 1–4 px (bus/thick line 4 px) |
| Endpoints | each end independently takes an **arrowhead** (below) and attaches to a node port, a point on a node edge, or floats |
| Label | optional text at start / middle / end of the line; centre label sits on a white background pill |

### 2.2 Arrowheads / end markers (`M`, attached to connector ends)

| ID | Look | Used for |
|---|---|---|
| `shared.end.none` | nothing | undirected lines |
| `shared.end.open` | open "V" (two short lines) | UML dependency, async message, navigability |
| `shared.end.filled` | filled triangle | flow direction, sync message |
| `shared.end.hollow_triangle` | hollow triangle, white fill | UML generalization / realization |
| `shared.end.hollow_diamond` | hollow diamond | UML aggregation (at whole) |
| `shared.end.filled_diamond` | filled diamond | UML composition (at whole) |
| `shared.end.circle_plus` | circle with "+" inside | SysML containment (at container) |
| `shared.end.crow_one` | single perpendicular bar `\|` | ERD "one" |
| `shared.end.crow_many` | three-prong fork | ERD "many" |
| `shared.end.crow_zero` | hollow circle `o` | ERD "zero" |
| `shared.end.cross` | "X" | sequence destroy, terminate |
| `shared.end.dot` | small filled circle | found/lost message, junction end |

Crow's-foot combinations are made by placing two markers: `exactly_one = bar+bar`, `zero_or_one = circle+bar`, `one_or_many = bar+fork`, `zero_or_many = circle+fork`.

### 2.3 Reusable shapes

| ID | Name | Kind | Visual spec |
|---|---|---|---|
| `shared.note` | Note | N | Rectangle with top-right corner folded (dog-ear ~12 px). Fill orange-light, stroke orange. Text top-left aligned, multi-line. Default 140×70. Attaches to a target via a dashed `K` with no arrowhead. |
| `shared.actor` | Stick figure | N | Circle head, vertical body, arms line, two legs. Default 40×64. Label below, centred. |
| `shared.cylinder` | Cylinder | N | Rectangle body, top cap = full ellipse (ry ≈ 12 % of height), bottom edge = half-ellipse arc. Default 80×70. Label centred in body. |
| `shared.cloud` | Cloud | N | Scalloped cloud outline (4–5 lobes). Default 120×80. |
| `shared.pill` | Pill / stadium | N | Rectangle with fully rounded ends (radius = H/2). |
| `shared.frame` | Frame / boundary | C | Rectangle, optional dashed stroke, no fill (or 4 % tint). Title text top-left, optional small tab. Children move with it. |
| `shared.swimlane` | Swimlane / pool | C | Rectangle split into lanes; each lane has a header strip (vertical text on left for horizontal lanes). Lanes add/remove/resize. |
| `shared.badge` | Badge | M | Small rounded pill with 1–3 chars (count, PK, FK, version). |
| `shared.text` | Text label | L | Free text; supports multi-line, bold/italic, alignment. Default style 12 px ink. |
| `shared.legend` | Legend | S | Box listing colour swatch + label rows; rows generated from series/categories. |
| `shared.title` | Chart/diagram title | L | Text, 16 px bold, top-centre of its frame. |

---

## 3. Families

### 3.1 Flowchart  (prefix `flow`)

Purpose: ordered steps, decisions, inputs/outputs, directional flow. Standard: **ISO 5807 / ANSI** symbols. Default 120×60 unless stated; stroke = family blue unless stated.

**Corrections to the PDF:** Manual Operation was drawn upright (must be **inverted** trapezoid). Display was drawn as a monitor (must be the ISO display shape). Internal Storage and Tape were drawn as cylinders. "Merge/Extract/Sort/Collate/Summing Junction" was one entry with a wrong description — split into six. "Database / Stored Data" were two different symbols merged — split. "Data-flow labels and connector identifiers" was a duplicate of On-page Connector. Swimlanes/subgraphs are containers, not connections.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `flow.process` | Process | N | Plain rectangle, blue fill/stroke | 120×60. Text centred. 4 ports. |
| `flow.decision` | Decision | N | Diamond (rhombus), **orange** stroke/fill | 120×80. Text centred. Ports at 4 vertices. Exits normally labelled Yes/No. |
| `flow.terminator` | Start / End (Terminator) | N | Stadium/pill, **teal** | 120×48. Text "Start"/"End". Ports: top, bottom (+ sides). |
| `flow.io` | Input / Output (Data) | N | Parallelogram; top edge shifted right by ~15 % of width | 120×60. Text centred. |
| `flow.predefined_process` | Predefined Process / Subprocess | N | Rectangle with two vertical lines inset ~10 % of width from left and right | 120×60. Text between the lines. |
| `flow.document` | Document | N | Rectangle whose bottom edge is a single sine wave (amplitude ≈ 8 % of H); flat top | 100×70. |
| `flow.multi_document` | Multiple Documents | N | 3 stacked document shapes, each offset ~6 px up-and-right; front one carries text | 110×80. |
| `flow.database` | Database | N | `shared.cylinder`, teal | 80×70. Vertical cylinder. |
| `flow.stored_data` | Stored Data | N | Rectangle with left and right edges bowed inward (concave arcs). *Choice: some libraries draw only the left side concave; keep one style consistently.* | 120×60. |
| `flow.manual_input` | Manual Input | N | Four-sided shape: left edge shorter; top edge slopes up from left (starts ~20 % of H lower on the left) to the right | 120×60. |
| `flow.manual_operation` | Manual Operation | N | **Inverted trapezoid**: top edge full width, bottom edge ≈ 70 % width, centred. Orange per original palette | 120×60. *(PDF drew it upright — wrong.)* |
| `flow.preparation` | Preparation / Initialization | N | Elongated hexagon, points left and right (point depth ≈ 15 % of width) | 120×60. |
| `flow.delay` | Delay | N | "D" shape: rectangle with right side a half-ellipse | 120×60. |
| `flow.display` | Display | N | Left side a point (≈ 15 % of width), top and bottom straight, right side a half-ellipse arc | 120×60. *(PDF drew a monitor — wrong.)* |
| `flow.internal_storage` | Internal Storage | N | Rectangle with one vertical line inset ~12 % from left **and** one horizontal line inset ~15 % from top | 100×60. *(PDF drew a cylinder — wrong.)* |
| `flow.sequential_storage` | Sequential Storage (Tape) | N | Circle with a short tail line at bottom-right, like a reel | 60×60. *(PDF drew a cylinder — wrong.)* |
| `flow.on_page_connector` | On-page Connector | N | Small circle with one letter/number | 36×36. 4 ports. Matching pairs share the same label. |
| `flow.off_page_connector` | Off-page Connector | N | Pentagon, point down (rectangle with lower corners cut to a point) | 40×50. Label inside. |
| `flow.merge` | Merge | N | Triangle pointing **down**, no text inside by default | 50×45. |
| `flow.extract` | Extract | N | Triangle pointing **up** | 50×45. |
| `flow.sort` | Sort | N | Diamond with a horizontal line through the middle | 60×60. |
| `flow.collate` | Collate | N | Hourglass: two triangles meeting at their apexes, vertical | 40×60. |
| `flow.summing_junction` | Summing Junction | N | Circle with an "X" (two diagonal lines) | 40×40. |
| `flow.or` | Or | N | Circle with a "+" (vertical + horizontal line) | 40×40. |
| `flow.loop_limit_start` | Loop Limit (start) *(add)* | N | Rectangle with the top two corners cut at 45° | 120×50. Text "Loop start". |
| `flow.loop_limit_end` | Loop Limit (end) *(add)* | N | Rectangle with the bottom two corners cut at 45° | 120×50. |
| `flow.annotation` | Annotation / Comment | N | Open square bracket `[` beside the text, joined to the target with a dashed line (ISO). Alternative: `shared.note` | Text right of bracket. |
| `flow.arrow` | Directed arrow | K | Solid line, `shared.end.filled` at target | Straight/orthogonal/curved. |
| `flow.line` | Undirected line | K | Solid line, no arrowheads | |
| `flow.dashed` | Dashed connector | K | Dashed line, optional arrowhead (data or reference flow) | |
| `flow.branch_label` | Branch / data-flow label | L | Small text on a connector: Yes, No, True, False, or a data name | Centre-of-line anchor; one component for both uses. |
| `flow.swimlane` | Swimlane | C | `shared.swimlane` | Lanes = actor/department. |
| `flow.subgraph` | Subgraph / process group | C | `shared.frame`, dashed rounded rectangle with title | Groups steps visually. |

**Not palette items:** none. (Decision labels are `flow.branch_label`.)

---

### 3.2 Class Diagram — UML  (prefix `cls`)

Purpose: static structure. Standard: **UML 2**. **Corrections:** the PDF used the same class thumbnail for all "compartment" entries and a generic "rel" circle for every relationship. Compartments, visibility markers, stereotypes and type annotations are *text content of a class*, not separate palette items. Multiplicity/role/relationship labels are labels, not relationships.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `cls.class` | Class | N | Rectangle split by two horizontal lines into 3 compartments: name (bold, centred), attributes, operations (left-aligned) | 160×110. Compartments auto-grow with rows. 4+ ports. |
| `cls.abstract_class` | Abstract Class | N | Same as class; **name in italics** (optionally `{abstract}`) | |
| `cls.interface` | Interface | N | Same box; `«interface»` stereotype line above the bold name | Operations compartment; attributes optional. |
| `cls.enumeration` | Enumeration | N | Two compartments: `«enumeration»` + name, then literals (one per row) | No operations compartment. |
| `cls.data_type` | Data Type | N | Class box with `«dataType»` stereotype; name + attributes | |
| `cls.package` | Package | C | Rectangle with a small tab at top-left (folder shape); name in tab (if contents shown) or centred | Contains other classes. |
| `cls.note` | Note | N | `shared.note` | Attached with dashed `K`. |
| `cls.constraint` | Constraint | N | `shared.note` containing text in `{curly braces}` | Dashed line to constrained elements. |
| `cls.association_class` | Association Class *(add)* | N | Class box connected by a dashed line to the middle of an association line | |
| `cls.lollipop` | Provided Interface *(add)* | M | Small circle on a short stick attached to a class | Label = interface name. |
| `cls.socket` | Required Interface *(add)* | M | Half-circle (open cup) on a short stick | Mates with a lollipop. |
| `cls.association` | Association | K | Solid line, no head | Ends take multiplicity/role labels. |
| `cls.directed_association` | Directed Association | K | Solid line, `shared.end.open` at target | |
| `cls.dependency` | Dependency | K | Dashed line, `shared.end.open` at supplier | Optional `«use»` etc. label. |
| `cls.generalization` | Generalization / Inheritance | K | Solid line, `shared.end.hollow_triangle` at parent | |
| `cls.realization` | Realization / Implements | K | Dashed line, `shared.end.hollow_triangle` at interface | |
| `cls.aggregation` | Aggregation | K | Solid line, `shared.end.hollow_diamond` at whole | |
| `cls.composition` | Composition | K | Solid line, `shared.end.filled_diamond` at whole | |
| `cls.end_label` | Multiplicity / role label | L | Small text near a connector end: `1`, `0..1`, `1..*`, `*`, role name, optional visibility/navigability | One component covers multiplicity + role names. |
| `cls.rel_label` | Relationship label | L | Text at the connector midpoint, optionally with a small filled triangle showing read direction | |

**Properties (P, class rows):** member row syntax —
attribute `visibility name : type [multiplicity] = default`; operation `visibility name(param : type) : returnType`; visibility `+` public, `-` private, `#` protected, `~` package; **static** = underlined; **abstract** = italic; stereotype = `«name»` line above class name.

---

### 3.3 Sequence Diagram  (prefix `seq`)

Purpose: messages between participants over time (top→bottom). Standard: **UML 2 interactions**. **Corrections:** the PDF showed the same A/B arrow picture for System/Service, External API and Boundary/Control/Entity, and used one participant frame for header boxes, groups and notes. "Boundary, Control, Entity" are three distinct symbols. alt/opt/loop/par/break/critical/group are **one frame component with an operator**, not seven shapes. Guards are text labels.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `seq.actor` | Actor | N | `shared.actor` as header; lifeline continues below | |
| `seq.participant` | Participant / Object | N | Rectangle header box; dashed vertical lifeline below | Header 110×40; lifeline default 320 px; text `name` or `name : Class`. |
| `seq.service` | System / Service | N | Participant box with `«service»` stereotype line, blue | Same geometry as participant. |
| `seq.external` | External API / System | N | Participant box, purple stroke, `«external»` stereotype | |
| `seq.database` | Database | N | Header is `shared.cylinder`; lifeline below | |
| `seq.boundary` | Boundary | N | Circle with a short vertical bar on its left joined by a horizontal stub; label below | 40×32 icon; lifeline below. |
| `seq.control` | Control | N | Circle with a small arrowhead on the top edge, pointing right/clockwise | 40×36 icon. |
| `seq.entity` | Entity | N | Circle with a horizontal line under it | 40×36 icon. |
| `seq.lifeline` | Lifeline | M | Dashed vertical line from header downward | Stretchable; standalone use allowed. |
| `seq.activation` | Activation / Execution bar | M | Narrow vertical rectangle (10 px wide) centred on lifeline; nested activations offset 4 px | Hollow or light fill. |
| `seq.msg_sync` | Synchronous message | K | Solid horizontal line, `shared.end.filled` | Label above. |
| `seq.msg_async` | Asynchronous message | K | Solid line, `shared.end.open` | |
| `seq.msg_return` | Return message | K | **Dashed** line, `shared.end.open` | |
| `seq.msg_self` | Self-message | K | Short loop: out ~40 px right, down ~20 px, back left, arrowhead at the lifeline | |
| `seq.msg_create` | Object creation | K | Dashed line with open arrowhead ending at a participant header; the header sits lower than others | Label `«create»`. |
| `seq.destroy` | Object destruction | M | "X" (two crossing lines, 20×20) at end of a lifeline | Lifeline stops there. |
| `seq.msg_found` | Found message *(add)* | K | Solid line starting at a filled dot, arrowhead on lifeline | |
| `seq.msg_lost` | Lost message *(add)* | K | Solid line ending in a filled dot, no lifeline target | |
| `seq.number` | Sequence number | M | Number before the message label (`1`, `1.1`) or in a small circle | Auto-numbering option. |
| `seq.note` | Note | N | `shared.note`; anchored "over", "left of" or "right of" a lifeline | Dashed link to anchor. |
| `seq.group_box` | Participant group / system boundary | C | Dashed rectangle around several headers, label top-left | |
| `seq.fragment` | Combined fragment | C | Rectangle frame; pentagon "tag" top-left with operator keyword; **dashed horizontal divider** between operands; guard text in `[brackets]` at the start of each operand | Operator enum below. Spans lifelines. |
| `seq.interaction_use` *(add)* | Interaction use (`ref`) | C | Frame with `ref` tag and referenced diagram name in centre | |

**Fragment operators** (all share `seq.fragment`; palette shows them as variants): `alt` (≥ 2 operands, else-divider), `opt` (1 operand), `loop` (e.g. `loop [i < n]`), `par` (≥ 2 operands), `break`, `critical`, `group` (generic frame, user-named tag) and optionally `neg`, `assert`, `ignore`, `consider`, `seq`, `strict`.

**Properties (P):** message labels, guards, participant header text, autonumber.

---

### 3.4 Entity Relationship Diagram  (prefix `erd`)

Two notations. **Corrections:** the PDF had no relationship diamond and drew "Entity with identifying attributes" as an ellipse (that is an attribute). Every relationship was the same "1:1" circle. PK/FK/Unique/Type/Nullable are *row content* in table-style entities.

**A. Chen notation**

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `erd.entity` | Entity | N | Rectangle | 120×50. |
| `erd.weak_entity` | Weak Entity | N | Double-outline rectangle (inner rectangle ~4 px inside) | |
| `erd.associative_entity` | Associative Entity | N | Rectangle drawn **inside** a diamond | Used to resolve M:N. |
| `erd.relationship` | Relationship | N | Diamond | 100×60. Verb text inside. |
| `erd.identifying_relationship` | Identifying Relationship | N | Double-outline diamond | Links weak entity to owner. |
| `erd.attribute` | Attribute | N | Ellipse, text inside | 90×40. Joined to its entity by a plain line. |
| `erd.key_attribute` | Key Attribute | N | Ellipse, text **underlined** | |
| `erd.multivalued_attribute` | Multivalued Attribute | N | Double-outline ellipse | |
| `erd.derived_attribute` | Derived Attribute | N | **Dashed** ellipse | |
| `erd.chen_line` | Chen link | K | Plain line; cardinality `1`, `N`, `M` text near the entity end; **double line** = total participation | |

**B. Crow's-foot / table notation**

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `erd.table_entity` | Entity (table) | N | Rectangle with header row (entity name, bold) and attribute rows below separated by a line. Row = `[key badge] name : type [null?]` | 180×(32 + 24×rows). Key badge ∈ `PK`, `FK`, `UK`. NOT NULL shown as bold or `*`. |
| `erd.relationship_line` | Relationship | K | Straight or orthogonal line, crow's-foot markers (see 2.2) at each end, optional verb label | **Solid = identifying**, **dashed = non-identifying**. |
| `erd.schema_boundary` | Schema boundary | C | `shared.frame` with title | |

**Cardinality presets:** 1:1 = `exactly_one`–`exactly_one`; 1:N = `exactly_one`–`zero_or_many` / `one_or_many`; M:N = fork–fork, resolved via an `erd.associative_entity` (or join table) with two 1:N lines.

**Properties (P):** PK, FK, unique, data type, nullable/mandatory, relationship attributes, optional/mandatory participation.

---

### 3.5 State Diagram  (prefix `st`)

Standard: **UML state machine**. **Corrections:** Junction was drawn as a labelled rounded box (must be a small filled circle); Terminate as a rounded box (must be an X); Entry action / Exit action / Do activity were drawn as arrows (they're text rows inside a state).

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `st.initial` | Initial state | N | Solid dark filled circle | 20×20. One outgoing port. |
| `st.state` | State | N | Rounded rectangle; optional line under the name with internal rows | 120×50. Rows: `entry / …`, `exit / …`, `do / …`, internal transitions. |
| `st.composite` | Composite / Nested state | C | Rounded rectangle with name in a top strip; body holds sub-states | Min 240×160. Body can be split into regions with `st.region_divider`. |
| `st.final` | Final state | N | Circle containing a smaller solid filled circle (bullseye) | 24×24. |
| `st.choice` | Choice / Decision | N | Small hollow diamond, no label | 28×28. Guards on outgoing lines. |
| `st.junction` | Junction | N | Small solid filled circle | 12×12. |
| `st.fork` | Fork | N | Thick bar (≈ 80×6, horizontal or vertical) | One in, many out. |
| `st.join` | Join | N | Same bar as fork | Many in, one out. |
| `st.history_shallow` | Shallow History | N | Hollow circle with **H** | 24×24. |
| `st.history_deep` | Deep History | N | Hollow circle with **H\*** | 24×24. |
| `st.entry_point` | Entry Point | N | Small hollow circle sitting **on the border** of a composite | 18×18. |
| `st.exit_point` | Exit Point | N | Small hollow circle containing an **X**, on the border | 18×18. |
| `st.terminate` | Terminate | N | A bare **X** (two crossing lines), no circle | 20×20. |
| `st.transition` | Transition | K | Solid line, `shared.end.open`; label `event [guard] / action` | Supports self-loops. |
| `st.region_divider` | Region divider | M | Dashed line across a composite state | Concurrent regions. |
| `st.note` | Note | N | `shared.note` | |

**Properties (P):** entry/exit/do activity rows, internal transitions, event/guard/action parts of the transition label, state name.

---

### 3.6 Mind Map  (prefix `mm`)

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `mm.root` | Central / Root topic | N | Large rounded rectangle or ellipse, purple, bold 18 px text | 180×70. Branches radiate on both sides. |
| `mm.branch` | Main branch topic | N | Rounded pill, colour per branch, 14 px bold | 120×36. Level 1. |
| `mm.subbranch` | Sub-branch topic | N | Smaller pill / outlined text, lighter tint of the branch colour | Level 2. |
| `mm.leaf` | Leaf / detail | N | Plain text with a thin underline in the branch colour | Level 3+. |
| `mm.floating` | Floating topic | N | Same style as a branch but with no parent connection | |
| `mm.summary` | Summary node | N | Curly brace spanning several sibling topics, plus a topic attached to the brace's tip | |
| `mm.branch_link` | Branch connector | K | Curved (default) or straight line, tapered from parent to child, in branch colour | |
| `mm.crosslink` | Relationship / Cross-link | K | Dashed curved arrow, `shared.end.open`, optional label | Between any two topics. |
| `mm.boundary` | Group boundary | C | Rounded outline (dashed) around a set of topics, tinted | |
| `mm.callout` | Note / Callout | N | `shared.note` attached to a topic | |
| `mm.badge` | Icon / image / badge | M | Small icon or number on a topic's left | |

**Properties (P):** hierarchy level styling, branch colours, collapsed/expanded, rich text.


---

### 3.7 Architecture Diagram  (prefix `arch`)

**Corrections:** Network/Subnet, Virtual Network, Group/Boundary/Network Zone and Cloud/Environment Boundary were four copies of one idea → merged into one container with a `variant`. Directed Data Flow, Request/Response, Event/Message and Dependency were the same arrow picture → differentiated by line style. Bidirectional was drawn single-headed. "Technology/provider icons" and labels are markers/labels, not nodes. Cache, File Storage and Storage Volume reused the database cylinder → differentiated.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `arch.user` | User / Client | N | `shared.actor` | Label below. |
| `arch.web_app` | Web App / Frontend | N | Rectangle with a thin browser title bar on top (three small dots) | 140×80. |
| `arch.backend` | Backend / API | N | Rectangle with `{ }` icon top-left | 140×70. |
| `arch.service` | Service / Microservice | N | Hexagon (flat top/bottom) | 120×70. |
| `arch.database` | Database | N | `shared.cylinder`, teal | |
| `arch.cache` | Cache | N | Cylinder with dashed outline and a small lightning-bolt icon | |
| `arch.object_storage` | File / Object Storage | N | Bucket: trapezoid narrowing downward, elliptical top | 80×80. |
| `arch.storage_volume` | Storage Volume | N | Short disk: flat cylinder (height ≈ 40 %) | 80×50. |
| `arch.queue` | Queue / Message Broker | N | Wide rectangle with 3 vertical divider lines at the left (queue slots), purple | 140×50. |
| `arch.event_bus` | Event Bus | N | Long horizontal bar/pipe with small arrows touching it from above/below, purple | Stretches horizontally (≥ 240). |
| `arch.identity` | Authentication / Identity Provider | N | Rounded rectangle with padlock icon | 120×70. |
| `arch.external_api` | External API / Third-party | N | `shared.cloud` with dashed outline, purple | |
| `arch.cloud_service` | Cloud Service | N | `shared.cloud`, solid blue outline | |
| `arch.load_balancer` | Load Balancer | N | Rounded rectangle with a one-in/many-out split-arrow icon | |
| `arch.gateway` | Gateway / Proxy | N | Rectangle with a gate/doorway icon, or a pair of in/out arrows through a bar | |
| `arch.server` | Server / Compute Instance | N | Rectangle with two horizontal slot lines and a status dot (rack unit) | 120×70. |
| `arch.container` | Container (Docker/K8s) | N | Rectangle with small cube icon top-left | |
| `arch.monitoring` | Monitoring / Logging | N | Rectangle with a pulse/line-chart icon | |
| `arch.worker` | Worker / Scheduled Job | N | Rounded rectangle with a gear or clock icon | |
| `arch.zone` | Boundary / Zone | C | `shared.frame`, dashed, title tab top-left | `variant`: `group`, `network_zone`, `subnet`, `virtual_network`, `environment`, `cloud` (cloud outline). |
| `arch.flow` | Directed data flow | K | Solid line, `shared.end.filled`, label | Default connector. |
| `arch.bidirectional` | Bidirectional connection | K | Solid line, filled arrowheads **both** ends | |
| `arch.request_response` | Request / Response | K | Solid arrow one way, dashed return arrow the other (two parallel lines) | |
| `arch.event_link` | Event / Message connection | K | Dotted line, `shared.end.filled`, small envelope or lightning marker mid-line | |
| `arch.dependency` | Dependency link | K | Dashed line, `shared.end.open` | |
| `arch.protocol_label` | Protocol / port label | L | Small text on connector: `HTTPS :443`, `gRPC`, `AMQP` | |
| `arch.provider_icon` | Technology / provider icon | M | Small icon badge at a node's top-left | |
| `arch.env_label` | Deployment / environment label | L | Pill badge: `prod`, `staging`, `eu-west-1` | |

---

### 3.8 Block Diagram  (prefix `blk`)

**Corrections:** Junction was described as a state-machine pseudostate (it is simply a connection dot). Undirected Connection was drawn dashed with an arrow (must be a plain line). Input/Output/Connection Port were three identical pictures → one `blk.port` with a direction. Layout properties are not objects.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `blk.block` | Block | N | Rectangle, blue | 120×60. |
| `blk.composite` | Nested / Composite block | C | Rectangle with title strip; child blocks inside | |
| `blk.port` | Port | M | Small square (10×10) straddling a block edge. `direction`: `in` (arrow inward), `out` (arrow outward), `inout`. | Internal/external = sits inside/on the edge. |
| `blk.junction` | Junction | M | Small solid dot (8×8) where connectors join | |
| `blk.group` | Group / Boundary | C | `shared.frame`, dashed | |
| `blk.spacer` | Spacer / Layout cell | N | Empty cell; visible only as a faint dashed rectangle while editing | Occupies grid space. |
| `blk.note` | Annotation | N | `shared.note` | |
| `blk.arrow` | Directed connection | K | Solid, `shared.end.filled` | |
| `blk.bidirectional` | Bidirectional connection | K | Solid, filled heads both ends | |
| `blk.line` | Undirected connection | K | Solid, no heads | |
| `blk.dependency` | Dependency | K | Dashed, `shared.end.open` | |
| `blk.bus` | Bus / Shared connection | K | Thick (4 px) line; taps via `blk.junction` | |

**Properties (P):** grid rows/columns, column/row span, alignment, nesting, connection label.

---

### 3.9 C4 Diagram  (prefix `c4`)

Standard: Simon Brown's **C4 model**; default colours follow the C4 convention. **Corrections:** "Component" had a Wardley description. "Common C4 views" (System Context, Container, Component, Code, Landscape, Dynamic, Deployment) are **diagram views, not nodes** → moved to presets. Seven relationship entries (Relationship, Directed, Label, Data Flow, Dynamic, Deployment) were one connector. Deployment Environment is just the outermost deployment node.

Each element shows three text lines: **name** (bold), `[Type: Technology]` (small), **description** (small, wrapped).

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `c4.person` | Person | N | Round head over a rounded-rectangle body, fill `#08427B`, white text | 200×180. |
| `c4.software_system` | Software System | N | Rounded rectangle, fill `#1168BD`, white text | 240×120. |
| `c4.external_system` | External Software System | N | Same shape, grey fill `#999999` | |
| `c4.container` | Container | N | Rectangle, fill `#438DD5`, white text; `shape` option: box, cylinder (database), pipe (queue), browser window (web app) | 240×120. |
| `c4.external_container` | External Container | N | Same, grey | |
| `c4.component` | Component | N | Rectangle, fill `#85BBF0`, dark text | 240×110. |
| `c4.code_element` | Code Element / Class | N | UML-class-style box (name, members) | |
| `c4.boundary` | Boundary | C | Dashed rectangle, no fill, label bottom/top-left; `variant`: enterprise, system, container, component | |
| `c4.deployment_node` | Deployment Node | C | Rectangle with border, name + `[Technology]` top-left, instance count `×N` top-right; nests (environment → server → runtime) | Also used for the Deployment Environment. |
| `c4.infrastructure_node` | Infrastructure Node | N | Rectangle, light grey fill, name + technology | e.g. DNS, load balancer. |
| `c4.relationship` | Relationship | K | Solid line, `shared.end.filled`; centred label (description) with `[Technology]` on a second line. `dashed` for asynchronous | Also covers data-flow, dynamic and deployment relationships. |
| `c4.dynamic_step` | Dynamic interaction step | L | Relationship label prefixed with sequence number, e.g. `3. Reads from` | |

**Presets (not palette items):** System Context, Container, Component, Code, System Landscape, Dynamic, Deployment views.

---

### 3.10 Cynefin Framework  (prefix `cyn`)

**Correction:** the PDF thumbnails put Clear top-left and Complex bottom-left. In the standard Cynefin layout: **Complex = top-left, Complicated = top-right, Chaotic = bottom-left, Clear = bottom-right, Confusion = centre**.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `cyn.complex` | Complex domain | C | Top-left region, purple tint; title + response line "Probe → Sense → Respond" | |
| `cyn.complicated` | Complicated domain | C | Top-right region, teal tint; "Sense → Analyse → Respond" | |
| `cyn.chaotic` | Chaotic domain | C | Bottom-left region, orange tint; "Act → Sense → Respond" | |
| `cyn.clear` | Clear (Obvious) domain | C | Bottom-right region, blue tint; "Sense → Categorise → Respond" | Formerly "Simple". |
| `cyn.confusion` | Confusion (Disorder) | C | Small irregular/rounded blob at the centre where the four meet, with "?" or label | |
| `cyn.item` | Situation item | N | Small sticky/dot placed inside a domain with text | |
| `cyn.transition` | Movement arrow | K | Curved arrow between domains, optional label | |
| `cyn.note` | Annotation / decision note | N | `shared.note` | |

**Presets:** "Cynefin frame" = four domains + confusion. **Properties (P):** domain titles/descriptions, response label text, boundary style (wavy).

---

### 3.11 Event Modeling  (prefix `evm`)

Colour convention follows Event Modeling: command blue, event orange, read model green, screen white. **Corrections:** "Projection" used the same picture as "Read Model" (a read model *is* the projection of events) → merged. "Decision / Business Rule" and "Error" were described as grammar constructs. Timeline and lanes are layout, not notes.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `evm.actor` | Actor / User | N | `shared.actor` or a lane-header chip | |
| `evm.screen` | Screen / UI | N | White rounded rectangle with a simple wireframe (title bar + 2 grey lines) | 140×100. |
| `evm.command` | Command | N | Blue sticky-note rectangle | 140×70. |
| `evm.event` | Event | N | Orange sticky-note rectangle, past-tense text | 140×70. |
| `evm.read_model` | Read Model / Projection | N | Green sticky-note rectangle | 140×70. |
| `evm.automation` | Automation / Policy (Processor) | N | Sticky with a gear icon, grey | |
| `evm.external_system` | External System | N | Purple/pink sticky | |
| `evm.error_event` | Error / Alternative outcome | N | Event sticky with red outline | |
| `evm.rule` | Business rule / Decision | N | `shared.note` with Given/When/Then text | |
| `evm.link` | Flow link | K | Solid arrow `shared.end.filled`; typed: command→event, event→read model, event→automation, causation, data dependency, query/response (dashed) | One connector; `type` property validates endpoints. |
| `evm.lane` | Swimlane | C | Horizontal lane with header on the left; standard lanes: UI/Actor, Command/Read model, Events | |
| `evm.timeline` | Timeline axis | S | Horizontal arrow along the bottom/top, left→right | |
| `evm.process_group` | Business process / slice group | C | Dashed frame spanning columns, title on top | |
| `evm.order_marker` | Event order marker | M | Small number badge | |

---

### 3.12 Gantt Chart  (prefix `gantt`)

**Corrections:** Start date, End date, Duration, Progress %, Task ID, Task description, Dependency Type, Critical indicator are **properties**. Task Group/Section and Summary Task overlapped. Every thumbnail was the family overview.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `gantt.task` | Task bar | N | Horizontal rounded bar (height 20); length from start/end; darker fill inside for progress; label inside/beside | Draggable ends. |
| `gantt.summary` | Summary task | N | Thin black bar with small downward triangles at both ends | Spans child tasks. |
| `gantt.milestone` | Milestone | N | Diamond, 16×16 | Zero duration. |
| `gantt.section` | Section / group | C | Full-width header row with title; tasks listed below | |
| `gantt.dependency` | Dependency | K | Orthogonal line, `shared.end.filled`; `type`: finish-to-start (default), start-to-start, finish-to-finish, start-to-finish | |
| `gantt.baseline` | Baseline bar | N | Thin grey bar under a task | |
| `gantt.today` | Today marker | M | Vertical orange line with small flag at top | |
| `gantt.deadline` | Deadline marker | M | Vertical red dashed line (or downward arrow) with date | |
| `gantt.resource` | Resource label | L | Text to the right of a bar | |
| `gantt.axis` | Calendar / time axis | S | Header with scale levels (day/week/month/year) and vertical grid lines | |
| `gantt.weekend` | Weekend shading | S | Light grey vertical bands on weekends | |
| `gantt.table` | Task table | S | Left-hand columns: ID, name, start, end, duration | |
| `gantt.legend` | Legend | S | `shared.legend` | |

**Properties (P):** start, end, duration, progress %, critical (red fill), task ID, description, project start/end.

---

### 3.13 Git Diagram  (prefix `git`)

**Corrections:** Branch Creation, Checkout, Merge, Cherry-pick, Fast-forward, Divergence are **operations/patterns**, not shapes. They are expressed by commits + edges (see below). Commit Sequence / Chronological Order / Parent Relationships / Messages were all one concept.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `git.commit` | Commit | N | Filled circle 14×14 on a branch lane; short id/message beside or below | |
| `git.merge_commit` | Merge commit | N | Circle with a ring around it; two incoming edges | |
| `git.cherry_pick` | Cherry-pick commit | N | Commit with dashed ring; label `cherry-pick: <id>` | |
| `git.reverse` | Reverse commit | N | Circle with an X inside | |
| `git.highlight` | Highlight commit | N | Filled square instead of circle | |
| `git.branch` | Branch lane | C | Horizontal line, colour per branch, name label at the start | Commits sit on it in chronological order, left→right. |
| `git.branch_label` | Branch label | L | Pill with branch name; `origin/…` variant has dashed border (remote) | |
| `git.tag` | Tag / Release | M | Small flag/pill attached above a commit, e.g. `v1.0` | |
| `git.head` | HEAD | M | Pill labelled `HEAD` with a short arrow to the current commit/branch | |
| `git.edge` | Parent / branch / merge edge | K | Line between commits: straight on the same lane, curved/elbow between lanes; arrow optional pointing to parent | |

**Operation patterns (PRESETS):** *branch creation* = new lane + elbow edge from a commit; *checkout* = HEAD moves; *merge* = merge commit with edge from other lane; *fast-forward* = branch label jumps ahead, no merge commit; *divergence* = two lanes with commits after a common ancestor.

---

### 3.14 Ishikawa (Fishbone)  (prefix `ish`)

**Corrections:** Main Spine, Cause Branch, Category-to-Spine, Cause Labels etc. all showed the same picture. "Root cause" is a highlight on a cause, not a new shape. 6M/4P/8P are **presets**. *Flag:* the PDF defines "4P" as People/Process/Policies/Plant; the usual forms are Policies-Procedures-People-Plant (admin) or Product-Price-Place-Promotion (marketing) — confirm which you want.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `ish.effect` | Problem / Effect | N | Box at the right end of the spine (orange) | 140×60. |
| `ish.spine` | Main spine | K | Thick horizontal arrow pointing at the effect | |
| `ish.category` | Category | N | Teal box at the outer end of a bone | e.g. Method. |
| `ish.bone` | Cause bone | K | Diagonal line (~60°) from category box to the spine | Alternates above/below. |
| `ish.cause` | Cause | N | Short horizontal line off a bone with text on it | |
| `ish.subcause` | Sub-cause | N | Shorter horizontal line off a cause | |
| `ish.root` | Root cause | M | Highlight (bold/coloured text or star) on a cause | |
| `ish.evidence` | Evidence / data note | N | `shared.note` | |
| `ish.countermeasure` | Countermeasure | N | `shared.note`, green tint | |

**Presets:** 6M (Manpower, Machine, Method, Material, Measurement, Mother Nature/Environment), 4P, 8P, 4S (Surroundings, Suppliers, Systems, Skills), custom.

---

### 3.15 Kanban Board  (prefix `kan`)

**Corrections:** Title, Description, Identifier, Assignee, Priority, Status, Due date, Labels, Estimate, Checklist, Dependencies, Comments are **card fields (properties)**. WIP limit, column count, card ordering, filters, progress indicators and empty state are **board/column properties**.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `kan.board` | Board | C | Large frame with title; columns laid out left→right | |
| `kan.column` | Column / stage | C | Tall rounded rectangle; header with title, card count and optional WIP limit `n/limit` (turns red when exceeded) | 240 wide. |
| `kan.backlog` | Backlog | C | Column with dashed outline | |
| `kan.swimlane` | Swimlane | C | Horizontal band across all columns, with title at left | |
| `kan.card` | Card | N | White rounded rectangle; coloured left strip; title (bold), optional ID, description, labels as small pills, avatar bottom-right, due date, estimate badge, checklist progress `2/5`, comment/attachment counts | 220×90, grows with content. |
| `kan.epic` | Epic / group | C | Card-style header with a coloured bar spanning child cards | |
| `kan.blocked` | Blocked indicator | M | Red badge/diagonal-stripe overlay on a card | |

---

### 3.16 Packet Diagram  (prefix `pkt`)

**Corrections:** Field Name, Field Value, Bit Width, Start/End Bit, Bit/Byte Range, Version/Offset/Field-Width labels are **properties/labels of a field**; Header/Footer are section brackets. Every thumbnail was identical. Default layout = 32 bits per row.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `pkt.frame` | Packet / Frame | C | Rectangle containing rows of fields; title above | 32 bits wide (≈ 640 px, 20 px/bit). |
| `pkt.ruler` | Bit position scale | S | Row of numbers `0 … 31` above the first row, ticks every bit, longer at byte boundaries | |
| `pkt.field` | Field | N | Rectangle whose width = bits × px/bit; name centred; bit range (`0-15`) small above/inside | Can span multiple rows. |
| `pkt.reserved` | Reserved bits | N | Field with grey/hatched fill, label "Reserved" | |
| `pkt.flags` | Flags | N | Field subdivided into single-bit cells each with its own short label (URG, ACK, PSH…) | |
| `pkt.payload` | Payload | N | Field with a wavy or open right/bottom edge to show variable length, text "Data" | |
| `pkt.checksum` | Checksum | N | Field with distinct tint | |
| `pkt.variable` | Variable-length / repeated field | N | Field with dashed border and "…" break marks | |
| `pkt.optional_group` | Optional field group | C | Dashed rectangle around several fields | |
| `pkt.section` | Section bracket (header / trailer) | M | Brace along the left or right edge spanning rows, with label | `variant`: header, footer/trailer. |
| `pkt.note` | Field note | L | Text beside a field, linked by a thin line | |

**Properties (P):** field name, value, bit width, start/end bit, offset labels, protocol version.

---

### 3.17 Pie Chart  (prefix `pie`)

**Corrections:** Slice, Data Value, Category Label, Percentage, Colour mapping, Exploded/Highlighted slice, Data labels inside/outside, Tooltip are all properties of a data-driven chart.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `pie.chart` | Pie chart | S | Circle divided into sectors proportional to values, clockwise from 12 o'clock; slice colours from a palette | Data table: label + value. 240×240. |
| `pie.donut` | Donut variant | S | Same with an inner hole (inner radius 55 %) | |
| `pie.leader_line` | Leader line | M | Thin line from slice edge to an outside label | |
| `pie.total_label` | Total / centre label | L | Text in the donut hole | |
| `pie.legend` | Legend | S | `shared.legend` | |
| `pie.title` | Title / subtitle | L | `shared.title` + smaller subtitle | |

**Properties (P):** value, category label, percentage label, explode offset, highlight, label position (inside/outside), colour mapping, tooltip.


---

### 3.18 Quadrant Chart  (prefix `quad`)

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `quad.plot` | Plot area | S | Square/rectangle frame, axes values normalised 0–1 | 400×400. |
| `quad.axis_x` | X axis | S | Bottom line with "low" label at the left end and "high" at the right | Title centred below. |
| `quad.axis_y` | Y axis | S | Left line with "low" at the bottom and "high" at the top | Title rotated. |
| `quad.midlines` | Horizontal + vertical midlines | S | Two crossing lines at the centre | |
| `quad.region` | Quadrant region | C | Tinted rectangle with a title; numbering: **Q1 top-right, Q2 top-left, Q3 bottom-left, Q4 bottom-right** | 4 per chart. |
| `quad.point` | Data point | N | Circle (size and colour editable) + label | Position = (x, y) in 0–1. |
| `quad.reference_line` | Reference / threshold line | K | Horizontal or vertical dashed line at a value, labelled | |
| `quad.callout` | Note / callout | N | `shared.note` with leader | |
| `quad.title` | Chart title | L | `shared.title` | |
| `quad.legend` | Legend | S | `shared.legend` | Optional (point groups). |

**Properties (P):** axis scale/range, tick marks, point groups, point sizes, background colours.

---

### 3.19 Radar Chart  (prefix `radar`)

**Correction:** the PDF thumbnail drew Cartesian x/y axes beside the pentagon; a radar chart has none.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `radar.chart` | Radar chart | S | N spokes from the centre (equal angles, first at 12 o'clock) plus concentric rings (polygon by default, circle optional) and a tick label per ring | 300×300. Min/max set the outer ring. |
| `radar.axis_label` | Category label | L | Text at each spoke's outer end | |
| `radar.series` | Data series | N | Closed polygon joining the value on each spoke; semi-transparent fill + stroke; small marker at each vertex | Multiple series overlay. |
| `radar.value_label` | Value label | L | Number beside a vertex | |
| `radar.legend` | Legend | S | `shared.legend` | |
| `radar.title` | Title | L | `shared.title` | |

**Properties (P):** min/max scale, grid on/off, series colours, markers, fill.

---

### 3.20–3.23 Railroad Diagrams (ABNF · EBNF · IR · PEG)  (prefix `rr`)

**Correction:** the PDF repeated the same ten symbols in all four dialects. They are now **one shared railroad set** plus a dialect mapping. Terminals and non-terminals were drawn identically — by convention **terminals = rounded/pill boxes, non-terminals = square-cornered rectangles**. The "End" icon was clipped in the PDF.

**Shared railroad components**

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `rr.start` | Start | M | Small filled dot (or short vertical bar) at the left end of the main rail | |
| `rr.end` | End | M | Bullseye (ring + inner dot) or double vertical bar at the right end | |
| `rr.terminal` | Terminal / literal | N | **Rounded (pill) box**, monospace text, e.g. `"if"` | |
| `rr.nonterminal` | Nonterminal / rule reference | N | **Square-corner rectangle**, text (often italic) | Optional link to the rule. |
| `rr.special` | Special sequence / prose | N | Box with chevrons or hexagon, text like `<prose>` | |
| `rr.comment` | Comment *(add)* | L | Italic text above the rail | |
| `rr.rail` | Rail / path | K | Horizontal line with a small arrow; vertical turns have 8 px rounded corners | |
| `rr.sequence` | Sequence | C | Items placed left→right along one rail | |
| `rr.choice` | Choice / alternatives | C | Items stacked vertically; rail branches down into each and rejoins on the right; first alternative straight | |
| `rr.optional` | Optional | C | Choice whose first branch is an empty bypass rail above the item | |
| `rr.zero_or_more` | Zero-or-more loop | C | Item with a loop-back rail beneath (arrow pointing back) and a bypass above | |
| `rr.one_or_more` | One-or-more loop | C | Item on the main rail with a loop-back rail beneath; no bypass | Optional separator on the return path. |
| `rr.group` | Group | C | Dashed rounded rectangle around a sub-expression, optional label | |
| `rr.skip` | Skip *(add)* | K | Empty rail segment | |
| `rr.rule` | Rule / production | C | Rule name as a title (top-left) over a diagram from start to end | |

**Dialect-specific**

| ID | Dialect | Name | Kind | Visual spec / mapping |
|---|---|---|---|---|
| `rr.abnf.alternative` | ABNF | Alternative `/` | — | Uses `rr.choice` |
| `rr.abnf.optional` | ABNF | Optional `[ ]` | — | Uses `rr.optional` |
| `rr.abnf.repeat` | ABNF | Repetition `n*m` | C | `rr.zero_or_more`/`rr.one_or_more` with a small caption `n..m times` |
| `rr.abnf.charval` | ABNF | Character values `%x41`, `%d65`, `%b1000001`, ranges `%x30-39` | N | `rr.terminal` showing the numeric form |
| `rr.abnf.string_cs` | ABNF | Case-sensitive string `%s"abc"` vs case-insensitive `"abc"` | N | `rr.terminal`; case-sensitive carries a small `s` tag |
| `rr.abnf.prose` | ABNF | Prose value `<...>` | — | Uses `rr.special` |
| `rr.abnf.incremental` | ABNF | Incremental alternative `=/` | M | Tag on the rule: "adds alternative" |
| `rr.ebnf.optional` | EBNF | `[ ]` | — | Uses `rr.optional` |
| `rr.ebnf.repeat` | EBNF | `{ }` | — | Uses `rr.zero_or_more` |
| `rr.ebnf.group` | EBNF | `( )` | — | Uses `rr.group` |
| `rr.ebnf.exception` | EBNF | Exception `-` | N | Box "A − B": two items joined with a minus tag |
| `rr.ebnf.count` | EBNF | Repetition count `n * x` | M | Count caption on a loop |
| `rr.peg.ordered_choice` | PEG | Ordered choice `/` | C | `rr.choice` with priority numbers 1,2,3 or a "first match wins" arrow |
| `rr.peg.lookahead` | PEG | Positive `&` / negative `!` predicate | C | Dashed box around an expression with a `&` or `!` tag; consumes no input (no loop/rail through) |
| `rr.peg.any` | PEG | Any character `.` | N | `rr.terminal` labelled `.` |
| `rr.peg.class` | PEG | Character class `[a-z]` | N | `rr.terminal` with the class text |
| `rr.peg.eof` | PEG | End of input `!.` | N | Special end marker with label `EOF` |
| `rr.peg.optional` | PEG | `?`, `*`, `+` | — | `rr.optional`, `rr.zero_or_more`, `rr.one_or_more` |

**IR constructors** (`terminal("text")`, `nonterminal("name")`, `sequence(...)`, `choice(...)`, `optional(...)`, `zeroOrMore(...)`, `oneOrMore(...)`, `special("text")`) are the **builder API names** for the shared components above; they are not extra shapes.

---

### 3.24 Requirement Diagram  (prefix `req`)

Standard: **SysML requirement diagram**. **Corrections:** Verification Method appeared twice (as a node and as a field); Risk appeared as a node and as a field — both are fields. "Parent/Child Requirement Link" duplicated Contains. Relationship thumbnails were generic.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `req.requirement` | Requirement | N | Card: blue header strip with stereotype `«requirement»` and name; body rows `Id`, `Text`, `Risk`, `Verification` | 220×110. |
| `req.functional` | Functional Requirement | N | Same card, `«functionalRequirement»` | |
| `req.interface` | Interface Requirement | N | Same, `«interfaceRequirement»` | |
| `req.performance` | Performance Requirement | N | Same, `«performanceRequirement»` | |
| `req.physical` | Physical Requirement | N | Same, `«physicalRequirement»` | |
| `req.design_constraint` | Design Constraint | N | Same, `«designConstraint»` | |
| `req.element` | System / Model element | N | Purple card: `«element»`, name, type, doc reference | |
| `req.test_case` | Test case | N | Teal card, `«testCase»` | |
| `req.group` | Requirement group | C | `shared.frame` | |
| `req.rationale` | Rationale / Note | N | `shared.note`, text prefixed `«rationale»` | |
| `req.contains` | Contains | K | Solid line, `shared.end.circle_plus` at the container | Also parent/child link. |
| `req.derives` | Derives | K | Dashed, `shared.end.open`, label `«deriveReqt»` | |
| `req.satisfies` | Satisfies | K | Dashed, open head, `«satisfy»` | |
| `req.verifies` | Verifies | K | Dashed, open head, `«verify»` | |
| `req.refines` | Refines | K | Dashed, open head, `«refine»` | |
| `req.traces` | Traces to | K | Dashed, open head, `«trace»` | |
| `req.copies` | Copies | K | Dashed, open head, `«copy»` | |

**Properties (P):** id, name, text, type, risk (low/medium/high), verification method (analysis, inspection, test, demonstration), status, owner/source.

---

### 3.25 Sankey Diagram  (prefix `snk`)

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `snk.node` | Node | N | Vertical bar (14 px wide), height ∝ total flow through it; label outside | Role (source / intermediate / destination) is derived from links, not separate shapes. |
| `snk.loss` | Loss / residual node | N | Same bar, grey or red | |
| `snk.link` | Flow link | K | Curved band between nodes, width ∝ value, semi-transparent, gradient from source to target colour | Stacked at node edges. |
| `snk.value_label` | Value label | L | Number on or near a link | |
| `snk.legend` | Legend | S | `shared.legend` | |
| `snk.title` | Title | L | `shared.title` | |

**Properties (P):** node colour, link colour, category/group, hover tooltip.

---

### 3.26 Timeline  (prefix `tl`)

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `tl.axis` | Timeline axis | S | Horizontal (or vertical) line with arrow; tick labels for dates | |
| `tl.event` | Event | N | Dot on the axis, thin stem, and a card (date, title, description); cards alternate above/below | 140×70. |
| `tl.period` | Time period / duration | N | Bar along the axis from start to end with label | |
| `tl.milestone` | Milestone | M | Diamond or flag on the axis | |
| `tl.section` | Section / era | C | Tinted background band behind a range of events, titled | |
| `tl.group` | Grouped events | C | Frame around several events | |
| `tl.relation` | Before / after relation | K | Arrow between two events | |
| `tl.annotation` | Annotation / image | N | `shared.note` or image frame | |

**Properties (P):** date/time labels, title, description, categories (colour), zoom level. **Preset:** parallel timelines = several `tl.axis` lanes.

---

### 3.27 TreeView  (prefix `tree`)

The PDF thumbnails show a node-link tree; an indented-list layout is the other common form (`layout` = `diagram` | `list`).

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `tree.root` | Root node | N | Rounded rectangle, top-level, bolder | |
| `tree.node` | Parent / child node | N | Rounded rectangle; chevron toggle if it has children | `kind` option: group, folder (folder icon), file (file icon), category (bold, no icon). |
| `tree.leaf` | Leaf node | N | Rectangle, no toggle | |
| `tree.link_node` | Reference / linked node | N | Italic label with link-arrow icon; dashed connector | |
| `tree.connector` | Parent–child connector | K | Orthogonal "elbow" lines (vertical rail + horizontal tick) | |
| `tree.toggle` | Expand/collapse control | M | Small chevron or ±box | |
| `tree.badge` | Badge / icon / metadata | M | Small count or icon on a node | |

*Selection state, context menu and search/filter were UI behaviour, not diagram elements — removed.*

---

### 3.28 Treemap  (prefix `tmap`)

**Correction:** Root, Parent, Child and Leaf rectangle are the same shape at different depths.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `tmap.chart` | Treemap | S | Outer rectangle recursively subdivided; area ∝ value | |
| `tmap.group` | Group rectangle | C | Parent with a header strip (name); children packed inside with padding | |
| `tmap.leaf` | Leaf rectangle | N | Filled rectangle with category label + value | |
| `tmap.breadcrumb` | Breadcrumbs | L | Path text `All › Group › Item` | |
| `tmap.legend` | Colour scale / legend | S | `shared.legend` or gradient bar | |
| `tmap.title` | Title | L | `shared.title` | |

**Properties (P):** value (area weight), colour mapping/scale, percentage labels, highlighted category, tooltip.

---

### 3.29 Use Case Diagram  (prefix `uc`)

Standard: **UML**. Primary actors on the left, secondary on the right (placement convention, not separate shapes).

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `uc.actor` | Actor | N | `shared.actor`; `role` = primary / secondary; `«system»` stereotype for external systems | |
| `uc.use_case` | Use case | N | Ellipse, name inside; optional "extension points" compartment | 140×70. |
| `uc.system_boundary` | System boundary | C | Rectangle with system name top-centre; use cases inside | |
| `uc.package` | Package | C | Folder-tab rectangle | |
| `uc.note` | Note / constraint | N | `shared.note` | |
| `uc.association` | Association | K | Solid line actor ↔ use case | |
| `uc.include` | `«include»` | K | Dashed line, `shared.end.open`, from base use case to included one, label `«include»` | |
| `uc.extend` | `«extend»` | K | Dashed line, open head, from extension to base, label `«extend»` | |
| `uc.generalization` | Generalization | K | Solid line, `shared.end.hollow_triangle` | Used for actors and use cases. |
| `uc.label` | Relationship label | L | Text on a connector | |

**Properties (P):** extension points, preconditions, postconditions.

---

### 3.30 User Journey Map  (prefix `ujm`)

**Correction:** Satisfaction rating, Emotional state, Experience score and Score markers were the same concept; Stage sequence/boundaries/task ordering are layout.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `ujm.persona` | User / Persona | N | Card with avatar circle, name, goals | |
| `ujm.scenario` | Journey / Scenario | L | Title bar across the top | |
| `ujm.stage` | Journey stage | N | Chevron or rectangle header spanning a column | |
| `ujm.action` | Task / Action | N | Small rounded card in a stage column | |
| `ujm.touchpoint` | Touchpoint | N | Small pill/chip under an action | |
| `ujm.pain_point` | Pain point | N | Orange-red card | |
| `ujm.opportunity` | Opportunity | N | Green/teal card | |
| `ujm.curve` | Experience / emotion curve | S | Line across stage columns over a vertical scale (negative → positive) | |
| `ujm.score` | Score marker | M | Dot on the curve with score (1–5) or emoji | |
| `ujm.rows` | Row axis | S | Row labels down the left (Actions, Touchpoints, Emotions, Pain points, Opportunities) | |
| `ujm.note` | Insight / annotation | N | `shared.note` | |

---

### 3.31 Venn Diagram  (prefix `venn`)

**Correction:** Intersection, Shared/Overlapping and Exclusive regions are *computed areas*, not separate shapes — they are selectable for shading/labelling.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `venn.set` | Set | N | Circle or ellipse, 50 % transparent fill; label inside or outside | 2-set side by side; 3-set triangular; 4+ ellipses. |
| `venn.region` | Region (highlight/label) | M | Shaded overlay for an exclusive or overlapping region | |
| `venn.region_label` | Item / value / count label | L | Text placed inside a region | |
| `venn.title` | Title | L | `shared.title` | |
| `venn.legend` | Legend | S | `shared.legend` | |

---

### 3.32 Wardley Map  (prefix `wm`)

**Corrections:** Component had a wrong description; Evolution/Visibility Position are coordinates (properties); the four evolution stages are **regions of the canvas**.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `wm.canvas` | Map canvas | S | Y axis: Value chain, **Visible (top) → Invisible (bottom)**. X axis: Evolution, **Genesis \| Custom-built \| Product (+rental) \| Commodity (+utility)** with dashed vertical dividers | |
| `wm.anchor` | User / Customer / Need | N | Text with a short bar at the top of the value chain | |
| `wm.component` | Component | N | Small circle (≈ 14 px) with the name beside it | Position = (visibility, evolution). |
| `wm.link` | Dependency link | K | Plain line (no arrowhead) between components | |
| `wm.evolution` | Movement / evolution arrow | K | Dashed arrow pointing right from a component | |
| `wm.inertia` | Inertia marker | M | Short vertical bar at the right of a component | |
| `wm.note` | Annotation / strategic note | N | `shared.note` | |
| `wm.force` | Climatic pattern / strategic force | N | Small labelled marker or note | |

---

### 3.33 XY Chart  (prefix `xy`)

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `xy.chart` | XY chart | S | Plot area with X axis, Y axis, grid lines, tick marks and tick labels | 480×300. |
| `xy.axis` | Axis (X / Y) | S | Line with ticks, labels and a title; linear or category scale; min/max | |
| `xy.line_series` | Line series | N | Polyline through ordered data points; optional markers | |
| `xy.bar_series` | Bar series | N | Bars from the baseline; `orientation` = vertical or horizontal | |
| `xy.marker` | Data point marker | M | Dot at a data value | |
| `xy.data_label` | Data label | L | Value text beside a marker/bar | |
| `xy.error_bars` | Error bars | M | Vertical whisker with caps through a point | |
| `xy.trend_line` | Trend line | K | Straight dashed line fitted through points | |
| `xy.reference_line` | Reference line | K | Horizontal/vertical dashed line at a value | |
| `xy.legend` | Legend | S | `shared.legend` | |
| `xy.title` | Title | L | `shared.title` | |

**Properties (P):** multiple series, connected points, axis min/max, scale type, tooltips.

---

### 3.34 ZenUML  (prefix `zen`)

**Correction:** ZenUML reuses every sequence participant and message; the PDF listed them again. Use `seq.actor`, `seq.participant`, `seq.service`, `seq.database`, `seq.external`, `seq.lifeline`, `seq.activation`, `seq.note`, `seq.group_box`. Only the ZenUML-specific behaviours are new: nested braces create activations automatically, and control-flow is keyword-based.

| ID | Name | Kind | Visual spec | Text / ports / notes |
|---|---|---|---|---|
| `zen.call` | Call / method invocation | K | Solid line, `shared.end.filled`, label `method(args)`; target activation bar auto-created | Nested calls stack activation bars. |
| `zen.return` | Return / response | K | Dashed line, open head | |
| `zen.self_call` | Self call | K | Same as `seq.msg_self` | |
| `zen.create` | Participant creation (`new`) | K | As `seq.msg_create` | |
| `zen.fragment` | Control-flow fragment | C | As `seq.fragment`; operators: `if / else`, `loop` (while/for/forEach), `opt`, `par`, `try / catch / finally` | |

---

## 4. Common components (editor primitives)

These are **not diagram symbols**; they are shared capabilities the editor provides to every family.

| ID | Name | Kind | Description |
|---|---|---|---|
| `common.shapes` | Nodes and shapes | — | Rectangle, rounded rectangle, circle, ellipse, diamond, polygon, line, path, custom SVG icon |
| `common.text` | Text | — | Labels, headings, rich/multi-line text, identifiers, annotations |
| `common.connectors` | Connectors | — | Straight/elbow/curved/orthogonal lines, arrowheads (2.2), dashes, connector labels, attachment points |
| `common.containers` | Containers and grouping | — | Frames, boundaries, swimlanes, sections, nested groups |
| `common.chart` | Chart infrastructure | — | Axes, grids, ticks, legends, markers, scales, labels, tooltips |
| `common.metadata` | Diagram metadata | — | Per component: type ID, family, properties, relationships, constraints, values |
| `common.interactions` | Editor interactions | — | Selection, multi-select, grouping, resize, rotate, align, snap, connector handling, keyboard shortcuts |

---

## 5. Judgement calls to confirm

1. **Stored Data** curvature (both sides concave vs. left only).
2. **Ishikawa 4P** definition (see 3.14).
3. **Cynefin** layout follows the standard (Complex top-left) rather than the PDF thumbnail.
4. **Tree View** default layout (node-link vs indented list).
5. Items marked *(add)* are standard symbols the PDF omitted; delete them if you want strict parity.
6. Colours for C4 and Event Modeling follow their community conventions, not the DiagramWiz teal/blue theme.

---

---

## 6. Sample scenes (loadable starter diagrams)

Companion files: **`DiagramWiz_Samples.json`** (all scenes, machine-readable) and **`DiagramWiz_Samples.pdf`** (rendered previews). Purpose: let users start from a realistic diagram instead of an empty canvas — building an ERD or a C4 map from scratch is a lot of work.

### 6.1 Scene file format

```jsonc
{ "schemaVersion": 1, "units": "px", "origin": "top-left, y down",
  "samples": [ { /* scene */ } ] }
```

Scene fields:

| Field | Meaning |
|---|---|
| `sampleId` | Stable ID, `family.name` (e.g. `erd.ecommerce`). |
| `family` | Family key (see 6.4). |
| `title`, `description` | Shown in the sample gallery. |
| `canvas` | `{w,h}` px — suggested initial canvas / fit-to-view size. |
| `editable` | Short list of intended first edits (can be shown as hints). |
| `nodes[]` | Free-placed items (see below). Absent in data-driven scenes. |
| `edges[]` | Connectors (see below). |
| `kind` + data block | Present for data-driven scenes (6.3). |

**Node:** `{ id, component, x, y, w, h, label?, props? }` — `component` is an ID from sections 3–4 of this spec; `label` is the main text (`\n` = line break); `props` holds component-specific content (class members, ERD rows, card labels, colours …). Containers (`flow.swimlane`, `arch.zone`, `c4.boundary`, `st.composite`, `cyn.*`, `kan.board/column`, `tl.section`, `evm.lane`, …) are listed **before** the nodes they contain and must be created first (lower z-order). Children are plain nodes positioned inside the container's rectangle.

**Edge:** `{ id, component, from, to, fromPort?, toPort?, route?, label?, props? }`

- `from` / `to` = node `id`s.
- `fromPort` / `toPort` ∈ `t | r | b | l` (side midpoint). If omitted, choose the side facing the other node.
- `route` ∈ `straight` (default) · `orthogonal` (elbow, one or two bends; `mid` = x of a vertical middle segment when both ports are left/right, or y of a horizontal middle segment when both are top/bottom) · `curved` (cubic).
- Line style and arrowheads come from the edge **component** (table 6.2). `props` can override: `startMarker`, `endMarker` (names from `shared.end.*`, plus `cf_one`, `cf_zero_one`, `cf_one_many`, `cf_zero_many` for crow's-foot), `dash` (e.g. `"5 3"`), `color`, `width`.
- `label` = text on the line (white background pill). `props.startLabel` / `props.endLabel` = small text near the start / end (multiplicities, roles).

**Conventions used by the samples**

- Arrowhead / diamond / triangle markers are placed at the `to` end unless stated (generalization, composition, aggregation: marker at the `to` = parent / whole).
- Every `x,y` is the top-left of the node's bounding box; small anchors (`wm.component`, `st.initial`, `blk.junction`) are real nodes with tiny w/h.
- Text colours/fonts follow section 0.3; per-node colour = `props.color` ∈ theme keys `b t o p g r gr y pk` (blue, teal, orange, purple, grey, red, green, yellow, pink).

### 6.2 Edge component → line style

| Edge component | Start end | Finish end | Dash |
|---|---|---|---|
| `flow.arrow` | — | filled | solid |
| `flow.line` | — | — | solid |
| `flow.dashed` | — | open | 5 3 |
| `cls.association` | — | — | solid |
| `cls.directed_association` | — | open | solid |
| `cls.dependency` | — | open | 5 3 |
| `cls.generalization` | — | hollow_triangle | solid |
| `cls.realization` | — | hollow_triangle | 5 3 |
| `cls.aggregation` | — | hollow_diamond | solid |
| `cls.composition` | — | filled_diamond | solid |
| `arch.flow` | — | filled | solid |
| `arch.bidirectional` | filled | filled | solid |
| `arch.dependency` | — | open | 5 3 |
| `arch.event_link` | — | filled | 1.5 3 |
| `arch.request_response` | — | filled | solid |
| `blk.arrow` | — | filled | solid |
| `blk.bidirectional` | filled | filled | solid |
| `blk.line` | — | — | solid |
| `blk.dependency` | — | open | 5 3 |
| `blk.bus` | — | — | solid |
| `st.transition` | — | open | solid |
| `c4.relationship` | — | filled | solid |
| `evm.link` | — | filled | solid |
| `gantt.dependency` | — | filled | solid |
| `req.contains` | circle_plus | — | solid |
| `req.derives` | — | open | 5 3 |
| `req.satisfies` | — | open | 5 3 |
| `req.verifies` | — | open | 5 3 |
| `req.refines` | — | open | 5 3 |
| `req.traces` | — | open | 5 3 |
| `req.copies` | — | open | 5 3 |
| `uc.association` | — | — | solid |
| `uc.include` | — | open | 5 3 |
| `uc.extend` | — | open | 5 3 |
| `uc.generalization` | — | hollow_triangle | solid |
| `erd.relationship_line` | — | — | solid |
| `erd.chen_line` | — | — | solid |
| `mm.branch_link` | — | — | solid |
| `mm.crosslink` | — | open | 4 3 |
| `git.edge` | — | — | solid |
| `tl.relation` | — | filled | solid |
| `tree.connector` | — | — | solid |
| `seq.msg_sync` | — | filled | solid |
| `cyn.transition` | — | filled | 3 2 |
| `wm.link` | — | — | solid |
| `wm.evolution` | — | filled | 4 3 |

(`—` = no marker. Names resolve to `shared.end.*` in section 2.2.)

### 6.3 Data-driven scene kinds

Scenes with a `kind` are laid out from data. Build the same components listed in the family's section, driven by these fields.

| `kind` | Data fields | Layout rule |
|---|---|---|
| `sequence` | `participants[{id,component,label,x}]`, `messages[{from,to,y,label,type?(sync/return/self/async/create),num?}]`, `activations[{on,y1,y2,level?}]`, `fragments[{operator,guard,x,y,w,h,dividers[{y,guard}]}]`, `notes[{x,y,w,h,text}]`, `destroy[{on,y}]` | Participant headers at y ≈ 8; lifelines dashed from header to canvas bottom; messages are horizontal at their `y`. Also used for ZenUML. |
| `gantt` | `start` (ISO date), `days`, `today` (day offset), `tasks[{id,name,start,duration,progress?,deps?[],critical?,type?(task/summary/milestone/section),who?}]` | 170 px task table + day grid; 1 row = 22 px; weekends shaded; dependency = finish-to-start elbow. |
| `git` | `branches[{name}]`, `commits[{id,branch,x,parents?[],type?(normal/merge/cherry/reverse/highlight),msg?,tag?}]`, `head` | One horizontal lane per branch (46 px apart); `x` = commit column (64 px apart); parent edge curved when lanes differ. |
| `packet` | `bitsPerRow`, `fields[{name,bits,type?(normal/flags/checksum/reserved/option/payload),flagNames?[]}]` | Fields flow left→right, wrapping at `bitsPerRow`; width = bits × px/bit. |
| `pie` | `slices[{label,value}]`, `donut`, `centre`, `chartTitle` | Clockwise from 12 o'clock; % labels with leader lines; legend right. |
| `quadrant` | `quadrants{q1,q2,q3,q4}` (q1 top-right, q2 top-left, q3 bottom-left, q4 bottom-right), `xAxis[low,high,title]`, `yAxis[low,high,title]`, `points[{label,x,y,color}]` (0–1) | Square plot, midlines at 0.5. |
| `radar` | `axes[]`, `series[{name,values[]}]`, `max` | Polygon rings, first spoke at 12 o'clock, clockwise. |
| `xy` | `categories[]`, `series[{name,type(bar/line),values[]}]`, `yMax`, `xTitle` | Bars grouped per category; lines through category centres. |
| `venn` | `sets[{label}]` (2–3), `regions{A,B,C,AB,AC,BC,ABC → text}` | Equal translucent circles; 3-set triangular. |
| `sankey` | `nodes[]`, `links[{source,target,value}]` | Column = longest path from a source; bar height ∝ throughput; link width ∝ value. |
| `treemap` | `tree{name,children[…{name,value}]}` | Squarified two-level layout; group header strip with % share. |
| `fishbone` | `effect`, `categories[{name,causes[{text,sub?[],root?}]}]` | Spine to effect box at right; categories alternate above/below. |
| `railroad` | `source` (grammar text in the dialect), `rules[{name,expr}]`, `expr` ∈ `{t:term|nt|special,text}` · `{t:seq|choice,items[]}` · `{t:opt|plus|star,item,sep?}` · `{t:empty}` | Left-to-right rails: choice stacked, opt = bypass above, star/plus = loop-back below. Dialects ABNF / EBNF / IR / PEG share the same tree; only `source` differs. |

### 6.4 Sample index

| Sample ID | Family | Title | Contents | Components used |
|---|---|---|---|---|
| `flow.order_approval` | Flowchart | Order approval process | 11 nodes, 12 edges | `flow.terminator`, `flow.io`, `flow.process`, `flow.decision`, `flow.database`, `flow.arrow` |
| `flow.support_swimlane` | Flowchart | Support ticket handling (swimlanes) | 9 nodes, 8 edges | `flow.swimlane`, `flow.terminator`, `flow.process`, `flow.decision`, `flow.document`, `flow.predefined_process`, `flow.arrow` |
| `cls.shop_domain` | Class Diagram | Online shop domain model | 11 nodes, 8 edges | `cls.class`, `cls.data_type`, `cls.enumeration`, `cls.abstract_class`, `cls.interface`, `cls.note`, `cls.association`, `cls.composition`, `cls.directed_association`, `cls.generalization`, `cls.dependency`, `cls.aggregation`, `cls.realization` |
| `seq.login` | Sequence / ZenUML | User login with alt fragment | 4 participants, 9 messages, 1 fragments | `seq.actor`, `seq.participant`, `seq.service`, `seq.database`, `seq.msg_sync`, `seq.msg_return`, `seq.msg_self`, `seq.fragment`, `seq.activation` |
| `seq.zenuml_checkout` | Sequence / ZenUML | ZenUML-style checkout (if / loop) | 4 participants, 7 messages, 2 fragments | `seq.actor`, `seq.participant`, `seq.external`, `seq.msg_sync`, `seq.msg_return`, `seq.fragment`, `seq.activation` |
| `erd.ecommerce` | Entity Relationship | E-commerce schema (crow's foot) | 6 nodes, 5 edges | `erd.table_entity`, `erd.relationship_line` |
| `erd.chen_university` | Entity Relationship | University enrolment (Chen notation) | 10 nodes, 9 edges | `erd.entity`, `erd.relationship`, `erd.key_attribute`, `erd.attribute`, `erd.derived_attribute`, `erd.multivalued_attribute`, `erd.chen_line` |
| `st.order_lifecycle` | State Diagram | Order lifecycle | 11 nodes, 10 edges | `st.initial`, `st.state`, `st.choice`, `st.composite`, `st.final`, `st.transition` |
| `mm.product_launch` | Mind Map | Product launch plan | 17 nodes, 17 edges | `mm.root`, `mm.branch`, `mm.subbranch`, `mm.branch_link`, `mm.crosslink` |
| `arch.web_platform` | Architecture | Web platform (microservices) | 14 nodes, 10 edges | `arch.zone`, `arch.user`, `arch.web_app`, `arch.gateway`, `arch.identity`, `arch.service`, `arch.database`, `arch.cache`, `arch.queue`, `arch.external_api`, `arch.monitoring`, `arch.flow`, `arch.dependency`, `arch.event_link` |
| `blk.control_loop` | Block | Closed-loop control system | 8 nodes, 7 edges | `blk.block`, `blk.junction`, `blk.group`, `blk.arrow` |
| `c4.banking_context` | C4 | Internet banking — system context | 4 nodes, 3 edges | `c4.person`, `c4.software_system`, `c4.external_system`, `c4.relationship` |
| `cyn.framework` | Cynefin | Cynefin with situations placed | 12 nodes, 2 edges | `cyn.complex`, `cyn.complicated`, `cyn.chaotic`, `cyn.clear`, `cyn.confusion`, `cyn.item`, `cyn.transition` |
| `evm.add_to_cart` | Event Modeling | Add to cart & checkout | 14 nodes, 9 edges | `evm.lane`, `evm.screen`, `evm.command`, `evm.read_model`, `evm.event`, `evm.error_event`, `evm.automation`, `evm.link` |
| `kan.sprint_board` | Kanban | Sprint board | 11 nodes, 0 edges | `kan.board`, `kan.backlog`, `kan.column`, `kan.card` |
| `tree.project_files` | TreeView | Project file tree | 11 nodes, 10 edges | `tree.root`, `tree.node`, `tree.leaf`, `tree.link_node`, `tree.connector` |
| `uc.online_shop` | Use Case | Online shop use cases | 10 nodes, 7 edges | `uc.system_boundary`, `uc.actor`, `uc.use_case`, `uc.association`, `uc.include`, `uc.extend`, `uc.generalization` |
| `req.braking` | Requirement | Braking system requirements | 5 nodes, 5 edges | `req.requirement`, `req.performance`, `req.functional`, `req.element`, `req.test_case`, `req.contains`, `req.satisfies`, `req.verifies`, `req.derives` |
| `ujm.online_purchase` | User Journey | Online purchase journey | 31 nodes, 0 edges | `ujm.persona`, `ujm.stage`, `ujm.rows`, `ujm.action`, `ujm.touchpoint`, `ujm.pain_point`, `ujm.opportunity`, `ujm.curve` |
| `tl.company` | Timeline | Company history timeline | 11 nodes, 0 edges | `tl.section`, `tl.axis`, `tl.event`, `tl.milestone`, `tl.period` |
| `wm.tea_shop` | Wardley Map | Tea shop value chain | 10 nodes, 8 edges | `wm.canvas`, `wm.anchor`, `wm.component`, `wm.link`, `wm.evolution` |
| `gantt.website` | Gantt | Website launch plan | 7 tasks, 63 days | `gantt.task`, `gantt.summary`, `gantt.milestone`, `gantt.section`, `gantt.dependency`, `gantt.today`, `gantt.axis`, `gantt.weekend`, `gantt.table` |
| `git.feature_flow` | Git | Feature branch and hotfix | 3 branches, 11 commits | `git.commit`, `git.merge_commit`, `git.cherry_pick`, `git.reverse`, `git.branch`, `git.branch_label`, `git.tag`, `git.head`, `git.edge` |
| `pkt.tcp_header` | Packet | TCP segment header | 12 fields, 32 bits/row | `pkt.frame`, `pkt.ruler`, `pkt.field`, `pkt.flags`, `pkt.reserved`, `pkt.checksum`, `pkt.variable`, `pkt.payload` |
| `pie.market_share` | Pie | Browser market share (donut) | 5 slices | `pie.chart`, `pie.donut`, `pie.leader_line`, `pie.total_label`, `pie.legend`, `pie.title` |
| `quad.priority` | Quadrant | Feature prioritisation (effort vs impact) | 6 points | `quad.plot`, `quad.axis_x`, `quad.axis_y`, `quad.midlines`, `quad.region`, `quad.point`, `quad.title` |
| `radar.skills` | Radar | Team skills comparison | 5 axes, 2 series | `radar.chart`, `radar.axis_label`, `radar.series`, `radar.legend`, `radar.title` |
| `xy.revenue` | XY Chart | Revenue vs cost (bar + line) | 6 categories, 2 series | `xy.chart`, `xy.axis`, `xy.line_series`, `xy.bar_series`, `xy.marker`, `xy.legend`, `xy.title` |
| `venn.skills` | Venn | Product / Design / Engineering overlap | 3 sets | `venn.set`, `venn.region_label`, `venn.title` |
| `snk.energy` | Sankey | Household energy flows | 7 nodes, 11 links | `snk.node`, `snk.link`, `snk.value_label`, `snk.title` |
| `tmap.budget` | Treemap | Company budget treemap | 4 groups | `tmap.chart`, `tmap.group`, `tmap.leaf`, `tmap.title` |
| `ish.late_delivery` | Ishikawa | Late deliveries (fishbone) | 6 categories | `ish.effect`, `ish.spine`, `ish.category`, `ish.bone`, `ish.cause`, `ish.subcause`, `ish.root` |
| `rr.abnf_number` | Railroad · ABNF | ABNF: number literal | 2 rules | `rr.start`, `rr.end`, `rr.terminal`, `rr.nonterminal`, `rr.sequence`, `rr.choice`, `rr.optional`, `rr.zero_or_more`, `rr.one_or_more`, `rr.rule` |
| `rr.ebnf_number` | Railroad · EBNF | EBNF: number literal | 2 rules | `rr.start`, `rr.end`, `rr.terminal`, `rr.nonterminal`, `rr.sequence`, `rr.choice`, `rr.optional`, `rr.zero_or_more`, `rr.one_or_more`, `rr.rule` |
| `rr.ir_expression` | Railroad · IR | IR: arithmetic expression | 3 rules | `rr.start`, `rr.end`, `rr.terminal`, `rr.nonterminal`, `rr.sequence`, `rr.choice`, `rr.optional`, `rr.zero_or_more`, `rr.one_or_more`, `rr.rule` |
| `rr.peg_identifier` | Railroad · PEG | PEG: identifier and call | 3 rules | `rr.start`, `rr.end`, `rr.terminal`, `rr.nonterminal`, `rr.sequence`, `rr.choice`, `rr.optional`, `rr.zero_or_more`, `rr.one_or_more`, `rr.rule` |

Families without a dedicated sample: none — all 34 spec families (railroad counted as four dialects, ZenUML covered by `seq.zenuml_checkout`) have at least one sample.

### 6.5 Worked example — `erd.ecommerce` (excerpt)

```json
{
 "sampleId": "erd.ecommerce",
 "family": "erd",
 "canvas": {
  "w": 770,
  "h": 520
 },
 "nodes": [
  {
   "id": "users",
   "component": "erd.table_entity",
   "x": 20,
   "y": 20,
   "w": 190,
   "h": 98,
   "label": "users",
   "props": {
    "rows": [
     [
      "PK",
      "id",
      "int"
     ],
     [
      "UK",
      "email",
      "varchar"
     ],
     [
      "",
      "name",
      "varchar"
     ],
     [
      "",
      "created_at",
      "timestamp"
     ]
    ]
   }
  },
  {
   "id": "addr",
   "component": "erd.table_entity",
   "x": 20,
   "y": 200,
   "w": 190,
   "h": 98,
   "label": "addresses",
   "props": {
    "rows": [
     [
      "PK",
      "id",
      "int"
     ],
     [
      "FK",
      "user_id",
      "int"
     ],
     [
      "",
      "street",
      "varchar"
     ],
     [
      "",
      "city",
      "varchar"
     ]
    ]
   }
  }
 ],
 "edges": [
  {
   "id": "r1",
   "component": "erd.relationship_line",
   "from": "users",
   "to": "orders",
   "fromPort": "r",
   "toPort": "l",
   "label": "places",
   "props": {
    "startMarker": "cf_one",
    "endMarker": "cf_zero_many"
   }
  },
  {
   "id": "r2",
   "component": "erd.relationship_line",
   "from": "users",
   "to": "addr",
   "fromPort": "b",
   "toPort": "t",
   "label": "has",
   "props": {
    "startMarker": "cf_one",
    "endMarker": "cf_zero_many"
   }
  }
 ]
}
```

### 6.6 Loading rules for the agent

1. Create containers first, then other nodes, then edges (edges reference node ids).
2. Build each node from its component ID using the visual spec in sections 2–3; apply `label` and `props`.
3. Resolve edge endpoints from ports (or auto side), apply the style from 6.2 plus `props` overrides.
4. For data-driven scenes, generate the objects from the data fields (6.3), then treat them as ordinary editable objects.
5. After loading, nothing is locked — every object is editable; `editable` lists the starting edits worth highlighting in the UI.
6. Unknown `props` keys must be preserved (round-trip) even if unused.

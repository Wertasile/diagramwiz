# DiagramWiz — Complete Diagram Component Inventory

A component inventory for the 34 diagram types in DiagramWiz. It lists the common nodes, shapes, labels, relationships and supporting elements a Fabric.js editor may need to support. Some diagram types have formal notation standards; others are frameworks or visualisations whose elements vary by implementation.

## 1. Flowchart

**Nodes and shapes**
- Process — rectangle.
- Decision — diamond.
- Start / End (Terminator) — oval or pill.
- Input / Output — parallelogram.
- Predefined Process / Subprocess — rectangle with double vertical edges.
- Document — rectangle with a wavy bottom.
- Multiple Documents — stacked document shapes.
- Database / Stored Data — cylinder.
- Manual Input — slanted-top shape.
- Manual Operation — trapezoid.
- Preparation / Initialization — hexagon.
- Delay — D-shaped symbol.
- Display — screen-shaped symbol.
- On-page Connector — small circle.
- Off-page Connector — pentagon or home-plate shape.
- Merge, Extract, Sort, Collate and Summing Junction symbols.
- Internal Storage — rectangle with an internal divider.
- Annotation / Comment — note or callout.
- Tape / Sequential Storage — storage symbol.

**Connections**
- Directed arrows, undirected lines and dashed connectors.
- Branch labels such as Yes, No, True and False.
- Data-flow labels and connector identifiers.
- Swimlanes, subgraphs and grouped process boundaries.

## 2. Class Diagram (UML)

**Nodes**
- Class.
- Abstract Class.
- Interface.
- Enumeration.
- Package.
- Data Type.
- Note / Comment.
- Constraint.

**Class compartments**
- Class name.
- Attributes / Properties.
- Operations / Methods.
- Optional stereotype, such as `interface` or `abstract`.
- Visibility markers: `+`, `-`, `#`, `~`.
- Type annotations, parameters, return types and static/abstract markers.

**Relationships**
- Association.
- Directed Association.
- Dependency.
- Generalization / Inheritance.
- Realization / Implements.
- Aggregation.
- Composition.
- Multiplicity labels such as `1`, `0..1`, `1..*`, `*`.
- Role names, relationship labels and navigability arrows.

## 3. Sequence Diagram

**Participants**
- Actor.
- Participant / Object.
- System / Service.
- Database.
- External API.
- Boundary, Control and Entity objects.
- Participant group or system boundary.

**Interaction elements**
- Participant header boxes.
- Lifelines — vertical dashed lines.
- Activation / Execution bars.
- Synchronous message arrows.
- Asynchronous message arrows.
- Return-message arrows.
- Self-message loops.
- Object creation messages.
- Object destruction markers.
- Message labels and sequence numbers.
- Notes attached to participants or messages.

**Control-flow fragments**
- `alt` — alternative branches.
- `opt` — optional interaction.
- `loop` — repeated interaction.
- `par` — parallel interactions.
- `break` — conditional interruption.
- `critical` — critical region.
- `group` — grouped interactions.
- Guards and fragment conditions.

## 4. Entity Relationship Diagram (ERD)

**Nodes**
- Entity.
- Weak Entity.
- Associative Entity.
- Entity with identifying attributes.
- Optional entity groups or schema boundaries.

**Entity contents**
- Entity name.
- Attributes.
- Primary Key (PK).
- Foreign Key (FK).
- Unique attributes.
- Attribute data types.
- Nullable / mandatory indicators.

**Relationships**
- One-to-one.
- One-to-many.
- Many-to-many.
- Identifying Relationship.
- Non-identifying Relationship.
- Relationship labels.
- Cardinality markers using crow's-foot notation.
- Optionality / mandatory participation.
- Relationship attributes.
- Associative entities that resolve many-to-many relationships.

## 5. State Diagram (State Machine)

**Nodes**
- Initial State.
- State.
- Composite / Nested State.
- Final State.
- Choice / Decision Pseudostate.
- Junction.
- Fork.
- Join.
- Shallow History.
- Deep History.
- Entry Point.
- Exit Point.
- Terminate State.

**State contents**
- State name.
- Entry action.
- Exit action.
- Do activity.
- Internal transitions.

**Transitions**
- Directed transition arrows.
- Event / Trigger labels.
- Guard conditions.
- Actions or effects.
- Transition labels in the form `event [guard] / action`.
- Notes and state grouping boundaries.

## 6. Mind Map

**Nodes**
- Central / Root Topic.
- Main Branch.
- Sub-Branch.
- Leaf / Detail Node.
- Floating Topic.
- Relationship / Cross-Link.
- Summary Node.
- Note / Annotation.

**Supporting elements**
- Curved or straight branch connectors.
- Hierarchy levels.
- Node labels and rich text.
- Icons, images and badges.
- Branch colours and styles.
- Collapsed branches.
- Group boundaries and callouts.

## 7. Architecture Diagram

For software, infrastructure and cloud architecture diagrams.

**Nodes**
- User / Client.
- Web Application / Frontend.
- Backend / API.
- Service / Microservice.
- Database.
- Cache.
- File / Object Storage.
- Queue / Message Broker.
- Event Bus.
- Authentication / Identity Provider.
- External API / Third-Party Service.
- Load Balancer.
- Gateway / Proxy.
- Server / Compute Instance.
- Network / Subnet.
- Cloud Service.
- Monitoring / Logging Service.
- Worker / Scheduled Job.
- Container.
- Virtual Network.
- Storage Volume.

**Structure and connections**
- Group / Boundary / Network Zone.
- Cloud / Environment Boundary.
- Directed Data Flow.
- Request / Response Connection.
- Event / Message Connection.
- Dependency Link.
- Bidirectional Connection.
- Protocol and port labels.
- Technology/provider icons.
- Deployment and environment labels.

## 8. Block Diagram

A general-purpose diagram for showing components and their relationships.

**Elements**
- Labeled Block.
- Nested / Composite Block.
- Input Port.
- Output Port.
- Connection Port.
- Junction.
- Connector / Arrow.
- Group / Boundary.
- Spacer / Layout Cell.
- Annotation / Note.

**Connection types**
- Directed Connection.
- Bidirectional Connection.
- Undirected Connection.
- Labeled Connection.
- Bus / Shared Connection.
- Internal and external ports.
- Block relationships and dependencies.

**Layout properties**
- Grid rows and columns.
- Blocks spanning multiple cells.
- Nested blocks.
- Horizontal and vertical alignment.

## 9. C4 Diagram

C4 is a software architecture modelling approach with context, container, component and code-level diagrams, plus supporting diagrams.

**Core elements**
- Person.
- Software System.
- External Software System.
- Container — application or data store.
- External Container.
- Component.
- Code Element / Class.
- System Boundary.
- Container Boundary.
- Component Boundary.
- Deployment Node.
- Deployment Environment.
- Infrastructure Node.

**Connections**
- Relationship / Dependency.
- Directed Relationship.
- Relationship Label.
- Technology / Protocol Label.
- Data Flow.
- Dynamic Interaction.
- Deployment Relationship.

**Common C4 views**
- System Context.
- Container.
- Component.
- Code.
- System Landscape.
- Dynamic.
- Deployment.

## 10. Cynefin Framework

**Domains**
- Clear / Obvious (historically called Simple).
- Complicated.
- Complex.
- Chaotic.
- Disorder / Confusion.

**Supporting elements**
- Domain boundaries.
- Domain labels and descriptions.
- Situational examples / Items.
- Context markers.
- Movement / Transition Arrows.
- Directional relationships between domains.
- Annotations and decision notes.

**Domain response labels**
- Clear: Sense → Categorise → Respond.
- Complicated: Sense → Analyse → Respond.
- Complex: Probe → Sense → Respond.
- Chaotic: Act → Sense → Respond.

The exact geometry and terminology can vary between framework versions.

## 11. Event Modeling

For modelling business processes, user actions, events and resulting views.

**Elements**
- Actor / User.
- User Interface / Screen.
- Command / User Action.
- Event.
- Read Model / View.
- Projection / Data Transformation.
- Automation / Policy.
- External System.
- Decision / Business Rule.
- Query.
- Error / Alternative Outcome.
- Annotation / Business Rule Note.

**Connections**
- Command-to-Event Relationship.
- Event-to-Read-Model Relationship.
- Event-to-Automation Relationship.
- Event Sequence.
- Causation Link.
- Data Dependency.
- Query / Response Link.

**Layout**
- Timeline / Time Direction.
- User, command, event, view and automation lanes.
- Business process groups.
- Event ordering and annotations.

## 12. Gantt Chart

**Elements**
- Task / Activity Bar.
- Summary Task.
- Milestone — diamond.
- Project Start / End.
- Task Group / Section.
- Dependency Connection.
- Task Progress / Completion Indicator.
- Baseline Bar.
- Critical Task Indicator.
- Today Marker.
- Deadline Marker.
- Resource / Assignee Label.

**Data and layout**
- Start Date.
- End Date.
- Duration.
- Progress Percentage.
- Dependency Type.
- Task Identifier.
- Task Description.
- Calendar / Time Axis.
- Day, Week, Month and Year Grid.
- Weekend Shading.
- Legend.

## 13. Git Diagram

**Nodes**
- Commit.
- Merge Commit.
- Branch.
- Branch Label.
- Tag / Release.
- HEAD / Current Position.
- Remote Branch.
- Local Branch.

**Operations and connections**
- Commit Sequence.
- Branch Creation.
- Checkout / Switch.
- Merge.
- Cherry-Pick.
- Fast-Forward.
- Branch Divergence.
- Commit Parent Relationships.
- Merge Relationships.
- Tag Attachment.
- Commit Messages and IDs.

**Layout**
- Branch Tracks / Lanes.
- Branch Colours.
- Chronological Commit Order.
- Branch Labels and Release Markers.

## 14. Ishikawa Diagram (Fishbone)

**Main elements**
- Problem / Effect.
- Main Spine.
- Major Cause Category.
- Cause Branch.
- Sub-Cause.
- Root Cause.
- Evidence / Data Note.
- Proposed Countermeasure.

**Common category templates**
- 6M: Manpower, Machine, Method, Material, Measurement, Mother Nature / Environment.
- 4P: People, Process, Policies, Plant.
- 8P or other organisation-specific variants.

**Connections**
- Cause-to-Sub-Cause Branches.
- Category-to-Spine Connections.
- Cause Labels.
- Highlighted Root Causes.
- Supporting Evidence Callouts.

## 15. Kanban Board

**Board elements**
- Board.
- Column / Workflow Stage.
- Swimlane.
- Work Item / Card.
- Group / Epic.
- Backlog.
- Blocked Work Indicator.

**Card contents**
- Title.
- Description.
- Identifier.
- Assignee / Avatar.
- Priority.
- Status.
- Due Date.
- Labels / Tags.
- Estimate.
- Checklist.
- Dependencies.
- Comments / Attachments.

**Board properties**
- Work-in-Progress (WIP) Limit.
- Column Count.
- Swimlane Grouping.
- Card Ordering.
- Filters.
- Empty-State Placeholder.
- Progress Indicators.

## 16. Packet Diagram

For representing network packets, protocol headers or binary data structures.

**Elements**
- Packet / Frame.
- Header.
- Field.
- Bit / Byte Range.
- Field Name.
- Field Value.
- Bit Width.
- Start Bit and End Bit.
- Reserved Bits.
- Flags.
- Payload.
- Checksum.
- Footer / Trailer.
- Repeated / Variable-Length Field.
- Optional Field Group.

**Supporting elements**
- Bit Position Scale.
- Byte Boundaries.
- Field Width Labels.
- Offset Labels.
- Header Section Boundaries.
- Notes / Field Descriptions.
- Protocol Version Labels.

## 17. Pie Chart

**Elements**
- Pie Circle.
- Slice / Sector.
- Data Value.
- Category Label.
- Percentage Label.
- Legend.
- Chart Title.
- Subtitle.
- Colour Mapping.

**Optional features**
- Exploded Slice.
- Highlighted Slice.
- Leader Lines.
- Data Labels Inside / Outside Slices.
- Total Value.
- Tooltip Data.
- Donut Hole, if the chart supports a doughnut variant.

## 18. Quadrant Chart

**Elements**
- Plot Area.
- X-Axis.
- Y-Axis.
- Horizontal Midline.
- Vertical Midline.
- Four Quadrant Regions.
- Quadrant Labels.
- Data Point / Marker.
- Point Label.
- Axis Tick Marks.
- Axis Scale / Range.
- Chart Title.
- Legend.

**Optional features**
- Background Colours.
- Reference Lines.
- Point Groups.
- Point Sizes.
- Threshold Lines.
- Notes and Callouts.

## 19. Radar Chart

**Elements**
- Central Origin.
- Radial Axes.
- Category Labels.
- Concentric Scale Rings.
- Scale Tick Labels.
- Data Series.
- Data Points.
- Connected Series Polygon.
- Fill Area.
- Legend.
- Chart Title.

**Optional features**
- Multiple Overlaid Series.
- Series Colours.
- Point Markers.
- Value Labels.
- Min / Max Scale.
- Grid Lines.
- Tooltips.

## 20. Railroad Diagram — ABNF

ABNF means Augmented Backus–Naur Form. It represents a grammar as a visual path from an entry to an exit.

**Visual components**
- Start / Entry Point.
- End / Exit Point.
- Terminal / Literal.
- Nonterminal / Rule Reference.
- Sequence.
- Alternative / Choice Branch.
- Optional Branch.
- Repetition Loop.
- Group.
- Special Sequence.
- Rule Name / Production.
- Directional Path / Connector.

**ABNF-specific grammar constructs**
- Concatenation.
- Alternative using `/`.
- Optional element using `[ ]`.
- Repetition using repetition counts such as `n*m`.
- Rule references.
- Character values, including binary, decimal and hexadecimal forms.
- Case-sensitive or case-insensitive string values.

## 21. Railroad Diagram — EBNF

EBNF means Extended Backus–Naur Form.

**Visual components**
- Start / Entry Point.
- End / Exit Point.
- Terminal / Literal.
- Nonterminal / Rule Reference.
- Sequence.
- Alternative / Branch.
- Optional Section.
- Repetition Loop.
- Grouping.
- Rule Name / Production.
- Special Terminal.
- Connectors / Paths.

**EBNF-specific grammar constructs**
- Assignment / Production Definition.
- Sequence.
- Alternative, commonly represented by `|`.
- Optional expression, commonly represented by `[ ]`.
- Repetition, commonly represented by `{ }`.
- Grouping, commonly represented by `( )`.
- Terminal strings.
- Nonterminal references.
- End-of-rule delimiter.

The precise syntax varies between EBNF dialects.

## 22. Railroad Diagram — IR

IR means Intermediate Representation. In Mermaid's railroad notation, it expresses the diagram structure directly rather than parsing an external grammar notation.

**Visual components**
- Start / Entry Point.
- End / Exit Point.
- Terminal.
- Nonterminal.
- Sequence.
- Choice.
- Optional.
- Zero-or-More Repetition.
- One-or-More Repetition.
- Special Sequence.
- Rule Definition.
- Nested Expression.
- Connectors / Paths.

**Structural constructors**
- `terminal("text")`
- `nonterminal("name")`
- `sequence(...)`
- `choice(...)`
- `optional(...)`
- `zeroOrMore(...)`
- `oneOrMore(...)`
- `special("text")`

## 23. Railroad Diagram — PEG

PEG means Parsing Expression Grammar.

**Visual components**
- Start / Entry Point.
- End / Exit Point.
- Terminal / Literal.
- Nonterminal / Rule Reference.
- Sequence.
- Ordered Choice.
- Optional Expression.
- Zero-or-More Loop.
- One-or-More Loop.
- Positive Lookahead.
- Negative Lookahead.
- Group.
- End-of-Input Marker.
- Rule Definition.
- Connectors / Paths.

**PEG-specific grammar constructs**
- Ordered choice using `/`.
- Sequence.
- Optional expression using `?`.
- Zero-or-more repetition using `*`.
- One-or-more repetition using `+`.
- Positive predicate using `&`.
- Negative predicate using `!`.
- Literal strings and rule references.

Unlike an ordinary unordered alternative, PEG choice is ordered: the sequence of alternatives matters.

## 24. Requirement Diagram

**Nodes**
- Requirement.
- Functional Requirement.
- Interface Requirement.
- Performance Requirement.
- Physical Requirement.
- Design Constraint.
- Requirement Group.
- System / Model Element.
- Test Case.
- Verification Method.
- Risk.
- Rationale / Note.

**Requirement fields**
- Identifier.
- Name.
- Text / Description.
- Requirement Type.
- Risk Level.
- Verification Method.
- Status.
- Owner / Source.

**Relationships**
- Contains.
- Derives From.
- Refines.
- Satisfies.
- Verifies.
- Traces To.
- Copies.
- Parent / Child Requirement Link.

## 25. Sankey Diagram

**Elements**
- Source Node.
- Intermediate Node.
- Destination Node.
- Flow Link / Band.
- Link Weight / Value.
- Node Label.
- Source and Target.
- Flow Direction.
- Category / Group.
- Legend.
- Chart Title.

**Optional features**
- Multiple Stages.
- Branching Flows.
- Converging Flows.
- Loss / Residual Flow.
- Link Colours.
- Node Colours.
- Value Labels.
- Hover / Tooltip Information.

The width of a flow link represents its numerical magnitude.

## 26. Timeline

**Elements**
- Timeline Axis.
- Time Point / Event.
- Event Marker.
- Date / Time Label.
- Event Title.
- Event Description.
- Time Period / Duration.
- Section / Era.
- Start and End Dates.
- Connecting Line.
- Milestone.
- Annotation / Image.

**Optional features**
- Parallel Timelines.
- Grouped Events.
- Duration Bars.
- Before / After Relationships.
- Event Categories.
- Zoom Levels.
- Historical Periods.

## 27. TreeView

**Nodes**
- Root Node.
- Parent Node.
- Child Node.
- Leaf Node.
- Group Node.
- File Node.
- Folder Node.
- Category Node.
- Reference / Linked Node.

**Supporting elements**
- Parent–Child Connectors.
- Branch Lines.
- Indentation Levels.
- Expand / Collapse Control.
- Node Label.
- Icon.
- Badge.
- Description / Metadata.
- Selection State.
- Context Menu.
- Search / Filter Indicator.

## 28. Treemap

**Elements**
- Root Rectangle.
- Parent Rectangle / Group.
- Child Rectangle.
- Leaf Rectangle.
- Category Label.
- Numeric Value.
- Area / Weight.
- Colour Mapping.
- Legend.
- Chart Title.

**Optional features**
- Nested Rectangles.
- Hierarchical Labels.
- Percentage / Value Labels.
- Colour Scale.
- Breadcrumbs.
- Tooltip.
- Highlighted Category.

The area of each rectangle is proportional to its assigned value, subject to the selected layout and hierarchy.

## 29. Use Case Diagram (UML)

**Nodes**
- Actor.
- Primary Actor.
- Secondary Actor.
- Use Case — oval.
- System Boundary.
- External System.
- Package / Use Case Group.
- Note / Constraint.

**Relationships**
- Actor–Use Case Association.
- `<<include>>`.
- `<<extend>>`.
- Actor Generalization.
- Use Case Generalization.
- Directed Relationship.
- Extension Point.
- Relationship Label.

**Supporting elements**
- System Name.
- Actor Labels.
- Preconditions.
- Postconditions.
- Notes and Constraints.

## 30. User Journey Map

**Elements**
- User / Persona.
- Journey / Scenario.
- Journey Stage / Section.
- Task / Action.
- Interaction Point.
- Experience Score.
- Satisfaction Rating.
- Emotional State.
- Touchpoint.
- Pain Point.
- Opportunity.
- Supporting Note.

**Connections and layout**
- Stage Sequence.
- Task Ordering.
- Experience / Emotion Curve.
- Score Markers.
- Stage Boundaries.
- Timeline / Journey Axis.
- Annotations and Insights.

## 31. Venn Diagram

**Elements**
- Set Circle / Closed Shape.
- Set Label.
- Intersection Region.
- Shared / Overlapping Region.
- Exclusive Region.
- Set Membership Label.
- Item / Value.
- Region Count.
- Diagram Title.

**Optional features**
- Two-Set, Three-Set or Multi-Set Layouts.
- Shaded Intersection.
- Highlighted Regions.
- Region Labels.
- Overlap Counts.
- Legend.

## 32. Wardley Maps

**Elements**
- User / Customer.
- User Need.
- Component.
- Value Chain.
- Dependency Link.
- Evolution Position.
- Visibility Position.
- Evolution Axis.
- Value Chain / Visibility Axis.
- Inertia Marker.
- Movement / Evolution Arrow.
- Annotation / Strategic Note.
- Climatic Pattern / Strategic Force.

**Common evolution stages**
- Genesis.
- Custom-Built.
- Product / Rental.
- Commodity / Utility.

**Layout and relationships**
- Components positioned by visibility and evolution.
- Vertical value-chain relationships.
- Dependency connections.
- Movement through evolution stages.
- User-facing and invisible components.
- Strategic annotations and constraints.

## 33. XY Chart

**Elements**
- Plot Area.
- X-Axis.
- Y-Axis.
- Axis Title.
- Tick Marks.
- Tick Labels.
- Grid Lines.
- Data Point.
- Data Series.
- Line Series.
- Bar Series.
- Marker.
- Legend.
- Chart Title.

**Optional features**
- Multiple Series.
- Connected Data Points.
- Axis Minimum / Maximum.
- Data Labels.
- Error Bars.
- Reference Lines.
- Trend Line.
- Tooltips.
- Linear or Category Scales.
- Horizontal and Vertical Bars.

## 34. ZenUML Diagram

ZenUML is a concise, code-oriented notation for modelling interactions, closely related to sequence diagrams.

**Participants**
- Actor.
- Participant / Object.
- Service.
- Database.
- External System.
- Participant Header.
- Lifeline.

**Interaction elements**
- Call / Method Invocation.
- Nested Call.
- Return / Response.
- Self-Call.
- Activation / Execution.
- Message Label.
- Participant Creation.
- Participant Destruction.
- Note / Annotation.

**Control-flow elements**
- Conditional / Alternative Branch.
- `if / else`.
- Optional Block.
- Loop.
- Parallel Block.
- Group / Scope.
- Nested Interaction.
- Branch Labels and Conditions.

**Layout**
- Vertical Lifelines.
- Horizontal Message Arrows.
- Execution Order.
- Nested Call Indentation.
- Participant Groups.

## Common Components to Reuse Across DiagramWiz

To avoid implementing duplicate functionality for every diagram type, many elements can share a common Fabric.js implementation:

1. **Nodes and shapes:** rectangles, rounded rectangles, circles, ellipses, diamonds, polygons, lines, paths and custom SVG icons.
2. **Text:** labels, headings, rich-text blocks, multi-line text, metadata, identifiers and annotations.
3. **Connectors:** straight, elbow, curved and orthogonal lines; arrows; dashed lines; double-headed arrows; connector labels; endpoints and attachment points.
4. **Containers and grouping:** frames, boundaries, swimlanes, sections, nested groups and compound objects.
5. **Chart infrastructure:** axes, grids, ticks, legends, data markers, scales, labels and tooltips.
6. **Diagram-specific metadata:** node type, identifier, properties, relationships, constraints, values and rendering configuration.
7. **Editor interactions:** selection, multi-selection, grouping, resizing, rotation, alignment, snapping, connection handling and keyboard actions.

For DiagramWiz, the important distinction is between **reusable visual primitives** and **semantic diagram components**. A diamond is a reusable shape; a flowchart decision is a semantic node. A rectangle is a visual primitive; a UML class with compartments and typed relationships is a semantic component. Keeping those layers separate lets the editor reuse Fabric.js geometry while providing each diagram family with its own properties, behaviour and validation.

export type ModeAccent = "design" | "draw" | "diagram"

export type FeatureIcon =
  | "deviceMobile"
  | "squaresFour"
  | "diamondsFour"
  | "hash"
  | "penNib"
  | "playCircle"
  | "pencilSimple"
  | "shapes"
  | "arrowElbow"
  | "paintBucket"
  | "palette"
  | "vectorTwo"
  | "books"
  | "flowArrow"
  | "treeStructure"
  | "database"
  | "gitFork"
  | "layout"

export type FeatureCard = {
  title: string
  icon: FeatureIcon
  body: string
}

export type ModeFeatureSection = {
  id: ModeAccent
  accent: ModeAccent
  label: string
  title: string
  lede: string
  /** One visual highlight + short copy */
  spotlight: {
    title: string
    body: string
    visual: ModeAccent
  }
  /** Compact cards — keep few */
  cards: FeatureCard[]
  /** Remaining points as plain paragraphs */
  notes: { title: string; body: string }[]
}

export const MODE_SECTIONS: ModeFeatureSection[] = [
  {
    id: "design",
    accent: "design",
    label: "Design",
    title: "Design components, UI, and flows",
    lede: "Frames, auto-layout, components, and variables in a Figma-like workspace — with App Flow prototyping and React/HTML codegen.",
    spotlight: {
      title: "Frames & devices",
      body: "Nested frames with clip content, phone/tablet/desktop presets, and Present with device chrome.",
      visual: "design",
    },
    cards: [
      {
        title: "Auto-layout",
        icon: "squaresFour",
        body: "Row, column, or grid with hug · fill · fixed, padding, and guides.",
      },
      {
        title: "Components",
        icon: "diamondsFour",
        body: "Mains, instances, variants, and a searchable Assets panel.",
      },
      {
        title: "Variables",
        icon: "hash",
        body: "Tokens for color, type, and layout — bind once, reuse everywhere.",
      },
    ],
    notes: [
      {
        title: "Vectors",
        body: "Bezier pen and freehand pencil with point edit for move, bend, cut, and erase.",
      },
      {
        title: "Prototype & code",
        body: "Wire App Flow interactions, Present in device bezels, or export selection as React or HTML/CSS.",
      },
    ],
  },
  {
    id: "draw",
    accent: "draw",
    label: "Draw",
    title: "Sketch freely, style with intent",
    lede: "Freehand-first sketching with shapes, arrows, paint, and Excalidraw-style stroke controls — paths become editable vectors.",
    spotlight: {
      title: "Freehand first",
      body: "Draw mode opens on the pencil. Brush size and color follow you; strokes promote to vectors when you need precision.",
      visual: "draw",
    },
    cards: [
      {
        title: "Shapes & notes",
        icon: "shapes",
        body: "Rects, ellipses, triangles, text, stickies, and comments.",
      },
      {
        title: "Paint & erase",
        icon: "paintBucket",
        body: "Fill with one click; eraser with restore and cleanup.",
      },
      {
        title: "Stroke styles",
        icon: "palette",
        body: "Swatches, dash/oil styles, sloppiness, corners, opacity.",
      },
    ],
    notes: [
      {
        title: "Lines & arrows",
        body: "Multi-point connectors with heads, dashes, and midpoint snap.",
      },
      {
        title: "Vector edit",
        body: "Double-click any stroke to edit points with the same toolbar as Design.",
      },
    ],
  },
  {
    id: "diagram",
    accent: "diagram",
    label: "Diagram",
    title: "Model systems in real notation",
    lede: "UML, C4, and ERD on one canvas — flowcharts, smart connectors, and one-click sample templates.",
    spotlight: {
      title: "Languages & libraries",
      body: "Switch UML, C4, or ERD, toggle shape libraries, and search symbols across every catalog you keep enabled.",
      visual: "diagram",
    },
    cards: [
      {
        title: "Shapes library",
        icon: "flowArrow",
        body: "Flowchart, UML, ERD, C4 symbols — swimlanes, fragments, class boxes, and more.",
      },
      {
        title: "Smart connectors",
        icon: "gitFork",
        body: "Auto-connect on ports, elbow routes that reflow, and start/mid/end labels.",
      },
      {
        title: "Arrow styles",
        icon: "arrowElbow",
        body: "Pick heads: open, filled, diamond, crow’s-foot, cardinality — solid, dashed, or dotted.",
      },
    ],
    notes: [
      {
        title: "Auto-adjust",
        body: "Routes reflow around obstacles when nodes move; stubs and ports stay snapped.",
      },
      {
        title: "Templates",
        body: "One-click sample scenes — plus mind maps, Kanban, Gantt, timelines, and charts.",
      },
    ],
  },
]

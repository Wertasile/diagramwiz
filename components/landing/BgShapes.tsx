import styles from "@/app/home.module.css"

type Shape =
  | {
      kind: "circle"
      cx: number
      cy: number
      r: number
      color: string
      opacity: number
      rotate?: number
    }
  | {
      kind: "rect"
      x: number
      y: number
      w: number
      h: number
      rx: number
      color: string
      opacity: number
      rotate: number
    }
  | {
      kind: "diamond"
      cx: number
      cy: number
      s: number
      color: string
      opacity: number
      rotate: number
    }
  | {
      kind: "tri"
      cx: number
      cy: number
      s: number
      color: string
      opacity: number
      rotate: number
    }
  | {
      kind: "line"
      x1: number
      y1: number
      x2: number
      y2: number
      color: string
      opacity: number
      width: number
    }

const BLUE = "#2563eb"
const PURPLE = "#6b4eff"
const GOLD = "#e8a317"

/** Deterministic scatter — looks random, stays stable across renders. */
const SHAPES: Shape[] = [
  { kind: "circle", cx: 180, cy: 160, r: 18, color: BLUE, opacity: 0.45 },
  { kind: "rect", x: 420, y: 90, w: 34, h: 22, rx: 5, color: PURPLE, opacity: 0.4, rotate: 18 },
  { kind: "diamond", cx: 640, cy: 210, s: 16, color: GOLD, opacity: 0.5, rotate: 12 },
  { kind: "tri", cx: 300, cy: 320, s: 22, color: BLUE, opacity: 0.38, rotate: -14 },
  { kind: "circle", cx: 520, cy: 380, r: 11, color: GOLD, opacity: 0.42 },
  { kind: "rect", x: 120, y: 420, w: 28, h: 28, rx: 7, color: PURPLE, opacity: 0.36, rotate: -22 },
  { kind: "line", x1: 240, y1: 80, x2: 310, y2: 140, color: BLUE, opacity: 0.35, width: 2 },
  { kind: "circle", cx: 760, cy: 140, r: 8, color: PURPLE, opacity: 0.48 },
  { kind: "tri", cx: 700, cy: 420, s: 18, color: BLUE, opacity: 0.34, rotate: 40 },
  { kind: "diamond", cx: 90, cy: 280, s: 12, color: GOLD, opacity: 0.44, rotate: -8 },
  { kind: "rect", x: 560, y: 60, w: 42, h: 14, rx: 999, color: BLUE, opacity: 0.32, rotate: 8 },
  { kind: "circle", cx: 400, cy: 480, r: 15, color: PURPLE, opacity: 0.3 },
  { kind: "line", x1: 650, y1: 300, x2: 720, y2: 250, color: GOLD, opacity: 0.38, width: 2.2 },
  { kind: "rect", x: 250, y: 200, w: 16, h: 40, rx: 4, color: GOLD, opacity: 0.33, rotate: 12 },
  { kind: "diamond", cx: 480, cy: 260, s: 10, color: BLUE, opacity: 0.46, rotate: 25 },
  { kind: "circle", cx: 60, cy: 120, r: 6, color: BLUE, opacity: 0.4 },
  { kind: "tri", cx: 820, cy: 300, s: 14, color: PURPLE, opacity: 0.36, rotate: -30 },
  { kind: "rect", x: 340, y: 40, w: 20, h: 20, rx: 3, color: GOLD, opacity: 0.35, rotate: 45 },
  { kind: "circle", cx: 200, cy: 500, r: 9, color: GOLD, opacity: 0.4 },
  { kind: "line", x1: 80, y1: 360, x2: 150, y2: 390, color: PURPLE, opacity: 0.32, width: 1.8 },
  { kind: "diamond", cx: 780, cy: 460, s: 14, color: BLUE, opacity: 0.38, rotate: 6 },
  { kind: "rect", x: 600, y: 500, w: 30, h: 18, rx: 5, color: PURPLE, opacity: 0.34, rotate: -10 },
  { kind: "circle", cx: 450, cy: 150, r: 5, color: GOLD, opacity: 0.5 },
  { kind: "tri", cx: 150, cy: 60, s: 16, color: PURPLE, opacity: 0.33, rotate: 18 },
  { kind: "circle", cx: 880, cy: 220, r: 13, color: GOLD, opacity: 0.36 },
  { kind: "rect", x: 820, y: 80, w: 24, h: 24, rx: 6, color: BLUE, opacity: 0.3, rotate: -16 },
  { kind: "line", x1: 380, y1: 360, x2: 440, y2: 410, color: BLUE, opacity: 0.28, width: 2 },
  { kind: "diamond", cx: 280, cy: 450, s: 11, color: PURPLE, opacity: 0.4, rotate: 33 },
  { kind: "circle", cx: 540, cy: 520, r: 7, color: BLUE, opacity: 0.42 },
  { kind: "tri", cx: 40, cy: 480, s: 12, color: GOLD, opacity: 0.35, rotate: 50 },
  { kind: "rect", x: 700, y: 180, w: 18, h: 32, rx: 4, color: GOLD, opacity: 0.3, rotate: 20 },
  { kind: "circle", cx: 360, cy: 120, r: 20, color: PURPLE, opacity: 0.22 },
  { kind: "diamond", cx: 860, cy: 380, s: 9, color: PURPLE, opacity: 0.44, rotate: -20 },
  { kind: "line", x1: 500, y1: 40, x2: 560, y2: 20, color: PURPLE, opacity: 0.3, width: 1.6 },
  { kind: "rect", x: 40, y: 200, w: 36, h: 12, rx: 999, color: GOLD, opacity: 0.34, rotate: -6 },
  { kind: "circle", cx: 620, cy: 340, r: 4, color: BLUE, opacity: 0.55 },
]

function trianglePoints(cx: number, cy: number, s: number) {
  const h = (s * Math.sqrt(3)) / 2
  return `${cx},${cy - h / 1.2} ${cx - s / 2},${cy + h / 2.2} ${cx + s / 2},${cy + h / 2.2}`
}

function diamondPoints(cx: number, cy: number, s: number) {
  return `${cx},${cy - s} ${cx + s},${cy} ${cx},${cy + s} ${cx - s},${cy}`
}

export function BgShapes() {
  return (
    <svg
      className={styles.bgPattern}
      viewBox="0 0 920 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {SHAPES.map((shape, i) => {
        switch (shape.kind) {
          case "circle":
            return (
              <circle
                key={i}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r}
                fill={shape.color}
                opacity={shape.opacity}
              />
            )
          case "rect":
            return (
              <rect
                key={i}
                x={shape.x}
                y={shape.y}
                width={shape.w}
                height={shape.h}
                rx={shape.rx}
                fill={shape.color}
                opacity={shape.opacity}
                transform={`rotate(${shape.rotate} ${shape.x + shape.w / 2} ${shape.y + shape.h / 2})`}
              />
            )
          case "diamond":
            return (
              <polygon
                key={i}
                points={diamondPoints(shape.cx, shape.cy, shape.s)}
                fill={shape.color}
                opacity={shape.opacity}
                transform={`rotate(${shape.rotate} ${shape.cx} ${shape.cy})`}
              />
            )
          case "tri":
            return (
              <polygon
                key={i}
                points={trianglePoints(shape.cx, shape.cy, shape.s)}
                fill={shape.color}
                opacity={shape.opacity}
                transform={`rotate(${shape.rotate} ${shape.cx} ${shape.cy})`}
              />
            )
          case "line":
            return (
              <line
                key={i}
                x1={shape.x1}
                y1={shape.y1}
                x2={shape.x2}
                y2={shape.y2}
                stroke={shape.color}
                strokeOpacity={shape.opacity}
                strokeWidth={shape.width}
                strokeLinecap="round"
              />
            )
        }
      })}
    </svg>
  )
}

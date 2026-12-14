import type { ComponentType, SVGProps } from "react"
import {
  ArrowElbowLeftIcon,
  BooksIcon,
  DatabaseIcon,
  DeviceMobileIcon,
  DiamondsFourIcon,
  FlowArrowIcon,
  GitForkIcon,
  HashIcon,
  LayoutIcon,
  PaintBucketIcon,
  PaletteIcon,
  PenNibIcon,
  PencilSimpleIcon,
  PlayCircleIcon,
  ShapesIcon,
  SquaresFourIcon,
  TreeStructureIcon,
  VectorTwoIcon,
} from "@phosphor-icons/react/dist/ssr"
import type { FeatureIcon } from "@/components/landing/features"

type PhosphorIconProps = SVGProps<SVGSVGElement> & {
  size?: number | string
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone"
}

const MAP: Record<FeatureIcon, ComponentType<PhosphorIconProps>> = {
  deviceMobile: DeviceMobileIcon,
  squaresFour: SquaresFourIcon,
  diamondsFour: DiamondsFourIcon,
  hash: HashIcon,
  penNib: PenNibIcon,
  playCircle: PlayCircleIcon,
  pencilSimple: PencilSimpleIcon,
  shapes: ShapesIcon,
  arrowElbow: ArrowElbowLeftIcon,
  paintBucket: PaintBucketIcon,
  palette: PaletteIcon,
  vectorTwo: VectorTwoIcon,
  books: BooksIcon,
  flowArrow: FlowArrowIcon,
  treeStructure: TreeStructureIcon,
  database: DatabaseIcon,
  gitFork: GitForkIcon,
  layout: LayoutIcon,
}

export function FeatureGlyph({
  name,
  className,
  size = 18,
}: {
  name: FeatureIcon
  className?: string
  size?: number
}) {
  const Icon = MAP[name]
  return <Icon className={className} size={size} weight="duotone" aria-hidden />
}

/** Compact canvas glyph for Design section intro */
export function DesignMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 72 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect
        x="4"
        y="6"
        width="40"
        height="44"
        rx="6"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.35"
      />
      <rect
        x="12"
        y="14"
        width="24"
        height="16"
        rx="3"
        fill="currentColor"
        opacity="0.18"
      />
      <rect
        x="12"
        y="34"
        width="14"
        height="8"
        rx="2"
        fill="currentColor"
        opacity="0.28"
      />
      <path
        d="M48 18c6 2 12 8 14 16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="62" cy="38" r="4" fill="currentColor" opacity="0.7" />
      <circle cx="48" cy="18" r="3" fill="currentColor" opacity="0.45" />
    </svg>
  )
}

/** Freehand stroke glyph for Draw section intro */
export function DrawMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 72 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M8 40c8-18 14-24 22-22s10 18 18 16 10-14 16-18"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d="M14 46c10-8 18-6 26-2s14 2 20-6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.35"
      />
      <circle cx="58" cy="14" r="5" fill="currentColor" opacity="0.25" />
      <path
        d="M54 10l10 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  )
}

/** Node + edge glyph for Diagram section intro */
export function DiagramMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 72 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect
        x="6"
        y="10"
        width="22"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.7"
      />
      <rect
        x="44"
        y="8"
        width="22"
        height="18"
        rx="3"
        fill="currentColor"
        opacity="0.18"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect
        x="24"
        y="34"
        width="24"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.55"
      />
      <path
        d="M28 24v10M55 26v8c0 4-4 6-8 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M44 40h-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  )
}

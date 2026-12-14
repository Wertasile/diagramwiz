import type { Canvas, FabricObject } from 'fabric'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import { getNestChildren } from '@/components/fabric-helper/nesting'
import { isDesignFrame } from '@/components/playground/modes/design/design-frames'
import { getFrameLayout } from '@/components/playground/modes/design/design-layout'
import { getPrototypeInteractions } from '@/components/playground/prototype/object-interactions'

export type CodegenNode = {
  id: string
  name: string
  kind: string
  left: number
  top: number
  width: number
  height: number
  fill?: string
  stroke?: string
  strokeWidth?: number
  rx?: number
  ry?: number
  opacity?: number
  text?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  textAlign?: string
  layoutMode?: string
  children: CodegenNode[]
  interactions: ReturnType<typeof getPrototypeInteractions>
}

function colorOf(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  return undefined
}

export function buildCodegenTree(canvas: Canvas, root: FabricObject): CodegenNode {
  const walk = (obj: FabricObject, parentLeft: number, parentTop: number): CodegenNode => {
    const id = ensureObjectId(obj)
    const left = (obj.left ?? 0) - parentLeft
    const top = (obj.top ?? 0) - parentTop
    const width = Math.max(1, Math.round((obj.width ?? 0) * (obj.scaleX ?? 1)))
    const height = Math.max(1, Math.round((obj.height ?? 0) * (obj.scaleY ?? 1)))
    const tagged = obj as FabricObject & {
      shapeKind?: string
      name?: string
      text?: string
      fontSize?: number
      fontFamily?: string
      fontWeight?: string | number
      textAlign?: string
      rx?: number
      ry?: number
    }
    const kind = tagged.shapeKind || obj.type || 'object'
    const children = isDesignFrame(obj)
      ? getNestChildren(canvas, id).map((child) => walk(child, obj.left ?? 0, obj.top ?? 0))
      : []

    return {
      id,
      name: tagged.name || kind,
      kind,
      left: Math.round(left),
      top: Math.round(top),
      width,
      height,
      fill: colorOf(obj.fill),
      stroke: colorOf(obj.stroke),
      strokeWidth: obj.strokeWidth,
      rx: tagged.rx,
      ry: tagged.ry,
      opacity: obj.opacity,
      text: tagged.text,
      fontSize: tagged.fontSize,
      fontFamily: tagged.fontFamily,
      fontWeight: tagged.fontWeight,
      textAlign: tagged.textAlign,
      layoutMode: isDesignFrame(obj) ? getFrameLayout(obj).mode : undefined,
      children,
      interactions: getPrototypeInteractions(obj),
    }
  }

  return walk(root, 0, 0)
}

export function toComponentName(name: string) {
  const cleaned = name.replace(/[^a-zA-Z0-9]+/g, ' ').trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  const pascal = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('') || 'Frame'
  if (/^[0-9]/.test(pascal)) return `Frame${pascal}`
  return pascal
}

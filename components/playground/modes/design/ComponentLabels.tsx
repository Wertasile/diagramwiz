'use client'

import React, { useEffect, useState } from 'react'
import { Point, util, type Canvas, type FabricObject } from 'fabric'
import { DiamondIcon, DiamondsFourIcon } from '@phosphor-icons/react'
import { isDesignFrame } from './design-frames'
import { componentRoot, getMeta } from '@/components/playground/components/instance'
import type { DesignComponent } from '@/components/playground/components/types'
import { COMPONENT_PURPLE } from '@/components/playground/components/types'
import { findComponent, variantProperty } from '@/components/playground/components/store'

type Label = {
  key: string
  objectId: string
  x: number
  y: number
  text: string
  kind: 'frame' | 'main' | 'instance' | 'set'
  object: FabricObject
}

type Props = {
  canvas: Canvas
  components: DesignComponent[]
  refreshKey: number
}

function labelText(object: FabricObject, components: DesignComponent[]) {
  const meta = getMeta(object)
  const name = (object as { name?: string }).name?.trim()
  if (!meta) return { text: name || 'Frame', kind: 'frame' as const }
  const component = findComponent(components, meta.componentId)
  if (meta.role === 'set') {
    return { text: component?.name || name || 'Component', kind: 'set' as const }
  }
  if (meta.role === 'instance') {
    return { text: name || component?.name || 'Instance', kind: 'instance' as const }
  }
  const axis = component ? variantProperty(component) : undefined
  const variant = component?.variants.find((item) => item.id === meta.variantId)
  if (axis && variant && component && component.variants.length > 1) {
    return { text: `${axis.name}=${variant.name}`, kind: 'main' as const }
  }
  return { text: name || component?.name || 'Component', kind: 'main' as const }
}

export default function ComponentLabels({ canvas, components, refreshKey }: Props) {
  const [labels, setLabels] = useState<Label[]>([])

  useEffect(() => {
    let last = ''
    const update = () => {
      const canvasEl = canvas.getElement()
      const stage = canvasEl.parentElement
      if (!stage || !canvas.viewportTransform) return
      const canvasRect = canvasEl.getBoundingClientRect()
      const stageRect = stage.getBoundingClientRect()
      const originX = canvasRect.left - stageRect.left
      const originY = canvasRect.top - stageRect.top
      const next: Label[] = []
      const seen = new Set<FabricObject>()
      const push = (root: FabricObject, described: ReturnType<typeof labelText>) => {
        const point = root.getPointByOrigin('left', 'top')
        const screen = util.transformPoint(new Point(point.x, point.y), canvas.viewportTransform!)
        const objectId =
          (root as { objectId?: string }).objectId ||
          `${described.kind}:${described.text}:${next.length}`
        next.push({
          key: objectId,
          objectId,
          x: Math.round(originX + screen.x),
          y: Math.round(originY + screen.y - 16),
          text: described.text,
          kind: described.kind,
          object: root,
        })
      }
      for (const object of canvas.getObjects()) {
        const meta = getMeta(object)
        if (meta?.role === 'main' || meta?.role === 'instance' || meta?.role === 'set') {
          const root = componentRoot(canvas, object)
          if (!seen.has(root)) {
            seen.add(root)
            push(root, labelText(root, components))
          }
        }
        // Top-level frames only — nested frame names sit on top of parent content.
        // Diagram containers use their own in-box title (placeholder on select/hover).
        if (
          isDesignFrame(object) &&
          !seen.has(object) &&
          !(object as { parentId?: string }).parentId &&
          !(object as { diagramContainer?: boolean }).diagramContainer
        ) {
          seen.add(object)
          push(object, { text: (object as { name?: string }).name?.trim() || 'Frame', kind: 'frame' })
        }
      }
      const signature = next.map((label) => `${label.key}:${label.x}:${label.y}:${label.text}:${label.kind}`).join('|')
      if (signature === last) return
      last = signature
      setLabels(next)
    }
    update()
    canvas.on('after:render', update)
    return () => {
      canvas.off('after:render', update)
    }
  }, [canvas, components, refreshKey])

  return (
    <div className="fiComponentLabels">
      {labels.map((label) => (
        <div
          key={label.key}
          className={`fiComponentLabel fiComponentLabel-${label.kind}${
            label.kind === 'frame' ? ' fiComponentLabelInteractive' : ''
          }`}
          style={{ left: label.x, top: label.y }}
          title={label.kind === 'frame' ? 'Select frame' : undefined}
          onMouseDown={
            label.kind === 'frame'
              ? (event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  canvas.setActiveObject(label.object)
                  canvas.requestRenderAll()
                }
              : undefined
          }
        >
          {label.kind === 'main' || label.kind === 'set' ? (
            <DiamondsFourIcon size={12} color={COMPONENT_PURPLE} weight="fill" />
          ) : label.kind === 'instance' ? (
            <DiamondIcon size={12} color={COMPONENT_PURPLE} weight="fill" />
          ) : null}
          <span>{label.text}</span>
        </div>
      ))}
    </div>
  )
}

'use client'

import React, { useEffect, useState } from 'react'
import type { Canvas, FabricObject } from 'fabric'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import {
  collectNavigateTargets,
  findObjectById,
  getPrototypeInteractions,
} from './object-interactions'

type Props = {
  canvas: Canvas
  visible: boolean
  refreshKey: number
}

type Noodle = {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
}

function objectCenterInStage(canvas: Canvas, object: FabricObject, originX: number, originY: number) {
  const center = object.getCenterPoint()
  const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0]
  const x = originX + center.x * vpt[0] + vpt[4]
  const y = originY + center.y * vpt[3] + vpt[5]
  return { x, y }
}

export default function PrototypeNoodles({ canvas, visible, refreshKey }: Props) {
  const [noodles, setNoodles] = useState<Noodle[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    if (!visible) {
      setNoodles([])
      return
    }

    const sync = () => {
      const canvasEl = canvas.getElement()
      const stage = canvasEl.parentElement
      if (!stage) return
      const canvasRect = canvasEl.getBoundingClientRect()
      const stageRect = stage.getBoundingClientRect()
      const originX = canvasRect.left - stageRect.left
      const originY = canvasRect.top - stageRect.top
      setSize({ w: stage.clientWidth, h: stage.clientHeight })

      const next: Noodle[] = []
      for (const obj of canvas.getObjects()) {
        const interactions = getPrototypeInteractions(obj)
        if (!interactions.length) continue
        const from = objectCenterInStage(canvas, obj, originX, originY)
        const sourceId = ensureObjectId(obj)
        for (const targetId of collectNavigateTargets(interactions)) {
          const target = findObjectById(canvas, targetId)
          if (!target) continue
          const to = objectCenterInStage(canvas, target, originX, originY)
          next.push({
            id: `${sourceId}->${targetId}`,
            x1: from.x,
            y1: from.y,
            x2: to.x,
            y2: to.y,
          })
        }
      }
      setNoodles(next)
    }

    sync()
    canvas.on('after:render', sync)
    canvas.on('object:modified', sync)
    canvas.on('object:moving', sync)
    window.addEventListener('resize', sync)
    return () => {
      canvas.off('after:render', sync)
      canvas.off('object:modified', sync)
      canvas.off('object:moving', sync)
      window.removeEventListener('resize', sync)
    }
  }, [canvas, visible, refreshKey])

  if (!visible || !noodles.length) return null

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[5]"
      width={size.w}
      height={size.h}
      style={{ left: 0, top: 0 }}
    >
      {noodles.map((n) => {
        const mx = (n.x1 + n.x2) / 2
        const d = `M ${n.x1} ${n.y1} C ${mx} ${n.y1}, ${mx} ${n.y2}, ${n.x2} ${n.y2}`
        return (
          <g key={n.id}>
            <path d={d} fill="none" stroke="#7c3aed" strokeWidth={2} opacity={0.85} />
            <circle cx={n.x1} cy={n.y1} r={4} fill="#7c3aed" />
            <circle cx={n.x2} cy={n.y2} r={5} fill="#a78bfa" stroke="#7c3aed" strokeWidth={1.5} />
          </g>
        )
      })}
    </svg>
  )
}

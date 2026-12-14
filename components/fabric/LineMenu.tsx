'use client'

import React, { useEffect, useState } from 'react'
import { Canvas, Point, Polyline } from 'fabric'
import { Minus, MoveRight, ArrowLeftRight, Ban } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  type LineHeadKind,
  type LineWithHeads,
  ensureLineHeadRendering,
  setLineHeads,
} from '@/components/fabric-helper/line-heads'
import { lockThemeColors } from '@/components/fabric-helper/theme-nodes'
import { ColorSwatch } from '@/components/colorPicker'

type Props = { canvas: Canvas; line: Polyline }
type Panel = 'dash' | 'head' | 'dir' | null

const DASHES: { id: string; label: string; value: number[] | null }[] = [
  { id: 'solid', label: 'Solid', value: null },
  { id: 'dashed', label: 'Dashed', value: [10, 6] },
  { id: 'dotted', label: 'Dotted', value: [2, 6] },
]

const HEADS: { id: LineHeadKind; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'open', label: 'Open' },
  { id: 'filled', label: 'Filled' },
]

const popoverStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: 'calc(100% + 6px)',
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'flex',
  gap: 4,
  padding: 4,
  borderRadius: 10,
}

function LineMenu({ canvas, line }: Props) {
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const [panel, setPanel] = useState<Panel>(null)
  const [, setTick] = useState(0)

  useEffect(() => {
    ensureLineHeadRendering(line)
    const update = () => {
      const r = line.getBoundingRect()
      const vt = canvas.viewportTransform
      if (!vt) return
      const tl = new Point(r.left, r.top).transform(vt)
      const bounds = canvas.upperCanvasEl.getBoundingClientRect()
      setPosition({
        left: bounds.left + tl.x + (r.width * vt[0]) / 2,
        top: bounds.top + tl.y - 28,
      })
    }
    update()
    canvas.on('after:render', update)
    return () => {
      canvas.off('after:render', update)
    }
  }, [canvas, line])

  const commit = (mutate: () => void) => {
    mutate()
    line.set('dirty', true)
    canvas.requestRenderAll()
    canvas.fire('object:modified', { target: line })
    setTick((n) => n + 1)
  }

  const tagged = line as LineWithHeads
  const stroke = typeof line.stroke === 'string' ? line.stroke : '#000000'
  const dash = line.strokeDashArray
  const dashId = !dash || dash.length === 0 ? 'solid' : dash[0] <= 3 ? 'dotted' : 'dashed'
  const startHead = tagged.lineStartHead ?? 'none'
  const endHead = tagged.lineEndHead ?? 'none'
  const dir =
    startHead !== 'none' && endHead !== 'none'
      ? 'double'
      : endHead !== 'none' || startHead !== 'none'
        ? 'single'
        : 'none'

  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? null : p))

  return (
    <div
      className="fiGlass fiMenu fiMenuInline"
      style={{ left: position.left, top: position.top }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="fiMenuField" title="Colour">
        <ColorSwatch
          value={typeof stroke === 'string' ? stroke : '#000000'}
          onChange={(paint) =>
            commit(() => {
              line.set('stroke', paint)
              lockThemeColors(line)
            })
          }
        />
      </div>

      <label className="fiMenuField" title="Weight">
        <input
          type="number"
          min={1}
          max={16}
          value={line.strokeWidth ?? 2}
          style={{ width: 44, background: 'transparent', color: 'inherit', fontSize: 12 }}
          onChange={(e) =>
            commit(() => line.set('strokeWidth', Math.max(1, Number(e.target.value) || 1)))
          }
        />
      </label>

      <div className="fiMenuDivider" />

      <div style={{ position: 'relative' }}>
        <Button
          type="button"
          variant={panel === 'dash' ? 'secondary' : 'ghost'}
          size="icon-xs"
          title="Line style"
          onClick={() => toggle('dash')}
        >
          <Minus />
        </Button>
        {panel === 'dash' && (
          <div className="fiGlass" style={popoverStyle}>
            {DASHES.map((d) => (
              <Button
                key={d.id}
                type="button"
                variant={dashId === d.id ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => commit(() => line.set('strokeDashArray', d.value))}
              >
                {d.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      <div style={{ position: 'relative' }}>
        <Button
          type="button"
          variant={panel === 'head' ? 'secondary' : 'ghost'}
          size="icon-xs"
          title="End head"
          onClick={() => toggle('head')}
        >
          <MoveRight />
        </Button>
        {panel === 'head' && (
          <div className="fiGlass" style={popoverStyle}>
            {HEADS.map((h) => (
              <Button
                key={h.id}
                type="button"
                variant={endHead === h.id ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => commit(() => setLineHeads(line, { end: h.id }))}
              >
                {h.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      <div style={{ position: 'relative' }}>
        <Button
          type="button"
          variant={panel === 'dir' ? 'secondary' : 'ghost'}
          size="icon-xs"
          title="Direction"
          onClick={() => toggle('dir')}
        >
          {dir === 'double' ? <ArrowLeftRight /> : dir === 'none' ? <Ban /> : <MoveRight />}
        </Button>
        {panel === 'dir' && (
          <div className="fiGlass" style={popoverStyle}>
            <Button
              type="button"
              variant={dir === 'none' ? 'secondary' : 'ghost'}
              size="xs"
              onClick={() => commit(() => setLineHeads(line, { start: 'none', end: 'none' }))}
            >
              None
            </Button>
            <Button
              type="button"
              variant={dir === 'single' ? 'secondary' : 'ghost'}
              size="xs"
              onClick={() =>
                commit(() =>
                  setLineHeads(line, {
                    start: 'none',
                    end: endHead === 'none' ? 'filled' : endHead,
                  })
                )
              }
            >
              End
            </Button>
            <Button
              type="button"
              variant={dir === 'double' ? 'secondary' : 'ghost'}
              size="xs"
              onClick={() =>
                commit(() =>
                  setLineHeads(line, {
                    start: startHead === 'none' ? 'filled' : startHead,
                    end: endHead === 'none' ? 'filled' : endHead,
                  })
                )
              }
            >
              Both
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default LineMenu

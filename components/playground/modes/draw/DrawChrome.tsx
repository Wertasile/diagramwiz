'use client'

import React from 'react'
import type { Canvas } from 'fabric'
import { Separator } from '@/components/ui/seperator'
import {
  Circle,
  EraserIcon,
  Minus,
  MoveRight,
  PencilIcon,
  Square,
  StickyNote,
  Triangle,
  Type,
} from 'lucide-react'
import { CursorIcon, HandIcon, PaintBrushIcon } from '@phosphor-icons/react'
import type { DragCreateKind } from '@/components/fabric-helper/drag-create'
import { TOOL_SHORTCUTS } from '../../shared/types'
import { ToolDockButton } from '../../shared/ToolDockButton'
import DrawSelectionMenu from './DrawSelectionMenu'

export type DrawChromeProps = {
  canvas: Canvas
  drawingMode: boolean
  arrowMode: boolean
  eraserMode: boolean
  handMode: boolean
  paintMode: boolean
  createTool: DragCreateKind | null
  onSelect: () => void
  onHand: () => void
  onDraw: () => void
  onArrow: () => void
  onEraser: () => void
  onPaint: () => void
  onText: () => void
  onPlaceShape: (id: string) => void
}

export default function DrawChrome(props: DrawChromeProps) {
  const {
    canvas,
    drawingMode,
    arrowMode,
    eraserMode,
    handMode,
    paintMode,
    createTool,
    onSelect,
    onHand,
    onDraw,
    onArrow,
    onEraser,
    onPaint,
    onText,
    onPlaceShape,
  } = props

  const selectActive = !drawingMode && !arrowMode && !eraserMode && !handMode && !paintMode && !createTool

  return (
    <>
      <div className="fiGlass fiToolbar fiToolbarDraw">
        <ToolDockButton active={handMode} title="Pan" shortcut={TOOL_SHORTCUTS.hand} onClick={onHand}>
          <HandIcon />
        </ToolDockButton>
        <ToolDockButton active={selectActive} title="Select" shortcut={TOOL_SHORTCUTS.select} onClick={onSelect}>
          <CursorIcon />
        </ToolDockButton>
        <ToolDockButton active={drawingMode} title="Freehand" shortcut={TOOL_SHORTCUTS.draw} onClick={onDraw}>
          <PencilIcon />
        </ToolDockButton>
        <Separator orientation="vertical" className="mx-1 data-vertical:h-8 self-center" />
        <ToolDockButton active={createTool === 'rectangle'} title="Rectangle" shortcut={TOOL_SHORTCUTS.rectangle} onClick={() => onPlaceShape('rectangle')}>
          <Square />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'circle'} title="Ellipse" shortcut={TOOL_SHORTCUTS.ellipse} onClick={() => onPlaceShape('circle')}>
          <Circle />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'triangle'} title="Triangle" shortcut={TOOL_SHORTCUTS.triangle} onClick={() => onPlaceShape('triangle')}>
          <Triangle />
        </ToolDockButton>
        <ToolDockButton active={false} title="Line" shortcut={TOOL_SHORTCUTS.line} onClick={() => onPlaceShape('line')}>
          <Minus />
        </ToolDockButton>
        <ToolDockButton active={arrowMode} title="Arrow" shortcut={TOOL_SHORTCUTS.arrow} onClick={onArrow}>
          <MoveRight />
        </ToolDockButton>
        <Separator orientation="vertical" className="mx-1 data-vertical:h-8 self-center" />
        <ToolDockButton active={eraserMode} title="Eraser" shortcut={TOOL_SHORTCUTS.eraser} onClick={onEraser}>
          <EraserIcon />
        </ToolDockButton>
        <ToolDockButton active={paintMode} title="Paint bucket" shortcut={TOOL_SHORTCUTS.paint} onClick={onPaint}>
          <PaintBrushIcon />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'textbox'} title="Text" shortcut={TOOL_SHORTCUTS.text} onClick={onText}>
          <Type />
        </ToolDockButton>
        <ToolDockButton active={createTool === 'stickyNote'} title="Note" shortcut={TOOL_SHORTCUTS.sticky} onClick={() => onPlaceShape('stickyNote')}>
          <StickyNote />
        </ToolDockButton>
      </div>

      <DrawSelectionMenu canvas={canvas} />
    </>
  )
}

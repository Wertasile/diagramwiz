'use client'

import React, { useEffect, useRef } from 'react'
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Frame,
  Group,
  ImageDown,
  Lock,
  LogOut,
  Trash2,
  Unlock,
  Eye,
  EyeOff,
  ClipboardPaste,
  Ungroup,
  MousePointer2,
  Pencil,
} from 'lucide-react'
import type { Canvas, FabricObject } from 'fabric'
import { ActiveSelection } from 'fabric'
import {
  copyObjectAsPng,
  copyObjectAsSvg,
  exportCropFrameAsPng,
  exportObjectAsPng,
  isCropFrame,
  supportsSvgExport,
} from '@/components/fabric-helper/export-utils'
import {
  copyFabricObjects,
  pasteFabricObjects,
} from '@/components/fabric-helper/clipboard-objects'
import {
  frameSelection,
  groupActiveSelection,
  isUserGroup,
  removeFromFrame,
  ungroupUserGroup,
} from '@/components/fabric-helper/user-group'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import { removeCanvasObjects } from '@/components/fabric-helper/nesting'
import type { DesignComponent } from '@/components/playground/components/types'
import { DiamondsFourIcon } from '@phosphor-icons/react'
import {
  addVariantFromMain,
  createComponentFromSelection,
  detachInstance,
  getMeta,
  goToMain,
  resetInstance,
} from '@/components/playground/components/instance'
export type ObjectContextMenuState = {
  x: number
  y: number
  /** Primary target (right-clicked object); selection may include more. */
  targetId?: string | null
}

type Props = {
  canvas: Canvas
  menu: ObjectContextMenuState
  onClose: () => void
  onChanged?: () => void
  onRename?: (targetId: string) => void
  components?: DesignComponent[]
  onComponentsChange?: (next: DesignComponent[]) => void
}

function getTargets(canvas: Canvas, preferredId?: string | null): FabricObject[] {
  const active = canvas.getActiveObjects()
  if (active.length > 0) return active
  if (preferredId) {
    const found = canvas.getObjects().find((o) => (o as FabricObject & { objectId?: string; id?: string }).objectId === preferredId || (o as FabricObject & { id?: string }).id === preferredId)
    if (found) return [found]
  }
  return []
}

function isMac() {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
}

const mod = () => (isMac() ? '⌘' : 'Ctrl')

export default function ObjectContextMenu({
  canvas,
  menu,
  onClose,
  onChanged,
  onRename,
  components = [],
  onComponentsChange,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const targets = getTargets(canvas, menu.targetId)
  const primary = targets[0]
  const canGroup = targets.length >= 2
  const canUngroup = targets.length === 1 && isUserGroup(primary)
  const canRemoveFromFrame = targets.some(
    (object) => (object as FabricObject & { parentId?: string | null }).parentId
  )
  const locked = primary ? primary.selectable === false : false
  const hidden = primary ? primary.visible === false : false
  const meta = primary ? getMeta(primary) : null
  const finish = () => {
    onChanged?.()
    onClose()
  }

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', onDoc, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('scroll', onClose, true)
    return () => {
      window.removeEventListener('mousedown', onDoc, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [onClose])

  const refresh = () => {
    canvas.requestRenderAll()
    onChanged?.()
    onClose()
  }

  const duplicate = async () => {
    for (const object of targets) {
      const cloned = await object.clone()
      ;(cloned as FabricObject & { id?: string; objectId?: string }).id = undefined
      ;(cloned as FabricObject & { objectId?: string }).objectId = undefined
      ensureObjectId(cloned)
      cloned.set({
        left: (object.left ?? 0) + 20,
        top: (object.top ?? 0) + 20,
      })
      canvas.add(cloned)
      canvas.setActiveObject(cloned)
    }
    refresh()
  }

  const copy = async () => {
    await copyFabricObjects(targets)
    onClose()
  }

  const paste = async () => {
    const added = await pasteFabricObjects(canvas)
    if (added.length) refresh()
    else onClose()
  }

  const remove = () => {
    removeCanvasObjects(canvas, targets)
    refresh()
  }

  const reorder = (action: 'front' | 'forward' | 'backward' | 'back') => {
    for (const object of targets) {
      if (action === 'front') canvas.bringObjectToFront(object)
      if (action === 'forward') canvas.bringObjectForward(object)
      if (action === 'backward') canvas.sendObjectBackwards(object)
      if (action === 'back') canvas.sendObjectToBack(object)
    }
    refresh()
  }

  const toggleVisibility = () => {
    for (const object of targets) object.set('visible', object.visible === false)
    refresh()
  }

  const toggleLock = () => {
    for (const object of targets) {
      const nextSelectable = object.selectable === false
      object.set({
        selectable: nextSelectable,
        evented: nextSelectable,
        hasControls: nextSelectable,
      })
    }
    canvas.discardActiveObject()
    refresh()
  }

  const exportPng = () => {
    if (!primary) return
    const name = (primary as FabricObject & { name?: string }).name || 'object'
    if (isCropFrame(primary)) exportCropFrameAsPng(canvas, primary, String(name))
    else exportObjectAsPng(primary, String(name))
    onClose()
  }

  const selectAll = () => {
    const objects = canvas.getObjects().filter((object) => {
      const extra = object as FabricObject & { excludeFromExport?: boolean; isPortMarker?: boolean }
      return object.selectable !== false && !extra.excludeFromExport && !extra.isPortMarker
    })
    if (objects.length > 1) canvas.setActiveObject(new ActiveSelection(objects, { canvas }))
    else if (objects[0]) canvas.setActiveObject(objects[0])
    refresh()
  }

  if (!primary) {
    return (
      <div
        ref={ref}
        className="fiGlass fiMenu"
        style={{ left: menu.x, top: menu.y }}
        role="menu"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button type="button" className="fiMenuItem" role="menuitem" onClick={() => void paste()}>
          <ClipboardPaste size={14} />
          <span>Paste</span>
          <span className="fiMenuShortcut">{mod()}+V</span>
        </button>
        <button type="button" className="fiMenuItem" role="menuitem" onClick={selectAll}>
          <MousePointer2 size={14} />
          <span>Select all</span>
          <span className="fiMenuShortcut">{mod()}+A</span>
        </button>
      </div>
    )
  }

  return (
    <div
      ref={ref}
      className="fiGlass fiMenu"
      style={{ left: menu.x, top: menu.y }}
      role="menu"
      onMouseDown={(e) => e.stopPropagation()}
    >
      {onRename && menu.targetId && (
        <button
          type="button"
          className="fiMenuItem"
          role="menuitem"
          onClick={() => {
            onRename(menu.targetId!)
            onClose()
          }}
        >
          <Pencil size={14} />
          <span>Rename</span>
        </button>
      )}
      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => void copy()}>
        <Copy size={14} />
        <span>Copy</span>
        <span className="fiMenuShortcut">{mod()}+C</span>
      </button>
      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => void paste()}>
        <ClipboardPaste size={14} />
        <span>Paste</span>
        <span className="fiMenuShortcut">{mod()}+V</span>
      </button>
      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => void duplicate()}>
        <Copy size={14} />
        <span>Duplicate</span>
        <span className="fiMenuShortcut">{mod()}+D</span>
      </button>
      {primary && !meta && onComponentsChange && (
        <button
          type="button"
          className="fiMenuItem"
          role="menuitem"
          onClick={() => {
            onComponentsChange(createComponentFromSelection(canvas, components))
            finish()
          }}
        >
          <DiamondsFourIcon size={14} />
          <span>Create component</span>
        </button>
      )}
      {primary && meta?.role === 'main' && onComponentsChange && (
        <button
          type="button"
          className="fiMenuItem"
          role="menuitem"
          onClick={() => {
            void addVariantFromMain(canvas, components, primary).then((next) => {
              onComponentsChange(next)
              finish()
            })
          }}
        >
          <DiamondsFourIcon size={14} />
          <span>Add variant</span>
        </button>
      )}
      {primary && meta?.role === 'instance' && (
        <>
          <button type="button" className="fiMenuItem" role="menuitem" onClick={() => { goToMain(canvas, primary, components); finish() }}>
            <span>Go to main component</span>
          </button>
          <button type="button" className="fiMenuItem" role="menuitem" onClick={() => { detachInstance(canvas, primary); finish() }}>
            <span>Detach instance</span>
          </button>
          <button type="button" className="fiMenuItem" role="menuitem" onClick={() => { void resetInstance(canvas, primary, components).then(finish) }}>
            <span>Reset instance</span>
          </button>
        </>
      )}
      <button type="button" className="fiMenuItem destructive" role="menuitem" onClick={remove}>
        <Trash2 size={14} />
        <span>Delete</span>
        <span className="fiMenuShortcut">Del</span>
      </button>

      <div className="fiMenuSeparator" />

      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => reorder('front')}>
        <ArrowUpToLine size={14} />
        <span>Bring to front</span>
        <span className="fiMenuShortcut">]</span>
      </button>
      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => reorder('back')}>
        <ArrowDownToLine size={14} />
        <span>Send to back</span>
        <span className="fiMenuShortcut">[</span>
      </button>
      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => reorder('forward')}>
        <ArrowUp size={14} />
        <span>Bring forward</span>
      </button>
      <button type="button" className="fiMenuItem" role="menuitem" onClick={() => reorder('backward')}>
        <ArrowDown size={14} />
        <span>Send backward</span>
      </button>

      <div className="fiMenuSeparator" />

      <button
        type="button"
        className="fiMenuItem"
        role="menuitem"
        disabled={!canGroup}
        onClick={() => {
          groupActiveSelection(canvas)
          refresh()
        }}
      >
        <Group size={14} />
        <span>Group</span>
        <span className="fiMenuShortcut">{mod()}+G</span>
      </button>
      <button
        type="button"
        className="fiMenuItem"
        role="menuitem"
        disabled={!canUngroup}
        onClick={() => {
          ungroupUserGroup(canvas, primary)
          refresh()
        }}
      >
        <Ungroup size={14} />
        <span>Ungroup</span>
        <span className="fiMenuShortcut">⇧{mod()}+G</span>
      </button>
      <button
        type="button"
        className="fiMenuItem"
        role="menuitem"
        onClick={() => {
          if (targets.length > 1 && !(canvas.getActiveObject() instanceof ActiveSelection)) {
            canvas.setActiveObject(new ActiveSelection(targets, { canvas }))
          }
          frameSelection(canvas)
          refresh()
        }}
      >
        <Frame size={14} />
        <span>Frame selection</span>
        <span className="fiMenuShortcut">⌥{mod()}+G</span>
      </button>
      <button
        type="button"
        className="fiMenuItem"
        role="menuitem"
        disabled={!canRemoveFromFrame}
        onClick={() => {
          removeFromFrame(canvas, targets)
          refresh()
        }}
      >
        <LogOut size={14} />
        <span>Remove from frame</span>
      </button>

      <div className="fiMenuSeparator" />

      <button type="button" className="fiMenuItem" role="menuitem" onClick={toggleVisibility}>
        {hidden ? <Eye size={14} /> : <EyeOff size={14} />}
        <span>{hidden ? 'Show' : 'Hide'}</span>
        <span className="fiMenuShortcut">{mod()}+Shift+H</span>
      </button>
      <button type="button" className="fiMenuItem" role="menuitem" onClick={toggleLock}>
        {locked ? <Unlock size={14} /> : <Lock size={14} />}
        <span>{locked ? 'Unlock' : 'Lock'}</span>
        <span className="fiMenuShortcut">{mod()}+Shift+L</span>
      </button>

      <div className="fiMenuSeparator" />

      <button type="button" className="fiMenuItem" role="menuitem" onClick={exportPng}>
        <ImageDown size={14} />
        <span>Export PNG</span>
      </button>
      <button
        type="button"
        className="fiMenuItem"
        role="menuitem"
        onClick={() => {
          if (!primary) return
          void copyObjectAsPng(primary).then(() => onClose())
        }}
      >
        <Copy size={14} />
        <span>Copy as PNG</span>
      </button>
      <button
        type="button"
        className="fiMenuItem"
        role="menuitem"
        disabled={!primary || !supportsSvgExport(primary)}
        onClick={() => {
          if (!primary) return
          void copyObjectAsSvg(primary).then(() => onClose())
        }}
      >
        <Copy size={14} />
        <span>Copy as SVG</span>
      </button>
    </div>
  )
}

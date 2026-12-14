import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { ActiveSelection, Canvas, Group, Textbox } from 'fabric'
import {
  ChevronDown,
  ChevronRight,
  Lock,
  EyeOff,
} from 'lucide-react'
import { LayerIcon, getLayerDisplayName, resolveLayerSymbol } from './LayerIcon'
import { isEphemeralId } from '@/components/fabric-helper/export-utils'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import {
  buildNestTree,
  canReparent,
  ensureChildAboveParent,
  isFrameHost,
  parentObject,
  setNestParent,
  stackAbove,
  stackAsLastChild,
} from '@/components/fabric-helper/nesting'
import ObjectContextMenu from '@/components/fabric/ObjectContextMenu'
import { DiamondIcon, DiamondsFourIcon } from '@phosphor-icons/react'
import { FiInput } from '@/components/ui/fi-field'

function isManagedLayerObject(object) {
  const id = object?.id ?? ''
  if (isEphemeralId(id)) return false
  if (isEphemeralId(object?.objectId)) return false
  if (object?.isFrameLabel || object?.isGuideline) return false
  if (object?.shapeKind === 'vector') return true
  return true
}

function isTextLayerChild(object) {
  if (!object) return false
  if (object instanceof Textbox) return true
  const kind = object.shapeKind
  if (kind === 'textbox' || kind === 'comment' || kind === 'stickyNote') return true
  const type = String(object.type || '').toLowerCase()
  return type === 'textbox' || type === 'i-text' || type === 'text' || type === 'note'
}

function layerKey(object) {
  return object.objectId || object.id
}

const TREE_GUIDE_WIDTH = 14

/** Whether the ancestor at `level` still has later siblings after `index`. */
function treeGuideContinues(rows, index, level) {
  for (let i = index + 1; i < rows.length; i++) {
    const depth = rows[i].depth || 0
    if (depth <= level) return false
    if (depth === level + 1) return true
  }
  return false
}

function LayerTreeGuides({ depth, index, rows }) {
  if (!depth || depth <= 0) return null
  return (
    <span className="layerTreeGuides" aria-hidden style={{ width: depth * TREE_GUIDE_WIDTH }}>
      {Array.from({ length: depth }, (_, level) => {
        const continues = treeGuideContinues(rows, index, level)
        const isBranch = level === depth - 1
        return (
          <span
            key={level}
            className={[
              'layerTreeGuide',
              continues ? 'layerTreeGuideContinues' : '',
              isBranch ? 'layerTreeGuideBranch' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        )
      })}
    </span>
  )
}

function Layer({ canvas, components, onComponentsChange }) {
  const [layers, setLayers] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [objectMenu, setObjectMenu] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  const [dropIndex, setDropIndex] = useState(null)
  const [dropMode, setDropMode] = useState('reorder')
  const [dropDepth, setDropDepth] = useState(0)
  const [collapsed, setCollapsed] = useState(() => new Set())
  const [renamingId, setRenamingId] = useState(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [query, setQuery] = useState('')
  const renameInputRef = useRef(null)
  const layerListRef = useRef(null)
  const dragIdRef = useRef(null)
  const reorderingRef = useRef(false)
  const lastClickedIndexRef = useRef(-1)
  /** Skip auto-scroll when the selection came from clicking the Layers list. */
  const skipRevealRef = useRef(false)

  const normalisedQuery = query.trim().toLowerCase()
  const searching = normalisedQuery.length > 0

  useEffect(() => {
    if (!renamingId) return
    const input = renameInputRef.current
    if (!input) return
    input.focus()
    input.select()
  }, [renamingId])

  const beginRename = (layer) => {
    if (layer.locked) return
    setRenamingId(layer.id)
    setRenameDraft(getLayerDisplayName(layer))
  }

  const commitRename = () => {
    if (!renamingId) return
    const object = findObjectById(renamingId)
    const trimmed = renameDraft.trim()
    if (object) {
      const fallback =
        object.shapeKind === 'frame'
          ? 'Frame'
          : isTextLayerChild(object)
            ? 'Text'
            : object.type || 'Object'
      object.name = trimmed || fallback
      canvas.fire('object:modified', { target: object })
      canvas.requestRenderAll()
    }
    setRenamingId(null)
    setRenameDraft('')
    updateLayers()
  }

  const cancelRename = () => {
    setRenamingId(null)
    setRenameDraft('')
  }

  const addIdToObjects = (object) => {
    ensureObjectId(object)
    if (!object.id) {
      object.id = object.objectId || `${object.type}_${Date.now()}`
    }
  }

  Canvas.prototype.updateZIndices = function () {
    const objects = this.getObjects()
    objects.forEach((object, index) => {
      addIdToObjects(object)
      object.zIndex = index
    })
  }

  const findObjectById = useCallback(
    (layerId) =>
      canvas.getObjects().find((object) => object.id === layerId || object.objectId === layerId),
    [canvas]
  )

  const updateLayers = useCallback(() => {
    if (!canvas || reorderingRef.current) return

    canvas.updateZIndices()

    const typeCounts = {}

    const objects = canvas
      .getObjects()
      .filter(isManagedLayerObject)
      .map((object) => {
        const label =
          object.flowchartNode && typeof object.getObjects === 'function'
            ? object.getObjects().find((child) => child instanceof Textbox)?.text
            : undefined

        const objectId = ensureObjectId(object)
        // Prefer an explicit name; otherwise surface textbox content in the row label.
        const textContent =
          !object.name && isTextLayerChild(object) && typeof object.text === 'string'
            ? object.text.trim()
            : ''
        const layerMeta = {
          id: object.id || objectId,
          objectId,
          parentId: object.parentId ?? null,
          isFrame: isFrameHost(object),
          name: object.name || (textContent && !object.isPlaceholder ? textContent : object.name),
          type: object.type,
          shapeKind: object.shapeKind,
          label,
          zIndex: object.zIndex,
          visible: object.visible !== false,
          locked: object.selectable === false,
          userGroup: object.userGroup === true,
          componentRole: object.componentInstance?.role,
          childCount:
            object instanceof Group && object.userGroup
              ? object.getObjects().length
              : undefined,
        }

        const kind = resolveLayerSymbol(layerMeta)
        typeCounts[kind] = (typeCounts[kind] || 0) + 1

        return {
          ...layerMeta,
          displayNumber: typeCounts[kind],
          fabricObject: object,
        }
      })

    setLayers([...objects].reverse())
  }, [canvas])

  const flatTree = useMemo(() => {
    const byObjectId = new Map()
    for (const layer of layers) {
      byObjectId.set(layer.objectId, layer)
    }
    const fabricObjects = layers.map((l) => l.fabricObject).filter(Boolean)
    const { roots, childrenOf } = buildNestTree(fabricObjects)

    const rows = []
    const walk = (obj, depth) => {
      const oid = obj.objectId || obj.id
      const layer = byObjectId.get(oid) || layers.find((l) => l.id === obj.id)
      if (!layer) return
      const nestKids = childrenOf.get(oid) || []
      const rawGroupKids =
        obj instanceof Group && typeof obj.getObjects === 'function' ? obj.getObjects() : []
      // User groups: all children. Other groups (e.g. UML): still list textboxes so they appear in Layers.
      const groupKids = layer.userGroup
        ? rawGroupKids
        : rawGroupKids.filter(isTextLayerChild)
      const hasChildren = nestKids.length > 0 || groupKids.length > 0
      rows.push({ ...layer, depth, hasChildren })
      // While searching, expand the tree so nested matches stay reachable.
      if (!searching && (collapsed.has(layer.id) || collapsed.has(oid))) return

      const ordered = [...nestKids].sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))
      for (const child of ordered) walk(child, depth + 1)

      // Fabric Group children (not on canvas) — display-only under Group row
      for (const child of [...groupKids].reverse()) {
        ensureObjectId(child)
        const childId = child.objectId || child.id || `${layer.id}-child-${rows.length}`
        const childText =
          !child.name && isTextLayerChild(child) && typeof child.text === 'string'
            ? child.text.trim()
            : ''
        rows.push({
          id: childId,
          objectId: child.objectId || childId,
          parentId: oid,
          name: child.name || (childText && !child.isPlaceholder ? childText : child.name),
          type: child.type,
          shapeKind: child.shapeKind || (isTextLayerChild(child) ? 'textbox' : child.shapeKind),
          label: undefined,
          zIndex: child.zIndex,
          visible: child.visible !== false,
          locked: child.selectable === false,
          userGroup: false,
          displayNumber: 0,
          fabricObject: child,
          depth: depth + 1,
          hasChildren: false,
          groupChild: true,
        })
      }
    }

    const orderedRoots = [...roots].sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))
    for (const root of orderedRoots) walk(root, 0)
    return rows
  }, [layers, collapsed, searching])

  const visibleTree = useMemo(() => {
    if (!searching) return flatTree

    const matches = (layer) => {
      const name = getLayerDisplayName(layer).toLowerCase()
      const kind = resolveLayerSymbol(layer).toLowerCase()
      const type = String(layer.type || '').toLowerCase()
      const shape = String(layer.shapeKind || '').toLowerCase()
      const label = String(layer.label || '').toLowerCase()
      return (
        name.includes(normalisedQuery) ||
        kind.includes(normalisedQuery) ||
        type.includes(normalisedQuery) ||
        shape.includes(normalisedQuery) ||
        label.includes(normalisedQuery)
      )
    }

    const keep = new Set()
    for (const layer of flatTree) {
      if (!matches(layer)) continue
      keep.add(layer.id)
      if (layer.objectId) keep.add(layer.objectId)
      let parentId = layer.parentId
      const guard = new Set()
      while (parentId && !guard.has(parentId)) {
        guard.add(parentId)
        keep.add(parentId)
        const parent = flatTree.find(
          (row) => row.objectId === parentId || row.id === parentId
        )
        if (!parent) break
        keep.add(parent.id)
        if (parent.objectId) keep.add(parent.objectId)
        parentId = parent.parentId
      }
    }

    return flatTree.filter(
      (layer) => keep.has(layer.id) || (layer.objectId && keep.has(layer.objectId))
    )
  }, [flatTree, normalisedQuery, searching])

  const applyUiOrderToCanvas = useCallback(
    (uiTopFirst) => {
      const bottomFirst = [...uiTopFirst].reverse()
      const managed = bottomFirst
        .map((layer) => findObjectById(layer.id))
        .filter(Boolean)

      if (managed.length === 0) return

      const prevRender = canvas.renderOnAddRemove
      reorderingRef.current = true
      canvas.renderOnAddRemove = false

      try {
        canvas.remove(...managed)
        for (const object of managed) {
          canvas.add(object)
        }
      } finally {
        canvas.renderOnAddRemove = prevRender
        reorderingRef.current = false
      }

      canvas.requestRenderAll()
      updateLayers()
    },
    [canvas, findObjectById, updateLayers]
  )

  const moveLayerInList = useCallback(
    (fromIndex, toIndex) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= flatTree.length ||
        toIndex > flatTree.length ||
        fromIndex === toIndex ||
        fromIndex + 1 === toIndex
      ) {
        return
      }

      // Reorder only among root-level peers in the flat layers list
      const next = [...layers]
      const fromId = flatTree[fromIndex]?.id
      const layerFrom = next.findIndex((l) => l.id === fromId)
      if (layerFrom < 0) return

      let layerTo = next.length
      if (toIndex < flatTree.length) {
        const toId = flatTree[toIndex]?.id
        layerTo = next.findIndex((l) => l.id === toId)
      }
      if (layerTo < 0) return

      const [item] = next.splice(layerFrom, 1)
      const insertAt = layerFrom < layerTo ? layerTo - 1 : layerTo
      next.splice(insertAt, 0, item)

      setLayers(next)
      applyUiOrderToCanvas(next)
    },
    [layers, flatTree, applyUiOrderToCanvas]
  )

  const selectLayers = useCallback(
    (layerIds, { additive = false } = {}) => {
      const objects = layerIds.map((id) => findObjectById(id)).filter(Boolean)
      if (objects.length === 0) return

      if (objects.length === 1 && !additive) {
        canvas.discardActiveObject()
        canvas.setActiveObject(objects[0])
      } else {
        const selection = new ActiveSelection(objects, { canvas })
        canvas.setActiveObject(selection)
      }
      canvas.requestRenderAll()
      setSelectedIds(objects.map((o) => layerKey(o)))
    },
    [canvas, findObjectById]
  )

  const onLayerClick = useCallback(
    (event, layerId, index) => {
      event.preventDefault()
      skipRevealRef.current = true
      const row = visibleTree[index]
      // Group internals aren't canvas-selectable — select the parent group instead
      if (row?.groupChild && row.parentId) {
        const parent = findObjectById(row.parentId)
        if (parent) {
          selectLayers([layerKey(parent)])
          lastClickedIndexRef.current = index
        }
        return
      }

      const isToggle = event.metaKey || event.ctrlKey
      const isRange = event.shiftKey

      if (isRange && lastClickedIndexRef.current >= 0) {
        const start = Math.min(lastClickedIndexRef.current, index)
        const end = Math.max(lastClickedIndexRef.current, index)
        const rangeIds = visibleTree.slice(start, end + 1).map((item) => item.id)
        selectLayers(rangeIds)
        return
      }

      if (isToggle) {
        const next = selectedIds.includes(layerId)
          ? selectedIds.filter((id) => id !== layerId)
          : [...selectedIds, layerId]
        if (next.length === 0) {
          canvas.discardActiveObject()
          canvas.requestRenderAll()
          setSelectedIds([])
        } else {
          selectLayers(next, { additive: true })
        }
        lastClickedIndexRef.current = index
        return
      }

      selectLayers([layerId])
      lastClickedIndexRef.current = index
    },
    [canvas, visibleTree, selectLayers, selectedIds, findObjectById]
  )

  const openContextMenu = (event, layerId) => {
    event.preventDefault()
    event.stopPropagation()
    skipRevealRef.current = true
    if (!selectedIds.includes(layerId)) {
      selectLayers([layerId])
    }

    const menuWidth = 220
    const menuHeight = 360
    const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8)
    const y = Math.min(event.clientY, window.innerHeight - menuHeight - 8)

    const object = findObjectById(layerId)
    setObjectMenu({
      x: Math.max(8, x),
      y: Math.max(8, y),
      targetId: object?.objectId || layerId,
    })
  }

  const handleObjectSelected = () => {
    const selected = canvas.getActiveObjects()
    if (selected?.length) {
      setSelectedIds(selected.map((object) => layerKey(object)).filter(Boolean))
    } else {
      setSelectedIds([])
    }
  }

  /** Expand collapsed ancestors (and clear search if needed) so a canvas selection is visible in Layers. */
  useEffect(() => {
    if (!selectedIds.length) return
    if (skipRevealRef.current) {
      skipRevealRef.current = false
      return
    }

    const primaryId = selectedIds[0]
    const layer = layers.find(
      (row) => row.id === primaryId || row.objectId === primaryId
    )
    if (!layer) return

    const ancestors = []
    let parentId = layer.parentId
    const guard = new Set()
    while (parentId && !guard.has(parentId)) {
      guard.add(parentId)
      const parent = layers.find(
        (row) => row.objectId === parentId || row.id === parentId
      )
      if (!parent) break
      ancestors.push(parent.id, parent.objectId)
      parentId = parent.parentId
    }

    setCollapsed((prev) => {
      let changed = false
      const next = new Set(prev)
      for (const id of ancestors) {
        if (id && next.has(id)) {
          next.delete(id)
          changed = true
        }
      }
      return changed ? next : prev
    })

    if (searching) {
      const name = getLayerDisplayName(layer).toLowerCase()
      const kind = resolveLayerSymbol(layer).toLowerCase()
      const type = String(layer.type || '').toLowerCase()
      const shape = String(layer.shapeKind || '').toLowerCase()
      const hit =
        name.includes(normalisedQuery) ||
        kind.includes(normalisedQuery) ||
        type.includes(normalisedQuery) ||
        shape.includes(normalisedQuery)
      if (!hit) setQuery('')
    }
  }, [selectedIds, layers, searching, normalisedQuery])

  /** Scroll the selected layer into view once it exists in the list. */
  useEffect(() => {
    if (!selectedIds.length) return
    const primaryId = selectedIds[0]
    const list = layerListRef.current
    if (!list) return

    const frame = requestAnimationFrame(() => {
      const el =
        list.querySelector(`[data-layer-id="${CSS.escape(String(primaryId))}"]`) ||
        list.querySelector(`[data-layer-oid="${CSS.escape(String(primaryId))}"]`)
      if (!el) return
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [selectedIds, visibleTree])

  const onDragStart = (event, layerId) => {
    dragIdRef.current = layerId
    setDraggingId(layerId)
    setObjectMenu(null)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', layerId)
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.classList.add('dragging')
    }
  }

  const onDragEnd = (event) => {
    dragIdRef.current = null
    setDraggingId(null)
    setDropIndex(null)
    setDropMode('reorder')
    setDropDepth(0)
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.classList.remove('dragging')
    }
  }

  const depthFromPointer = (event) => {
    const list = event.currentTarget.closest?.('.layerList') || event.currentTarget
    const left = list.getBoundingClientRect().left
    return Math.max(0, Math.floor((event.clientX - left - 4) / 14))
  }

  const onDragOverItem = (event, index) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'

    const rect = event.currentTarget.getBoundingClientRect()
    const offset = event.clientY - rect.top
    const row = flatTree[index]
    const pointerDepth = depthFromPointer(event)
    const intoFrame =
      row?.isFrame &&
      !row.groupChild &&
      pointerDepth > (row.depth || 0) &&
      offset > rect.height * 0.28 &&
      offset < rect.height * 0.72
    if (intoFrame) {
      setDropMode('into')
      setDropIndex(index)
      setDropDepth((row.depth || 0) + 1)
      return
    }
    const before = offset < rect.height / 2
    setDropMode('reorder')
    setDropIndex(before ? index : index + 1)
    setDropDepth(pointerDepth)
  }

  const onDragOverList = (event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (event.target !== event.currentTarget) return
    setDropMode('reorder')
    setDropIndex(flatTree.length)
    setDropDepth(depthFromPointer(event))
  }

  const onDropList = (event) => {
    event.preventDefault()
    const fromId = dragIdRef.current || event.dataTransfer.getData('text/plain')
    if (!fromId || dropIndex == null) {
      setDraggingId(null)
      setDropIndex(null)
      return
    }

    const fromIndex = flatTree.findIndex((layer) => layer.id === fromId)
    const dragged = findObjectById(fromId)
    if (fromIndex === -1 || !dragged || flatTree[fromIndex]?.groupChild) {
      setDraggingId(null)
      setDropIndex(null)
      setDropMode('reorder')
      return
    }

    if (dropMode === 'into') {
      const host = flatTree[dropIndex]?.fabricObject
      if (host && host !== dragged && isFrameHost(host) && canReparent(canvas, dragged, host)) {
        setNestParent(dragged, host, { explicit: true })
        stackAsLastChild(canvas, host, dragged)
        canvas.fire('object:modified', { target: dragged })
        canvas.requestRenderAll()
        updateLayers()
      }
      setDraggingId(null)
      setDropIndex(null)
      setDropMode('reorder')
      return
    }

    const below = flatTree[dropIndex]
    const above = flatTree[dropIndex - 1]
    const neighborDepth = Math.max(above?.depth || 0, below?.depth || 0)
    const leavingSubtree =
      (above?.depth || 0) > 0 &&
      (!below || (below.depth || 0) < (above.depth || 0)) &&
      dropDepth <= (above?.depth || 0)
    const desiredDepth = leavingSubtree ? 0 : Math.min(dropDepth, neighborDepth)
    let nextParentId = null
    if (desiredDepth > 0) {
      for (let i = dropIndex - 1; i >= 0; i -= 1) {
        const row = flatTree[i]
        if (!row || row.groupChild) continue
        if ((row.depth || 0) < desiredDepth - 1) break
        if ((row.depth || 0) === desiredDepth - 1 && (row.isFrame || row.userGroup)) {
          nextParentId = row.objectId
          break
        }
        if ((row.depth || 0) === desiredDepth && row.parentId) {
          nextParentId = row.parentId
          break
        }
      }
    }

    const previous = parentObject(canvas, dragged)
    const nextParent = nextParentId ? findObjectById(nextParentId) : null
    if (!nextParent || canReparent(canvas, dragged, nextParent)) {
      setNestParent(dragged, nextParent, { explicit: true })
      if (nextParent) stackAsLastChild(canvas, nextParent, dragged)
      else if (previous) stackAbove(canvas, previous, dragged)
    }

    moveLayerInList(fromIndex, dropIndex)
    if (nextParent) ensureChildAboveParent(canvas, nextParent, dragged)
    canvas.fire('object:modified', { target: dragged })
    setDraggingId(null)
    setDropIndex(null)
    setDropMode('reorder')
  }

  const toggleCollapsed = (layerId, event) => {
    event.stopPropagation()
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(layerId)) next.delete(layerId)
      else next.add(layerId)
      return next
    })
  }

  useEffect(() => {
    canvas.on('object:added', updateLayers)
    canvas.on('object:removed', updateLayers)
    canvas.on('object:modified', updateLayers)

    canvas.on('selection:created', handleObjectSelected)
    canvas.on('selection:updated', handleObjectSelected)
    canvas.on('selection:cleared', handleObjectSelected)
    updateLayers()
    return () => {
      canvas.off('object:added', updateLayers)
      canvas.off('object:removed', updateLayers)
      canvas.off('object:modified', updateLayers)

      canvas.off('selection:created', handleObjectSelected)
      canvas.off('selection:updated', handleObjectSelected)
      canvas.off('selection:cleared', handleObjectSelected)
    }
  }, [canvas, updateLayers])

  return (
    <div className="layerContainer">
      <h3>Layers</h3>
      <FiInput
        className="fiVarsSearch layerSearch"
        type="search"
        placeholder="Search layers…"
        value={query}
        aria-label="Search layers"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div
        ref={layerListRef}
        className="layerList"
        onDragOver={searching ? undefined : onDragOverList}
        onDrop={searching ? undefined : onDropList}
      >
        {flatTree.length === 0 && (
          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
            No objects yet
          </p>
        )}
        {flatTree.length > 0 && searching && visibleTree.length === 0 && (
          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
            No matches
          </p>
        )}
        {visibleTree.map((layer, index) => (
          <React.Fragment key={layer.id}>
            {!searching &&
              dropIndex === index &&
              dropMode === 'reorder' &&
              draggingId &&
              draggingId !== layer.id && (
              <div
                className="layerDropIndicator"
                style={{ marginLeft: Math.min(dropDepth, layer.depth || 0) * TREE_GUIDE_WIDTH + 8 }}
                aria-hidden
              />
            )}
            <div
              role="button"
              tabIndex={0}
              draggable={!searching}
              data-layer-id={layer.id}
              data-layer-oid={layer.objectId || undefined}
              className={[
                'layerItem',
                selectedIds.includes(layer.id) || selectedIds.includes(layer.objectId)
                  ? 'selected'
                  : '',
                draggingId === layer.id ? 'dragging' : '',
                !searching && dropMode === 'into' && dropIndex === index ? 'dropInto' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={(e) => onLayerClick(e, layer.id, index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onLayerClick(e, layer.id, index)
                } else if (e.key === 'F2') {
                  e.preventDefault()
                  beginRename(layer)
                }
              }}
              onContextMenu={(e) => openContextMenu(e, layer.id)}
              onDragStart={searching ? undefined : (e) => onDragStart(e, layer.id)}
              onDragEnd={searching ? undefined : onDragEnd}
              onDragOver={searching ? undefined : (e) => onDragOverItem(e, index)}
            >
              <LayerTreeGuides
                depth={layer.depth || 0}
                index={index}
                rows={visibleTree}
              />
              {!searching && (layer.hasChildren || layer.userGroup) ? (
                <button
                  type="button"
                  className="layerChevron"
                  aria-label={collapsed.has(layer.id) ? 'Expand' : 'Collapse'}
                  onClick={(e) => toggleCollapsed(layer.id, e)}
                >
                  {collapsed.has(layer.id) ? (
                    <ChevronRight size={12} />
                  ) : (
                    <ChevronDown size={12} />
                  )}
                </button>
              ) : (
                <span className="layerChevronSpacer" aria-hidden />
              )}
              {layer.componentRole === 'main' ? (
                <DiamondsFourIcon size={14} color="#9747FF" weight="fill" />
              ) : layer.componentRole === 'set' ? (
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <rect x="1.5" y="1.5" width="11" height="11" fill="none" stroke="#9747FF" strokeWidth="1.2" strokeDasharray="2 1.5" rx="1" />
                </svg>
              ) : layer.componentRole === 'instance' ? (
                <DiamondIcon size={14} color="#9747FF" weight="fill" />
              ) : (
                <LayerIcon
                  shapeKind={layer.shapeKind}
                  type={layer.type}
                  name={layer.name}
                  label={layer.label}
                />
              )}
              {renamingId === layer.id ? (
                <input
                  ref={renameInputRef}
                  className="layerNameEdit"
                  value={renameDraft}
                  aria-label="Rename layer"
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitRename()
                    } else if (e.key === 'Escape') {
                      e.preventDefault()
                      cancelRename()
                    }
                  }}
                />
              ) : (
                <span className="layerName">
                  {getLayerDisplayName(layer)}
                  {layer.userGroup && layer.childCount != null
                    ? ` (${layer.childCount})`
                    : ''}
                </span>
              )}
              {layer.visible === false && (
                <EyeOff size={12} className="layerMetaIcon" aria-label="Hidden" />
              )}
              {layer.locked && (
                <Lock size={12} className="layerMetaIcon" aria-label="Locked" />
              )}
            </div>
          </React.Fragment>
        ))}
        {!searching &&
          dropIndex === visibleTree.length &&
          dropMode === 'reorder' &&
          draggingId && (
          <div
            className="layerDropIndicator"
            style={{ marginLeft: dropDepth * TREE_GUIDE_WIDTH + 8 }}
            aria-hidden
          />
        )}
      </div>

      {objectMenu && (
        <ObjectContextMenu
          canvas={canvas}
          menu={objectMenu}
          onClose={() => setObjectMenu(null)}
          onChanged={updateLayers}
          onRename={(targetId) => {
            const layer =
              visibleTree.find((row) => row.id === targetId || row.objectId === targetId) ||
              layers.find((row) => row.id === targetId || row.objectId === targetId)
            if (layer) beginRename(layer)
          }}
          components={components ?? []}
          onComponentsChange={onComponentsChange}
        />
      )}
    </div>
  )
}

export default Layer

'use client'

import {
    ActiveSelection,
    Canvas,
    FabricObject,
    InteractiveFabricObject,
    PencilBrush,
    Polyline,
    Textbox,
} from 'fabric'
import React, { useRef, useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import styles from '@/app/playground/playground.module.css'
import FlowchartTextMenu from '@/components/fabric/FlowchartTextMenu'
import LineMenu from '@/components/fabric/LineMenu'
import Minimap from '@/components/fabric/Minimap'
import FilesMenu from '@/components/fabric/FilesMenu'
import { Button } from '@/components/ui/button'
import FabricPreviewIcon from '@/components/fabric/FabricPreviewIcon'
import VectorToolbar from '@/components/playground/modes/design/VectorToolbar'
import DiagramChrome from '@/components/playground/modes/diagram/DiagramChrome'
import DrawChrome from '@/components/playground/modes/draw/DrawChrome'
import DesignChrome from '@/components/playground/modes/design/DesignChrome'
import { createDesignFrame, isDesignFrame } from '@/components/playground/modes/design/design-frames'
import PrototypeNoodles from '@/components/playground/prototype/PrototypeNoodles'
import type { InspectorTab } from '@/components/playground/modes/design/DesignSidebar'
import {
    applyPartialLayout,
    finalizeChildInFrame,
    getFrameLayout,
    syncClipsForMovedFrame,
    writeAxisSize,
} from '@/components/playground/modes/design/design-layout'
import { getSelectedGridCell } from '@/components/playground/modes/design/grid-selection'
import {
    applyTextScaleResize,
    isDesignTextbox,
    stampDesignTextboxDefaults,
} from '@/components/fabric-helper/text-sizing'
import {
    startDragCreate,
    isDragCreateKind,
    type DragCreateKind,
} from '@/components/fabric-helper/drag-create'
import { getModeAccent } from '@/components/playground/shared/mode-accent'
import {
    modeCapabilities,
    type PlaygroundMode,
} from '@/components/playground/shared/types'
import { addObjectToCanvas } from '@/components/fabric-helper/object-utils'
import {
    SHAPE_ADDERS,
    isShapeId,
    type ConnectorLine,
} from '@/components/fabric-helper/add-shapes'
import { isExportExcluded } from '@/components/fabric-helper/export-utils'
import { FLOWCHART_ADDERS, isFlowchartId } from '@/components/fabric-helper/add-flowchart'
import { addBySymbolKey, isDiagramSymbolId } from '@/components/fabric-helper/diagram-node-library'
import {
    setupFlowchartTextEditing,
    type FlowchartNode,
} from '@/components/fabric-helper/flowchart-node'
import { setupUmlClassEditing } from '@/components/fabric-helper/diagramwiz/families/uml/structural/class/uml-class-node'
import { setupDiagramContainerEditing } from '@/components/fabric-helper/diagramwiz/families/containers/container-nodes'
import {
    applyDefaultViewport,
    DEFAULT_VIEWPORT_ZOOM,
    getZoomPercent,
    resizeCanvasToStage,
    setHandTool,
    setupPanZoom,
    zoomIn as viewportZoomIn,
    zoomOut as viewportZoomOut,
} from '@/components/fabric-helper/viewport'
import { getThemeLineStroke, syncThemeLineColors } from '@/components/fabric-helper/theme-lines'
import { syncThemeDrawColors } from '@/components/fabric-helper/draw-theme'
import {
    getDrawFill,
    getDrawStroke,
    getDrawStrokeWidth,
} from '@/components/playground/modes/draw/draw-style'
import { syncThemeNodeColors } from '@/components/fabric-helper/theme-nodes'
import { activateArrowPen } from '@/components/fabric-helper/line-pen'
import {
    activateVectorPen,
    findNearbyVectorPath,
    seedNodesForExtend,
    type VectorPenSeed,
} from '@/components/fabric-helper/vector/vector-pen'
import {
    activateVectorEditSession,
    type VectorTool,
} from '@/components/fabric-helper/vector/vector-edit-session'
import {
    isVectorObject,
    promotePathToVector,
    type VectorObject,
} from '@/components/fabric-helper/vector/vector-network'
import {
    clearGuidelines,
    handleObjectMoving as snapAlignMoving,
} from '@/components/fabric-helper/snapping-helper'
import { setupFrameLabels, isFrameLabel } from '@/components/fabric-helper/frame-label'
import {
    commitMoveNesting,
    clearExplicitParent,
    freezeSubtreeOffsets,
    highlightDropHost,
    previewDropHost,
    removeCanvasObjects,
    syncSubtreePositions,
    updateNestingForObject,
    writeNestOffset,
    type NestedObject,
} from '@/components/fabric-helper/nesting'
import {
    frameSelection,
    groupActiveSelection,
    ungroupUserGroup,
} from '@/components/fabric-helper/user-group'
import {
    bootPersistedPlayground,
    savePersistedPlayground,
} from '@/components/fabric-helper/playground-persist'
import ObjectContextMenu, {
    type ObjectContextMenuState,
} from '@/components/fabric/ObjectContextMenu'
import {
    copyActiveFabricObjects,
    pasteIntoCanvas,
} from '@/components/fabric-helper/clipboard-objects'
import { cancelPlacement } from '@/components/fabric-helper/connectors/placement'
import {
    type PlaygroundSettings,
    DEFAULT_PLAYGROUND_SETTINGS,
    loadPlaygroundSettings,
    sanitizePlaygroundSettings,
    savePlaygroundSettings,
} from '@/components/fabric-helper/playground-settings'
import { BroomIcon } from '@phosphor-icons/react'
import { applyErasableDefaults, createEraser, eraserBrushCursorUrl, pencilBrushCursorUrl, type EraserHandle } from '@/components/fabric-helper/erase-utils'
import EraserOptions from '@/components/fabric/EraserOptions'
import {
    CANVAS_CUSTOM_PROPERTIES,
    canvasToFabricJson,
    clearCanvasContent,
    documentToPages,
    pagesToDocument,
    registerCanvasCustomProperties,
    rehydrateCanvasObjects,
} from '@/components/fabric-helper/canvas-io'
import type { DesignVariable } from '@/components/playground/variables/types'
import type { DesignComponent } from '@/components/playground/components/types'
import { COMPONENT_DRAG_TYPE } from '@/components/playground/components/types'
import { findComponent } from '@/components/playground/components/store'
import {
    bindComponentSync,
    placeInstance,
} from '@/components/playground/components/instance'
import ComponentLabels from '@/components/playground/modes/design/ComponentLabels'
import LayoutSpacingOverlay from '@/components/playground/modes/design/LayoutSpacingOverlay'
import GridLinesOverlay from '@/components/playground/modes/design/GridLinesOverlay'
import {
    clearBindingsToVariable,
    reapplyAllBindings,
} from '@/components/playground/variables/bindings'
import {
    createEmptyHistory,
    createPage,
    nextPageName,
    type PageHistory,
    type PlaygroundPage,
} from '@/components/fabric-helper/pages'
import BottomBar from '@/components/playground/BottomBar'
import { setupSelectionSizeLabel } from '@/components/fabric-helper/selection-size-label'
import {
    isElbowConnector,
    isPortMarker,
    snapLinePointToNearestMidpoint,
    updateConnectedLines,
} from '@/components/fabric-helper/connectors/ports'
import {
    configureGridForMode,
    setupWorldGrid,
    snapObjectPositionToGrid,
    snapPolylinePointsToGrid,
    snapPointToGrid,
} from '@/components/fabric-helper/grid-snap'
import { bakeObjectDimensions } from '@/components/fabric-helper/bake-dimensions'
import {
    setupConnectorInteractions,
    type PortContextMenuRequest,
} from '@/components/fabric-helper/connectors/interactions'
import { buildPortMenuSections } from '@/components/fabric-helper/connectors/port-menu'
import {
  armConnectorPreset,
  isConnectorPresetId,
  isPlaceableId,
  startPlacement,
} from '@/components/fabric-helper/connectors/placement'
import { isEphemeralId } from '@/components/fabric-helper/export-utils'
import { loadSample } from '@/components/fabric-helper/diagramwiz/load-sample'
import {
    getERDCell,
    getERDTableCellAnchor,
    isERDTable,
    isLegacyErdTableGroup,
    setupErdTableEditing,
    updateERDTableCell,
    type ERDTableCellKind,
} from '@/components/fabric-helper/diagramwiz/erd-table'
import { getConnectableRoot } from '@/components/fabric-helper/flowchart-node'
import { getNestDescendants } from '@/components/fabric-helper/nesting'
import { withPlaceholder } from '@/components/fabric-helper/text-placeholder'

export type PlaygroundShellProps = {
    mode: PlaygroundMode
    onModeChange: (mode: PlaygroundMode) => void
}

export default function PlaygroundShell({ mode, onModeChange }: PlaygroundShellProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const root = document.documentElement
        root.dataset.mode = mode
        return () => {
            delete root.dataset.mode
        }
    }, [mode])

    const applySelectionChrome = (target: Canvas | null, accent: string) => {
        const rgb = accent.startsWith('#') && accent.length === 7
            ? {
                r: parseInt(accent.slice(1, 3), 16),
                g: parseInt(accent.slice(3, 5), 16),
                b: parseInt(accent.slice(5, 7), 16),
            }
            : { r: 37, g: 99, b: 235 }
        Object.assign(InteractiveFabricObject.ownDefaults, {
            borderColor: accent,
            borderScaleFactor: 1.5,
            cornerColor: '#ffffff',
            cornerStrokeColor: accent,
            cornerStyle: 'rect',
            cornerSize: 8,
            transparentCorners: false,
            padding: 0,
        })
        if (!target) return
        target.selectionColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.15)`
        target.selectionBorderColor = accent
        target.selectionLineWidth = 1
        target.getObjects().forEach((obj) => {
            obj.set({
                borderColor: accent,
                cornerStrokeColor: accent,
            })
        })
        target.requestRenderAll()
    }

    const stageRef = useRef<HTMLDivElement>(null)
    const { resolvedTheme } = useTheme()
    const caps = modeCapabilities(mode)
    const modeRef = useRef(mode)
    modeRef.current = mode

    const [canvas, setCanvas] = useState<Canvas | null>(null)

    useEffect(() => {
        // Wait a frame so [data-mode] tokens have applied.
        const id = requestAnimationFrame(() => {
            applySelectionChrome(canvas, getModeAccent())
        })
        return () => cancelAnimationFrame(id)
    }, [mode, canvas])

    // state variables updated whenever new frame is added or exisitng frame is modified
    const [refreshKey, setRefreshKey] = useState(0)
    const [vectorEditOpen, setVectorEditOpen] = useState(false)
    const vectorEditOpenRef = useRef(false)
    vectorEditOpenRef.current = vectorEditOpen
    const [vectorTool, setVectorTool] = useState<VectorTool>('move')
    const vectorToolRef = useRef<VectorTool>('move')
    vectorToolRef.current = vectorTool
    /** One-shot seed when continuing a polyline from an anchor. */
    const penSeedRef = useRef<VectorPenSeed | null>(null)

    const [drawingMode, setDrawingMode] = useState(false)

    const [eraserMode, setEraserMode] = useState(false)
    const [handMode, setHandMode] = useState(false)
    const [paintMode, setPaintMode] = useState(false)
    const [eraserWidth, setEraserWidth] = useState(24)
    const [eraserRestore, setEraserRestore] = useState(false)
    const [removeFullyErased, setRemoveFullyErased] = useState(true)
    const removeFullyErasedRef = useRef(removeFullyErased)
    removeFullyErasedRef.current = removeFullyErased
    const eraserRef = useRef<EraserHandle | null>(null)

    const [penMode, setPenMode] = useState(false)
    const [arrowMode, setArrowMode] = useState(false)
    const [objectMenu, setObjectMenu] = useState<ObjectContextMenuState | null>(null)
    const nestDragFrozen = useRef(new WeakSet<FabricObject>())
    const arrowModeRef = useRef(false)
    const penModeRef = useRef(false)
    const drawingModeRef = useRef(false)
    const eraserModeRef = useRef(false)
    const handModeRef = useRef(false)
    const paintModeRef = useRef(false)
    handModeRef.current = handMode
    paintModeRef.current = paintMode
    arrowModeRef.current = arrowMode
    const [pencilWidth, setPencilWidth] = useState(DEFAULT_PLAYGROUND_SETTINGS.brushWidth)
    const [pencilColor, setPencilColor] = useState('#171717')
    const pencilWidthRef = useRef(pencilWidth)
    pencilWidthRef.current = pencilWidth
    const pencilColorRef = useRef(pencilColor)
    pencilColorRef.current = pencilColor

    const [penStrokeWidth, setPenStrokeWidth] = useState(2)
    const [penStrokeColor, setPenStrokeColor] = useState('#171717')
    const [penFillColor, setPenFillColor] = useState('#171717')
    const [penUseFill, setPenUseFill] = useState(false)
    const penStrokeWidthRef = useRef(penStrokeWidth)
    penStrokeWidthRef.current = penStrokeWidth
    const penStrokeColorRef = useRef(penStrokeColor)
    penStrokeColorRef.current = penStrokeColor
    const penFillColorRef = useRef(penFillColor)
    penFillColorRef.current = penFillColor
    const penUseFillRef = useRef(penUseFill)
    penUseFillRef.current = penUseFill

    const [textEdit, setTextEdit] = useState<{
        group: FlowchartNode
        textbox: Textbox
    } | null>(null)
    const [erdCellEditor, setERDCellEditor] = useState<{
        cell: Textbox
        kind: ERDTableCellKind
        left: number
        top: number
        width: number
        height: number
    } | null>(null)
    const [customTypeOpen, setCustomTypeOpen] = useState(false)
    const [portMenu, setPortMenu] = useState<PortContextMenuRequest | null>(null)

    const [playgroundSettings, setPlaygroundSettings] = useState<PlaygroundSettings>(
        DEFAULT_PLAYGROUND_SETTINGS
    )
    const settingsRef = useRef(playgroundSettings)
    settingsRef.current = playgroundSettings

    const [selectedObject, setSelectedObject] = useState<FabricObject | undefined>(undefined)
    const selectedObjectRef = useRef<FabricObject | undefined>(undefined)

    // Multi-page + per-page undo / redo (restored from localStorage when present)
    const boot = useRef(bootPersistedPlayground()).current
    const [pages, setPages] = useState<PlaygroundPage[]>(boot.pages)
    const [activePageId, setActivePageId] = useState(boot.activePageId)
    const [variables, setVariables] = useState<DesignVariable[]>(boot.variables)
    const variablesRef = useRef(variables)
    variablesRef.current = variables
    const [components, setComponents] = useState<DesignComponent[]>(boot.components)
    const componentsRef = useRef(components)
    componentsRef.current = components
    const [prototypeFlows, setPrototypeFlows] = useState(boot.prototypeFlows)
    const prototypeFlowsRef = useRef(prototypeFlows)
    prototypeFlowsRef.current = prototypeFlows
    const [designInspectorTab, setDesignInspectorTab] = useState<InspectorTab>('selection')

    useEffect(() => {
        if (!canvas) return
        return bindComponentSync(canvas, () => componentsRef.current, (next) => {
            componentsRef.current = next
            setComponents(next)
        })
    }, [canvas])
    const pagesRef = useRef(pages)
    pagesRef.current = pages
    const activePageIdRef = useRef(activePageId)
    activePageIdRef.current = activePageId
    const pageHistoriesRef = useRef<Record<string, PageHistory>>({})
    const isSwitchingPageRef = useRef(false)

    const flushPersistedPlayground = (liveCanvas?: Canvas | null) => {
        const target = liveCanvas ?? canvas
        let nextPages = pagesRef.current
        if (target) {
            try {
                const fabricJson = JSON.parse(serializeCanvas(target)) as Record<string, unknown>
                nextPages = pagesRef.current.map((page) =>
                    page.id === activePageIdRef.current ? { ...page, fabricJson } : page
                )
                pagesRef.current = nextPages
            } catch {
                /* keep last known pages */
            }
        }
        if (!settingsRef.current.persistDocument) return
        savePersistedPlayground({
            pages: nextPages,
            activePageId: activePageIdRef.current,
            variables: variablesRef.current,
            components: componentsRef.current,
            prototypeFlows: prototypeFlowsRef.current,
        })
    }

    // Debounced persistence of pages / variables / components / flows.
    useEffect(() => {
        if (!playgroundSettings.persistDocument) return
        const timer = window.setTimeout(() => {
            savePersistedPlayground({
                pages,
                activePageId,
                variables,
                components,
                prototypeFlows,
            })
        }, 400)
        return () => window.clearTimeout(timer)
    }, [pages, activePageId, variables, components, prototypeFlows, playgroundSettings.persistDocument])

    // Flush the live canvas into localStorage before the tab unloads.
    useEffect(() => {
        const onLeave = () => flushPersistedPlayground(canvas)
        window.addEventListener('beforeunload', onLeave)
        window.addEventListener('pagehide', onLeave)
        return () => {
            window.removeEventListener('beforeunload', onLeave)
            window.removeEventListener('pagehide', onLeave)
        }
    }, [canvas])

    const undoStackRef = useRef<string[]>([])
    const redoStackRef = useRef<string[]>([])
    const isProcessingHistoryRef = useRef(false)
    const historySaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const [canUndo, setCanUndo] = useState(false)
    const [canRedo, setCanRedo] = useState(false)
    const [zoomPercent, setZoomPercent] = useState(() => Math.round(DEFAULT_VIEWPORT_ZOOM * 100))

    const updateHistoryButtons = () => {
        setCanUndo(undoStackRef.current.length > 1)
        setCanRedo(redoStackRef.current.length > 0)
    }

    const persistActiveHistory = () => {
        const id = activePageIdRef.current
        pageHistoriesRef.current[id] = {
            past: [...undoStackRef.current],
            future: [...redoStackRef.current],
        }
    }

    const loadPageHistory = (pageId: string, fallbackSnapshot: string) => {
        const stored = pageHistoriesRef.current[pageId]
        if (stored?.past?.length) {
            undoStackRef.current = [...stored.past]
            redoStackRef.current = [...stored.future]
        } else {
            const hist = createEmptyHistory(fallbackSnapshot)
            pageHistoriesRef.current[pageId] = hist
            undoStackRef.current = [...hist.past]
            redoStackRef.current = []
        }
        updateHistoryButtons()
    }

    const isHistoryExcluded = (serialized: Record<string, unknown>) => isEphemeralId(serialized.id)

    // Fabric v6: pass custom props to toObject(), not toJSON() (toJSON takes no args).
    const serializeCanvas = (targetCanvas: Canvas) => {
        registerCanvasCustomProperties()
        const raw = targetCanvas.toObject([...CANVAS_CUSTOM_PROPERTIES]) as Record<string, unknown>
        const objects = Array.isArray(raw.objects) ? raw.objects : []
        raw.objects = objects.filter(
            (entry): entry is Record<string, unknown> =>
                Boolean(entry) &&
                typeof entry === 'object' &&
                !isHistoryExcluded(entry as Record<string, unknown>)
        )
        // Keep live stage size & pan/zoom — only object graph belongs in history.
        delete raw.width
        delete raw.height
        delete raw.viewportTransform
        return JSON.stringify(raw)
    }

    const restoreHistoryState = async (targetCanvas: Canvas, snapshot: string) => {
        const previousVpt = [...targetCanvas.viewportTransform] as [
            number, number, number, number, number, number,
        ]
        const width = targetCanvas.getWidth()
        const height = targetCanvas.getHeight()

        // Canvas may already be disposed (React Strict Mode remount).
        const alive = () => {
            const c = targetCanvas as Canvas & { disposed?: boolean; destroyed?: boolean }
            return !c.disposed && !c.destroyed
        }
        if (!alive()) return

        targetCanvas.discardActiveObject()
        try {
            await targetCanvas.loadFromJSON(JSON.parse(snapshot))
        } catch (error) {
            if (alive()) console.error('Failed to restore canvas snapshot:', error)
            return
        }
        if (!alive()) return

        targetCanvas.setDimensions({ width, height })
        targetCanvas.setViewportTransform(previousVpt)
        rehydrateCanvasObjects(targetCanvas, {
            onEndpointDrag: (line, pointIndex) => {
                const { connectorSnap, snapDistance } = settingsRef.current
                snapLinePointToNearestMidpoint(
                    line,
                    pointIndex,
                    targetCanvas,
                    connectorSnap ? snapDistance : 0
                )
            },
        })
        // Drop any history saves queued by loadFromJSON's object:added events.
        if (historySaveTimeoutRef.current !== null) {
            clearTimeout(historySaveTimeoutRef.current)
            historySaveTimeoutRef.current = null
        }
        targetCanvas.requestRenderAll()
        setRefreshKey((prev) => prev + 1)
    }

    const saveHistoryState = (targetCanvas: Canvas) => {
        if (isProcessingHistoryRef.current || isSwitchingPageRef.current) return

        const snapshot = serializeCanvas(targetCanvas)
        const history = undoStackRef.current

        // Avoid storing identical consecutive states.
        if (history[history.length - 1] === snapshot) return

        history.push(snapshot)

        // Keep history bounded.
        const limit = Math.max(10, settingsRef.current.historyLimit || 50)
        while (history.length > limit) {
            history.shift()
        }

        // A new action invalidates the redo timeline.
        redoStackRef.current = []
        persistActiveHistory()

        // Keep page fabricJson in sync with latest snapshot
        try {
            const fabricJson = JSON.parse(snapshot) as Record<string, unknown>
            const id = activePageIdRef.current
            setPages((prev) =>
                prev.map((p) => (p.id === id ? { ...p, fabricJson } : p))
            )
        } catch {
            /* ignore */
        }
        updateHistoryButtons()
    }

    // Coalesce multiple canvas events from one operation into one snapshot.
    const scheduleHistorySave = (targetCanvas: Canvas) => {
        if (isProcessingHistoryRef.current) return

        if (historySaveTimeoutRef.current !== null) {
            clearTimeout(historySaveTimeoutRef.current)
        }

        historySaveTimeoutRef.current = setTimeout(() => {
            historySaveTimeoutRef.current = null
            saveHistoryState(targetCanvas)
        }, 0)
    }

    const handleUndo = async () => {
        const targetCanvas = canvas
        const history = undoStackRef.current

        if (!targetCanvas || history.length <= 1 || isProcessingHistoryRef.current) {
            return
        }

        isProcessingHistoryRef.current = true

        try {
            const currentState = history.pop()!
            redoStackRef.current.push(currentState)
            const previousState = history[history.length - 1]
            await restoreHistoryState(targetCanvas, previousState)
        } catch (error) {
            console.error('Undo failed:', error)
        } finally {
            isProcessingHistoryRef.current = false
            updateHistoryButtons()
        }
    }

    const handleRedo = async () => {
        const targetCanvas = canvas
        const redoStack = redoStackRef.current

        if (!targetCanvas || redoStack.length === 0 || isProcessingHistoryRef.current) {
            return
        }

        isProcessingHistoryRef.current = true

        try {
            const nextState = redoStack.pop()!
            undoStackRef.current.push(nextState)
            await restoreHistoryState(targetCanvas, nextState)
        } catch (error) {
            console.error('Redo failed:', error)
        } finally {
            isProcessingHistoryRef.current = false
            updateHistoryButtons()
        }
    }


    useEffect(() => {
        const loaded = loadPlaygroundSettings()
        setPlaygroundSettings(loaded)
        setPencilWidth(loaded.brushWidth)
    }, [])

    const updatePlaygroundSettings = (next: PlaygroundSettings) => {
        const sanitized = sanitizePlaygroundSettings(next)
        setPlaygroundSettings(sanitized)
        savePlaygroundSettings(sanitized)
        setPencilWidth(sanitized.brushWidth)
        configureGridForMode(modeRef.current, sanitized.showGrid, sanitized.drawShowGrid)
        canvas?.requestRenderAll()
    }

    const getConnectorSnapDistance = () => {
        const { connectorSnap, snapDistance } = settingsRef.current
        return connectorSnap ? snapDistance : 0
    }

    useEffect(() => {
        configureGridForMode(
            mode,
            playgroundSettings.showGrid,
            playgroundSettings.drawShowGrid
        )
        canvas?.requestRenderAll()
    }, [mode, playgroundSettings.showGrid, playgroundSettings.drawShowGrid, canvas])

    const handleFramesUpdated = () => {
        setRefreshKey(prev => prev + 1)
        // Inspector edits such as auto-layout do not fire object:modified,
        // so they never reached the undo stack on their own.
        if (canvas) scheduleHistorySave(canvas)
    }

    useEffect(() => {
        if (!resolvedTheme) return
        const stroke = getThemeLineStroke(resolvedTheme === 'dark')
        setPencilColor(stroke)
        setPenStrokeColor(stroke)
        setPenFillColor(resolvedTheme === 'dark' ? '#ffffff' : '#171717')
    }, [resolvedTheme])

    useEffect(() => {
        if (!canvas || !resolvedTheme) return
        const isDark = resolvedTheme === 'dark'
        syncThemeLineColors(canvas, isDark)
        syncThemeNodeColors(canvas, isDark)
        syncThemeDrawColors(canvas, isDark)
    }, [canvas, resolvedTheme])

    // Bezier vector pen (click / click-drag anchors)
    useEffect(() => {
        if (!canvas || !penMode) return

        if (canvas.isDrawingMode) {
            canvas.isDrawingMode = false
            setDrawingMode(false)
        }

        const seed = penSeedRef.current
        penSeedRef.current = null

        const cleanup = activateVectorPen(canvas, {
            getStroke: () => penStrokeColorRef.current,
            getFill: () =>
                penUseFillRef.current
                    ? penFillColorRef.current
                    : 'rgba(23,23,23,0.04)',
            getStrokeWidth: () => penStrokeWidthRef.current,
            seed,
            onRequestExit: () => setPenMode(false),
            onCreated: () => {
                handleFramesUpdated()
            },
            // Exit pen after each path so select / double-click edit work
            exitAfterCommit: true,
        })

        return cleanup
    }, [canvas, penMode])

    // Clear snap guides on pointer up / selection clear
    useEffect(() => {
        if (!canvas) return
        const clear = () => clearGuidelines(canvas)
        canvas.on('mouse:up', clear)
        canvas.on('selection:cleared', clear)
        return () => {
            canvas.off('mouse:up', clear)
            canvas.off('selection:cleared', clear)
            clearGuidelines(canvas)
        }
    }, [canvas])

    // Frame name labels
    useEffect(() => {
        if (!canvas) return
        return setupFrameLabels(canvas)
    }, [canvas])

    // Leave point-edit if selection is no longer a vector
    useEffect(() => {
        if (!vectorEditOpen) return
        if (!selectedObject || isFrameLabel(selectedObject)) {
            // skipTargetFind during edit can clear selection — don't exit on that alone
            return
        }
        if (!isVectorObject(selectedObject) && selectedObject.type !== 'path') {
            setVectorEditOpen(false)
        }
    }, [selectedObject, vectorEditOpen])

    // Vector Bezier edit session — do NOT depend on selectedObject (skipTargetFind
    // clears selection and would tear the session down mid-edit).
    useEffect(() => {
        if (!canvas || !vectorEditOpen) return
        const active = canvas.getActiveObject()
        if (!active || isFrameLabel(active)) return
        if (!isVectorObject(active) && active.type !== 'path') return

        const cleanup = activateVectorEditSession(canvas, active, {
            getTool: () => vectorToolRef.current,
            getFill: () => penFillColorRef.current,
            onNetworkChanged: () => handleFramesUpdated(),
            onRequestExit: () => setVectorEditOpen(false),
            onExtendFrom: (path, nodeIndex, sceneNet) => {
                const nodes = seedNodesForExtend(sceneNet, nodeIndex)
                if (!nodes.length) return
                const isEndpoint =
                    !sceneNet.closed &&
                    (nodeIndex === 0 || nodeIndex === sceneNet.nodes.length - 1)
                penSeedRef.current = {
                    nodes: isEndpoint ? nodes : [nodes[nodes.length - 1]],
                    target: isEndpoint ? (path as VectorObject) : undefined,
                }
                setVectorEditOpen(false)
                setPenMode(true)
            },
            onRequestPen: () => {
                penSeedRef.current = null
                setVectorEditOpen(false)
                setPenMode(true)
            },
        })
        return () => {
            cleanup?.()
        }
    }, [canvas, vectorEditOpen, vectorTool])

    // Click-to-place arrow tool
    useEffect(() => {
        if (!canvas || !arrowMode) return

        if (canvas.isDrawingMode) {
            canvas.isDrawingMode = false
            setDrawingMode(false)
        }

        const cleanup = activateArrowPen(canvas, {
            getStroke: () => getThemeLineStroke(resolvedTheme === 'dark'),
            getStrokeWidth: () => 2,
            getSnapDistance: getConnectorSnapDistance,
            onRequestExit: () => setArrowMode(false),
            onEndpointDrag: (line, pointIndex) => {
                snapLinePointToNearestMidpoint(
                    line,
                    pointIndex,
                    canvas,
                    getConnectorSnapDistance()
                )
                const connector = line as ConnectorLine
                const attached = connector.endpointConnections?.[pointIndex]
                if (!attached && line.points?.[pointIndex]) {
                    const snapped = snapPointToGrid(line.points[pointIndex])
                    line.points[pointIndex].x = snapped.x
                    line.points[pointIndex].y = snapped.y
                    line.set('points', line.points)
                    line.setCoords()
                    line.dirty = true
                }
            },
        })

        return cleanup
    }, [canvas, arrowMode, resolvedTheme])

    useEffect(() => {
        if (!canvasRef.current || !stageRef.current) return

        const stage = stageRef.current

        const accent = getModeAccent()
        const rgb = accent.startsWith('#') && accent.length === 7
            ? {
                r: parseInt(accent.slice(1, 3), 16),
                g: parseInt(accent.slice(3, 5), 16),
                b: parseInt(accent.slice(5, 7), 16),
            }
            : { r: 37, g: 99, b: 235 }

        // Soft selection chrome follows --mode-accent
        Object.assign(InteractiveFabricObject.ownDefaults, {
            borderColor: accent,
            borderScaleFactor: 1.5,
            cornerColor: '#ffffff',
            cornerStrokeColor: accent,
            cornerStyle: 'rect',
            cornerSize: 8,
            transparentCorners: false,
            padding: 0,
        })

        const initCanvas = new Canvas(canvasRef.current, {
            // let the CSS paper texture show through
            backgroundColor: '',
            selection: true,
            selectionColor: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.15)`,
            selectionBorderColor: accent,
            selectionLineWidth: 1,
            selectionFullyContained: false,
        })
        const teardownErasableDefaults = applyErasableDefaults(initCanvas, (object) => {
            const { isCropFrame, id } = object as FabricObject & { isCropFrame?: boolean; id?: string }
            return !!isCropFrame || isEphemeralId(id)
        })
        resizeCanvasToStage(initCanvas, stage)
        applyDefaultViewport(initCanvas)
        initCanvas.renderAll()
        setCanvas(initCanvas)
        setZoomPercent(getZoomPercent(initCanvas))

        const teardownPanZoom = setupPanZoom(initCanvas)
        configureGridForMode(
            modeRef.current,
            settingsRef.current.showGrid,
            settingsRef.current.drawShowGrid
        )
        const teardownWorldGrid = setupWorldGrid(initCanvas)
        const teardownSizeLabel = setupSelectionSizeLabel(initCanvas)

        const updateERDCellEditorPosition = () => {
            setERDCellEditor((current) => {
                if (!current) return current
                const anchor = getERDTableCellAnchor(initCanvas, current.cell)
                if (Math.abs(anchor.left - current.left) < 1 && Math.abs(anchor.top - current.top) < 1 &&
                    Math.abs(anchor.width - current.width) < 1 && Math.abs(anchor.height - current.height) < 1) return current
                return { ...current, ...anchor }
            })
        }
        const onERDTableMouseDown = (event: { target?: FabricObject; subTargets?: FabricObject[] }) => {
            if (modeRef.current !== 'diagram') return
            // Design-frame ERD tables use inline text editing (no key/type dropdowns).
            // Legacy Group ERD still opens the floating select for key/type.
            const targetRoot =
                event.target &&
                (isERDTable(event.target)
                    ? event.target
                    : getConnectableRoot(initCanvas, event.target))
            if (targetRoot && isERDTable(targetRoot) && !isLegacyErdTableGroup(targetRoot)) {
                setERDCellEditor(null)
                setCustomTypeOpen(false)
                return
            }
            // Legacy Group: hit-test subTargets for key/type dropdowns.
            let cellObject =
                event.subTargets?.find((object) => getERDCell(object)) ??
                (event.target && getERDCell(event.target) ? event.target : undefined)
            const cell = getERDCell(cellObject)
            if (!cell || cell.kind === 'name' || cell.kind === 'len') {
                setERDCellEditor(null)
                setCustomTypeOpen(false)
                return
            }
            setCustomTypeOpen(false)
            setERDCellEditor({
                cell: cell.textbox,
                kind: cell.kind,
                ...getERDTableCellAnchor(initCanvas, cell.textbox),
            })
        }
        initCanvas.on('mouse:down', onERDTableMouseDown)
        initCanvas.on('after:render', updateERDCellEditorPosition)
        // Text edit (header / name / len) is handled by setupErdTableEditing.

        const openVectorEdit = (obj: FabricObject) => {
            if (isFrameLabel(obj)) return false
            let target = obj
            if (!isVectorObject(target) && target.type === 'path') {
                promotePathToVector(target as Parameters<typeof promotePathToVector>[0])
            }
            if (!isVectorObject(target) && target.type !== 'path') return false
            initCanvas.setActiveObject(target)
            setPenMode(false)
            setVectorEditOpen(true)
            setVectorTool('move')
            initCanvas.requestRenderAll()
            return true
        }

        const onEmptyCanvasTextDblClick = (event: {
            target?: FabricObject
            e: Event
        }) => {
            if (arrowModeRef.current || penModeRef.current || drawingModeRef.current || eraserModeRef.current) {
                return
            }
            if (vectorEditOpenRef.current) return

            const scene = initCanvas.getScenePoint(event.e as MouseEvent)
            const zoom = initCanvas.getZoom()
            const pickDist = 28 / zoom

            // Always prefer vector edit over creating text
            const active = initCanvas.getActiveObject()
            if (active && openVectorEdit(active)) return

            const nearby = findNearbyVectorPath(initCanvas, { x: scene.x, y: scene.y }, pickDist)
            if (nearby && openVectorEdit(nearby.path)) return

            if (event.target && openVectorEdit(event.target)) return
            if (event.target) return

            const textbox = new Textbox('', {
                left: scene.x,
                top: scene.y,
                width: 200,
                fontSize: 18,
                fill: '#171717',
                editable: true,
                shapeKind: 'textbox',
            })
            withPlaceholder(textbox, 'Text', { placeholderFill: 'rgba(107, 114, 128, 0.85)' })
            stampDesignTextboxDefaults(textbox)
            addObjectToCanvas(initCanvas, textbox, { centerInViewport: false })
            textbox.set({ left: scene.x, top: scene.y })
            textbox.setCoords()
            textbox.enterEditing()
            textbox.selectAll()
            initCanvas.requestRenderAll()
            enterSelectModeRef.current()
        }
        initCanvas.on('mouse:dblclick', onEmptyCanvasTextDblClick)

        const onCanvasContextMenu = (opt: { e: Event; target?: FabricObject }) => {
            const e = opt.e as MouseEvent
            e.preventDefault()
            e.stopPropagation()
            const target = opt.target
            if (target && !isPortMarker(target) && !isExportExcluded(target)) {
                const active = initCanvas.getActiveObjects()
                if (!active.includes(target)) {
                    initCanvas.setActiveObject(target)
                    initCanvas.requestRenderAll()
                }
                const tid =
                    (target as FabricObject & { objectId?: string; id?: string }).objectId ??
                    (target as FabricObject & { id?: string }).id
                setObjectMenu({
                    x: Math.min(e.clientX, window.innerWidth - 240),
                    y: Math.min(e.clientY, window.innerHeight - 420),
                    targetId: tid ?? null,
                })
                return
            }
            setObjectMenu({
                x: Math.min(e.clientX, window.innerWidth - 240),
                y: Math.min(e.clientY, window.innerHeight - 420),
            })
        }
        const preventBrowserMenu = (e: Event) => e.preventDefault()
        initCanvas.upperCanvasEl?.addEventListener('contextmenu', preventBrowserMenu)
        initCanvas.on('contextmenu', onCanvasContextMenu)
        const onMouseDownContext = (opt: { e: Event; target?: FabricObject }) => {
            if ((opt.e as MouseEvent).button === 2) onCanvasContextMenu(opt)
        }
        initCanvas.on('mouse:down', onMouseDownContext)

        const onResize = () => resizeCanvasToStage(initCanvas, stage)
        window.addEventListener('resize', onResize)

        const snapAndConnect = (target: FabricObject) => {
            if (target instanceof Polyline) {
                if ((target as FabricObject & { connectorKind?: string }).connectorKind !== 'elbow') {
                    snapObjectPositionToGrid(target)
                }
            } else {
                snapObjectPositionToGrid(target)
            }
            updateConnectedLines({ canvas: initCanvas, obj: target })
        }

        /** Freeze child offsets before the parent moves (mousedown is pre-transform). */
        const onNestDragStart = (e: { target?: FabricObject }) => {
            if (!e.target || isPortMarker(e.target)) return
            clearExplicitParent(e.target)
            for (const obj of e.target instanceof ActiveSelection ? e.target.getObjects() : []) {
                clearExplicitParent(obj)
            }
            freezeSubtreeOffsets(initCanvas, e.target)
            nestDragFrozen.current.add(e.target)
        }

        /**
         * While dragging:
         * - Any parent with nest children: freeze offsets once, place kids from nestOffset.
         * - Nested child: rewrite nestOffset to match live position.
         * - No live grid snap / clip rebuild (those fought alignment guides and felt sluggish).
         */
        const onObjectMoving = (e: { target?: FabricObject }) => {
            if (!e.target || isPortMarker(e.target) || isFrameLabel(e.target)) return
            const target = e.target
            const nested = target as NestedObject

            if (nested.objectId) {
                if (!nestDragFrozen.current.has(target)) {
                    freezeSubtreeOffsets(initCanvas, target)
                    nestDragFrozen.current.add(target)
                }
                syncSubtreePositions(initCanvas, target)
            }

            // Alignment guides after nest glue so snap wins, then refresh nestOffset
            if (
                (modeRef.current === 'design' || modeRef.current === 'draw') &&
                settingsRef.current.designAlignmentGuides
            ) {
                snapAlignMoving(
                    initCanvas,
                    target,
                    settingsRef.current.designAlignmentDistance
                )
            }

            // Diagram: live grid movement (not only on drop)
            if (modeRef.current === 'diagram' && settingsRef.current.diagramLiveGridSnap) {
                snapObjectPositionToGrid(target)
                if ((target as NestedObject).objectId) {
                    syncSubtreePositions(initCanvas, target)
                }
            }

            if (nested.parentId) {
                const parent = initCanvas.getObjects().find(
                    (o) => (o as NestedObject).objectId === nested.parentId
                )
                if (parent) writeNestOffset(target, parent)
                // Let the object draw outside the frame while it is being dragged out.
                if (target.clipPath) {
                    target.clipPath = undefined
                    target.dirty = true
                }
            }

            highlightDropHost(initCanvas, previewDropHost(initCanvas, target))
            updateConnectedLines({ canvas: initCanvas, obj: target })
        }

        /** Scaling a frame: refresh clips lightly; grid snap deferred to modified. */
        const onObjectScalingOrRotating = (e: { target?: FabricObject }) => {
            if (!e.target || isPortMarker(e.target)) return
            const target = e.target
            if (isDesignFrame(target)) {
                syncClipsForMovedFrame(initCanvas, target)
            }
            updateConnectedLines({ canvas: initCanvas, obj: target })
        }

        const isEphemeralHistoryTarget = (target?: FabricObject | null) => {
            if (!target) return true
            if (isPortMarker(target) || isExportExcluded(target)) return true
            return false
        }

        const reflowIfFrameHost = (host: FabricObject | null | undefined, child?: FabricObject) => {
            if (!host || !isDesignFrame(host)) return
            if (child) finalizeChildInFrame(initCanvas, host, child)
            else applyPartialLayout(initCanvas, host)
        }

        const findByObjectId = (id: string | null | undefined) => {
            if (!id) return undefined
            return initCanvas.getObjects().find((o) => (o as NestedObject).objectId === id)
        }

        const onObjectModifiedSnap = (e: { target?: FabricObject }) => {
            if (!e.target || isPortMarker(e.target) || isFrameLabel(e.target)) return
            const target = e.target
            nestDragFrozen.current.delete(target)
            if (target instanceof Polyline) {
                if ((target as FabricObject & { connectorKind?: string }).connectorKind !== 'elbow') {
                    snapPolylinePointsToGrid(target)
                    target.setCoords()
                }
            } else {
                const widthChanged = Math.abs((target.scaleX || 1) - 1) > 0.001
                const heightChanged = Math.abs((target.scaleY || 1) - 1) > 0.001
                const baked = bakeObjectDimensions(target)
                if (isDesignTextbox(target)) {
                    applyTextScaleResize(target, widthChanged, heightChanged)
                } else if (baked && (widthChanged || heightChanged)) {
                    // UML composition parts must keep heightMode hug — pinning fixed
                    // after setFrameBox scale-bake was stretching Header to full class height.
                    const tagged = target as FabricObject & {
                        umlClassPart?: boolean
                        umlClassNode?: boolean
                        erdTablePart?: boolean
                        erdTable?: boolean
                    }
                    const isStructuredPart = Boolean(
                        tagged.umlClassPart ||
                            tagged.umlClassNode ||
                            tagged.erdTablePart ||
                            tagged.erdTable
                    )
                    if (!isStructuredPart) {
                        writeAxisSize(target, {
                            ...(widthChanged ? { widthMode: 'fixed' as const } : {}),
                            ...(heightChanged ? { heightMode: 'fixed' as const } : {}),
                        })
                    } else if (widthChanged) {
                        writeAxisSize(target, {
                            widthMode: 'fixed',
                            heightMode: 'hug',
                        })
                    } else {
                        writeAxisSize(target, { heightMode: 'hug' })
                    }
                }
                snapObjectPositionToGrid(target)
                const commits = commitMoveNesting(initCanvas, target)
                if (isDesignFrame(target)) {
                    applyPartialLayout(initCanvas, target)
                    syncClipsForMovedFrame(initCanvas, target)
                }
                for (const { object, host, prevParentId } of commits) {
                    if (isDesignFrame(object)) {
                        applyPartialLayout(initCanvas, object)
                        syncClipsForMovedFrame(initCanvas, object)
                        if (host) reflowIfFrameHost(host, object)
                    } else {
                        reflowIfFrameHost(host, object)
                        if (host && isDesignFrame(host)) syncClipsForMovedFrame(initCanvas, host)
                    }
                    if (prevParentId && (!host || (host as NestedObject).objectId !== prevParentId)) {
                        const prev = findByObjectId(prevParentId)
                        reflowIfFrameHost(prev)
                        if (prev && isDesignFrame(prev)) syncClipsForMovedFrame(initCanvas, prev)
                    }
                }
            }
            if ((target as NestedObject).objectId) {
                freezeSubtreeOffsets(initCanvas, target)
                syncSubtreePositions(initCanvas, target)
            }
            if ((target as NestedObject).parentId) {
                const parent = findByObjectId((target as NestedObject).parentId)
                if (parent) writeNestOffset(target, parent)
            }
            updateConnectedLines({ canvas: initCanvas, obj: target })
            initCanvas.requestRenderAll()
        }

        const onObjectAddedNest = (e: { target?: FabricObject }) => {
            const target = e.target
            if (!target || isEphemeralHistoryTarget(target) || isPortMarker(target)) return
            if (isDesignFrame(target)) return
            // Defer until left/top are finalized by placement / adders
            Promise.resolve().then(() => {
                if (!initCanvas.getObjects().includes(target)) return
                const host = updateNestingForObject(initCanvas, target)
                reflowIfFrameHost(host, target)
            })
        }

        const clearDropHighlight = () => highlightDropHost(initCanvas, null)
        initCanvas.on('mouse:down', onNestDragStart)
        initCanvas.on('mouse:up', clearDropHighlight)
        initCanvas.on('object:moving', onObjectMoving)
        initCanvas.on('object:scaling', onObjectScalingOrRotating)
        initCanvas.on('object:rotating', onObjectScalingOrRotating)
        initCanvas.on('object:modified', onObjectModifiedSnap)
        initCanvas.on('object:added', onObjectAddedNest)


        const handleObjectModified = () => {
            scheduleHistorySave(initCanvas)
        }
        const handleObjectAdded = (e: { target?: FabricObject }) => {
            if (isEphemeralHistoryTarget(e.target)) return
            scheduleHistorySave(initCanvas)
        }
        const handleObjectRemoved = (e: { target?: FabricObject }) => {
            if (isEphemeralHistoryTarget(e.target)) return
            scheduleHistorySave(initCanvas)
        }
        const handlePathCreated = (opt: { path?: FabricObject }) => {
            if (opt.path) {
                promotePathToVector(opt.path as Parameters<typeof promotePathToVector>[0], 'Vector')
            }
            scheduleHistorySave(initCanvas)
            setRefreshKey((k) => k + 1)
        }

        const handleVectorDblClick = (opt: { target?: FabricObject; e?: Event }) => {
            if (penModeRef.current || arrowModeRef.current || drawingModeRef.current) return
            if (vectorEditOpenRef.current) return
            const scene = opt.e
                ? initCanvas.getScenePoint(opt.e as MouseEvent)
                : null
            const pickDist = 28 / initCanvas.getZoom()

            let t = opt.target
            if (t && isFrameLabel(t)) t = undefined
            if (!t || (!isVectorObject(t) && t.type !== 'path')) {
                const active = initCanvas.getActiveObject()
                if (active && (isVectorObject(active) || active.type === 'path') && !isFrameLabel(active)) {
                    t = active
                } else if (scene) {
                    const hit = findNearbyVectorPath(
                        initCanvas,
                        { x: scene.x, y: scene.y },
                        pickDist
                    )
                    t = hit?.path
                }
            }
            if (!t) return
            if (!isVectorObject(t) && t.type === 'path') {
                promotePathToVector(t as Parameters<typeof promotePathToVector>[0])
            }
            if (isVectorObject(t) || t.type === 'path') {
                initCanvas.setActiveObject(t)
                setPenMode(false)
                setVectorEditOpen(true)
                setVectorTool('move')
            }
        }

        // Fat-pick thin vectors when Fabric's target find misses the stroke
        const onVectorFatPick = (opt: { target?: FabricObject; e: Event }) => {
            if (penModeRef.current || arrowModeRef.current || drawingModeRef.current || eraserModeRef.current || paintModeRef.current || handModeRef.current) {
                return
            }
            if (vectorEditOpenRef.current) return
            if (opt.target && !isFrameLabel(opt.target)) return
            const scene = initCanvas.getScenePoint(opt.e as MouseEvent)
            const hit = findNearbyVectorPath(
                initCanvas,
                { x: scene.x, y: scene.y },
                28 / initCanvas.getZoom()
            )
            if (!hit) return
            initCanvas.setActiveObject(hit.path)
            initCanvas.requestRenderAll()
        }

        initCanvas.on('object:modified', handleObjectModified)
        initCanvas.on('object:added', handleObjectAdded)
        initCanvas.on('object:removed', handleObjectRemoved)
        initCanvas.on('path:created', handlePathCreated)
        initCanvas.on('mouse:dblclick', handleVectorDblClick)
        initCanvas.on('mouse:down', onVectorFatPick)

        // Restore the active page from boot / localStorage, then seed undo history.
        const bootPage =
            pagesRef.current.find((p) => p.id === activePageIdRef.current) ??
            pagesRef.current[0]
        const bootSnapshot = JSON.stringify(
            bootPage?.fabricJson ?? { version: '6.0.0', objects: [] }
        )
        const bootObjects = Array.isArray(bootPage?.fabricJson?.objects)
            ? (bootPage!.fabricJson.objects as unknown[])
            : []
        let bootRestoreCancelled = false
        isSwitchingPageRef.current = true
        const finishBootHistory = () => {
            if (bootRestoreCancelled) return
            loadPageHistory(bootPage?.id ?? activePageIdRef.current, bootSnapshot)
            reapplyAllBindings(initCanvas, variablesRef.current)
            updateHistoryButtons()
            setRefreshKey((k) => k + 1)
            isSwitchingPageRef.current = false
        }
        if (bootObjects.length === 0) {
            // Empty page: seed history without loadFromJSON (avoids Strict Mode races).
            undoStackRef.current = [bootSnapshot]
            redoStackRef.current = []
            persistActiveHistory()
            finishBootHistory()
        } else {
            // Defer one tick so Strict Mode's first-effect cleanup can cancel first.
            void Promise.resolve().then(async () => {
                if (bootRestoreCancelled) return
                try {
                    await restoreHistoryState(initCanvas, bootSnapshot)
                    finishBootHistory()
                } catch {
                    if (!bootRestoreCancelled) isSwitchingPageRef.current = false
                }
            })
        }

        const teardownTextEditing = setupFlowchartTextEditing(initCanvas, {
            onEditStart: (group, textbox) => {
                setTextEdit({ group, textbox })
            },
            onEditEnd: () => {
                setTextEdit(null)
            },
            onEditChange: () => {
                // Keep React menu in sync via FlowchartTextMenu's own listeners.
            },
        })
        const teardownUmlClassEditing = setupUmlClassEditing(initCanvas)
        const teardownErdTableEditing = setupErdTableEditing(initCanvas)
        const teardownDiagramContainers = setupDiagramContainerEditing(initCanvas)

        const handleKeyDown = (e: KeyboardEvent) => {
            const activeObject = initCanvas.getActiveObject()

            // Ignore shortcuts while editing text in Fabric.js.
            if (activeObject instanceof Textbox && activeObject.isEditing) {
                return
            }

            // Ignore shortcuts in regular HTML input fields.
            const target = e.target
            if (
                target instanceof HTMLElement &&
                (
                    target.isContentEditable ||
                    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
                )
            ) {
                return
            }

            // Delete selected objects (not while editing text / pen / vector point-edit).
            if (e.key === 'Backspace' || e.key === 'Delete') {
                if (arrowModeRef.current || penModeRef.current || vectorEditOpenRef.current) {
                    return
                }
                const selected = initCanvas.getActiveObjects()
                if (selected.length) {
                    e.preventDefault()
                    removeCanvasObjects(initCanvas, selected)
                    setRefreshKey((k) => k + 1)
                }
                return
            }

            if (e.key === 'Escape') {
                e.preventDefault()
                cancelPlacement()
                // Arrow/pen/vector-edit own Escape (keep progress / exit point edit).
                if (arrowModeRef.current || penModeRef.current || vectorEditOpenRef.current) {
                    if (vectorEditOpenRef.current) setVectorEditOpen(false)
                    return
                }
                enterSelectModeRef.current()
                return
            }

            // Figma: Enter on a selected vector enters vector edit mode
            if (
                e.key === 'Enter' &&
                !arrowModeRef.current &&
                !penModeRef.current &&
                !vectorEditOpenRef.current
            ) {
                const active = initCanvas.getActiveObject()
                if (
                    active &&
                    !isFrameLabel(active) &&
                    (isVectorObject(active) || active.type === 'path')
                ) {
                    e.preventDefault()
                    if (!isVectorObject(active) && active.type === 'path') {
                        promotePathToVector(active as Parameters<typeof promotePathToVector>[0])
                    }
                    setVectorEditOpen(true)
                    setVectorTool('move')
                    return
                }
            }

            // Disable tool shortcuts whenever a textbox is selected (not editing — handled above).
            if (selectedObjectRef.current instanceof Textbox && !(selectedObjectRef.current as Textbox).isEditing) {
                // still allow group shortcuts below when meta held
                if (!(e.ctrlKey || e.metaKey)) return
            }

            if (e.ctrlKey || e.metaKey) {
                const key = e.key.toLowerCase()
                if (key === 'z') {
                    e.preventDefault()
                    if (e.shiftKey) void handleRedoRef.current()
                    else void handleUndoRef.current()
                    return
                }
                if (key === 'y') {
                    e.preventDefault()
                    void handleRedoRef.current()
                    return
                }
                if (e.code === 'KeyG') {
                    e.preventDefault()
                    if (e.altKey) frameSelection(initCanvas)
                    else if (e.shiftKey) ungroupUserGroup(initCanvas)
                    else groupActiveSelection(initCanvas)
                    setRefreshKey((k) => k + 1)
                    return
                }
                if (key === 'd') {
                    e.preventDefault()
                    const active = initCanvas.getActiveObject()
                    if (active) {
                        void active.clone().then((cloned: FabricObject) => {
                            cloned.set({
                                left: (active.left ?? 0) + 20,
                                top: (active.top ?? 0) + 20,
                            })
                            initCanvas.add(cloned)
                            initCanvas.setActiveObject(cloned)
                            initCanvas.requestRenderAll()
                        })
                    }
                    return
                }
                if (key === 'c') {
                    e.preventDefault()
                    void copyActiveFabricObjects(initCanvas)
                    return
                }
                if (key === 'v') {
                    e.preventDefault()
                    void pasteIntoCanvas(initCanvas).then((added) => {
                        if (added.length) setRefreshKey((k) => k + 1)
                    })
                    return
                }
                return
            }

            // Figma: P = Pen, Shift+P = Pencil (design); draw mode keeps P = freehand
            if (e.shiftKey && e.key.toLowerCase() === 'p') {
                e.preventDefault()
                if (modeRef.current === 'design') {
                    enterDrawingModeRef.current()
                } else if (modeRef.current !== 'diagram') {
                    enterPenModeRef.current()
                }
            } else if (e.key.toLowerCase() === 'p') {
                e.preventDefault()
                if (modeRef.current === 'design') {
                    enterPenModeRef.current()
                } else {
                    enterDrawingModeRef.current()
                }
            } else if (e.key.toLowerCase() === 'e') {
                if (modeRef.current !== 'draw') return
                e.preventDefault()
                enterEraserModeRef.current()
            } else if (e.key.toLowerCase() === 'v') {
                e.preventDefault()
                enterSelectModeRef.current()
            } else if (e.key.toLowerCase() === 'a') {
                e.preventDefault()
                if (modeRef.current === 'design') return
                enterArrowModeRef.current()
            } else if (e.key.toLowerCase() === 't') {
                e.preventDefault()
                enterTextModeRef.current()
            } else if (e.key.toLowerCase() === 'f') {
                if (modeRef.current !== 'design') return
                e.preventDefault()
                enterSelectModeRef.current()
                createFrameRef.current?.()
            } else if (e.key.toLowerCase() === 'c') {
                if (modeRef.current === 'diagram') return
                e.preventDefault()
                enterSelectModeRef.current()
                handleAddShapeRef.current?.('comment')
            } else if (e.key.toLowerCase() === 's') {
                e.preventDefault()
                placeToolRef.current('stickyNote')
            } else if (modeRef.current === 'draw' || modeRef.current === 'diagram') {
                const key = e.key.toLowerCase()
                if (modeRef.current === 'draw' && key === 'h') {
                    e.preventDefault()
                    enterHandModeRef.current()
                } else if (modeRef.current === 'draw' && key === 'b') {
                    e.preventDefault()
                    enterPaintModeRef.current()
                } else if (key === 'r') {
                    e.preventDefault()
                    placeToolRef.current('rectangle')
                } else if (key === 'o') {
                    e.preventDefault()
                    placeToolRef.current('circle')
                } else if (key === 'y') {
                    e.preventDefault()
                    placeToolRef.current('triangle')
                } else if (key === 'l') {
                    e.preventDefault()
                    placeToolRef.current('line')
                }
            }
        }

        window.addEventListener('keydown', handleKeyDown)

        return () => {
            bootRestoreCancelled = true
            isSwitchingPageRef.current = false
            teardownErasableDefaults()
            teardownTextEditing()
            teardownUmlClassEditing()
            teardownErdTableEditing()
            teardownDiagramContainers()
            teardownPanZoom()
            teardownWorldGrid()
            teardownSizeLabel()
            initCanvas.off('mouse:down', onERDTableMouseDown)
            initCanvas.off('after:render', updateERDCellEditorPosition)
            initCanvas.off('mouse:dblclick', onEmptyCanvasTextDblClick)
            initCanvas.off('mouse:dblclick', handleVectorDblClick)
            initCanvas.off('mouse:down', onVectorFatPick)
            initCanvas.off('contextmenu', onCanvasContextMenu)
            initCanvas.off('mouse:down', onMouseDownContext)
            initCanvas.upperCanvasEl?.removeEventListener('contextmenu', preventBrowserMenu)
            window.removeEventListener('resize', onResize)
            window.removeEventListener('keydown', handleKeyDown)
            initCanvas.off('mouse:down', onNestDragStart)
            initCanvas.off('mouse:up', clearDropHighlight)
            initCanvas.off('object:moving', onObjectMoving)
            initCanvas.off('object:modified', onObjectModifiedSnap)
            initCanvas.off('object:scaling', onObjectScalingOrRotating)
            initCanvas.off('object:rotating', onObjectScalingOrRotating)
            initCanvas.off('object:added', onObjectAddedNest)
            initCanvas.off('object:modified', handleObjectModified)
            initCanvas.off('object:added', handleObjectAdded)
            initCanvas.off('object:removed', handleObjectRemoved)
            initCanvas.off('path:created', handlePathCreated)
            initCanvas.off('mouse:dblclick', handleVectorDblClick)

            if (historySaveTimeoutRef.current !== null) {
                clearTimeout(historySaveTimeoutRef.current)
                historySaveTimeoutRef.current = null
            }
            initCanvas.dispose()
            setCanvas(null)
        }
    }, [])

    const [createTool, setCreateTool] = useState<DragCreateKind | null>(null)

    const releaseHand = () => {
        setHandMode(false)
        setPaintMode(false)
        if (canvas) setHandTool(canvas, false)
    }

    const enterSelectMode = () => {
        setPenMode(false)
        setArrowMode(false)
        setDrawingMode(false)
        setEraserMode(false)
        setVectorEditOpen(false)
        setCreateTool(null)
        cancelPlacement()
        releaseHand()
        if (canvas) {
            canvas.isDrawingMode = false
            canvas.renderAll()
        }
    }

    const enterHandMode = () => {
        if (handMode) {
            enterSelectMode()
            return
        }
        setPenMode(false)
        setArrowMode(false)
        setDrawingMode(false)
        setEraserMode(false)
        setPaintMode(false)
        setVectorEditOpen(false)
        setCreateTool(null)
        cancelPlacement()
        if (canvas) {
            canvas.isDrawingMode = false
            setHandTool(canvas, true)
        }
        setHandMode(true)
    }

    const enterPaintMode = () => {
        if (paintMode) {
            enterSelectMode()
            return
        }
        setPenMode(false)
        setArrowMode(false)
        setDrawingMode(false)
        setEraserMode(false)
        setHandMode(false)
        setVectorEditOpen(false)
        setCreateTool(null)
        cancelPlacement()
        if (canvas) {
            canvas.isDrawingMode = false
            setHandTool(canvas, false)
        }
        setPaintMode(true)
    }

    const armDragCreate = (kind: DragCreateKind) => {
        if (!canvas) return
        // Capture before the drag tool discards selection — F with a frame
        // selected should nest the new frame inside that active frame.
        let parentFrame: FabricObject | null = null
        const active = canvas.getActiveObject()
        if (active && isDesignFrame(active)) {
            parentFrame = active
        } else if (active instanceof ActiveSelection) {
            const selected = active.getObjects()
            if (selected.length === 1 && isDesignFrame(selected[0])) parentFrame = selected[0]
        }
        cancelPlacement()
        releaseHand()
        setPenMode(false)
        setArrowMode(false)
        setDrawingMode(false)
        setEraserMode(false)
        if (canvas.isDrawingMode) canvas.isDrawingMode = false
        setCreateTool(kind)
        // Nest into the selected frame for any create tool when a grid cell
        // (or the frame itself) is the active placement target.
        let nestTarget = kind === 'frame' ? parentFrame : null
        if (!nestTarget && parentFrame && isDesignFrame(parentFrame)) {
            const layout = getFrameLayout(parentFrame)
            const cell = getSelectedGridCell()
            const frameId = (parentFrame as { objectId?: string }).objectId
            if (layout.mode === 'grid' && cell && frameId && cell.frameId === frameId) {
                nestTarget = parentFrame
            }
        }
        startDragCreate(canvas, kind, {
            stayArmed: false,
            parentFrame: nestTarget,
            paint:
                mode === 'draw'
                    ? {
                          fill: getDrawFill(),
                          stroke: getDrawStroke(),
                          strokeWidth: getDrawStrokeWidth(),
                      }
                    : undefined,
            onCreated: () => handleFramesUpdated(),
            onDone: () => {
                setCreateTool(null)
                enterSelectMode()
            },
        })
    }

    const enterPenMode = () => {
        releaseHand()
        setEraserMode(false)
        setDrawingMode(false)
        setArrowMode(false)
        setVectorEditOpen(false)
        if (canvas) {
            canvas.isDrawingMode = false
        }
        setPenMode((prev) => !prev)
    }

    const enterArrowMode = () => {
        releaseHand()
        setEraserMode(false)
        setDrawingMode(false)
        setPenMode(false)
        if (canvas) {
            canvas.isDrawingMode = false
        }
        setArrowMode((prev) => !prev)
    }

    const enterTextMode = () => {
        if (!canvas) return
        armDragCreate('textbox')
    }

    const enterDrawingMode = () => {
        if (drawingMode) {
            enterSelectMode()
            return
        }
        releaseHand()
        setPenMode(false)
        setArrowMode(false)
        setEraserMode(false)
        setDrawingMode(true)
    }

    const enterEraserMode = () => {
        if (eraserMode) {
            enterSelectMode()
            return
        }
        releaseHand()
        setPenMode(false)
        setArrowMode(false)
        setDrawingMode(false)
        setEraserMode(true)
    }

    // Keep latest tool handlers for the mount-only keydown listener
    const enterSelectModeRef = useRef(enterSelectMode)
    enterSelectModeRef.current = enterSelectMode
    const enterPenModeRef = useRef(enterPenMode)
    enterPenModeRef.current = enterPenMode
    const enterArrowModeRef = useRef(enterArrowMode)
    enterArrowModeRef.current = enterArrowMode
    const enterTextModeRef = useRef(enterTextMode)
    enterTextModeRef.current = enterTextMode
    const enterDrawingModeRef = useRef(enterDrawingMode)
    enterDrawingModeRef.current = enterDrawingMode
    const enterEraserModeRef = useRef(enterEraserMode)
    enterEraserModeRef.current = enterEraserMode
    const enterHandModeRef = useRef(enterHandMode)
    enterHandModeRef.current = enterHandMode
    const enterPaintModeRef = useRef(enterPaintMode)
    enterPaintModeRef.current = enterPaintMode
    const placeToolRef = useRef<(id: string) => void>(() => {})
    penModeRef.current = penMode
    drawingModeRef.current = drawingMode
    eraserModeRef.current = eraserMode
    const handleUndoRef = useRef(handleUndo)
    handleUndoRef.current = handleUndo
    const handleRedoRef = useRef(handleRedo)
    handleRedoRef.current = handleRedo
    const handleAddShapeRef = useRef<(id: string) => void>(() => {})
    const createFrameRef = useRef<() => void>(() => {})

    const handleCreateFrame = () => {
        if (!canvas) return
        if (createTool === 'frame') {
            enterSelectMode()
            return
        }
        armDragCreate('frame')
    }
    createFrameRef.current = handleCreateFrame

    // When product mode changes: reset tools; Draw defaults to freehand
    useEffect(() => {
        cancelPlacement()
        setCreateTool(null)
        setPortMenu(null)
        setERDCellEditor(null)
        setPenMode(false)
        setArrowMode(false)
        setEraserMode(false)
        setHandMode(false)
        setPaintMode(false)
        if (canvas) setHandTool(canvas, false)
        if (mode === 'draw') {
            setDrawingMode(true)
            if (canvas) canvas.isDrawingMode = true
        } else {
            setDrawingMode(false)
            if (canvas) {
                canvas.isDrawingMode = false
                canvas.renderAll()
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode])

    // Create / dispose the pencil brush while drawing mode is on
    useEffect(() => {
        if (!canvas || !drawingMode) return
        const stroke = getDrawStroke() || pencilColorRef.current
        const width = getDrawStrokeWidth() || pencilWidthRef.current
        setPencilColor(stroke)
        setPencilWidth(width)
        const pencilBrush = new PencilBrush(canvas)
        pencilBrush.color = stroke
        pencilBrush.width = width
        canvas.freeDrawingBrush = pencilBrush
        canvas.freeDrawingCursor = pencilBrushCursorUrl(stroke)
        canvas.isDrawingMode = true
        canvas.renderAll()
        return () => {
            canvas.isDrawingMode = false
            if (canvas.freeDrawingBrush === pencilBrush) {
                canvas.freeDrawingBrush = undefined
            }
            canvas.freeDrawingCursor = 'default'
            canvas.renderAll()
        }
    }, [canvas, drawingMode])

    // Keep the live pencil brush in sync with the options bar
    useEffect(() => {
        if (!canvas || !drawingMode || !canvas.freeDrawingBrush) return
        canvas.freeDrawingBrush.width = pencilWidth
        canvas.freeDrawingBrush.color = pencilColor
        canvas.freeDrawingCursor = pencilBrushCursorUrl(pencilColor)
        canvas.requestRenderAll()
    }, [canvas, drawingMode, pencilWidth, pencilColor])

    // Create / dispose the eraser brush while eraser mode is on
    useEffect(() => {
        if (!canvas || !eraserMode) return
        const handle = createEraser(canvas, {
            width: eraserWidth,
            inverted: eraserRestore,
            shouldRemoveFullyErased: () => removeFullyErasedRef.current,
        })
        eraserRef.current = handle
        canvas.freeDrawingBrush = handle.eraser
        canvas.freeDrawingCursor = eraserBrushCursorUrl(eraserWidth)
        canvas.isDrawingMode = true
        canvas.renderAll()
        return () => {
            handle.dispose()
            eraserRef.current = null
            if (canvas.freeDrawingBrush === handle.eraser) canvas.freeDrawingBrush = undefined
            canvas.freeDrawingCursor = 'default'
        }
        // width / restore are pushed into the live brush below, so they are not deps here
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canvas, eraserMode])

    // Keep the live eraser brush in sync with the options bar (must stay AFTER the effect above)
    useEffect(() => {
        if (!eraserMode || !canvas || !eraserRef.current) return

        eraserRef.current.eraser.width = eraserWidth
        eraserRef.current.eraser.inverted = eraserRestore

        canvas.freeDrawingCursor = eraserBrushCursorUrl(eraserWidth)
        canvas.renderAll()
    }, [canvas, eraserMode, eraserWidth, eraserRestore])

    useEffect(() => {
        if (!canvas || !paintMode) return
        const previousSelection = canvas.selection
        canvas.selection = false
        canvas.defaultCursor = 'crosshair'
        canvas.hoverCursor = 'crosshair'
        const onDown = (opt: { target?: FabricObject }) => {
            if (!opt.target) return
            const fill = getDrawFill()
            opt.target.set({ fill: fill === 'transparent' ? '' : fill })
            canvas.requestRenderAll()
            canvas.fire('object:modified', { target: opt.target })
        }
        canvas.on('mouse:down', onDown)
        return () => {
            canvas.off('mouse:down', onDown)
            canvas.selection = previousSelection
            canvas.defaultCursor = 'default'
            canvas.hoverCursor = 'move'
        }
    }, [canvas, paintMode])


    // Selection sync always; connector ports only in Diagramming
    useEffect(() => {
        if (!canvas) return

        if (!caps.enablePorts && !caps.enableConnectorDrag) {
            const onSel = () => {
                const active = canvas.getActiveObject() ?? undefined
                setSelectedObject(active)
                selectedObjectRef.current = active
            }
            canvas.on('selection:created', onSel)
            canvas.on('selection:updated', onSel)
            canvas.on('selection:cleared', onSel)
            onSel()
            return () => {
                canvas.off('selection:created', onSel)
                canvas.off('selection:updated', onSel)
                canvas.off('selection:cleared', onSel)
            }
        }

        return setupConnectorInteractions(canvas, {
            getSnapDistance: getConnectorSnapDistance,
            onSelectionChange: (active) => {
                setSelectedObject(active)
                selectedObjectRef.current = active
            },
            onPortContextMenu: (request) => setPortMenu(request),
        })
    }, [canvas, caps.enablePorts, caps.enableConnectorDrag])

    useEffect(() => {
        if (!portMenu) return
        const dismiss = (event: MouseEvent | KeyboardEvent) => {
            if (event instanceof KeyboardEvent && event.key !== 'Escape') return
            setPortMenu(null)
        }
        // Next tick so the opening right-click does not immediately close the menu.
        const timer = window.setTimeout(() => {
            window.addEventListener('mousedown', dismiss, true)
            window.addEventListener('keydown', dismiss, true)
        }, 0)
        return () => {
            window.clearTimeout(timer)
            window.removeEventListener('mousedown', dismiss, true)
            window.removeEventListener('keydown', dismiss, true)
        }
    }, [portMenu])

    /** Sidebar click: shapes follow the cursor as a preview until the next click places them. */
    const handleSidebarAdd = (shapeId: string) => {
        if (!canvas) return
        if (isConnectorPresetId(shapeId) && armConnectorPreset(shapeId)) {
            return
        }
        // Design / Draw / Diagram: click-drag create for basic shapes / frames / notes
        if (
            (mode === 'design' || mode === 'draw' || mode === 'diagram') &&
            isDragCreateKind(shapeId)
        ) {
            armDragCreate(shapeId)
            return
        }
        if (isPlaceableId(shapeId) && startPlacement(canvas, shapeId, () => enterSelectMode())) {
            return
        }
        handleAddShape(shapeId)
        enterSelectMode()
    }

    const handleAddShape = (shapeId: string) => {
        if (!canvas) return

        if (isShapeId(shapeId)) {
            if (shapeId === 'line') {
                SHAPE_ADDERS.line(canvas, {
                    onEndpointDrag: (line, pointIndex) => {
                        snapLinePointToNearestMidpoint(
                            line,
                            pointIndex,
                            canvas,
                            getConnectorSnapDistance()
                        )
                        const connector = line as ConnectorLine
                        const attached = connector.endpointConnections?.[pointIndex]
                        if (!attached && line.points?.[pointIndex]) {
                            const snapped = snapPointToGrid(line.points[pointIndex])
                            line.points[pointIndex].x = snapped.x
                            line.points[pointIndex].y = snapped.y
                            line.set('points', line.points)
                            line.setCoords()
                            line.dirty = true
                        }
                    },
                })
            } else {
                SHAPE_ADDERS[shapeId](canvas)
            }
            return
        }

        if (isDiagramSymbolId(shapeId)) {
            addBySymbolKey(canvas, shapeId)
            return
        }

        if (isFlowchartId(shapeId)) {
            FLOWCHART_ADDERS[shapeId](canvas)
        }
    }

    handleAddShapeRef.current = handleAddShape
    placeToolRef.current = handleSidebarAdd

    const handleLoadTemplate = (sampleId: string) => {
        if (!canvas) return
        loadSample(canvas, sampleId)
    }

    const syncZoomPercent = () => {
        if (!canvas) return
        setZoomPercent(getZoomPercent(canvas))
    }

    useEffect(() => {
        if (!canvas) return
        syncZoomPercent()
        const onWheel = () => syncZoomPercent()
        canvas.on('mouse:wheel', onWheel)
        return () => {
            canvas.off('mouse:wheel', onWheel)
        }
    }, [canvas])

    const switchToPage = async (nextId: string) => {
        if (!canvas || nextId === activePageIdRef.current || isSwitchingPageRef.current) return
        const nextPage = pagesRef.current.find((p) => p.id === nextId)
        if (!nextPage) return

        isSwitchingPageRef.current = true
        try {
            if (historySaveTimeoutRef.current !== null) {
                clearTimeout(historySaveTimeoutRef.current)
                historySaveTimeoutRef.current = null
            }
            const currentJson = canvasToFabricJson(canvas)
            const currentId = activePageIdRef.current
            persistActiveHistory()
            setPages((prev) =>
                prev.map((p) =>
                    p.id === currentId ? { ...p, fabricJson: currentJson } : p
                )
            )

            await restoreHistoryState(
                canvas,
                JSON.stringify(nextPage.fabricJson)
            )
            loadPageHistory(nextId, JSON.stringify(nextPage.fabricJson))
            setActivePageId(nextId)
            setRefreshKey((k) => k + 1)
            syncZoomPercent()
        } finally {
            isSwitchingPageRef.current = false
        }
    }

    const handleAddPage = async () => {
        if (!canvas) return
        const snapshot = serializeCanvas(canvas)
        persistActiveHistory()
        const currentId = activePageIdRef.current
        const page = createPage(nextPageName(pagesRef.current))
        pageHistoriesRef.current[page.id] = createEmptyHistory(
            JSON.stringify(page.fabricJson)
        )

        setPages((prev) => [
            ...prev.map((p) =>
                p.id === currentId
                    ? { ...p, fabricJson: JSON.parse(snapshot) as Record<string, unknown> }
                    : p
            ),
            page,
        ])

        isSwitchingPageRef.current = true
        try {
            if (historySaveTimeoutRef.current !== null) {
                clearTimeout(historySaveTimeoutRef.current)
                historySaveTimeoutRef.current = null
            }
            await restoreHistoryState(canvas, JSON.stringify(page.fabricJson))
            loadPageHistory(page.id, JSON.stringify(page.fabricJson))
            setActivePageId(page.id)
            setRefreshKey((k) => k + 1)
        } finally {
            isSwitchingPageRef.current = false
        }
    }

    const handleRenamePage = (id: string, name: string) => {
        setPages((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)))
    }

    const handleClearActivePage = () => {
        if (!canvas) return
        clearCanvasContent(canvas)
        const snapshot = serializeCanvas(canvas)
        undoStackRef.current.push(snapshot)
        const historyLimit = Math.max(10, settingsRef.current.historyLimit || 50)
        while (undoStackRef.current.length > historyLimit) undoStackRef.current.shift()
        redoStackRef.current = []
        persistActiveHistory()
        setPages((prev) =>
            prev.map((p) =>
                p.id === activePageIdRef.current
                    ? { ...p, fabricJson: JSON.parse(snapshot) as Record<string, unknown> }
                    : p
            )
        )
        updateHistoryButtons()
        handleFramesUpdated()
    }

    const handleImportDocument = async (text: string) => {
        if (!canvas) return
        const parsed = JSON.parse(text) as unknown
        const {
            pages: imported,
            activePageId: nextActive,
            variables: importedVariables,
            components: importedComponents,
            prototypeFlows: importedFlows,
        } = documentToPages(parsed)
        isSwitchingPageRef.current = true
        try {
            pageHistoriesRef.current = {}
            for (const p of imported) {
                pageHistoriesRef.current[p.id] = createEmptyHistory(
                    JSON.stringify(p.fabricJson)
                )
            }
            setPages(imported)
            setVariables(importedVariables)
            setComponents(importedComponents)
            setPrototypeFlows(importedFlows)
            const active = imported.find((p) => p.id === nextActive) ?? imported[0]
            await restoreHistoryState(canvas, JSON.stringify(active.fabricJson))
            loadPageHistory(active.id, JSON.stringify(active.fabricJson))
            setActivePageId(active.id)
            reapplyAllBindings(canvas, importedVariables)
            handleFramesUpdated()
        } finally {
            isSwitchingPageRef.current = false
        }
    }

    const handleVariablesChange = (next: DesignVariable[]) => {
        const prevIds = new Set(variablesRef.current.map((v) => v.id))
        const nextIds = new Set(next.map((v) => v.id))
        setVariables(next)
        if (!canvas) return
        for (const id of prevIds) {
            if (!nextIds.has(id)) clearBindingsToVariable(canvas, id)
        }
        reapplyAllBindings(canvas, next)
        handleFramesUpdated()
    }

  return (
    <div className={styles.page} data-mode={mode}>
        <div
          className={styles.canvasStage}
          ref={stageRef}
          data-grid="off"
          onDragOver={(event) => {
            if (![...event.dataTransfer.types].includes(COMPONENT_DRAG_TYPE)) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'copy'
          }}
          onDrop={(event) => {
            const id = event.dataTransfer.getData(COMPONENT_DRAG_TYPE)
            if (!id || !canvas) return
            event.preventDefault()
            const component = findComponent(componentsRef.current, id)
            if (!component) return
            const point = canvas.getScenePoint(event.nativeEvent)
            void placeInstance(canvas, component, { x: point.x, y: point.y }).then(handleFramesUpdated)
          }}
          style={
            {
              ['--grid-size' as string]: `${playgroundSettings.gridSize}px`,
            } as React.CSSProperties
          }
        >
            <canvas className={styles.canvas} id="canvas" ref={canvasRef} />
            {canvas && playgroundSettings.designShowFrameLabels && (
              <ComponentLabels
                canvas={canvas}
                components={components}
                refreshKey={refreshKey}
              />
            )}
            {canvas && mode === 'design' && (
              <LayoutSpacingOverlay
                canvas={canvas}
                refreshKey={refreshKey}
                onChanged={handleFramesUpdated}
              />
            )}
            {canvas && mode === 'design' && (
              <GridLinesOverlay
                canvas={canvas}
                refreshKey={refreshKey}
                onChanged={handleFramesUpdated}
              />
            )}
            {canvas && mode === 'design' && (
              <PrototypeNoodles
                canvas={canvas}
                visible={designInspectorTab === 'prototype' && createTool !== 'frame'}
                refreshKey={refreshKey}
              />
            )}
            {canvas && playgroundSettings.showMinimap && mode === 'design' && (
              <Minimap canvas={canvas} size={150} mode={mode} />
            )}
        </div>

        {caps.enablePorts && portMenu && (
          <div
            className="fiGlass fiPortMenu"
            style={{
              left: Math.min(portMenu.clientX, typeof window !== 'undefined' ? window.innerWidth - 280 : portMenu.clientX),
              top: Math.min(portMenu.clientY, typeof window !== 'undefined' ? window.innerHeight - 360 : portMenu.clientY),
            }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            {buildPortMenuSections(portMenu.host).map((section) => (
              <div key={section.id} className="fiPortMenuSection">
                <div className="fiPortMenuSectionTitle">{section.title}</div>
                <div className="fiPortMenuGrid">
                  {section.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="fiPortMenuItem"
                      title={item.label}
                      onClick={() => {
                        portMenu.addShape(item.id)
                        setPortMenu(null)
                      }}
                    >
                      <span className="fiPortMenuItemIcon">
                        <FabricPreviewIcon id={item.id} size={36} alt={item.label} />
                      </span>
                      <span className="fiPortMenuItemLabel">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {caps.enableERD && canvas && erdCellEditor && (
          <div
            style={{
              position: 'fixed',
              left: erdCellEditor.left,
              top: erdCellEditor.top,
              zIndex: 1000,
              width: customTypeOpen ? Math.max(160, erdCellEditor.width) : Math.max(36, erdCellEditor.width),
              display: 'grid',
              gap: 4,
              background: 'white',
              border: '1px solid #94a3b8',
              borderRadius: 3,
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.18)',
            }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <select
              aria-label={erdCellEditor.kind === 'key' ? 'Key type' : 'Property type'}
              autoFocus
              value={erdCellEditor.kind === 'key'
                ? erdCellEditor.cell.text
                : (['int', 'smallint', 'bigint', 'decimal', 'numeric', 'float', 'boolean', 'text', 'varchar', 'char', 'date', 'timestamp', 'uuid', 'json', 'jsonb'].includes(erdCellEditor.cell.text.toLowerCase()) ? erdCellEditor.cell.text.toLowerCase() : '__custom')}
              onChange={(event) => {
                const value = event.target.value
                if (value === '__custom') {
                  setCustomTypeOpen(true)
                  return
                }
                updateERDTableCell(erdCellEditor.cell, value)
                setERDCellEditor(null)
              }}
              style={{ width: '100%', height: Math.max(24, erdCellEditor.height), border: 0, outline: 0, background: 'transparent', padding: '0 4px' }}
            >
              {erdCellEditor.kind === 'key' ? (
                <>
                  <option value="">None</option>
                  <option value="PK">PK</option>
                  <option value="FK">FK</option>
                </>
              ) : (
                <>
                  {['int', 'smallint', 'bigint', 'decimal', 'numeric', 'float', 'boolean', 'text', 'varchar', 'char', 'date', 'timestamp', 'uuid', 'json', 'jsonb'].map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                  <option value="__custom">Custom…</option>
                </>
              )}
            </select>
            {customTypeOpen && erdCellEditor.kind === 'type' && (
              <input
                autoFocus
                aria-label="Custom property type"
                defaultValue={erdCellEditor.cell.text}
                placeholder="e.g. varchar(255)"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    updateERDTableCell(erdCellEditor.cell, event.currentTarget.value)
                    setERDCellEditor(null)
                    setCustomTypeOpen(false)
                  }
                  if (event.key === 'Escape') {
                    setERDCellEditor(null)
                    setCustomTypeOpen(false)
                  }
                }}
                onBlur={(event) => {
                  if (event.currentTarget.value.trim()) updateERDTableCell(erdCellEditor.cell, event.currentTarget.value.trim())
                  setERDCellEditor(null)
                  setCustomTypeOpen(false)
                }}
                style={{ minWidth: 160, height: 28, border: '1px solid #cbd5e1', borderRadius: 3, padding: '0 6px' }}
              />
            )}
          </div>
        )}

        {/* -------------------------- MODE CHROME -------------------------- */}
        {canvas && mode === 'diagram' && (
          <DiagramChrome
            canvas={canvas}
            refreshKey={refreshKey}
            arrowMode={arrowMode}
            createTool={createTool}
            onSelect={enterSelectMode}
            onArrow={enterArrowMode}
            onText={enterTextMode}
            onAddShape={handleSidebarAdd}
            onPlaceShape={handleSidebarAdd}
            onLoadTemplate={handleLoadTemplate}
          />
        )}
        {canvas && mode === 'draw' && (
          <>
            <DrawChrome
              canvas={canvas}
              drawingMode={drawingMode}
              arrowMode={arrowMode}
              eraserMode={eraserMode}
              handMode={handMode}
              paintMode={paintMode}
              createTool={createTool}
              onSelect={enterSelectMode}
              onHand={enterHandMode}
              onDraw={enterDrawingMode}
              onArrow={enterArrowMode}
              onEraser={enterEraserMode}
              onPaint={enterPaintMode}
              onText={enterTextMode}
              onPlaceShape={handleSidebarAdd}
            />
          </>
        )}
        {canvas && mode === 'design' && (
          <DesignChrome
            canvas={canvas}
            refreshKey={refreshKey}
            createTool={createTool}
            penMode={penMode}
            drawingMode={drawingMode}
            onSelect={enterSelectMode}
            onFrame={handleCreateFrame}
            onCreateFrameFromPreset={(preset) => {
              if (!canvas) return
              enterSelectMode()
              createDesignFrame(canvas, {
                width: preset.width,
                height: preset.height,
                name: preset.label,
                devicePresetId: preset.id,
                deviceApparatus: preset.apparatus,
              })
              handleFramesUpdated()
            }}
            onText={enterTextMode}
            onPlaceShape={handleSidebarAdd}
            onVectorPen={enterPenMode}
            onVectorPencil={enterDrawingMode}
            handleFramesUpdated={handleFramesUpdated}
            variables={variables}
            onVariablesChange={handleVariablesChange}
            components={components}
            onComponentsChange={setComponents}
            prototypeFlows={prototypeFlows}
            onPrototypeFlowsChange={setPrototypeFlows}
            activePageId={activePageId}
            onInspectorTabChange={setDesignInspectorTab}
            onBeforePresent={() => flushPersistedPlayground(canvas)}
          />
        )}

        <VectorToolbar
          visible={vectorEditOpen && (mode === 'design' || mode === 'draw')}
          tool={vectorTool}
          onToolChange={setVectorTool}
          onClose={() => setVectorEditOpen(false)}
        />

        {/* -------------------------- TEXT EDIT MENU -------------------------- */}
        {canvas &&
          mode !== 'diagram' &&
          selectedObject instanceof Polyline &&
          !isElbowConnector(selectedObject) &&
          Boolean((selectedObject as ConnectorLine).isConnector || (selectedObject as FabricObject & { shapeKind?: string }).shapeKind === 'line') && (
            <LineMenu canvas={canvas} line={selectedObject} />
        )}

        {mode === 'diagram' && canvas && textEdit && (
            <FlowchartTextMenu
                canvas={canvas}
                group={textEdit.group}
                textbox={textEdit.textbox}
                visible
            />
        )}

        {canvas && (
          <BottomBar
            canvas={canvas}
            pages={pages}
            activePageId={activePageId}
            zoomPercent={zoomPercent}
            canUndo={canUndo}
            canRedo={canRedo}
            mode={mode}
            onModeChange={onModeChange}
            settings={playgroundSettings}
            onSettingsChange={updatePlaygroundSettings}
            onLoadTemplate={handleLoadTemplate}
            onSelectPage={(id) => void switchToPage(id)}
            onAddPage={() => void handleAddPage()}
            onRenamePage={handleRenamePage}
            onZoomIn={() => {
              viewportZoomIn(canvas)
              syncZoomPercent()
            }}
            onZoomOut={() => {
              viewportZoomOut(canvas)
              syncZoomPercent()
            }}
            onUndo={() => void handleUndo()}
            onRedo={() => void handleRedo()}
            onCanvasChanged={handleFramesUpdated}
            onConnectorEndpointDrag={(line, pointIndex) => {
              snapLinePointToNearestMidpoint(
                line,
                pointIndex,
                canvas,
                getConnectorSnapDistance()
              )
            }}
            getExportDocument={() => {
              const currentJson = canvasToFabricJson(canvas)
              const merged = pagesRef.current.map((p) =>
                p.id === activePageIdRef.current
                  ? { ...p, fabricJson: currentJson }
                  : p
              )
              return pagesToDocument(
                merged,
                activePageIdRef.current,
                variablesRef.current,
                componentsRef.current,
                prototypeFlowsRef.current
              )
            }}
            onImportJsonText={handleImportDocument}
            onClearPage={handleClearActivePage}
          />
        )}

        {canvas && objectMenu && (
          <ObjectContextMenu
            canvas={canvas}
            menu={objectMenu}
            onClose={() => setObjectMenu(null)}
            onChanged={handleFramesUpdated}
            components={components}
            onComponentsChange={setComponents}
          />
        )}

        {canvas && eraserMode && mode === 'draw' && (
          <EraserOptions
            width={eraserWidth}
            onWidthChange={setEraserWidth}
            restore={eraserRestore}
            onRestoreChange={setEraserRestore}
            removeFullyErased={removeFullyErased}
            onRemoveFullyErasedChange={setRemoveFullyErased}
          />
        )}
    </div>
  )
}

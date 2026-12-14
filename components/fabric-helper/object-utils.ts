import { Canvas, FabricObject } from 'fabric'
import { snapObjectPositionToGrid } from './grid-snap'

export type ShapeOptions = Record<string, unknown>

export const DEFAULT_SHAPE_OPTIONS = {
  left: 100,
  top: 100,
} as const

export type AddObjectOptions = {
  /** Place the object at the visible viewport center (default true). */
  centerInViewport?: boolean
}

export const ensureObjectId = (obj: FabricObject): string => {
  const withId = obj as FabricObject & { objectId?: string }
  if (!withId.objectId) {
    withId.objectId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  }
  return withId.objectId
}

/** Move an object so its center sits at the current viewport center. */
export const centerObjectInViewport = (canvas: Canvas, obj: FabricObject) => {
  const center = canvas.getVpCenter()
  obj.setPositionByOrigin(center, 'center', 'center')
  obj.setCoords()
}

let captureSink: FabricObject[] | null = null

const PENDING_COMPOSITION = '__pendingCompositionObjects' as const

type WithPending = FabricObject & {
  [PENDING_COMPOSITION]?: FabricObject[]
}

/**
 * Run an `add*` helper without touching the canvas: every object that would have
 * been added is collected. The first object is returned as the root; siblings are
 * attached on the root and flushed when the root is later added for real.
 */
export function isCapturingObjects() {
  return captureSink != null
}

export const captureBuiltObject = (build: () => unknown): FabricObject | null => {
  const sink: FabricObject[] = []
  captureSink = sink
  try {
    build()
  } finally {
    captureSink = null
  }
  const root = sink[0] ?? null
  if (root && sink.length > 1) {
    ;(root as WithPending)[PENDING_COMPOSITION] = sink.slice(1)
  }
  return root
}

function flushPendingComposition(canvas: Canvas, obj: FabricObject) {
  const pending = (obj as WithPending)[PENDING_COMPOSITION]
  if (!pending?.length) return
  delete (obj as WithPending)[PENDING_COMPOSITION]
  for (const child of pending) {
    ensureObjectId(child)
    if (!canvas.getObjects().includes(child)) canvas.add(child)
  }
  // Design-frame compositions need a real canvas pass to hug/layout.
  // Capture-build skips reflow (objects have no canvas yet); flush must finish it.
  const host = obj as FabricObject & {
    shapeKind?: string
    umlClassNode?: boolean
    diagramContainer?: boolean
    erdTable?: boolean
  }
  if (
    host.shapeKind === 'frame' ||
    host.umlClassNode ||
    host.diagramContainer ||
    host.erdTable
  ) {
    queueMicrotask(() => {
      if (!obj.canvas) return
      if (host.erdTable) {
        void import('@/components/fabric-helper/diagramwiz/erd-table').then(
          ({ reflowErdTableNodeDeferred }) => {
            reflowErdTableNodeDeferred(obj)
            canvas.requestRenderAll()
          }
        )
        return
      }
      if (host.umlClassNode) {
        void import(
          '@/components/fabric-helper/diagramwiz/families/uml/structural/class/uml-class-node'
        ).then(({ reflowUmlClassNode }) => {
          reflowUmlClassNode(obj)
          canvas.requestRenderAll()
        })
        return
      }
      void import('@/components/playground/modes/design/design-layout').then(
        ({ applyPartialLayout }) => {
          applyPartialLayout(canvas, obj)
          canvas.requestRenderAll()
        }
      )
    })
  }
}

/** Peek pending composition siblings attached during captureBuiltObject (for previews). */
export function getPendingCompositionObjects(obj: FabricObject): FabricObject[] {
  return (obj as WithPending)[PENDING_COMPOSITION] ?? []
}

export function clearPendingCompositionObjects(obj: FabricObject) {
  delete (obj as WithPending)[PENDING_COMPOSITION]
}

/** Assign an id, optionally center in viewport, add to canvas, and re-render. */
export const addObjectToCanvas = (
  canvas: Canvas,
  obj: FabricObject,
  options: AddObjectOptions = {}
): FabricObject => {
  const { centerInViewport = true } = options

  if (captureSink) {
    captureSink.push(obj)
    return obj
  }

  ensureObjectId(obj)

  if (centerInViewport) {
    centerObjectInViewport(canvas, obj)
  }

  snapObjectPositionToGrid(obj)

  canvas.add(obj)
  flushPendingComposition(canvas, obj)
  canvas.setActiveObject(obj)
  canvas.requestRenderAll()
  return obj
}

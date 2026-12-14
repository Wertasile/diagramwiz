import { ActiveSelection, FabricObject, util, type Canvas } from 'fabric'
import { ensureObjectId } from './object-utils'
import { CANVAS_CUSTOM_PROPERTIES, registerCanvasCustomProperties } from './canvas-io'

const FALLBACK_KEY = '__fabricClipboard'

type ClipboardHost = Window & { [FALLBACK_KEY]?: string }

function fallbackStore(): ClipboardHost {
  return window as ClipboardHost
}

export function serializeFabricObjects(objects: FabricObject[]) {
  registerCanvasCustomProperties()
  return {
    fabricObjects: objects.map(
      (object) => object.toObject([...CANVAS_CUSTOM_PROPERTIES]) as Record<string, unknown>
    ),
  }
}

export async function copyFabricObjects(objects: FabricObject[]) {
  if (!objects.length) return false
  const payload = JSON.stringify(serializeFabricObjects(objects))
  try {
    await navigator.clipboard.writeText(payload)
  } catch {
    fallbackStore()[FALLBACK_KEY] = payload
  }
  return true
}

export async function pasteFabricObjects(
  canvas: Canvas,
  options: { offset?: number } = {}
) {
  const offset = options.offset ?? 24
  let raw = ''
  try {
    raw = await navigator.clipboard.readText()
  } catch {
    raw = fallbackStore()[FALLBACK_KEY] ?? ''
  }
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw) as { fabricObjects?: Record<string, unknown>[] }
    const list = parsed.fabricObjects
    if (!Array.isArray(list) || !list.length) return []

    const enlivened = await util.enlivenObjects(list)
    const added: FabricObject[] = []
    for (const obj of enlivened) {
      const fo = obj as FabricObject
      ;(fo as FabricObject & { objectId?: string; id?: string }).objectId = undefined
      ;(fo as FabricObject & { id?: string }).id = undefined
      ensureObjectId(fo)
      fo.set({
        left: (fo.left ?? 0) + offset,
        top: (fo.top ?? 0) + offset,
      })
      canvas.add(fo)
      added.push(fo)
    }

    if (added.length > 1) {
      canvas.setActiveObject(new ActiveSelection(added, { canvas }))
    } else if (added[0]) {
      canvas.setActiveObject(added[0])
    }
    canvas.requestRenderAll()
    return added
  } catch {
    return []
  }
}

export async function copyActiveFabricObjects(canvas: Canvas) {
  const active = canvas.getActiveObjects()
  return copyFabricObjects(active)
}

export async function pasteIntoCanvas(canvas: Canvas) {
  return pasteFabricObjects(canvas)
}

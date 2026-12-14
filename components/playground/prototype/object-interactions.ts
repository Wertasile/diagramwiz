import type { FabricObject, Canvas } from 'fabric'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import { isDesignFrame } from '@/components/playground/modes/design/design-frames'
import type {
  PrototypeInteraction,
  PrototypeOverflow,
  PrototypeObjectProps,
} from './types'

type ProtoHost = FabricObject & PrototypeObjectProps & { objectId?: string; name?: string }

export function getPrototypeInteractions(object: FabricObject | null | undefined): PrototypeInteraction[] {
  if (!object) return []
  const list = (object as ProtoHost).prototypeInteractions
  return Array.isArray(list) ? list : []
}

export function setPrototypeInteractions(
  object: FabricObject,
  interactions: PrototypeInteraction[],
  canvas?: Canvas | null
) {
  ;(object as ProtoHost).prototypeInteractions = interactions
  object.setCoords()
  canvas?.requestRenderAll()
}

export function getPrototypeOverflow(object: FabricObject | null | undefined): PrototypeOverflow {
  const value = (object as ProtoHost | null | undefined)?.prototypeOverflow
  if (
    value === 'verticalScrolling' ||
    value === 'horizontalScrolling' ||
    value === 'both' ||
    value === 'noScrolling'
  ) {
    return value
  }
  return 'noScrolling'
}

export function setPrototypeOverflow(
  object: FabricObject,
  overflow: PrototypeOverflow,
  canvas?: Canvas | null
) {
  ;(object as ProtoHost).prototypeOverflow = overflow
  canvas?.requestRenderAll()
}

export function listDesignFrames(canvas: Canvas): { id: string; name: string; object: FabricObject }[] {
  const out: { id: string; name: string; object: FabricObject }[] = []
  for (const obj of canvas.getObjects()) {
    if (!isDesignFrame(obj)) continue
    const id = ensureObjectId(obj)
    const name = (obj as ProtoHost).name || id
    out.push({ id, name, object: obj })
  }
  return out
}

export function findObjectById(canvas: Canvas, id: string): FabricObject | undefined {
  return canvas.getObjects().find((o) => (o as ProtoHost).objectId === id || (o as { id?: string }).id === id)
}

export function collectNavigateTargets(interactions: PrototypeInteraction[]): string[] {
  const ids: string[] = []
  const walk = (action: PrototypeInteraction['action']) => {
    if (action.type === 'navigateTo' || action.type === 'changeTo' || action.type === 'openOverlay' || action.type === 'swapOverlay') {
      if (action.targetFrameId) ids.push(action.targetFrameId)
    }
    if (action.type === 'conditional') {
      for (const a of action.then) walk(a)
      for (const a of action.else ?? []) walk(a)
    }
  }
  for (const i of interactions) walk(i.action)
  return ids
}

import { Canvas, FabricObject } from 'fabric'

export type FrameLabel = FabricObject & {
  id?: string
  isFrameLabel?: boolean
  frameObjectId?: string
}

const LABEL_PREFIX = '__frame-label-'

export function isFrameLabel(obj: FabricObject | null | undefined): obj is FrameLabel {
  return Boolean(
    obj &&
      ((obj as FrameLabel).isFrameLabel ||
        (typeof (obj as FrameLabel).id === 'string' &&
          (obj as FrameLabel).id!.startsWith(LABEL_PREFIX)))
  )
}

/** Drop any leftover frame-name texts. Frames keep their name on the object, not as a canvas text. */
export function removeFrameLabels(canvas: Canvas) {
  for (const obj of [...canvas.getObjects()]) {
    if (isFrameLabel(obj)) canvas.remove(obj)
  }
}

export function setupFrameLabels(canvas: Canvas) {
  removeFrameLabels(canvas)
  const onAdded = (e: { target?: FabricObject }) => {
    if (e.target && isFrameLabel(e.target)) canvas.remove(e.target)
  }
  canvas.on('object:added', onAdded)
  return () => {
    canvas.off('object:added', onAdded)
    removeFrameLabels(canvas)
  }
}

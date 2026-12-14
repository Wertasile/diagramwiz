import { Canvas, FabricObject, Textbox } from 'fabric'
import { getCanvasAccent } from '@/components/playground/shared/mode-accent'
import { isDesignFrame } from '@/components/playground/modes/design/design-frames'
import { isExportExcluded } from './export-utils'
import { isFrameLabel } from './frame-label'

const LABEL_ID = '__selection-size-label'

function isStructural(obj: FabricObject): boolean {
  if (!obj || isFrameLabel(obj) || isExportExcluded(obj)) return false
  if ((obj as FabricObject & { isPortMarker?: boolean }).isPortMarker) return false
  if ((obj as { id?: string }).id?.startsWith('__')) return false
  if (isDesignFrame(obj)) return true
  const kind = (obj as FabricObject & { shapeKind?: string }).shapeKind
  if (kind === 'vector' || kind === 'line' || kind === 'connector') return false
  const type = obj.type
  return (
    type === 'rect' ||
    type === 'circle' ||
    type === 'triangle' ||
    type === 'textbox' ||
    type === 'group' ||
    type === 'image' ||
    Boolean(kind)
  )
}

function clearLabel(canvas: Canvas) {
  for (const o of [...canvas.getObjects()]) {
    if ((o as FabricObject & { id?: string }).id === LABEL_ID) {
      canvas.remove(o)
    }
  }
}

function placeLabel(canvas: Canvas, target: FabricObject) {
  clearLabel(canvas)
  const br = target.getBoundingRect()
  // ERD / design-frame roots: report layout width×height (20px grid), not
  // stroke-inflated bounding boxes that read as 282 when width is 280.
  const tagged = target as FabricObject & { erdTable?: boolean; umlClassNode?: boolean }
  const useLayoutSize = Boolean(tagged.erdTable || tagged.umlClassNode || isDesignFrame(target))
  const w = useLayoutSize
    ? Math.round((target.width || 0) * (target.scaleX || 1))
    : Math.round(br.width)
  const h = useLayoutSize
    ? Math.round((target.height || 0) * (target.scaleY || 1))
    : Math.round(br.height)
  if (w < 1 && h < 1) return

  const label = new Textbox(`${w} × ${h}`, {
    left: br.left + br.width + 6,
    top: br.top + br.height + 4,
    fontSize: 11,
    fontFamily: 'ui-sans-serif, system-ui, sans-serif',
    fill: getCanvasAccent(),
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 4,
    selectable: false,
    evented: false,
    excludeFromExport: true,
    objectCaching: false,
    editable: false,
    width: 96,
  })
  ;(label as Textbox & { id?: string }).id = LABEL_ID
  canvas.add(label)
  canvas.bringObjectToFront(label)
}

/**
 * Shows W × H at the bottom-right of the selected structure/frame.
 */
export function setupSelectionSizeLabel(canvas: Canvas): () => void {
  const sync = () => {
    const active = canvas.getActiveObject()
    if (!active || !isStructural(active)) {
      clearLabel(canvas)
      canvas.requestRenderAll()
      return
    }
    placeLabel(canvas, active)
    canvas.requestRenderAll()
  }

  canvas.on('selection:created', sync)
  canvas.on('selection:updated', sync)
  canvas.on('selection:cleared', sync)
  canvas.on('object:scaling', sync)
  canvas.on('object:modified', sync)
  canvas.on('object:moving', sync)

  return () => {
    canvas.off('selection:created', sync)
    canvas.off('selection:updated', sync)
    canvas.off('selection:cleared', sync)
    canvas.off('object:scaling', sync)
    canvas.off('object:modified', sync)
    canvas.off('object:moving', sync)
    clearLabel(canvas)
  }
}

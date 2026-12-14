/** Ephemeral selection of a grid cell for placement targeting. */

export type GridCellSelection = {
  frameId: string
  col: number
  row: number
}

type Listener = () => void

let current: GridCellSelection | null = null
const listeners = new Set<Listener>()

export function getSelectedGridCell() {
  return current
}

export function setSelectedGridCell(next: GridCellSelection | null) {
  const prev = current
  if (
    prev?.frameId === next?.frameId &&
    prev?.col === next?.col &&
    prev?.row === next?.row
  ) {
    return
  }
  current = next
  for (const listener of listeners) listener()
}

export function clearSelectedGridCell(frameId?: string) {
  if (!current) return
  if (frameId && current.frameId !== frameId) return
  setSelectedGridCell(null)
}

export function subscribeGridCellSelection(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

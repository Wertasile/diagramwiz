export type TextSizingDefault = 'fixed' | 'grow-width' | 'grow-height'

export type PlaygroundSettings = {
  // General canvas
  showMinimap: boolean
  showGrid: boolean
  gridSize: number
  persistDocument: boolean
  historyLimit: number

  // Viewport / navigation
  zoomRequiresCtrl: boolean
  middleClickPan: boolean
  spacebarPan: boolean

  // Design
  designAlignmentGuides: boolean
  designAlignmentDistance: number
  designShowFrameLabels: boolean
  designDefaultClipContent: boolean
  designDefaultTextSizing: TextSizingDefault
  designDeleteEmptyTextboxes: boolean

  // Draw
  brushWidth: number
  drawShowGrid: boolean

  // Diagram
  connectorSnap: boolean
  snapDistance: number
  diagramLiveGridSnap: boolean
}

export const DEFAULT_PLAYGROUND_SETTINGS: PlaygroundSettings = {
  showMinimap: true,
  showGrid: true,
  gridSize: 22,
  persistDocument: true,
  historyLimit: 50,

  zoomRequiresCtrl: true,
  middleClickPan: true,
  spacebarPan: true,

  designAlignmentGuides: true,
  designAlignmentDistance: 10,
  designShowFrameLabels: true,
  designDefaultClipContent: true,
  designDefaultTextSizing: 'grow-height',
  // Keep empty text layers (placeholder restored) so they stay in the Layers panel.
  designDeleteEmptyTextboxes: false,

  brushWidth: 2,
  drawShowGrid: false,

  connectorSnap: true,
  snapDistance: 10,
  diagramLiveGridSnap: true,
}

const STORAGE_KEY = 'fabric-playground-settings'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function asBool(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}

function asTextSizing(value: unknown): TextSizingDefault {
  if (value === 'fixed' || value === 'grow-width' || value === 'grow-height') return value
  return DEFAULT_PLAYGROUND_SETTINGS.designDefaultTextSizing
}

export function sanitizePlaygroundSettings(
  partial: Partial<PlaygroundSettings> | null | undefined
): PlaygroundSettings {
  const merged = { ...DEFAULT_PLAYGROUND_SETTINGS, ...partial }
  return {
    showMinimap: asBool(merged.showMinimap, true),
    showGrid: asBool(merged.showGrid, true),
    gridSize: clamp(Math.round(Number(merged.gridSize) || 22), 8, 64),
    persistDocument: asBool(merged.persistDocument, true),
    historyLimit: clamp(Math.round(Number(merged.historyLimit) || 50), 10, 200),

    zoomRequiresCtrl: asBool(merged.zoomRequiresCtrl, true),
    middleClickPan: asBool(merged.middleClickPan, true),
    spacebarPan: asBool(merged.spacebarPan, true),

    designAlignmentGuides: asBool(merged.designAlignmentGuides, true),
    designAlignmentDistance: clamp(
      Math.round(Number(merged.designAlignmentDistance) || 10),
      1,
      40
    ),
    designShowFrameLabels: asBool(merged.designShowFrameLabels, true),
    designDefaultClipContent: asBool(merged.designDefaultClipContent, true),
    designDefaultTextSizing: asTextSizing(merged.designDefaultTextSizing),
    designDeleteEmptyTextboxes: asBool(merged.designDeleteEmptyTextboxes, false),

    brushWidth: clamp(Math.round(Number(merged.brushWidth) || 2), 1, 24),
    drawShowGrid: asBool(merged.drawShowGrid, false),

    connectorSnap: asBool(merged.connectorSnap, true),
    snapDistance: clamp(Math.round(Number(merged.snapDistance) || 10), 0, 40),
    diagramLiveGridSnap: asBool(merged.diagramLiveGridSnap, true),
  }
}

let liveSettings: PlaygroundSettings = { ...DEFAULT_PLAYGROUND_SETTINGS }

/** Latest settings for helpers that cannot take props (pan/zoom, placeholders, create). */
export function getPlaygroundSettings() {
  return liveSettings
}

export function setLivePlaygroundSettings(settings: PlaygroundSettings) {
  liveSettings = sanitizePlaygroundSettings(settings)
}

export function loadPlaygroundSettings(): PlaygroundSettings {
  if (typeof window === 'undefined') return DEFAULT_PLAYGROUND_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      setLivePlaygroundSettings(DEFAULT_PLAYGROUND_SETTINGS)
      return DEFAULT_PLAYGROUND_SETTINGS
    }
    const next = sanitizePlaygroundSettings(JSON.parse(raw) as Partial<PlaygroundSettings>)
    setLivePlaygroundSettings(next)
    return next
  } catch {
    setLivePlaygroundSettings(DEFAULT_PLAYGROUND_SETTINGS)
    return DEFAULT_PLAYGROUND_SETTINGS
  }
}

export function savePlaygroundSettings(settings: PlaygroundSettings) {
  const sanitized = sanitizePlaygroundSettings(settings)
  setLivePlaygroundSettings(sanitized)
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized))
  } catch {
    // ignore quota / private mode
  }
}

export type SettingsSectionId =
  | 'all'
  | 'general'
  | 'design'
  | 'draw'
  | 'diagram'
  | 'viewport'
  | 'advanced'

export const SETTINGS_SECTIONS: {
  id: SettingsSectionId
  label: string
  description: string
}[] = [
  { id: 'all', label: 'All', description: 'Every setting in one place' },
  { id: 'general', label: 'General', description: 'Grid, minimap, shared canvas' },
  { id: 'design', label: 'Design canvas', description: 'Frames, text, guides, labels' },
  { id: 'draw', label: 'Draw canvas', description: 'Freehand brush and draw grid' },
  { id: 'diagram', label: 'Diagramming canvas', description: 'Connectors and diagram snap' },
  { id: 'viewport', label: 'Viewport', description: 'Pan, zoom, and navigation' },
  { id: 'advanced', label: 'Advanced', description: 'Persistence and history' },
]

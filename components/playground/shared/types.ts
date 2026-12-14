export type PlaygroundMode = 'design' | 'draw' | 'diagram'

export type ModeCapabilities = {
  showLayers: boolean
  showAdvancedSidebar: boolean
  showDiagramPalette: boolean
  showDrawSelectionMenu: boolean
  enablePorts: boolean
  enableERD: boolean
  enableConnectorDrag: boolean
  /** Tools available for creation / bottom chrome in this mode. */
  createTools: readonly string[]
}

export const MODE_LABELS: Record<PlaygroundMode, string> = {
  design: 'Design',
  draw: 'Draw',
  diagram: 'Diagram',
}

export function modeCapabilities(mode: PlaygroundMode): ModeCapabilities {
  switch (mode) {
    case 'design':
      return {
        showLayers: true,
        showAdvancedSidebar: true,
        showDiagramPalette: false,
        showDrawSelectionMenu: false,
        enablePorts: false,
        enableERD: false,
        enableConnectorDrag: false,
        createTools: [
          'select',
          'frame',
          'rectangle',
          'circle',
          'triangle',
          'vectorPen',
          'vectorPencil',
          'textbox',
          'comment',
          'stickyNote',
          'undo',
          'redo',
        ],
      }
    case 'draw':
      return {
        showLayers: false,
        showAdvancedSidebar: false,
        showDiagramPalette: false,
        showDrawSelectionMenu: true,
        enablePorts: false,
        enableERD: false,
        enableConnectorDrag: false,
        createTools: [
          'select',
          'draw',
          'rectangle',
          'circle',
          'triangle',
          'line',
          'arrow',
          'eraser',
          'textbox',
          'stickyNote',
          'undo',
          'redo',
        ],
      }
    case 'diagram':
    default:
      return {
        showLayers: false,
        showAdvancedSidebar: false,
        showDiagramPalette: true,
        showDrawSelectionMenu: false,
        enablePorts: true,
        enableERD: true,
        enableConnectorDrag: true,
        createTools: [
          'select',
          'rectangle',
          'circle',
          'triangle',
          'line',
          'arrow',
          'textbox',
          'undo',
          'redo',
        ],
      }
  }
}

export const TOOL_SHORTCUTS = {
  select: 'V',
  hand: 'H',
  draw: 'P',
  pen: 'P',
  vectorPen: 'P',
  vectorPencil: '⇧P',
  arrow: 'A',
  eraser: 'E',
  paint: 'B',
  text: 'T',
  comment: 'C',
  sticky: 'S',
  frame: 'F',
  rectangle: 'R',
  ellipse: 'O',
  triangle: 'Y',
  line: 'L',
  undo: '⌘Z',
  redo: '⇧⌘Z',
} as const

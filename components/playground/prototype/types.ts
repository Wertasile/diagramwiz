/** Prototype interaction model (Figma-like). */

export type PrototypeTransitionKind =
  | 'instant'
  | 'dissolve'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'push'
  | 'smartAnimate'

export type PrototypeTransition = {
  kind: PrototypeTransitionKind
  durationMs?: number
  easing?: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'linear'
}

export type PrototypeTrigger =
  | { type: 'onClick' }
  | { type: 'onDrag' }
  | { type: 'whileHovering' }
  | { type: 'whilePressing' }
  | { type: 'mouseEnter' }
  | { type: 'mouseLeave' }
  | { type: 'afterDelay'; delayMs: number }
  | { type: 'key'; key: string }

export type OverlayPosition =
  | 'center'
  | 'topLeft'
  | 'topCenter'
  | 'topRight'
  | 'bottomLeft'
  | 'bottomCenter'
  | 'bottomRight'
  | 'manual'

export type PrototypeConditionOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'truthy' | 'falsy'

export type PrototypeCondition = {
  variableId: string
  op: PrototypeConditionOp
  value?: string | number | boolean
}

export type PrototypeAction =
  | { type: 'none' }
  | { type: 'navigateTo'; targetFrameId: string; transition?: PrototypeTransition }
  | { type: 'changeTo'; targetFrameId: string; transition?: PrototypeTransition }
  | { type: 'back'; transition?: PrototypeTransition }
  | { type: 'scrollTo'; targetObjectId: string }
  | { type: 'openLink'; url: string; newTab?: boolean }
  | { type: 'setVariable'; variableId: string; value: string | number | boolean }
  | { type: 'setVariableMode'; variableId: string; modeId: string }
  | {
      type: 'conditional'
      if: PrototypeCondition
      then: PrototypeAction[]
      else?: PrototypeAction[]
    }
  | {
      type: 'openOverlay'
      targetFrameId: string
      position?: OverlayPosition
      transition?: PrototypeTransition
    }
  | { type: 'swapOverlay'; targetFrameId: string; transition?: PrototypeTransition }
  | { type: 'closeOverlay'; transition?: PrototypeTransition }
  | { type: 'playPauseAnimation'; targetObjectId?: string }
  | { type: 'setPlayhead'; targetObjectId?: string; timeMs: number }

export type PrototypeInteraction = {
  id: string
  trigger: PrototypeTrigger
  action: PrototypeAction
}

export type PrototypeOverflow =
  | 'noScrolling'
  | 'verticalScrolling'
  | 'horizontalScrolling'
  | 'both'

export type PrototypeFlow = {
  id: string
  name: string
  startFrameId: string
}

export type PrototypeObjectProps = {
  prototypeInteractions?: PrototypeInteraction[]
  prototypeOverflow?: PrototypeOverflow
  devicePresetId?: string
  deviceApparatus?: 'phone' | 'tablet' | 'laptop' | 'desktop'
}

export const DEFAULT_TRANSITION: PrototypeTransition = {
  kind: 'dissolve',
  durationMs: 300,
  easing: 'ease-in-out',
}

export const TRIGGER_OPTIONS: { type: PrototypeTrigger['type']; label: string }[] = [
  { type: 'onClick', label: 'On click' },
  { type: 'onDrag', label: 'On drag' },
  { type: 'whileHovering', label: 'While hovering' },
  { type: 'whilePressing', label: 'While pressing' },
  { type: 'mouseEnter', label: 'Mouse enter' },
  { type: 'mouseLeave', label: 'Mouse leave' },
  { type: 'afterDelay', label: 'After delay' },
  { type: 'key', label: 'Key / gamepad' },
]

export const ACTION_GROUPS: {
  label: string
  actions: { type: PrototypeAction['type']; label: string }[]
}[] = [
  {
    label: 'Basic',
    actions: [
      { type: 'none', label: 'None' },
      { type: 'navigateTo', label: 'Navigate to' },
      { type: 'changeTo', label: 'Change to' },
      { type: 'back', label: 'Back' },
      { type: 'scrollTo', label: 'Scroll to' },
      { type: 'openLink', label: 'Open link' },
    ],
  },
  {
    label: 'Logic',
    actions: [
      { type: 'setVariable', label: 'Set variable' },
      { type: 'setVariableMode', label: 'Set variable mode' },
      { type: 'conditional', label: 'Conditional' },
    ],
  },
  {
    label: 'Overlays',
    actions: [
      { type: 'openOverlay', label: 'Open overlay' },
      { type: 'swapOverlay', label: 'Swap overlay' },
      { type: 'closeOverlay', label: 'Close overlay' },
    ],
  },
  {
    label: 'Media',
    actions: [
      { type: 'playPauseAnimation', label: 'Play/Pause animation' },
      { type: 'setPlayhead', label: 'Set playhead' },
    ],
  },
]

export function createInteractionId() {
  return `pi_${Math.random().toString(36).slice(2, 10)}`
}

export function createFlowId() {
  return `flow_${Math.random().toString(36).slice(2, 10)}`
}

export function defaultTrigger(type: PrototypeTrigger['type']): PrototypeTrigger {
  if (type === 'afterDelay') return { type: 'afterDelay', delayMs: 800 }
  if (type === 'key') return { type: 'key', key: 'Enter' }
  return { type } as PrototypeTrigger
}

export function defaultAction(type: PrototypeAction['type']): PrototypeAction {
  switch (type) {
    case 'none':
      return { type: 'none' }
    case 'navigateTo':
      return { type: 'navigateTo', targetFrameId: '', transition: { ...DEFAULT_TRANSITION } }
    case 'changeTo':
      return { type: 'changeTo', targetFrameId: '', transition: { ...DEFAULT_TRANSITION } }
    case 'back':
      return { type: 'back', transition: { ...DEFAULT_TRANSITION } }
    case 'scrollTo':
      return { type: 'scrollTo', targetObjectId: '' }
    case 'openLink':
      return { type: 'openLink', url: 'https://', newTab: true }
    case 'setVariable':
      return { type: 'setVariable', variableId: '', value: '' }
    case 'setVariableMode':
      return { type: 'setVariableMode', variableId: '', modeId: '' }
    case 'conditional':
      return {
        type: 'conditional',
        if: { variableId: '', op: 'eq', value: true },
        then: [{ type: 'none' }],
        else: [{ type: 'none' }],
      }
    case 'openOverlay':
      return {
        type: 'openOverlay',
        targetFrameId: '',
        position: 'center',
        transition: { ...DEFAULT_TRANSITION },
      }
    case 'swapOverlay':
      return { type: 'swapOverlay', targetFrameId: '', transition: { ...DEFAULT_TRANSITION } }
    case 'closeOverlay':
      return { type: 'closeOverlay', transition: { ...DEFAULT_TRANSITION } }
    case 'playPauseAnimation':
      return { type: 'playPauseAnimation' }
    case 'setPlayhead':
      return { type: 'setPlayhead', timeMs: 0 }
    default:
      return { type: 'none' }
  }
}

export function actionSummary(action: PrototypeAction): string {
  switch (action.type) {
    case 'none':
      return 'None'
    case 'navigateTo':
      return 'Navigate to'
    case 'changeTo':
      return 'Change to'
    case 'back':
      return 'Back'
    case 'scrollTo':
      return 'Scroll to'
    case 'openLink':
      return 'Open link'
    case 'setVariable':
      return 'Set variable'
    case 'setVariableMode':
      return 'Set variable mode'
    case 'conditional':
      return 'Conditional'
    case 'openOverlay':
      return 'Open overlay'
    case 'swapOverlay':
      return 'Swap overlay'
    case 'closeOverlay':
      return 'Close overlay'
    case 'playPauseAnimation':
      return 'Play/Pause'
    case 'setPlayhead':
      return 'Set playhead'
    default:
      return 'None'
  }
}

export function triggerSummary(trigger: PrototypeTrigger): string {
  switch (trigger.type) {
    case 'onClick':
      return 'On click'
    case 'onDrag':
      return 'On drag'
    case 'whileHovering':
      return 'While hovering'
    case 'whilePressing':
      return 'While pressing'
    case 'mouseEnter':
      return 'Mouse enter'
    case 'mouseLeave':
      return 'Mouse leave'
    case 'afterDelay':
      return `After delay · ${trigger.delayMs}ms`
    case 'key':
      return `Key · ${trigger.key}`
    default:
      return 'Trigger'
  }
}

export function sanitizePrototypeFlows(raw: unknown): PrototypeFlow[] {
  if (!Array.isArray(raw)) return []
  const out: PrototypeFlow[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const e = entry as Record<string, unknown>
    if (typeof e.id !== 'string' || typeof e.name !== 'string' || typeof e.startFrameId !== 'string') {
      continue
    }
    out.push({ id: e.id, name: e.name, startFrameId: e.startFrameId })
  }
  return out
}

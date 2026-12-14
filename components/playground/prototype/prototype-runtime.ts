import type { DesignVariable } from '@/components/playground/variables/types'
import { updateVariable } from '@/components/playground/variables/store'
import type {
  PrototypeAction,
  PrototypeCondition,
  PrototypeInteraction,
  PrototypeTransition,
} from './types'
import { DEFAULT_TRANSITION } from './types'

export type RuntimeOverlay = {
  frameId: string
  position?: string
}

export type RuntimeState = {
  currentFrameId: string
  history: string[]
  overlays: RuntimeOverlay[]
  variables: DesignVariable[]
  transition: PrototypeTransition | null
}

export type RuntimeCommand =
  | { type: 'setFrame'; frameId: string; transition?: PrototypeTransition; replace?: boolean }
  | { type: 'back'; transition?: PrototypeTransition }
  | { type: 'openOverlay'; frameId: string; position?: string; transition?: PrototypeTransition }
  | { type: 'swapOverlay'; frameId: string; transition?: PrototypeTransition }
  | { type: 'closeOverlay'; transition?: PrototypeTransition }
  | { type: 'setVariables'; variables: DesignVariable[] }
  | { type: 'scrollTo'; targetObjectId: string }
  | { type: 'openLink'; url: string; newTab?: boolean }
  | { type: 'noop'; reason?: string }

function evalCondition(condition: PrototypeCondition, variables: DesignVariable[]): boolean {
  const variable = variables.find((v) => v.id === condition.variableId)
  const left = variable?.value
  const right = condition.value
  switch (condition.op) {
    case 'eq':
      return left == right
    case 'neq':
      return left != right
    case 'gt':
      return Number(left) > Number(right)
    case 'gte':
      return Number(left) >= Number(right)
    case 'lt':
      return Number(left) < Number(right)
    case 'lte':
      return Number(left) <= Number(right)
    case 'truthy':
      return Boolean(left)
    case 'falsy':
      return !left
    default:
      return false
  }
}

export function createInitialRuntimeState(
  startFrameId: string,
  variables: DesignVariable[]
): RuntimeState {
  return {
    currentFrameId: startFrameId,
    history: [],
    overlays: [],
    variables: variables.map((v) => ({ ...v })),
    transition: null,
  }
}

/** Expand an action into ordered runtime commands (supports conditional nesting). */
export function expandAction(
  action: PrototypeAction,
  state: RuntimeState
): RuntimeCommand[] {
  switch (action.type) {
    case 'none':
      return [{ type: 'noop', reason: 'none' }]
    case 'navigateTo':
      if (!action.targetFrameId) return [{ type: 'noop', reason: 'missing target' }]
      return [
        {
          type: 'setFrame',
          frameId: action.targetFrameId,
          transition: action.transition ?? DEFAULT_TRANSITION,
        },
      ]
    case 'changeTo':
      if (!action.targetFrameId) return [{ type: 'noop', reason: 'missing target' }]
      return [
        {
          type: 'setFrame',
          frameId: action.targetFrameId,
          transition: action.transition ?? DEFAULT_TRANSITION,
          replace: true,
        },
      ]
    case 'back':
      return [{ type: 'back', transition: action.transition ?? DEFAULT_TRANSITION }]
    case 'scrollTo':
      return [{ type: 'scrollTo', targetObjectId: action.targetObjectId }]
    case 'openLink':
      return [{ type: 'openLink', url: action.url, newTab: action.newTab }]
    case 'setVariable': {
      const next = updateVariable(state.variables, action.variableId, {
        value: action.value,
      })
      return [{ type: 'setVariables', variables: next }]
    }
    case 'setVariableMode':
      // Modes are not modeled yet — keep UI parity with a no-op.
      return [{ type: 'noop', reason: 'setVariableMode unsupported' }]
    case 'conditional': {
      const pass = evalCondition(action.if, state.variables)
      const branch = pass ? action.then : action.else ?? []
      return branch.flatMap((a) => expandAction(a, state))
    }
    case 'openOverlay':
      if (!action.targetFrameId) return [{ type: 'noop', reason: 'missing overlay' }]
      return [
        {
          type: 'openOverlay',
          frameId: action.targetFrameId,
          position: action.position,
          transition: action.transition,
        },
      ]
    case 'swapOverlay':
      if (!action.targetFrameId) return [{ type: 'noop', reason: 'missing overlay' }]
      return [
        {
          type: 'swapOverlay',
          frameId: action.targetFrameId,
          transition: action.transition,
        },
      ]
    case 'closeOverlay':
      return [{ type: 'closeOverlay', transition: action.transition }]
    case 'playPauseAnimation':
    case 'setPlayhead':
      return [{ type: 'noop', reason: 'media unsupported' }]
    default:
      return [{ type: 'noop' }]
  }
}

export function applyCommand(state: RuntimeState, command: RuntimeCommand): RuntimeState {
  switch (command.type) {
    case 'setFrame': {
      const history = command.replace
        ? state.history
        : [...state.history, state.currentFrameId]
      return {
        ...state,
        history,
        currentFrameId: command.frameId,
        transition: command.transition ?? null,
        overlays: command.replace ? state.overlays : [],
      }
    }
    case 'back': {
      if (!state.history.length) return state
      const history = [...state.history]
      const prev = history.pop()!
      return {
        ...state,
        history,
        currentFrameId: prev,
        transition: command.transition ?? null,
        overlays: [],
      }
    }
    case 'openOverlay':
      return {
        ...state,
        overlays: [
          ...state.overlays,
          { frameId: command.frameId, position: command.position },
        ],
        transition: command.transition ?? null,
      }
    case 'swapOverlay': {
      if (!state.overlays.length) {
        return {
          ...state,
          overlays: [{ frameId: command.frameId }],
          transition: command.transition ?? null,
        }
      }
      const overlays = [...state.overlays]
      overlays[overlays.length - 1] = {
        ...overlays[overlays.length - 1],
        frameId: command.frameId,
      }
      return { ...state, overlays, transition: command.transition ?? null }
    }
    case 'closeOverlay': {
      if (!state.overlays.length) return state
      return {
        ...state,
        overlays: state.overlays.slice(0, -1),
        transition: command.transition ?? null,
      }
    }
    case 'setVariables':
      return { ...state, variables: command.variables }
    default:
      return state
  }
}

export function applyActions(
  state: RuntimeState,
  actions: PrototypeAction[]
): { state: RuntimeState; sideEffects: RuntimeCommand[] } {
  let next = state
  const sideEffects: RuntimeCommand[] = []
  for (const action of actions) {
    const commands = expandAction(action, next)
    for (const command of commands) {
      if (
        command.type === 'openLink' ||
        command.type === 'scrollTo' ||
        command.type === 'noop'
      ) {
        sideEffects.push(command)
        continue
      }
      next = applyCommand(next, command)
      if (
        command.type === 'setFrame' ||
        command.type === 'back' ||
        command.type === 'openOverlay' ||
        command.type === 'swapOverlay' ||
        command.type === 'closeOverlay'
      ) {
        // keep transition for UI
      }
    }
  }
  return { state: next, sideEffects }
}

export function interactionsForTrigger(
  interactions: PrototypeInteraction[],
  triggerType: PrototypeInteraction['trigger']['type']
): PrototypeInteraction[] {
  return interactions.filter((i) => i.trigger.type === triggerType)
}

export function transitionCss(
  transition: PrototypeTransition | null
): Record<string, string> {
  if (!transition || transition.kind === 'instant') {
    return { transition: 'none' }
  }
  const ms = transition.durationMs ?? 300
  const easing = transition.easing ?? 'ease-in-out'
  if (transition.kind === 'dissolve' || transition.kind === 'smartAnimate') {
    return {
      transition: `opacity ${ms}ms ${easing}`,
    }
  }
  return {
    transition: `transform ${ms}ms ${easing}, opacity ${ms}ms ${easing}`,
  }
}

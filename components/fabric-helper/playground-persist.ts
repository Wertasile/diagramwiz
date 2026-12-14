import {
  documentToPages,
  pagesToDocument,
} from './canvas-io'
import type { DesignVariable } from '@/components/playground/variables/types'
import type { DesignComponent } from '@/components/playground/components/types'
import type { PrototypeFlow } from '@/components/playground/prototype/types'
import type { PlaygroundPage } from './pages'
import { createInitialPages } from './pages'

const STORAGE_KEY = 'fabric-playground-document'

export type PersistedPlayground = {
  pages: PlaygroundPage[]
  activePageId: string
  variables: DesignVariable[]
  components: DesignComponent[]
  prototypeFlows: PrototypeFlow[]
}

export function loadPersistedPlayground(): PersistedPlayground | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    const loaded = documentToPages(parsed)
    if (!loaded.pages.length) return null
    return loaded
  } catch {
    return null
  }
}

export function savePersistedPlayground(data: PersistedPlayground) {
  if (typeof window === 'undefined') return
  try {
    const doc = pagesToDocument(
      data.pages,
      data.activePageId,
      data.variables,
      data.components,
      data.prototypeFlows
    )
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
  } catch {
    // ignore quota / private mode
  }
}

/** Boot state for the shell: restored document or a blank Page 1. */
export function bootPersistedPlayground(): PersistedPlayground {
  const loaded = loadPersistedPlayground()
  if (loaded) return loaded
  const initial = createInitialPages()
  return {
    pages: initial.pages,
    activePageId: initial.activePageId,
    variables: [],
    components: [],
    prototypeFlows: [],
  }
}

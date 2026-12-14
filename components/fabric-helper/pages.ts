/** Multi-page playground document helpers (session history is separate). */

export type PlaygroundPage = {
  id: string
  name: string
  /** Fabric canvas object graph (no width/height/vpt). */
  fabricJson: Record<string, unknown>
}

export type PageHistory = {
  /** Snapshots including present as last entry. */
  past: string[]
  future: string[]
}

export function createPageId() {
  return `page_${Math.random().toString(36).slice(2, 10)}`
}

export function createBlankFabricJson(): Record<string, unknown> {
  return { version: '6.0.0', objects: [] }
}

export function createPage(name: string, fabricJson?: Record<string, unknown>): PlaygroundPage {
  return {
    id: createPageId(),
    name,
    fabricJson: fabricJson ?? createBlankFabricJson(),
  }
}

export function createInitialPages(): { pages: PlaygroundPage[]; activePageId: string } {
  const page = createPage('Page 1')
  return { pages: [page], activePageId: page.id }
}

export function createEmptyHistory(presentSnapshot: string): PageHistory {
  return { past: [presentSnapshot], future: [] }
}

export function nextPageName(pages: PlaygroundPage[]) {
  let n = pages.length + 1
  const names = new Set(pages.map((p) => p.name))
  while (names.has(`Page ${n}`)) n += 1
  return `Page ${n}`
}

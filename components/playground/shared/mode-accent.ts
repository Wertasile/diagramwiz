/** Resolve the current mode accent from CSS tokens (falls back to design blue). */
export function getModeAccent(fallback = '#2563eb'): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--mode-accent')
    .trim()
  return value || fallback
}

/** Resolve the canvas overlay accent (same token as mode accent after Pass 1). */
export function getCanvasAccent(fallback = '#2563eb'): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--fi-canvas-accent')
    .trim()
  return value || getModeAccent(fallback)
}

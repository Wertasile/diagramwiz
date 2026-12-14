'use client'

import React, { useEffect, useState } from 'react'
import PlaygroundShell from '@/components/playground/PlaygroundShell'
import type { PlaygroundMode } from '@/components/playground/shared/types'

const MODE_STORAGE_KEY = 'fabric-playground-mode'

function loadMode(): PlaygroundMode {
  if (typeof window === 'undefined') return 'diagram'
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY)
    if (raw === 'design' || raw === 'draw' || raw === 'diagram') return raw
  } catch {
    /* ignore */
  }
  return 'diagram'
}

export default function Page() {
  const [mode, setMode] = useState<PlaygroundMode>('diagram')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setMode(loadMode())
    setReady(true)
  }, [])

  const onModeChange = (next: PlaygroundMode) => {
    setMode(next)
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
  }

  if (!ready) {
    return null
  }

  return <PlaygroundShell mode={mode} onModeChange={onModeChange} />
}

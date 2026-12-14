'use client'

import React, { Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { loadPersistedPlayground } from '@/components/fabric-helper/playground-persist'
import PrototypePlayer from '@/components/playground/prototype/PrototypePlayer'

function PrototypePageInner() {
  const params = useSearchParams()
  const pageId = params.get('pageId') ?? ''
  const frameId = params.get('frameId') ?? ''
  const flowId = params.get('flowId') ?? undefined

  const doc = useMemo(() => {
    if (typeof window === 'undefined') return null
    return loadPersistedPlayground()
  }, [])

  if (!doc) {
    return (
      <div className="flex h-screen items-center justify-center bg-neutral-500 text-white">
        <div className="text-center">
          <p className="mb-2">No playground document found.</p>
          <a href="/playground" className="underline">
            Open the editor
          </a>
        </div>
      </div>
    )
  }

  const resolvedPageId = pageId || doc.activePageId
  const page = doc.pages.find((p) => p.id === resolvedPageId) ?? doc.pages[0]
  if (!page) {
    return (
      <div className="flex h-screen items-center justify-center bg-neutral-500 text-white">
        No pages in document.
      </div>
    )
  }

  return (
    <PrototypePlayer
      pages={doc.pages}
      pageId={page.id}
      frameId={frameId}
      flowId={flowId}
      variables={doc.variables}
      prototypeFlows={doc.prototypeFlows}
    />
  )
}

export default function PrototypePreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-neutral-500 text-white">
          Loading prototype…
        </div>
      }
    >
      <PrototypePageInner />
    </Suspense>
  )
}

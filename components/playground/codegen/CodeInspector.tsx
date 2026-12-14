'use client'

import React, { useMemo, useState } from 'react'
import type { Canvas, FabricObject } from 'fabric'
import { CopyIcon } from '@phosphor-icons/react'
import { buildCodegenTree } from './walk'
import { generateReactCode } from './react'
import { generateHtmlCssJs } from './html'

type Props = {
  canvas: Canvas
  selected: FabricObject | null
  refreshKey: number
}

type CodeFormat = 'react' | 'html'

export default function CodeInspector({ canvas, selected, refreshKey }: Props) {
  const [format, setFormat] = useState<CodeFormat>('react')
  const [copied, setCopied] = useState(false)

  const code = useMemo(() => {
    if (!selected) return ''
    try {
      const tree = buildCodegenTree(canvas, selected)
      return format === 'react' ? generateReactCode(tree) : generateHtmlCssJs(tree)
    } catch {
      return '// Failed to generate code for this selection.'
    }
  }, [canvas, selected, format, refreshKey])

  const copy = async () => {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="fiSection flex min-h-0 flex-1 flex-col gap-2">
      <div className="fiTabContainer w-full">
        <div
          className={`fiTabItem w-full ${format === 'react' ? 'fiTabItemActive' : ''}`}
          onClick={() => setFormat('react')}
        >
          React
        </div>
        <div
          className={`fiTabItem w-full ${format === 'html' ? 'fiTabItemActive' : ''}`}
          onClick={() => setFormat('html')}
        >
          HTML / CSS / JS
        </div>
      </div>

      {!selected ? (
        <p className="fiModeHint">Select a frame or object to generate code.</p>
      ) : (
        <>
          <div className="flex justify-end">
            <button type="button" className="fiTabItem" onClick={() => void copy()}>
              <CopyIcon size={14} />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre
            className="fiTextContent overflow-auto text-[11px] leading-snug"
            style={{ flex: 1, minHeight: 200, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
          >
            {code}
          </pre>
        </>
      )}
    </div>
  )
}

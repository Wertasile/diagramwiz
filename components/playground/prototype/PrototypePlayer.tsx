'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas as FabricCanvas, type FabricObject } from 'fabric'
import Link from 'next/link'
import {
  rehydrateCanvasObjects,
  registerCanvasCustomProperties,
} from '@/components/fabric-helper/canvas-io'
import type { DesignVariable } from '@/components/playground/variables/types'
import type { PlaygroundPage } from '@/components/fabric-helper/pages'
import { getDevicePreset } from '@/components/playground/modes/design/device-presets'
import DeviceChrome, { estimateChromeOuterSize } from './DeviceChrome'
import { getPrototypeInteractions } from './object-interactions'
import {
  applyActions,
  createInitialRuntimeState,
  interactionsForTrigger,
  transitionCss,
  type RuntimeState,
} from './prototype-runtime'
import type { PrototypeFlow, PrototypeInteraction, PrototypeOverflow } from './types'

type Props = {
  pages: PlaygroundPage[]
  pageId: string
  frameId: string
  flowId?: string
  variables: DesignVariable[]
  prototypeFlows: PrototypeFlow[]
}

type FrameMeta = {
  id: string
  name: string
  width: number
  height: number
  left: number
  top: number
  devicePresetId?: string
  deviceApparatus?: 'phone' | 'tablet' | 'laptop' | 'desktop'
  overflow: PrototypeOverflow
}

function framesFromJson(fabricJson: Record<string, unknown>): FrameMeta[] {
  const objects = Array.isArray(fabricJson.objects) ? fabricJson.objects : []
  const out: FrameMeta[] = []
  for (const entry of objects) {
    if (!entry || typeof entry !== 'object') continue
    const o = entry as Record<string, unknown>
    if (o.shapeKind !== 'frame') continue
    const id = typeof o.objectId === 'string' ? o.objectId : typeof o.id === 'string' ? o.id : ''
    if (!id) continue
    const scaleX = typeof o.scaleX === 'number' ? o.scaleX : 1
    const scaleY = typeof o.scaleY === 'number' ? o.scaleY : 1
    const width = Math.max(1, Math.round((typeof o.width === 'number' ? o.width : 1) * scaleX))
    const height = Math.max(1, Math.round((typeof o.height === 'number' ? o.height : 1) * scaleY))
    const overflow = o.prototypeOverflow
    out.push({
      id,
      name: typeof o.name === 'string' ? o.name : 'Frame',
      width,
      height,
      left: typeof o.left === 'number' ? o.left : 0,
      top: typeof o.top === 'number' ? o.top : 0,
      devicePresetId: typeof o.devicePresetId === 'string' ? o.devicePresetId : undefined,
      deviceApparatus:
        o.deviceApparatus === 'phone' ||
        o.deviceApparatus === 'tablet' ||
        o.deviceApparatus === 'laptop' ||
        o.deviceApparatus === 'desktop'
          ? o.deviceApparatus
          : undefined,
      overflow:
        overflow === 'verticalScrolling' ||
        overflow === 'horizontalScrolling' ||
        overflow === 'both' ||
        overflow === 'noScrolling'
          ? overflow
          : 'noScrolling',
    })
  }
  return out
}

function overflowStyles(overflow: PrototypeOverflow) {
  switch (overflow) {
    case 'verticalScrolling':
      return { overflowX: 'hidden' as const, overflowY: 'auto' as const }
    case 'horizontalScrolling':
      return { overflowX: 'auto' as const, overflowY: 'hidden' as const }
    case 'both':
      return { overflowX: 'auto' as const, overflowY: 'auto' as const }
    default:
      return { overflowX: 'hidden' as const, overflowY: 'hidden' as const }
  }
}

function isDescendantOfFrame(canvas: FabricCanvas, obj: FabricObject, frameId: string) {
  let current: FabricObject | undefined = obj
  const guard = new Set<string>()
  while (current) {
    const parentId: string | null | undefined = (current as { parentId?: string | null }).parentId
    if (!parentId) return false
    if (parentId === frameId) return true
    if (guard.has(parentId)) return false
    guard.add(parentId)
    current = canvas.getObjects().find((o) => (o as { objectId?: string }).objectId === parentId)
  }
  return false
}

export default function PrototypePlayer({
  pages,
  pageId,
  frameId,
  flowId,
  variables,
  prototypeFlows,
}: Props) {
  const hostRef = useRef<HTMLCanvasElement | null>(null)
  const fabricRef = useRef<FabricCanvas | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [runtime, setRuntime] = useState<RuntimeState>(() =>
    createInitialRuntimeState(frameId, variables)
  )
  const [fade, setFade] = useState(1)
  const [viewportSize, setViewportSize] = useState({ w: 0, h: 0 })

  const page = useMemo(
    () => pages.find((p) => p.id === pageId) ?? pages[0],
    [pages, pageId]
  )

  const frames = useMemo(
    () => (page ? framesFromJson(page.fabricJson) : []),
    [page]
  )

  const flow = prototypeFlows.find((f) => f.id === flowId)

  const startFrameId = useMemo(() => {
    if (flow?.startFrameId && frames.some((m) => m.id === flow.startFrameId)) {
      return flow.startFrameId
    }
    if (frameId && frames.some((m) => m.id === frameId)) return frameId
    return frames[0]?.id ?? ''
  }, [flow?.startFrameId, frameId, frames])

  useEffect(() => {
    if (!startFrameId) {
      if (page && frames.length === 0) setError('No frames found on this page.')
      return
    }
    setRuntime(createInitialRuntimeState(startFrameId, variables))
  }, [startFrameId, variables, page, frames.length])

  const activeFrame = frames.find((f) => f.id === runtime.currentFrameId) ?? frames[0]
  const preset = getDevicePreset(activeFrame?.devicePresetId)
  const apparatus = activeFrame?.deviceApparatus ?? preset?.apparatus ?? 'desktop'
  const notch = preset?.notch ?? (apparatus === 'laptop' || apparatus === 'phone')

  const showFrame = useCallback((canvas: FabricCanvas, meta: FrameMeta | undefined) => {
    if (!meta) return
    for (const obj of canvas.getObjects()) {
      const id = (obj as { objectId?: string }).objectId
      const isActiveFrame = id === meta.id
      const show = isActiveFrame || isDescendantOfFrame(canvas, obj, meta.id)
      obj.set({
        visible: show,
        selectable: false,
        evented: show && !isActiveFrame,
        hasControls: false,
        hasBorders: false,
      })
    }
    canvas.setDimensions({ width: meta.width, height: meta.height })
    canvas.setViewportTransform([1, 0, 0, 1, -meta.left, -meta.top])
    canvas.selection = false
    canvas.skipTargetFind = false
    canvas.requestRenderAll()
  }, [])

  // Init Fabric once chrome + canvas host are mounted. Re-init when apparatus
  // changes because DeviceChrome remounts the host <canvas>.
  useEffect(() => {
    if (!hostRef.current || !page || !activeFrame || error) return
    let disposed = false
    registerCanvasCustomProperties()
    setReady(false)

    const canvas = new FabricCanvas(hostRef.current, {
      selection: false,
      renderOnAddRemove: true,
    })
    fabricRef.current = canvas
    const initialMeta = activeFrame

    void (async () => {
      try {
        await canvas.loadFromJSON(page.fabricJson)
        if (disposed) return
        rehydrateCanvasObjects(canvas)
        showFrame(canvas, initialMeta)
        setReady(true)
      } catch (e) {
        if (!disposed) setError(e instanceof Error ? e.message : 'Failed to load prototype')
      }
    })()

    return () => {
      disposed = true
      canvas.dispose()
      fabricRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only remount chrome/page
  }, [page, apparatus, error, showFrame])

  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas || !activeFrame || !ready) return
    setFade(0)
    const t = window.setTimeout(() => {
      showFrame(canvas, activeFrame)
      setFade(1)
    }, 16)
    return () => window.clearTimeout(t)
  }, [runtime.currentFrameId, activeFrame, showFrame, ready])

  const runInteractions = useCallback(
    (list: PrototypeInteraction[]) => {
      if (!list.length) return
      const actions = list.map((i) => i.action)
      setRuntime((prev) => {
        const { state, sideEffects } = applyActions(prev, actions)
        for (const effect of sideEffects) {
          if (effect.type === 'openLink' && effect.url) {
            window.open(effect.url, effect.newTab === false ? '_self' : '_blank')
          }
          if (effect.type === 'scrollTo' && effect.targetObjectId && scrollRef.current) {
            const canvas = fabricRef.current
            const target = canvas
              ?.getObjects()
              .find((o) => (o as { objectId?: string }).objectId === effect.targetObjectId)
            if (target && activeFrame) {
              const top = (target.top ?? 0) - activeFrame.top
              scrollRef.current.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
            }
          }
        }
        return state
      })
    },
    [activeFrame]
  )

  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas || !activeFrame || !ready) return
    const frameObj = canvas
      .getObjects()
      .find((o) => (o as { objectId?: string }).objectId === activeFrame.id)
    if (!frameObj) return
    const delays = interactionsForTrigger(getPrototypeInteractions(frameObj), 'afterDelay')
    const timers = delays.map((interaction) => {
      const ms =
        interaction.trigger.type === 'afterDelay' ? interaction.trigger.delayMs : 800
      return window.setTimeout(() => runInteractions([interaction]), ms)
    })
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [activeFrame, runtime.currentFrameId, runInteractions, ready])

  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas || !ready) return

    const onMouseDown = (opt: { target?: FabricObject | null }) => {
      const target = opt.target
      if (!target) return
      runInteractions([
        ...interactionsForTrigger(getPrototypeInteractions(target), 'onClick'),
        ...interactionsForTrigger(getPrototypeInteractions(target), 'whilePressing'),
      ])
    }
    const onMouseOver = (opt: { target?: FabricObject | null }) => {
      const target = opt.target
      if (!target) return
      runInteractions([
        ...interactionsForTrigger(getPrototypeInteractions(target), 'mouseEnter'),
        ...interactionsForTrigger(getPrototypeInteractions(target), 'whileHovering'),
      ])
    }
    const onMouseOut = (opt: { target?: FabricObject | null }) => {
      const target = opt.target
      if (!target) return
      runInteractions(interactionsForTrigger(getPrototypeInteractions(target), 'mouseLeave'))
    }
    const onKey = (e: KeyboardEvent) => {
      for (const obj of canvas.getObjects()) {
        if (!obj.visible) continue
        const keys = getPrototypeInteractions(obj).filter(
          (i) => i.trigger.type === 'key' && i.trigger.key === e.key
        )
        if (keys.length) runInteractions(keys)
      }
    }

    canvas.on('mouse:down', onMouseDown)
    canvas.on('mouse:over', onMouseOver)
    canvas.on('mouse:out', onMouseOut)
    window.addEventListener('keydown', onKey)
    return () => {
      canvas.off('mouse:down', onMouseDown)
      canvas.off('mouse:over', onMouseOver)
      canvas.off('mouse:out', onMouseOut)
      window.removeEventListener('keydown', onKey)
    }
  }, [ready, runInteractions])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const measure = () => {
      setViewportSize({ w: el.clientWidth, h: el.clientHeight })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const stageWidth = activeFrame?.width ?? 390
  const stageHeight = activeFrame?.height ?? 844
  const ox = overflowStyles(activeFrame?.overflow ?? 'noScrolling')
  const css = transitionCss(runtime.transition)

  const chromeOuter = estimateChromeOuterSize(apparatus, stageWidth, stageHeight)
  const pad = 32
  const availW = Math.max(0, viewportSize.w - pad * 2)
  const availH = Math.max(0, viewportSize.h - pad * 2)
  const fitScale =
    availW > 0 && availH > 0
      ? Math.min(1, availW / chromeOuter.width, availH / chromeOuter.height)
      : 1

  return (
    <div
      className="relative flex h-screen w-screen flex-col"
      style={{ background: '#6b7280', color: '#111' }}
    >
      <header
        className="flex shrink-0 items-center gap-3 px-4 py-2 text-sm text-white"
        style={{ background: 'rgba(0,0,0,0.35)' }}
      >
        <Link href="/playground" className="rounded px-2 py-1 hover:bg-white/10">
          ← Back to editor
        </Link>
        <span className="opacity-80">
          {activeFrame?.name ?? 'Prototype'}
          {page ? ` · ${page.name}` : ''}
        </span>
        {fitScale < 0.999 && (
          <span className="ml-auto text-xs opacity-60">{Math.round(fitScale * 100)}%</span>
        )}
      </header>

      <div
        ref={viewportRef}
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-8"
      >
        {error ? (
          <p className="rounded bg-black/40 px-4 py-3 text-white">{error}</p>
        ) : !activeFrame ? (
          <p className="text-white/80">Loading prototype…</p>
        ) : (
          <div
            style={{
              width: chromeOuter.width * fitScale,
              height: chromeOuter.height * fitScale,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: chromeOuter.width,
                height: chromeOuter.height,
                transform: `scale(${fitScale})`,
                transformOrigin: 'top left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <DeviceChrome
                apparatus={apparatus}
                width={stageWidth}
                height={stageHeight}
                notch={notch}
                overflowX={ox.overflowX}
                overflowY={ox.overflowY}
              >
                <div
                  ref={scrollRef}
                  style={{
                    width: stageWidth,
                    height: stageHeight,
                    overflowX: ox.overflowX,
                    overflowY: ox.overflowY,
                    opacity: ready ? fade : 0.3,
                    ...css,
                  }}
                >
                  <canvas ref={hostRef} />
                </div>
              </DeviceChrome>
            </div>
          </div>
        )}
      </div>

      {runtime.overlays.map((overlay, index) => {
        const meta = frames.find((f) => f.id === overlay.frameId)
        if (!meta || !page) return null
        const overlayOuter = { width: meta.width, height: meta.height }
        const overlayScale =
          availW > 0 && availH > 0
            ? Math.min(1, (availW * 0.9) / overlayOuter.width, (availH * 0.85) / overlayOuter.height)
            : 1
        return (
          <div
            key={`${overlay.frameId}-${index}`}
            className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-black/40"
            onClick={() =>
              setRuntime((prev) => applyActions(prev, [{ type: 'closeOverlay' }]).state)
            }
          >
            <div
              className="overflow-hidden bg-white shadow-2xl"
              style={{
                width: meta.width * overlayScale,
                height: meta.height * overlayScale,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  width: meta.width,
                  height: meta.height,
                  transform: `scale(${overlayScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <OverlayFrameView page={page} meta={meta} />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function OverlayFrameView({ page, meta }: { page: PlaygroundPage; meta: FrameMeta }) {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!ref.current) return
    let disposed = false
    registerCanvasCustomProperties()
    const canvas = new FabricCanvas(ref.current, { selection: false })
    void (async () => {
      try {
        await canvas.loadFromJSON(page.fabricJson)
        if (disposed) return
        rehydrateCanvasObjects(canvas)
        for (const obj of canvas.getObjects()) {
          const id = (obj as { objectId?: string }).objectId
          const isRoot = id === meta.id
          const show = isRoot || isDescendantOfFrame(canvas, obj, meta.id)
          obj.set({
            visible: show,
            selectable: false,
            evented: false,
            hasControls: false,
            hasBorders: false,
          })
        }
        canvas.setDimensions({ width: meta.width, height: meta.height })
        canvas.setViewportTransform([1, 0, 0, 1, -meta.left, -meta.top])
        canvas.requestRenderAll()
      } catch {
        /* ignore */
      }
    })()
    return () => {
      disposed = true
      canvas.dispose()
    }
  }, [page, meta])

  return <canvas ref={ref} />
}

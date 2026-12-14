'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BoxSelect, ChevronDown, PanelLeftClose, PanelLeft, CirclePlusIcon } from 'lucide-react'
import FabricPreviewIcon from '@/components/fabric/FabricPreviewIcon'
import { getComponentDescription } from '@/components/fabric-helper/diagramwiz/descriptions'
import { FAMILY_LABELS } from '@/components/fabric-helper/diagramwiz/types'
import {
  listActiveSamples,
  SAMPLE_FAMILY_TO_ID,
  type DiagramSample,
} from '@/components/fabric-helper/diagramwiz/load-sample'
import type { ComponentDef, FamilyId } from '@/components/fabric-helper/diagramwiz/registry'
import {
  DEFAULT_CONTAINER_ID,
  DEFAULT_SHAPE_ID,
  TOOLBAR_CONTAINERS,
  TOOLBAR_SHAPES,
  connectorsForFamily,
  libraryLabel,
  readEnabledLibraries,
  specificPaletteItems,
  type DiagramPanelMode,
} from './diagram-chrome-model'
import { IconButton } from '@/components/ui/icon-button'
import DiagramToolPopup from './DiagramToolPopup'
import DiagramLibraryDialog from './DiagramLibraryDialog'
import { ArrowElbowLeftIcon, RectangleIcon } from '@phosphor-icons/react'

const ICON_SIZE = 40
const PREVIEW_SIZE = 128
const COLLAPSED_KEY = 'diagram.sidebarCollapsed'
const COLLAPSED_SECTIONS_KEY = 'diagram.collapsedSections'

type StripKind = 'shape' | 'container' | 'arrows' | null

type HoverItem = {
  id: string
  label: string
  description: string
  fallbackDef?: ComponentDef
  top: number
}

type Props = {
  panelMode: DiagramPanelMode
  activeSpecificFamily: FamilyId
  onSpecificFamilyChange: (family: FamilyId) => void
  onAddShape: (id: string) => void
  onPickConnector: (id: string) => void
  onLoadTemplate: (sampleId: string) => void
  onCloseTemplates?: () => void
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
  activeShapeId?: string
  activeContainerId?: string
  activeConnectorId?: string
  onActiveShapeChange?: (id: string) => void
  onActiveContainerChange?: (id: string) => void
}

export function readSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export function writeSidebarCollapsed(collapsed: boolean) {
  if (typeof window === 'undefined') return
  localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0')
}

function readCollapsedSections(): Set<FamilyId> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(COLLAPSED_SECTIONS_KEY)
    if (!raw) return new Set()
    return new Set(JSON.parse(raw) as FamilyId[])
  } catch {
    return new Set()
  }
}

function writeCollapsedSections(ids: Set<FamilyId>) {
  if (typeof window === 'undefined') return
  localStorage.setItem(COLLAPSED_SECTIONS_KEY, JSON.stringify([...ids]))
}

function SymbolHoverCard({ item }: { item: HoverItem }) {
  const maxTop =
    typeof window === 'undefined' ? item.top : Math.max(72, window.innerHeight - 220)
  const top = Math.max(72, Math.min(item.top, maxTop))
  return (
    <div
      className="fiGlass fiDiagramHoverPreview"
      role="tooltip"
      style={{ top }}
    >
      <div className="fiDiagramHoverPreviewArt">
        <FabricPreviewIcon
          id={item.id}
          fallbackDef={item.fallbackDef}
          size={PREVIEW_SIZE}
          alt={item.label}
          mode="relative"
          fill
        />
      </div>
      <div className="fiDiagramHoverPreviewBody">
        <p className="fiDiagramHoverPreviewName">{item.label}</p>
        <p className="fiDiagramHoverPreviewDesc">{item.description}</p>
      </div>
    </div>
  )
}

function SymbolButton({
  item,
  active,
  onPick,
  onHover,
  onLeave,
}: {
  item: ComponentDef
  active: boolean
  onPick: (id: string) => void
  onHover: (item: HoverItem, el: HTMLElement) => void
  onLeave: () => void
}) {
  const description = getComponentDescription(item.id, item.description || item.label)
  return (
    <button
      type="button"
      className={active ? 'fiDiagramSymbolBtn isActive' : 'fiDiagramSymbolBtn'}
      aria-label={item.label}
      onClick={() => onPick(item.id)}
      onPointerEnter={(e) =>
        onHover(
          {
            id: item.id,
            label: item.label,
            description,
            fallbackDef: item,
            top: e.currentTarget.getBoundingClientRect().top,
          },
          e.currentTarget,
        )
      }
      onPointerLeave={onLeave}
      onFocus={(e) =>
        onHover(
          {
            id: item.id,
            label: item.label,
            description,
            fallbackDef: item,
            top: e.currentTarget.getBoundingClientRect().top,
          },
          e.currentTarget,
        )
      }
      onBlur={onLeave}
    >
      <span className="fiDiagramSymbolIcon">
        <FabricPreviewIcon
          id={item.id}
          fallbackDef={item}
          size={ICON_SIZE}
          mode="relative"
        />
      </span>
      {item.variants && item.variants.length > 0 ? (
        <span className="fiDiagramSymbolBadge" aria-hidden>
          [{item.variants.length}]
        </span>
      ) : null}
    </button>
  )
}

function samplesForLibraries(enabled: FamilyId[]): DiagramSample[] {
  const allowed = new Set<FamilyId>(['shared', ...enabled])
  return listActiveSamples().filter((s) => {
    const fid = SAMPLE_FAMILY_TO_ID[s.family]
    return fid && allowed.has(fid)
  })
}

function AccordionSection({
  label,
  collapsed,
  onToggleCollapsed,
  items,
  activeId,
  onPick,
  onActivate,
  onHover,
  onLeave,
}: {
  label: string
  collapsed: boolean
  onToggleCollapsed: () => void
  items: ComponentDef[]
  activeId: string | null
  onPick: (id: string) => void
  onActivate: () => void
  onHover: (item: HoverItem, el: HTMLElement) => void
  onLeave: () => void
}) {
  return (
    <section className="fiDiagramFloatSection">
      <button
        type="button"
        className="fiDiagramSectionHead"
        aria-expanded={!collapsed}
        onClick={() => {
          onActivate()
          onToggleCollapsed()
        }}
      >
        <span className="fiDiagramSectionTitle">{label}</span>
        <ChevronDown size={14} className={collapsed ? 'fiDiagramSectionChevron isCollapsed' : 'fiDiagramSectionChevron'} />
      </button>

      {!collapsed ? (
        items.length === 0 ? (
          <p className="fiDiagramFloatHint">No symbols in this family.</p>
        ) : (
          <div className="fiDiagramSymbolGrid">
            {items.map((item) => (
              <SymbolButton
                key={item.id}
                item={item}
                active={activeId === item.id}
                onHover={onHover}
                onLeave={onLeave}
                onPick={(id) => {
                  onActivate()
                  onPick(id)
                }}
              />
            ))}
          </div>
        )
      ) : null}
    </section>
  )
}

export default function DiagramFloatingPalette({
  panelMode,
  activeSpecificFamily,
  onSpecificFamilyChange,
  onAddShape,
  onPickConnector,
  onLoadTemplate,
  onCloseTemplates,
  collapsed,
  onCollapsedChange,
  activeShapeId = DEFAULT_SHAPE_ID,
  activeContainerId = DEFAULT_CONTAINER_ID,
  activeConnectorId,
  onActiveShapeChange,
  onActiveContainerChange,
}: Props) {
  const [enabled, setEnabled] = useState<FamilyId[]>(() => readEnabledLibraries())
  const [query, setQuery] = useState('')
  const [sectionCollapsed, setSectionCollapsed] = useState<Set<FamilyId>>(() =>
    readCollapsedSections(),
  )
  const [openStrip, setOpenStrip] = useState<StripKind>(null)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [hoverItem, setHoverItem] = useState<HoverItem | null>(null)
  const hoverClearRef = useRef<number | null>(null)

  const connectors = useMemo(
    () => connectorsForFamily(activeSpecificFamily),
    [activeSpecificFamily],
  )

  useEffect(() => {
    if (!enabled.includes(activeSpecificFamily) && enabled[0]) {
      onSpecificFamilyChange(enabled[0])
    }
  }, [enabled, activeSpecificFamily, onSpecificFamilyChange])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null
      if (t?.closest?.('.fiDiagramPaletteStrip, .fiDiagramToolPopup')) return
      setOpenStrip(null)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  useEffect(() => {
    return () => {
      if (hoverClearRef.current) window.clearTimeout(hoverClearRef.current)
    }
  }, [])

  const toggleSection = useCallback((family: FamilyId) => {
    setSectionCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(family)) next.delete(family)
      else next.add(family)
      writeCollapsedSections(next)
      return next
    })
  }, [])

  const onSymbolHover = useCallback((item: HoverItem) => {
    if (hoverClearRef.current) {
      window.clearTimeout(hoverClearRef.current)
      hoverClearRef.current = null
    }
    setHoverItem(item)
  }, [])

  const onSymbolLeave = useCallback(() => {
    if (hoverClearRef.current) window.clearTimeout(hoverClearRef.current)
    hoverClearRef.current = window.setTimeout(() => setHoverItem(null), 80)
  }, [])

  const templates = useMemo(() => samplesForLibraries(enabled), [enabled])
  const needle = query.trim().toLowerCase()

  const pickShape = (id: string) => {
    onActiveShapeChange?.(id)
    setOpenStrip(null)
    onAddShape(id)
  }

  const pickContainer = (id: string) => {
    onActiveContainerChange?.(id)
    setOpenStrip(null)
    onAddShape(id)
  }

  const pickArrow = (id: string) => {
    setOpenStrip(null)
    onPickConnector(id)
  }

  if (collapsed) {
    return (
      <div
        className="fiGlass fiDiagramFloat fiDiagramFloatRail"
        role="complementary"
        aria-label="Diagram libraries"
      >
        <button
          type="button"
          className="fiDiagramFloatRailBtn"
          title="Expand sidebar"
          aria-label="Expand sidebar"
          onClick={() => onCollapsedChange(false)}
        >
          <PanelLeft size={18} />
        </button>
        <div className="fiDiagramFloatRailLangs" role="tablist" aria-label="Enabled libraries">
          {enabled.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeSpecificFamily === id}
              className={
                activeSpecificFamily === id
                  ? 'fiDiagramFloatRailLang fiDiagramFloatRailLangActive'
                  : 'fiDiagramFloatRailLang'
              }
              title={libraryLabel(id)}
              onClick={() => {
                onSpecificFamilyChange(id)
                if (panelMode === 'templates') onCloseTemplates?.()
              }}
            >
              {libraryLabel(id).slice(0, 1)}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (panelMode === 'templates') {
    return (
      <div className="fiGlass fiDiagramFloat" role="complementary" aria-label="Templates">
        <div className="fiDiagramFloatHeader">
          <p className="fiDiagramFloatTitle">Templates</p>
          <div className="fiDiagramFloatHeaderActions">
            <button type="button" className="fiDiagramFloatLink" onClick={onCloseTemplates}>
              Back to symbols
            </button>
            <button
              type="button"
              className="fiDiagramFloatCollapseBtn"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              onClick={() => onCollapsedChange(true)}
            >
              <PanelLeftClose size={16} />
            </button>
          </div>
        </div>
        <div className="fiDiagramFloatScroll">
          {templates.length === 0 ? (
            <p className="fiDiagramFloatHint">No templates for enabled libraries.</p>
          ) : (
            templates.map((sample) => (
              <button
                key={sample.sampleId}
                type="button"
                className="fiDiagramTemplateCard"
                onClick={() => onLoadTemplate(sample.sampleId)}
                title={sample.description ?? sample.title}
              >
                <div className="fiDiagramTemplatePreview">
                  <FabricPreviewIcon
                    id={sample.nodes?.[0]?.component ?? 'flow.process'}
                    size={48}
                  />
                </div>
                <div className="fiDiagramTemplateMeta">
                  <span className="fiDiagramTemplateName">{sample.title}</span>
                  <span className="fiDiagramTemplateFamily">
                    {FAMILY_LABELS[SAMPLE_FAMILY_TO_ID[sample.family] ?? 'flow'] ?? sample.family}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className="fiGlass fiDiagramFloat"
      role="complementary"
      aria-label="Diagram symbols"
    >
      <div className="fiDiagramFloatHeader">
        <p className="fiDiagramFloatTitle">Shapes</p>
        <button
          type="button"
          className="fiDiagramFloatCollapseBtn"
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          onClick={() => onCollapsedChange(true)}
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      <div className="fiDiagramPaletteStrip">
        <div className="fiDiagramPaletteTools">
          <div className="fiDiagramPaletteTool">
            <IconButton
              layout="stack"
              label="Shape"
              icon={<RectangleIcon size={18} />}
              active={openStrip === 'shape'}
              aria-expanded={openStrip === 'shape'}
              aria-haspopup="listbox"
              onClick={() => setOpenStrip((s) => (s === 'shape' ? null : 'shape'))}
            />
          </div>
          <div className="fiDiagramPaletteTool">
            <IconButton
              layout="stack"
              label="Container"
              icon={<BoxSelect size={18} />}
              active={openStrip === 'container'}
              aria-expanded={openStrip === 'container'}
              aria-haspopup="listbox"
              onClick={() => setOpenStrip((s) => (s === 'container' ? null : 'container'))}
            />
          </div>
          <div className="fiDiagramPaletteTool">
            <IconButton
              layout="stack"
              label="Arrow"
              icon={<ArrowElbowLeftIcon size={18} />}
              active={openStrip === 'arrows'}
              aria-expanded={openStrip === 'arrows'}
              aria-haspopup="listbox"
              onClick={() => setOpenStrip((s) => (s === 'arrows' ? null : 'arrows'))}
            />
          </div>
        </div>

        {openStrip === 'shape' ? (
          <DiagramToolPopup
            className="fiDiagramPalettePopup"
            label="Shapes"
            items={TOOLBAR_SHAPES}
            activeId={activeShapeId}
            onPick={pickShape}
          />
        ) : null}
        {openStrip === 'container' ? (
          <DiagramToolPopup
            className="fiDiagramPalettePopup"
            label="Containers"
            items={TOOLBAR_CONTAINERS}
            activeId={activeContainerId}
            onPick={pickContainer}
          />
        ) : null}
        {openStrip === 'arrows' ? (
          <DiagramToolPopup
            className="fiDiagramPalettePopup"
            label="Arrows"
            kind="connector"
            items={connectors.map((c) => ({
              id: c.id,
              label: c.label,
            }))}
            activeId={activeConnectorId ?? connectors[0]?.id ?? ''}
            onPick={pickArrow}
          />
        ) : null}
      </div>

      <div className="fiDiagramSearchRow">
        <label className="fiDiagramSearch">
          <input
            type="search"
            value={query}
            aria-label="Search symbols"
            placeholder="Search shapes"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="fiDiagramMoreBtn"
          onClick={() => setLibraryOpen(true)}
        >
          <CirclePlusIcon size={12} />
          More
        </button>
      </div>

      <div className="fiDiagramFloatScroll">
        {enabled.map((familyId) => {
          const items = specificPaletteItems(familyId).filter((item) => {
            if (!needle) return true
            const description = getComponentDescription(item.id, item.description || item.label)
            return (
              item.label.toLowerCase().includes(needle) ||
              item.id.toLowerCase().includes(needle) ||
              description.toLowerCase().includes(needle)
            )
          })
          if (needle && items.length === 0) return null
          return (
            <AccordionSection
              key={familyId}
              label={libraryLabel(familyId)}
              collapsed={!needle && sectionCollapsed.has(familyId)}
              onToggleCollapsed={() => toggleSection(familyId)}
              items={items}
              activeId={null}
              onPick={onAddShape}
              onActivate={() => onSpecificFamilyChange(familyId)}
              onHover={onSymbolHover}
              onLeave={onSymbolLeave}
            />
          )
        })}
      </div>

      {hoverItem ? <SymbolHoverCard item={hoverItem} /> : null}

      <DiagramLibraryDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        enabled={enabled}
        onApply={setEnabled}
      />
    </div>
  )
}

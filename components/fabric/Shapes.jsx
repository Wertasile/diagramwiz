'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { paletteSections } from '@/components/fabric-helper/diagramwiz/registry'
import { getComponentDescription } from '@/components/fabric-helper/diagramwiz/descriptions'
import { FAMILY_LABELS } from '@/components/fabric-helper/diagramwiz/types'
import {
  SAMPLE_FAMILY_TO_ID,
  listActiveSamples,
} from '@/components/fabric-helper/diagramwiz/load-sample'
import {
  DEFAULT_ICON,
  GEOMETRY_ICONS,
  resolveDiagramIcon,
} from '@/components/fabric-helper/diagramwiz/icons'
import FabricPreviewIcon from './FabricPreviewIcon'
import styles from './shapes.module.css'
import { HomeIcon, LogOutIcon, SettingsIcon, SaveIcon, PrinterIcon, PanelsTopLeftIcon } from 'lucide-react'
import {
  DIAGRAM_CATEGORY,
  DIAGRAM_CATEGORY_LABELS,
  DIAGRAM_SYMBOLS,
  toSymbolKey,
} from '../fabric-helper/diagram-node-library'


const MENUS = [
  {id: 'home', name: 'Home', icon: <div><HomeIcon strokeWidth={1.5} /></div>},
  {id: 'uml', name: 'UML', icon: <div>UML</div>},
  {id: 'c4', name: 'C4', icon: <div>C4</div>},
  {id: 'erd', name: 'ERD', icon: <div>ERD</div>},
  {id: 'math', name: 'Math', icon: <div>Math</div>},
  {id: 'ux', name: 'UX', icon: <div>UX</div>},
  {id: 'tree', name: 'Tree', icon: <div>Tree</div>},
]

const BOTTOM_MENUS = [
  {id: 'save', name: 'Save', icon: <div><SaveIcon strokeWidth={1.5} /></div>},
  {id: 'print', name: 'Print', icon: <div><PrinterIcon strokeWidth={1.5} /></div>},
  {id: 'settings', name: 'Settings', icon: <div><SettingsIcon strokeWidth={1.5} /></div>},
]


const SHAPE_ITEMS = [
  { id: 'rectangle', name: 'Rectangle', icon: GEOMETRY_ICONS.rect, searchText: 'rectangle shape' },
  { id: 'circle', name: 'Circle', icon: GEOMETRY_ICONS.circle, searchText: 'circle shape' },
  { id: 'triangle', name: 'Triangle', icon: GEOMETRY_ICONS.triangle, searchText: 'triangle shape' },
  {
    id: 'line',
    name: 'Line',
    icon: GEOMETRY_ICONS.line,
    searchText: 'line shape',
  },
  {
    id: 'textbox',
    name: 'Text',
    icon: GEOMETRY_ICONS.text,
    searchText: 'text textbox',
  },
]

const DIAGRAM_SECTIONS = paletteSections().map((section) => ({
  id: section.id,
  title: section.title,
  items: section.items.map((def) => ({
    id: def.id,
    name: def.label,
    icon: resolveDiagramIcon(def),
    description: def.description || getComponentDescription(def.id, def.label),
    searchText: `${def.label} ${def.id} ${section.title}`.toLowerCase(),
    kind: def.kind,
  })),
}))

const DEFAULT_OPEN = new Set([
  'shapes',
  'flowchart',
  'class',
  'sequence',
  'state',
  'useCase',
  'mindmap',
  'architecture',
  'block',
  'c4',
  'entityRelationship',
  'venn',
  'xy',
  'userJourney',
  'treeView',
  'treemap',
])

// function to filter the shapes and diagrams
function matchesQuery(item, query) {
  if (!query) return true
  const hay = item.searchText || `${item.name} ${item.id}`.toLowerCase()
  return hay.includes(query)
}

// ------------------- THIS IS THE HOVER MENU ------------------- //
function HoverPreview({ item, pinned, panelRef }) {
  if (!item) return null
  return (
    <div
      ref={panelRef}
      className={`fiGlass ${styles.hoverPreview}`}
      data-pinned={pinned ? 'true' : 'false'}
      role="tooltip"
    >
      <div className={styles.hoverPreviewArt}>
        <FabricPreviewIcon
          id={item.id}
          fallbackDef={item.fallbackDef}
          size={128}
          alt={item.name}
        />
      </div>
      <div className={styles.hoverPreviewBody}>
        <div className={styles.hoverPreviewName}>{item.name}</div>
        <p className={styles.hoverPreviewDesc}>{item.description || item.name}</p>
        {pinned ? (
          <p className={styles.hoverPreviewHint}>Pinned — release Option to unpin</p>
        ) : (
          <p className={styles.hoverPreviewHint}>Hold Option to pin</p>
        )}
      </div>
    </div>
  )
}



function ShapeSidebar({ onAddShape, onLoadTemplate }) {
  const [query, setQuery] = useState('')
  const [selectedMenu, setSelectedMenu] = useState("home")
  const [selectedBottomMenu, setSelectedBottomMenu] = useState(null)
  const [openSections, setOpenSections] = useState(() => new Set(DEFAULT_OPEN))
  const [hoverItem, setHoverItem] = useState(null)
  const [pinned, setPinned] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const altHeld = useRef(false)
  const panelRef = useRef(null)

  const normalisedQuery = query.trim().toLowerCase()
  const searching = normalisedQuery.length > 0

  const filteredShapes = useMemo(
    () => SHAPE_ITEMS.filter((item) => matchesQuery(item, normalisedQuery)),
    [normalisedQuery]
  )

  const filteredDiagrams = useMemo(
    () =>
      DIAGRAM_SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter((item) => matchesQuery(item, normalisedQuery)),
      })).filter((section) => section.items.length > 0),
    [normalisedQuery]
  )

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Alt') {
        altHeld.current = true
        if (hoverItem) setPinned(true)
      }
    }
    const onKeyUp = (e) => {
      if (e.key === 'Alt') {
        altHeld.current = false
        setPinned(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [hoverItem])

  const isOpen = (sectionId) => searching || openSections.has(sectionId)

  const toggleSection = (sectionId) => {
    if (searching) return
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(sectionId)) next.delete(sectionId)
      else next.add(sectionId)
      return next
    })
  }

  const showHover = (item) => {
    if (pinned && altHeld.current) return
    setHoverItem(item)
    if (altHeld.current) setPinned(true)
  }

  const hideHover = () => {
    if (pinned && altHeld.current) return
    setHoverItem(null)
  }
  
  // FUNCTION TO RENDER THE ITEMS IN THE SECTIONS
  const renderItems = (items) =>
    items.map((item) => (
      <button
        key={item.id}
        type="button"
        className={styles.shapesItem}
        onClick={() => onAddShape?.(item.id)}
        onMouseEnter={() => showHover(item)}
        onMouseLeave={hideHover}
        onFocus={() => showHover(item)}
        onBlur={hideHover}
        title={item.kind === 'K' ? `Next connector: ${item.name}` : `Add ${item.name}`}
      >
        <div className={styles.shapesItemIcon}>
          <FabricPreviewIcon
            id={item.id}
            fallbackDef={item.fallbackDef}
            size={64}
            alt={item.name}
          />
        </div>
        <span className={styles.shapesItemName}>{item.name}</span>
      </button>
    ))

  // Renders each diagram pack under a menu category (e.g. UML → Class, Sequence, …)
  const renderSection = (diagramType) => {
    const packs = DIAGRAM_CATEGORY[diagramType] ?? []

    return packs.map((diagramId) => {
      const symbols = DIAGRAM_SYMBOLS[diagramId]
      if (!symbols) return null

      const title = DIAGRAM_CATEGORY_LABELS[diagramId] ?? diagramId
      const items = Object.entries(symbols)
        .map(([symbolId, def]) => ({
          id: toSymbolKey(diagramId, symbolId),
          name: def.label || symbolId,
          fallbackDef: def,
          description: def.label || symbolId,
          searchText: `${def.label || ''} ${symbolId} ${title}`.toLowerCase(),
        }))
        .filter((item) => matchesQuery(item, normalisedQuery))

      if (searching && items.length === 0) return null

      return (
        <section key={diagramId} className={`${styles.shapesSection} border-b pb-4`} style={{ borderColor: 'var(--fi-hairline)' }}>
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {title}
          </h3>
          <div className={styles.shapesGrid}>{renderItems(items)}</div>
        </section>
      )
    })
  }


  return (
    <aside className={styles.shapesContainer}>
      {/* LEFT SIDE OF THE SHAPES SIDEBAR*/}
      <div className={styles.shapesNav}>
        <div className="flex flex-col">
          {MENUS.map((menu) => (
            <button 
              key={menu.id} 
              type="button" 
              className={`flex items-center justify-center cursor-pointer hover:bg-foreground px-4 py-4 transition-all duration-300 ${selectedMenu === menu.id ? 'bg-foreground text-background' : 'text-muted-foreground'}`} 
              onClick={() => setSelectedMenu(menu.id)}
            >
              {menu.icon}
            </button>
          ))}
        </div>
        <div className="flex flex-col">
          <button
            type="button"
            className={`flex items-center justify-center cursor-pointer hover:bg-foreground px-4 py-4 transition-all duration-300 ${selectedBottomMenu === 'templates' ? 'bg-foreground text-background' : 'text-muted-foreground'}`}
            onClick={() => setTemplatesOpen(true)}
          >
            <div>
              <PanelsTopLeftIcon strokeWidth={1.5} />
            </div>
          </button>
          {BOTTOM_MENUS.map((menu) => (
            <button 
              key={menu.id} 
              type="button" 
              className={`flex items-center justify-center cursor-pointer hover:bg-foreground px-4 py-4 transition-all duration-300 ${selectedBottomMenu === menu.id ? 'bg-foreground text-background' : 'text-muted-foreground'}`} 
              onClick={() => setSelectedBottomMenu(menu.id)}
            >
              {menu.icon}
            </button>
          ))}
        </div>
      </div>

      {/* RIGHT SIDE OF THE SHAPES SIDEBAR*/}
      <div className={styles.shapesPanel}>
        <div className={styles.shapesScroll}>
          {selectedMenu === 'home' && renderSection('general')}
          {selectedMenu === 'uml' && renderSection('uml')}
          {selectedMenu === 'c4' && renderSection('c4')}
          {selectedMenu === 'erd' && renderSection('erd')}
          {selectedMenu === 'math' && renderSection('math')}
          {selectedMenu === 'ux' && renderSection('ux')}
          {selectedMenu === 'tree' && renderSection('tree')}
        </div>

        <HoverPreview item={hoverItem} pinned={pinned} panelRef={panelRef} />

      </div>
    </aside>
  )
}

export default ShapeSidebar
export { DEFAULT_ICON, GEOMETRY_ICONS }

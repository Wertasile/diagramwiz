import { Canvas, FabricObject, type Gradient } from 'fabric'
import type { ShapeGradient } from './sidebar/shape-gradient'
import React, { useState, useEffect } from 'react'
import CroppingSettings from './cropping/CroppingSettings'
import Cropping from './cropping/Cropping'
import { Switch } from '@/components/ui/switch'
import { setErasable } from '@/components/fabric-helper/erase-utils'
import {
  bakeFlowchartScale,
  getFlowchartShape,
  isFlowchartNode,
} from '@/components/fabric-helper/flowchart-node'
import { lockThemeColors } from '@/components/fabric-helper/theme-nodes'
import ColorField from './sidebar/ColorField'
import EffectsPanel, {
  applyEffectsToTarget,
  readEffectsState,
  type EffectsState,
} from './sidebar/EffectsPanel'
import { CodeIcon, DeviceMobileIcon, SelectionIcon, WindIcon } from '@phosphor-icons/react'
import BoundValueField from '@/components/playground/variables/BoundValueField'
import {
  getBoundVariableId,
  setPropertyBinding,
} from '@/components/playground/variables/bindings'
import type { DesignVariable } from '@/components/playground/variables/types'
import type { DesignComponent } from '@/components/playground/components/types'
import ComponentSection, { ComponentMark } from '@/components/playground/modes/design/ComponentSection'
import { FiField } from '@/components/ui/fi-field'

type SidebarProps = {
  canvas: Canvas
  refreshKey: number
  handleFramesUpdated: () => void
  variables?: DesignVariable[]
  components?: DesignComponent[]
  onComponentsChange?: (next: DesignComponent[]) => void
}

/** Appearance props live on the shape child for flowchart groups. */
const resolveStyleTarget = (object: FabricObject) =>
  isFlowchartNode(object) ? (getFlowchartShape(object) ?? object) : object

const defaultEffects = (): EffectsState => ({
  shadowEnabled: false,
  shadowColor: '#000000',
  shadowBlur: 12,
  shadowOffsetX: 0,
  shadowOffsetY: 8,
  innerShadow: false,
  blur: 0,
  cornerRadius: 0,
  angle: 0,
  supportsRadius: false,
})

const Sidebar = ({
  canvas,
  refreshKey,
  handleFramesUpdated,
  variables = [],
  components = [],
  onComponentsChange = () => {},
}: SidebarProps) => {
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null)

  const [left, setLeft] = useState(0)
  const [top, setTop] = useState(0)
  const [width, setWidth] = useState(0)
  const [height, setHeight] = useState(0)
  const [fillValue, setFillValue] = useState<unknown>('#000000')
  const [borderColor, setBorderColor] = useState('#000000')
  const [borderWidth, setBorderWidth] = useState(0)
  const [mode, setMode] = useState<'selection' | 'prototype' | 'motion' | 'code'>('selection')
  const [opacity, setOpacity] = useState(1)
  const [visible, setVisible] = useState(true)
  const [erasable, setErasableState] = useState(false)
  const [effects, setEffects] = useState<EffectsState>(defaultEffects)
  const [bindTick, setBindTick] = useState(0)

  const bind = (propKey: string, variableId: string | null) => {
    if (!selectedObject) return
    setPropertyBinding(selectedObject, propKey, variableId)
    setBindTick((n) => n + 1)
  }

  const boundId = (propKey: string) => {
    void bindTick
    if (!selectedObject) return undefined
    return getBoundVariableId(selectedObject, propKey)
  }

  useEffect(() => {
    const handleObjectSelection = (object: FabricObject | undefined) => {
      if (!object) {
        setSelectedObject(null)
        clearSettings()
        return
      }

      setSelectedObject(object)

      const styleTarget = resolveStyleTarget(object)
      const sizeSource = isFlowchartNode(object)
        ? (getFlowchartShape(object) ?? object)
        : object

      const scaledWidth = Math.round(sizeSource.getScaledWidth())
      const scaledHeight = Math.round(sizeSource.getScaledHeight())

      setLeft(Math.round(object.left ?? 0))
      setTop(Math.round(object.top ?? 0))
      setWidth(scaledWidth)
      setHeight(scaledHeight)
      setFillValue(styleTarget.fill ?? '#000000')
      setBorderColor(typeof styleTarget.stroke === 'string' ? styleTarget.stroke : '#000000')
      setBorderWidth(styleTarget.strokeWidth ?? 0)
      setOpacity(styleTarget.opacity ?? 1)
      setVisible(styleTarget.visible ?? true)
      setErasableState(Boolean(styleTarget.erasable))
      setEffects(readEffectsState(styleTarget))
      setEffects((prev) => ({
        ...prev,
        ...readEffectsState(styleTarget),
        angle: Math.round(object.angle ?? 0),
      }))
    }

    const clearSettings = () => {
      setLeft(0)
      setTop(0)
      setWidth(0)
      setHeight(0)
      setFillValue('#000000')
      setBorderColor('#000000')
      setBorderWidth(0)
      setOpacity(1)
      setVisible(true)
      setErasableState(false)
      setEffects(defaultEffects())
    }

    const onSelectionCreated = (e: { selected?: FabricObject[] }) => {
      handleObjectSelection(e.selected?.[0])
    }
    const onSelectionUpdated = (e: { selected?: FabricObject[] }) => {
      handleObjectSelection(e.selected?.[0])
    }
    const onSelectionCleared = () => {
      setSelectedObject(null)
      clearSettings()
    }
    const onObjectModified = (e: { target?: FabricObject }) => {
      handleObjectSelection(e.target)
    }
    const onObjectScaling = (e: { target?: FabricObject }) => {
      handleObjectSelection(e.target)
    }
    const onObjectMoving = (e: { target?: FabricObject }) => {
      handleObjectSelection(e.target)
    }

    canvas.on('selection:created', onSelectionCreated)
    canvas.on('selection:updated', onSelectionUpdated)
    canvas.on('selection:cleared', onSelectionCleared)
    canvas.on('object:modified', onObjectModified)
    canvas.on('object:scaling', onObjectScaling)
    canvas.on('object:moving', onObjectMoving)

    return () => {
      canvas.off('selection:created', onSelectionCreated)
      canvas.off('selection:updated', onSelectionUpdated)
      canvas.off('selection:cleared', onSelectionCleared)
      canvas.off('object:modified', onObjectModified)
      canvas.off('object:scaling', onObjectScaling)
      canvas.off('object:moving', onObjectMoving)
    }
  }, [canvas])

  const applyObjectChange = (updates: Record<string, unknown>) => {
    if (!selectedObject) return
    selectedObject.set(updates)
    selectedObject.setCoords()
    canvas.requestRenderAll()
  }

  const applyStyleChange = (updates: Record<string, unknown>, lockTheme = false) => {
    if (!selectedObject) return
    const target = resolveStyleTarget(selectedObject)
    const fill = updates.fill as { bindObject?: (object: FabricObject) => void } | undefined
    if (fill && typeof fill === 'object' && typeof fill.bindObject === 'function') {
      fill.bindObject(target)
    }
    target.set(updates)
    target.setCoords()
    if (lockTheme) lockThemeColors(target)
    if (isFlowchartNode(selectedObject)) {
      selectedObject.setCoords()
      selectedObject.dirty = true
    }
    canvas.requestRenderAll()
  }

  const resizeFlowchartAxis = (axis: 'width' | 'height', value: number) => {
    if (!selectedObject || !isFlowchartNode(selectedObject)) return
    const shape = getFlowchartShape(selectedObject)
    if (!shape) return

    const safe = Math.max(1, value)
    if (axis === 'width') {
      const current = shape.getScaledWidth()
      if (current > 0) {
        shape.set({ scaleX: (shape.scaleX || 1) * (safe / current) })
      }
      setWidth(safe)
    } else {
      const current = shape.getScaledHeight()
      if (current > 0) {
        shape.set({ scaleY: (shape.scaleY || 1) * (safe / current) })
      }
      setHeight(safe)
    }

    bakeFlowchartScale(selectedObject)
    selectedObject.setCoords()
    canvas.fire('object:modified', { target: selectedObject })
    canvas.requestRenderAll()
  }

  const handleLeftChange = (value: number) => {
    setLeft(value)
    applyObjectChange({ left: value })
  }

  const handleTopChange = (value: number) => {
    setTop(value)
    applyObjectChange({ top: value })
  }

  const handleWidthChange = (value: number) => {
    if (selectedObject && isFlowchartNode(selectedObject)) {
      resizeFlowchartAxis('width', value)
      return
    }
    setWidth(value)
    applyObjectChange({ width: value, scaleX: 1 })
  }

  const handleHeightChange = (value: number) => {
    if (selectedObject && isFlowchartNode(selectedObject)) {
      resizeFlowchartAxis('height', value)
      return
    }
    setHeight(value)
    applyObjectChange({ height: value, scaleY: 1 })
  }

  const handleFillSolid = (value: string) => {
    setFillValue(value)
    applyStyleChange({ fill: value }, true)
  }

  const handleFillGradient = (gradient: InstanceType<typeof Gradient> | ShapeGradient) => {
    setFillValue(gradient)
    applyStyleChange({ fill: gradient }, true)
  }

  const handleBorderColorChange = (value: string) => {
    setBorderColor(value)
    applyStyleChange({ stroke: value }, true)
  }

  const handleBorderWidthChange = (value: number) => {
    setBorderWidth(value)
    applyStyleChange({ strokeWidth: value })
  }

  const handleOpacityChange = (value: number) => {
    // UI uses 0–100; Fabric stores 0–1
    const pct = Math.min(100, Math.max(0, value))
    const next = pct / 100
    setOpacity(next)
    applyStyleChange({ opacity: next })
  }

  const handleVisibleChange = (value: boolean) => {
    setVisible(value)
    applyStyleChange({ visible: value })
  }

  const handleEffectsChange = (patch: Partial<EffectsState>) => {
    if (!selectedObject) return
    const next = { ...effects, ...patch }
    setEffects(next)
    const target = resolveStyleTarget(selectedObject)
    applyEffectsToTarget(target, next)
    if (typeof patch.angle === 'number') {
      selectedObject.set({ angle: patch.angle })
      selectedObject.setCoords()
    }
    if (isFlowchartNode(selectedObject)) {
      selectedObject.setCoords()
      selectedObject.dirty = true
    }
    canvas.requestRenderAll()
  }

  const handleErasableChange = (value: boolean) => {
    if (!selectedObject) return
    setErasableState(value)
    const active = canvas.getActiveObjects()
    const targets = (active.length > 0 ? active : [selectedObject]).map((obj) =>
      isFlowchartNode(obj) ? (getFlowchartShape(obj) ?? obj) : obj
    )
    setErasable(canvas, targets, value)
  }

  const disabled = !selectedObject

  return (
    <div className="fiRoot">
      
      <div className="fiHeader">
        <div className="fiTabContainer w-full">
          <div className={`fiTabItem w-full ${mode === 'selection' ? 'fiTabItemActive' : ''}`} onClick={() => setMode('selection')}><SelectionIcon /> Selection</div>
          <div className={`fiTabItem w-full ${mode === 'prototype' ? 'fiTabItemActive' : ''}`} onClick={() => setMode('prototype')}><DeviceMobileIcon /> Prototype</div>
          <div className={`fiTabItem w-full ${mode === 'motion' ? 'fiTabItemActive' : ''}`} onClick={() => setMode('motion')}><WindIcon /> Motion</div>
          <div className={`fiTabItem w-full ${mode === 'code' ? 'fiTabItemActive' : ''}`} onClick={() => setMode('code')}><CodeIcon /> Code</div>

        </div>
      </div>

      {mode === 'selection' && (
      <div>  
      <div className="flex items-center justify-between p-2">
        <h2>Object</h2>
      </div>
      {selectedObject && (
        <>
          <div className="fiHeader">
            <span className="fiTitle">{(selectedObject as { name?: string }).name || 'Object'}</span>
            <ComponentMark
              canvas={canvas}
              object={selectedObject}
              components={components}
              onComponentsChange={onComponentsChange}
              onChanged={handleFramesUpdated}
            />
          </div>
          <ComponentSection
            canvas={canvas}
            object={selectedObject}
            components={components}
            onComponentsChange={onComponentsChange}
            onChanged={handleFramesUpdated}
          />
        </>
      )}

      <div className="fiSection">
        <p className="fiLabel">Position</p>
        <div className="fiRow">
          <FiField fieldLabel="X">
            <BoundValueField
              value={left}
              disabled={disabled}
              variables={variables}
              boundVariableId={boundId('left')}
              onBind={(id) => bind('left', id)}
              onApply={handleLeftChange}
            />
          </FiField>
          <FiField fieldLabel="Y">
            <BoundValueField
              value={top}
              disabled={disabled}
              variables={variables}
              boundVariableId={boundId('top')}
              onBind={(id) => bind('top', id)}
              onApply={handleTopChange}
            />
          </FiField>
        </div>
      </div>

      <div className="fiSection">
        <p className="fiLabel">Size</p>
        <div className="fiRow">
          <FiField fieldLabel="W">
            <BoundValueField
              value={width}
              min={1}
              disabled={disabled}
              variables={variables}
              boundVariableId={boundId('width')}
              onBind={(id) => bind('width', id)}
              onApply={handleWidthChange}
            />
          </FiField>
          <FiField fieldLabel="H">
            <BoundValueField
              value={height}
              min={1}
              disabled={disabled}
              variables={variables}
              boundVariableId={boundId('height')}
              onBind={(id) => bind('height', id)}
              onApply={handleHeightChange}
            />
          </FiField>
        </div>
      </div>

      <div className="fiSection">
        <p className="fiLabel">Appearance</p>
        <ColorField
          label="Fill"
          value={fillValue}
          disabled={disabled}
          allowGradient
          onSolidChange={handleFillSolid}
          onGradientChange={handleFillGradient}
        />
        <ColorField
          label="Stroke"
          value={borderColor}
          disabled={disabled}
          onSolidChange={handleBorderColorChange}
        />
        <div className="fiRow">
          <FiField fieldLabel="W">
            <BoundValueField
              value={borderWidth}
              min={0}
              disabled={disabled}
              variables={variables}
              boundVariableId={boundId('strokeWidth')}
              onBind={(id) => bind('strokeWidth', id)}
              onApply={handleBorderWidthChange}
            />
          </FiField>
          <FiField fieldLabel="%">
            <BoundValueField
              value={Math.round(opacity * 100)}
              min={0}
              max={100}
              disabled={disabled}
              variables={variables}
              boundVariableId={boundId('opacity')}
              onBind={(id) => bind('opacity', id)}
              onApply={handleOpacityChange}
            />
          </FiField>
        </div>
        <label className="fiCheck">
          <Switch
            id="object-visible"
            size="sm"
            disabled={disabled}
            checked={visible}
            onCheckedChange={handleVisibleChange}
          />
          Visible
        </label>
      </div>

      <div className="fiSection">
        <p className="fiLabel">Effects</p>
        <EffectsPanel
          disabled={disabled}
          state={effects}
          target={selectedObject}
          variables={variables}
          onBind={bind}
          onChange={handleEffectsChange}
        />
      </div>

      <div className="fiSection">
        <p className="fiLabel">Erasing</p>
        <label className="fiCheck">
          <Switch
            id="object-erasable"
            size="sm"
            disabled={disabled}
            checked={erasable}
            onCheckedChange={handleErasableChange}
          />
          Erasable
        </label>
      </div>

      <div className="fiSection">
        <p className="fiLabel">Crop & export</p>
        {canvas && <Cropping canvas={canvas} onFramesUpdated={handleFramesUpdated} />}
        {canvas && <CroppingSettings canvas={canvas} refreshKey={refreshKey} />}
      </div>
      </div>
    )}
    {mode === 'prototype' && (
      <div>
        <div className="flex items-center justify-between p-2">
          <h2>Prototype</h2>
        </div>
      </div>
    )}
    
    {mode === 'code' && (
      <div>
        <div className="flex items-center justify-between p-2">
          <h2>Code</h2>
        </div>
      </div>
    )}
    </div>
  )
}

export default Sidebar

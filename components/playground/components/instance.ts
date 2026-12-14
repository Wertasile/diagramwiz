import { ActiveSelection, Point, Rect, util, type Canvas, type FabricObject } from 'fabric'
import {
  CANVAS_CUSTOM_PROPERTIES,
  registerCanvasCustomProperties,
} from '@/components/fabric-helper/canvas-io'
import { ensureObjectId } from '@/components/fabric-helper/object-utils'
import { getNestChildren, setNestParent } from '@/components/fabric-helper/nesting'
import { isFrameLabel } from '@/components/fabric-helper/frame-label'
import { isExportExcluded } from '@/components/fabric-helper/export-utils'
import {
  appendVariant,
  createComponentRecord,
  defaultPropertyValues,
  findComponent,
  replaceComponent,
  resolveVariant,
  uniqueComponentName,
  updateVariantObjects,
  variantProperty,
} from './store'
import {
  COMPONENT_PURPLE,
  type ComponentInstanceMeta,
  type ComponentNode,
  type ComponentOverrides,
  type DesignComponent,
} from './types'

const BLUE =
  typeof window !== 'undefined'
    ? getComputedStyle(document.documentElement).getPropertyValue('--fi-canvas-accent').trim() ||
      '#2563eb'
    : '#2563eb'
const OVERRIDE_KEYS = [
  'fill',
  'stroke',
  'strokeWidth',
  'opacity',
  'visible',
  'width',
  'height',
  'rx',
  'ry',
  'text',
  'angle',
] as const

let applying = false

function newId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export function isApplyingComponents() {
  return applying
}

export function getMeta(object: FabricObject | null | undefined): ComponentInstanceMeta | null {
  if (!object) return null
  const meta = (object as ComponentNode).componentInstance
  if (!meta || typeof meta !== 'object' || !meta.componentId) return null
  if (!meta.role) {
    return { ...meta, role: 'instance', properties: meta.properties ?? {} }
  }
  return { ...meta, properties: meta.properties ?? {} }
}

export function selectionRoots(selected: FabricObject[]): FabricObject[] {
  const ids = new Set(
    selected
      .map((object) => (object as ComponentNode).objectId)
      .filter((id): id is string => Boolean(id))
  )
  return selected.filter((object) => {
    const parentId = (object as ComponentNode).parentId
    return !parentId || !ids.has(parentId)
  })
}

export function collectWithDescendants(canvas: Canvas, roots: FabricObject[]): FabricObject[] {
  const out: FabricObject[] = []
  const seen = new Set<FabricObject>()
  const walk = (object: FabricObject) => {
    if (seen.has(object) || getMeta(object)?.role === 'set') return
    seen.add(object)
    out.push(object)
    const id = ensureObjectId(object)
    for (const child of getNestChildren(canvas, id)) walk(child)
  }
  for (const root of roots) walk(root)
  return out
}

export function currentSelection(canvas: Canvas): FabricObject[] {
  return canvas
    .getActiveObjects()
    .filter((object) => !isFrameLabel(object) && !isExportExcluded(object) && getMeta(object)?.role !== 'set')
}

function objectById(canvas: Canvas, id: string | null | undefined) {
  if (!id) return undefined
  return canvas.getObjects().find((object) => (object as ComponentNode).objectId === id)
}

export function componentRoot(canvas: Canvas, object: FabricObject): FabricObject {
  const meta = getMeta(object)
  if (!meta) return object
  let current = object
  while (true) {
    const parent = objectById(canvas, (current as ComponentNode).parentId)
    if (!parent) return current
    const parentMeta = getMeta(parent)
    if (!parentMeta || parentMeta.role === 'set') return current
    if (meta.role === 'instance' && parentMeta.instanceId !== meta.instanceId) return current
    if (meta.role === 'main' && (parentMeta.role !== 'main' || parentMeta.variantId !== meta.variantId)) {
      return current
    }
    current = parent
  }
}

function membersOf(canvas: Canvas, meta: ComponentInstanceMeta) {
  return canvas.getObjects().filter((object) => {
    const item = getMeta(object)
    if (!item || item.componentId !== meta.componentId || item.role !== meta.role) return false
    if (meta.role === 'main') return item.variantId === meta.variantId
    return item.instanceId === meta.instanceId
  })
}

function ensureNodeId(object: FabricObject) {
  const node = object as ComponentNode
  if (!node.componentNodeId) node.componentNodeId = newId('node')
  return node.componentNodeId
}

export function snapshotObjects(objects: FabricObject[]): Record<string, unknown>[] {
  registerCanvasCustomProperties()
  const rootIds = new Set(
    selectionRoots(objects)
      .map((object) => (object as ComponentNode).objectId)
      .filter((id): id is string => Boolean(id))
  )
  return objects.map((object) => {
    ensureNodeId(object)
    const json = object.toObject([...CANVAS_CUSTOM_PROPERTIES]) as Record<string, unknown>
    delete json.componentInstance
    const objectId = (object as ComponentNode).objectId
    if (objectId && rootIds.has(objectId)) json.parentId = null
    return json
  })
}

function stamp(objects: FabricObject[], meta: ComponentInstanceMeta) {
  const snapshot: ComponentInstanceMeta = {
    componentId: meta.componentId,
    instanceId: meta.instanceId,
    role: meta.role,
    variantId: meta.variantId,
    properties: { ...meta.properties },
    overrides: meta.overrides ? structuredClone(meta.overrides) : undefined,
  }
  for (const object of objects) {
    ;(object as ComponentNode).componentInstance = snapshot
    paintChrome(object)
  }
}

export function paintChrome(object: FabricObject) {
  const meta = getMeta(object)
  const purple = meta && (meta.role === 'main' || meta.role === 'instance' || meta.role === 'set')
  object.set({
    borderColor: purple ? COMPONENT_PURPLE : BLUE,
    cornerStrokeColor: purple ? COMPONENT_PURPLE : BLUE,
  })
  if (meta?.role === 'set') {
    object.set({
      hasControls: false,
      lockScalingX: true,
      lockScalingY: true,
      stroke: COMPONENT_PURPLE,
      strokeDashArray: [5, 4],
      strokeWidth: 1,
      fill: 'rgba(151, 71, 255, 0.04)',
    })
  }
}

function topLeft(object: FabricObject) {
  return object.getPointByOrigin('left', 'top')
}

type EnlivenOptions = {
  meta: ComponentInstanceMeta
  left?: number
  top?: number
  dx?: number
  dy?: number
}

async function enlivenSnapshot(canvas: Canvas, source: Record<string, unknown>[], options: EnlivenOptions) {
  registerCanvasCustomProperties()
  const clones = structuredClone(source) as Record<string, unknown>[]
  const idMap = new Map<string, string>()
  for (const object of clones) {
    const previous = typeof object.objectId === 'string' ? object.objectId : ''
    const next = newId('obj')
    if (previous) idMap.set(previous, next)
    object.objectId = next
    delete object.id
  }
  for (const object of clones) {
    const parentId = object.parentId
    if (typeof parentId === 'string' && idMap.has(parentId)) object.parentId = idMap.get(parentId)
    else object.parentId = null
  }
  const roots = clones.filter((object) => !object.parentId)
  const baseLeft = Number(roots[0]?.left ?? 0)
  const baseTop = Number(roots[0]?.top ?? 0)
  const targetLeft = options.left ?? baseLeft + (options.dx ?? 0)
  const targetTop = options.top ?? baseTop + (options.dy ?? 0)
  const shiftX = targetLeft - baseLeft
  const shiftY = targetTop - baseTop
  for (const object of clones) {
    object.left = Number(object.left ?? 0) + shiftX
    object.top = Number(object.top ?? 0) + shiftY
  }
  const enlivened = await util.enlivenObjects(clones)
  const added: FabricObject[] = []
  for (const object of enlivened) {
    const fabricObject = object as FabricObject
    canvas.add(fabricObject)
    added.push(fabricObject)
  }
  stamp(added, options.meta)
  for (const fabricObject of added) {
    const parentId = (fabricObject as ComponentNode).parentId
    if (!parentId) continue
    const host = added.find((item) => (item as ComponentNode).objectId === parentId)
    if (host) setNestParent(fabricObject, host, { explicit: true })
  }
  const addedRoots = selectionRoots(added)
  return { all: added, roots: addedRoots }
}

function sameValue(left: unknown, right: unknown) {
  if (left === right) return true
  if (typeof left === 'number' && typeof right === 'number') return Math.abs(left - right) < 0.5
  try {
    return JSON.stringify(left) === JSON.stringify(right)
  } catch {
    return false
  }
}

function readKey(object: FabricObject, key: (typeof OVERRIDE_KEYS)[number]) {
  if (key === 'text') return (object as FabricObject & { text?: string }).text
  return object.get(key as never)
}

function thumbnailOf(object: FabricObject) {
  try {
    return object.toDataURL({ format: 'png', multiplier: 0.15 })
  } catch {
    return undefined
  }
}

export function createComponentFromSelection(
  canvas: Canvas,
  components: DesignComponent[]
): DesignComponent[] {
  const roots = selectionRoots(currentSelection(canvas))
  if (roots.length === 0) return components
  if (roots.some((object) => getMeta(object))) return components
  const objects = collectWithDescendants(canvas, roots)
  for (const object of objects) ensureNodeId(object)
  const name = uniqueComponentName(
    components,
    (roots[0] as ComponentNode).name?.trim() || 'Component'
  )
  const component = createComponentRecord(name, snapshotObjects(objects))
  const variant = component.variants[0]
  variant.mainObjectId = (roots[0] as ComponentNode).objectId
  component.thumbnail = thumbnailOf(roots[0])
  stamp(objects, {
    componentId: component.id,
    instanceId: variant.id,
    role: 'main',
    variantId: variant.id,
    properties: {},
  })
  canvas.requestRenderAll()
  return [...components, component]
}

function variantRoots(canvas: Canvas, component: DesignComponent) {
  return component.variants.flatMap((variant) => {
    const live = variant.mainObjectId ? objectById(canvas, variant.mainObjectId) : undefined
    if (live && getMeta(live)?.role === 'main') return [componentRoot(canvas, live)]
    const found = canvas.getObjects().find((object) => {
      const meta = getMeta(object)
      return meta?.role === 'main' && meta.componentId === component.id && meta.variantId === variant.id
    })
    return found ? [componentRoot(canvas, found)] : []
  })
}

function fitSet(canvas: Canvas, set: FabricObject, component: DesignComponent) {
  const roots = variantRoots(canvas, component)
  if (roots.length === 0) return
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  for (const root of roots) {
    const point = topLeft(root)
    left = Math.min(left, point.x)
    top = Math.min(top, point.y)
    right = Math.max(right, point.x + root.getScaledWidth())
    bottom = Math.max(bottom, point.y + root.getScaledHeight())
  }
  const pad = 16
  set.set({
    left: left - pad,
    top: top - pad,
    width: right - left + pad * 2,
    height: bottom - top + pad * 2,
    scaleX: 1,
    scaleY: 1,
  })
  set.setCoords()
  for (const root of roots) setNestParent(root, set, { explicit: true })
}

function nextVariantOffset(canvas: Canvas, componentId: string, source: FabricObject) {
  const sourceLeft = topLeft(source).x
  let right = sourceLeft + source.getScaledWidth()
  for (const object of canvas.getObjects()) {
    const meta = getMeta(object)
    if (!meta || meta.role !== 'main' || meta.componentId !== componentId) continue
    const root = componentRoot(canvas, object)
    const point = topLeft(root)
    right = Math.max(right, point.x + root.getScaledWidth())
  }
  return right + 48 - sourceLeft
}

function labelFor(component: DesignComponent, variantName: string) {
  const axis = variantProperty(component)
  return axis ? `${axis.name}=${variantName}` : variantName
}

export async function addVariantFromMain(
  canvas: Canvas,
  components: DesignComponent[],
  object: FabricObject
): Promise<DesignComponent[]> {
  const meta = getMeta(object)
  if (!meta || meta.role === 'instance') return components
  const component = findComponent(components, meta.componentId)
  if (!component) return components
  const source =
    meta.role === 'set'
      ? variantRoots(canvas, component)[0]
      : componentRoot(canvas, object)
  if (!source) return components
  const sourceMeta = getMeta(source)
  if (!sourceMeta?.variantId) return components
  const tree = collectWithDescendants(canvas, [source])
  let next = updateVariantObjects(components, component.id, sourceMeta.variantId, snapshotObjects(tree))
  const current = findComponent(next, component.id)
  if (!current) return components
  const appended = appendVariant(current, snapshotObjects(tree))
  const placed = await enlivenSnapshot(canvas, appended.variant.objects, {
    meta: {
      componentId: component.id,
      instanceId: appended.variant.id,
      role: 'main',
      variantId: appended.variant.id,
      properties: { ...(variantProperty(appended.component)
        ? { [variantProperty(appended.component)!.id]: appended.variant.name }
        : {}) },
    },
    dx: nextVariantOffset(canvas, component.id, source),
    dy: 0,
  })
  const created = placed.roots[0]
  if (!created) return next
  appended.variant.mainObjectId = (created as ComponentNode).objectId
  ;(source as ComponentNode).name = labelFor(appended.component, current.variants[0]?.name ?? 'Default')
  ;(created as ComponentNode).name = labelFor(appended.component, appended.variant.name)

  let set = appended.component.setObjectId
    ? objectById(canvas, appended.component.setObjectId)
    : undefined
  if (!set) {
    set = new Rect({
      left: 0,
      top: 0,
      width: 10,
      height: 10,
      originX: 'left',
      originY: 'top',
      objectCaching: false,
      name: appended.component.name,
    })
    ;(set as ComponentNode & { shapeKind?: string }).shapeKind = 'component-set'
    ensureObjectId(set)
    canvas.add(set)
    canvas.sendObjectToBack(set)
    stamp([set], {
      componentId: component.id,
      instanceId: component.id,
      role: 'set',
      properties: {},
    })
    appended.component.setObjectId = (set as ComponentNode).objectId
  }
  fitSet(canvas, set, appended.component)
  appended.component.thumbnail = thumbnailOf(source)
  canvas.requestRenderAll()
  return replaceComponent(next, appended.component)
}

export async function placeInstance(
  canvas: Canvas,
  component: DesignComponent,
  at: { x: number; y: number },
  properties?: Record<string, string>
) {
  const variant = resolveVariant(component, properties)
  const values = { ...defaultPropertyValues(component, variant), ...properties }
  const meta: ComponentInstanceMeta = {
    componentId: component.id,
    instanceId: newId('inst'),
    role: 'instance',
    variantId: variant.id,
    properties: values,
    overrides: {},
  }
  applying = true
  try {
    const placed = await enlivenSnapshot(canvas, variant.objects, {
      meta,
      left: at.x,
      top: at.y,
    })
    applyExposedProperties(canvas, component, meta)
    await applyInstanceSwaps(canvas, [component], component, meta)
    const root = placed.roots[0]
    if (root) {
      ;(root as ComponentNode).name = component.name
      canvas.setActiveObject(root)
    }
    canvas.requestRenderAll()
    return placed.all
  } finally {
    applying = false
  }
}

async function rebuildInstance(
  canvas: Canvas,
  library: DesignComponent[],
  component: DesignComponent,
  root: FabricObject,
  meta: ComponentInstanceMeta
) {
  const point = topLeft(root)
  const members = membersOf(canvas, getMeta(root) ?? meta)
  for (const member of members) canvas.remove(member)
  const variant =
    component.variants.find((item) => item.id === meta.variantId) ?? resolveVariant(component, meta.properties)
  const placed = await enlivenSnapshot(canvas, variant.objects, {
    meta: { ...meta, variantId: variant.id },
    left: point.x,
    top: point.y,
  })
  for (const member of placed.all) {
    const nodeId = (member as ComponentNode).componentNodeId
    const patch = nodeId ? meta.overrides?.[nodeId] : undefined
    if (patch) member.set(patch)
  }
  const nextMeta = { ...meta, variantId: variant.id }
  applyExposedProperties(canvas, component, nextMeta)
  await applyInstanceSwaps(canvas, library, component, nextMeta)
  return placed.roots[0]
}

export function captureOverrides(canvas: Canvas, object: FabricObject, components: DesignComponent[]) {
  const meta = getMeta(object)
  if (!meta || meta.role !== 'instance') return
  const component = findComponent(components, meta.componentId)
  if (!component) return
  const root = componentRoot(canvas, object)
  const rootMeta = getMeta(root)
  if (!rootMeta) return
  const variant = component.variants.find((item) => item.id === rootMeta.variantId)
  if (!variant) return
  const byNode = new Map(
    variant.objects.map((item) => [item.componentNodeId, item] as const).filter(([id]) => Boolean(id))
  )
  const overrides: ComponentOverrides = { ...(rootMeta.overrides ?? {}) }
  for (const member of membersOf(canvas, rootMeta)) {
    const nodeId = (member as ComponentNode).componentNodeId
    const source = nodeId ? byNode.get(nodeId) : undefined
    if (!nodeId || !source) continue
    const diff: Record<string, unknown> = { ...(overrides[nodeId] ?? {}) }
    for (const key of OVERRIDE_KEYS) {
      const live = readKey(member, key)
      const base = source[key]
      if (live == null || sameValue(live, base)) continue
      diff[key] = live
    }
    if (Object.keys(diff).length > 0) overrides[nodeId] = diff
  }
  stamp(membersOf(canvas, rootMeta), { ...rootMeta, overrides })
}

export async function pushMainEdits(
  canvas: Canvas,
  components: DesignComponent[],
  object: FabricObject
): Promise<DesignComponent[]> {
  const meta = getMeta(object)
  if (!meta || meta.role !== 'main' || !meta.variantId) return components
  const root = componentRoot(canvas, object)
  const tree = collectWithDescendants(canvas, [root])
  let next = updateVariantObjects(components, meta.componentId, meta.variantId, snapshotObjects(tree))
  const component = findComponent(next, meta.componentId)
  if (!component) return components
  const variant = component.variants.find((item) => item.id === meta.variantId)
  if (variant) variant.mainObjectId = (root as ComponentNode).objectId
  component.thumbnail = thumbnailOf(root)
  next = replaceComponent(next, component)
  const instances = canvas.getObjects().filter((item) => {
    const itemMeta = getMeta(item)
    if (itemMeta?.role !== 'instance' || itemMeta.componentId !== component.id) return false
    if (itemMeta.variantId !== meta.variantId) return false
    return componentRoot(canvas, item) === item
  })
  applying = true
  try {
    for (const instance of instances) {
      const instanceMeta = getMeta(instance)
      if (instanceMeta) await rebuildInstance(canvas, next, component, instance, instanceMeta)
    }
  } finally {
    applying = false
  }
  canvas.requestRenderAll()
  return next
}

function applyExposedProperties(
  canvas: Canvas,
  component: DesignComponent,
  meta: ComponentInstanceMeta
) {
  const members = membersOf(canvas, meta)
  for (const property of component.properties) {
    if (!property.targetNodeId || property.type === 'variant' || property.type === 'instance') continue
    const value = meta.properties[property.id]
    const target = members.find((item) => (item as ComponentNode).componentNodeId === property.targetNodeId)
    if (!target || value == null) continue
    if (property.type === 'boolean') target.set({ visible: value !== 'false' })
    if (property.type === 'text') (target as FabricObject & { text?: string }).set({ text: value })
  }
}

async function applyInstanceSwaps(
  canvas: Canvas,
  library: DesignComponent[],
  component: DesignComponent,
  meta: ComponentInstanceMeta
) {
  for (const property of component.properties) {
    if (property.type !== 'instance' || !property.targetNodeId) continue
    const value = meta.properties[property.id]
    const replacement = findComponent(library, value)
    if (!replacement) continue
    const members = membersOf(canvas, meta)
    const target = members.find((item) => (item as ComponentNode).componentNodeId === property.targetNodeId)
    if (!target) continue
    const parentId = (target as ComponentNode).parentId
    const point = topLeft(target)
    const doomed = new Set<FabricObject>([target])
    for (const member of members) {
      let parent = (member as ComponentNode).parentId
      const seen = new Set<string>()
      while (parent && !seen.has(parent)) {
        seen.add(parent)
        if (parent === (target as ComponentNode).objectId) {
          doomed.add(member)
          break
        }
        parent = (objectById(canvas, parent) as ComponentNode | undefined)?.parentId ?? null
      }
    }
    for (const item of doomed) canvas.remove(item)
    const variant = replacement.variants[0]
    if (!variant) continue
    const placed = await enlivenSnapshot(canvas, variant.objects, {
      meta,
      left: point.x,
      top: point.y,
    })
    const root = placed.roots[0]
    if (!root) continue
    ;(root as ComponentNode).componentNodeId = property.targetNodeId
    const parent = objectById(canvas, parentId)
    if (parent) setNestParent(root, parent, { explicit: true })
    stamp(placed.all, meta)
  }
}

export async function setInstanceProperties(
  canvas: Canvas,
  object: FabricObject,
  components: DesignComponent[],
  properties: Record<string, string>
) {
  const root = componentRoot(canvas, object)
  const meta = getMeta(root)
  if (!meta || meta.role !== 'instance') return
  const component = findComponent(components, meta.componentId)
  if (!component) return
  const variant = resolveVariant(component, properties)
  const overrides = structuredClone(meta.overrides ?? {})
  for (const property of component.properties) {
    if (!property.targetNodeId) continue
    const key = property.type === 'text' ? 'text' : property.type === 'boolean' ? 'visible' : null
    if (!key) continue
    const fallback = property.type === 'boolean' ? 'true' : ''
    const base = variant.values[property.id] ?? fallback
    const current = properties[property.id] ?? base
    const patch = overrides[property.targetNodeId] ?? {}
    if (current === base) delete patch[key]
    else patch[key] = property.type === 'boolean' ? current !== 'false' : current
    if (Object.keys(patch).length === 0) delete overrides[property.targetNodeId]
    else overrides[property.targetNodeId] = patch
  }
  applying = true
  try {
    await rebuildInstance(canvas, components, component, root, {
      ...meta,
      variantId: variant.id,
      properties,
      overrides,
    })
    canvas.requestRenderAll()
  } finally {
    applying = false
  }
}

export async function resetInstance(
  canvas: Canvas,
  object: FabricObject,
  components: DesignComponent[]
) {
  const root = componentRoot(canvas, object)
  const meta = getMeta(root)
  if (!meta || meta.role !== 'instance') return
  const component = findComponent(components, meta.componentId)
  if (!component) return
  const variant =
    component.variants.find((item) => item.id === meta.variantId) ?? component.variants[0]
  applying = true
  try {
    await rebuildInstance(canvas, components, component, root, {
      ...meta,
      variantId: variant.id,
      properties: defaultPropertyValues(component, variant),
      overrides: {},
    })
    canvas.requestRenderAll()
  } finally {
    applying = false
  }
}

export function detachInstance(canvas: Canvas, object: FabricObject) {
  const root = componentRoot(canvas, object)
  const meta = getMeta(root)
  if (!meta || meta.role !== 'instance') return
  for (const member of membersOf(canvas, meta)) {
    delete (member as ComponentNode).componentInstance
    delete (member as ComponentNode).componentNodeId
    paintChrome(member)
  }
  canvas.requestRenderAll()
}

export function goToMain(canvas: Canvas, object: FabricObject, components: DesignComponent[]) {
  const meta = getMeta(object)
  if (!meta) return
  const component = findComponent(components, meta.componentId)
  if (!component) return
  const variant =
    component.variants.find((item) => item.id === meta.variantId) ?? component.variants[0]
  const main =
    (variant.mainObjectId ? objectById(canvas, variant.mainObjectId) : undefined) ??
    canvas.getObjects().find((item) => {
      const itemMeta = getMeta(item)
      return itemMeta?.role === 'main' && itemMeta.componentId === component.id && itemMeta.variantId === variant.id
    })
  if (!main) return
  canvas.setActiveObject(main)
  if (typeof canvas.viewportCenterObject === 'function') canvas.viewportCenterObject(main)
  canvas.requestRenderAll()
}

export function nodeChoices(canvas: Canvas, object: FabricObject) {
  const meta = getMeta(object)
  if (!meta || meta.role === 'instance') return []
  const root = meta.role === 'set' ? undefined : componentRoot(canvas, object)
  const members = root ? collectWithDescendants(canvas, [root]) : []
  return members.map((item) => ({
    id: ensureNodeId(item),
    name: (item as ComponentNode).name?.trim() || item.type || 'Layer',
    type: item.type,
  }))
}

export function bindComponentSync(
  canvas: Canvas,
  getComponents: () => DesignComponent[],
  setComponents: (next: DesignComponent[]) => void
) {
  const onModified = (event: { target?: FabricObject }) => {
    if (applying) return
    const target = event.target
    if (!target || target instanceof ActiveSelection || isFrameLabel(target)) return
    const meta = getMeta(target)
    if (!meta || meta.role === 'set') return
    if (meta.role === 'instance') {
      captureOverrides(canvas, target, getComponents())
      return
    }
    void pushMainEdits(canvas, getComponents(), target).then(setComponents)
  }
  const paintAdded = (event: { target?: FabricObject }) => {
    if (event.target) paintChrome(event.target)
  }
  const paintAll = () => {
    canvas.getObjects().forEach(paintChrome)
  }
  canvas.on('object:added', paintAdded)
  canvas.on('selection:created', paintAll)
  canvas.on('selection:updated', paintAll)
  paintAll()
  return () => {
    canvas.off('object:modified', onModified)
    canvas.off('object:added', paintAdded)
    canvas.off('selection:created', paintAll)
    canvas.off('selection:updated', paintAll)
  }
}

export function viewportCenter(canvas: Canvas) {
  const center = canvas.getVpCenter()
  return new Point(center.x, center.y)
}

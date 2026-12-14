export const COMPONENT_PURPLE = '#9747FF'
export const COMPONENT_DRAG_TYPE = 'application/x-fabric-component'

export type ComponentRole = 'main' | 'instance' | 'set'

export type ComponentPropertyType = 'variant' | 'boolean' | 'text' | 'instance'

export type ComponentProperty = {
  id: string
  name: string
  type: ComponentPropertyType
  /** Variant value names, in order. */
  options?: string[]
  /** Layer inside the component this boolean, text, or swap property drives. */
  targetNodeId?: string
}

export type ComponentVariant = {
  id: string
  name: string
  values: Record<string, string>
  objects: Record<string, unknown>[]
  mainObjectId?: string
}

export type DesignComponent = {
  id: string
  name: string
  setObjectId?: string
  properties: ComponentProperty[]
  variants: ComponentVariant[]
  thumbnail?: string
}

export type ComponentOverrides = Record<string, Record<string, unknown>>

export type ComponentInstanceMeta = {
  componentId: string
  instanceId: string
  role: ComponentRole
  variantId?: string
  properties: Record<string, string>
  overrides?: ComponentOverrides
}

export type ComponentNode = {
  componentNodeId?: string
  componentInstance?: ComponentInstanceMeta
  objectId?: string
  parentId?: string | null
  name?: string
}

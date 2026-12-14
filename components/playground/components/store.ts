import type {
  ComponentProperty,
  ComponentPropertyType,
  ComponentVariant,
  DesignComponent,
} from './types'

function newId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export function variantProperty(component: DesignComponent): ComponentProperty | undefined {
  return component.properties.find((property) => property.type === 'variant')
}

export function findComponent(
  components: DesignComponent[],
  id: string | undefined | null
): DesignComponent | undefined {
  if (!id) return undefined
  return components.find((component) => component.id === id)
}

export function filterComponents(components: DesignComponent[], query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return components
  return components.filter((component) => component.name.toLowerCase().includes(q))
}

export function uniqueComponentName(components: DesignComponent[], base: string) {
  const names = new Set(components.map((component) => component.name.toLowerCase()))
  if (!names.has(base.toLowerCase())) return base
  let i = 1
  while (names.has(`${base} ${i}`.toLowerCase())) i += 1
  return `${base} ${i}`
}

export function createComponentRecord(
  name: string,
  objects: Record<string, unknown>[]
): DesignComponent {
  return {
    id: newId('cmp'),
    name: name.trim() || 'Component',
    properties: [],
    variants: [
      {
        id: newId('varnt'),
        name: 'Default',
        values: {},
        objects,
      },
    ],
  }
}

export function replaceComponent(
  components: DesignComponent[],
  next: DesignComponent
): DesignComponent[] {
  return components.map((component) => (component.id === next.id ? next : component))
}

export function updateVariantObjects(
  components: DesignComponent[],
  componentId: string,
  variantId: string,
  objects: Record<string, unknown>[]
): DesignComponent[] {
  return components.map((component) => {
    if (component.id !== componentId) return component
    return {
      ...component,
      variants: component.variants.map((variant) =>
        variant.id === variantId ? { ...variant, objects } : variant
      ),
    }
  })
}

/** First add-variant introduces Figma's Property 1 axis. */
export function appendVariant(
  component: DesignComponent,
  objects: Record<string, unknown>[]
): { component: DesignComponent; variant: ComponentVariant } {
  const variant: ComponentVariant = {
    id: newId('varnt'),
    name: component.variants.length === 1 ? 'Variant2' : `Variant${component.variants.length + 1}`,
    values: {},
    objects,
  }
  const names = [...component.variants.map((item) => item.name), variant.name]
  const existing = variantProperty(component)
  const property: ComponentProperty = existing
    ? { ...existing, options: names }
    : { id: newId('prop'), name: 'Property 1', type: 'variant', options: names }
  const properties = existing
    ? component.properties.map((item) => (item.id === property.id ? property : item))
    : [property, ...component.properties]
  return {
    component: {
      ...component,
      properties,
      variants: [...component.variants, variant],
    },
    variant,
  }
}

export function addComponentProperty(
  component: DesignComponent,
  type: Exclude<ComponentPropertyType, 'variant'>,
  name: string,
  targetNodeId?: string
): DesignComponent {
  const property: ComponentProperty = {
    id: newId('prop'),
    name: name.trim() || type,
    type,
    targetNodeId,
  }
  const variants = component.variants.map((variant) => ({
    ...variant,
    values: {
      ...variant.values,
      [property.id]: type === 'boolean' ? 'true' : '',
    },
  }))
  return { ...component, properties: [...component.properties, property], variants }
}

export function defaultPropertyValues(
  component: DesignComponent,
  variant: ComponentVariant
): Record<string, string> {
  const values: Record<string, string> = { ...variant.values }
  const axis = variantProperty(component)
  if (axis) values[axis.id] = variant.name
  return values
}

export function resolveVariant(
  component: DesignComponent,
  properties: Record<string, string> | undefined
): ComponentVariant {
  const axis = variantProperty(component)
  const chosen = axis && properties ? properties[axis.id] : undefined
  return (
    component.variants.find((variant) => variant.name === chosen) ??
    component.variants[0]
  )
}

function asObjects(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object'
  )
}

export function sanitizeComponents(raw: unknown): DesignComponent[] {
  if (!Array.isArray(raw)) return []
  const out: DesignComponent[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const record = entry as Record<string, unknown>
    const variants = Array.isArray(record.variants)
      ? record.variants.flatMap((variant): ComponentVariant[] => {
          if (!variant || typeof variant !== 'object') return []
          const item = variant as Record<string, unknown>
          const objects = asObjects(item.objects)
          if (objects.length === 0) return []
          const values =
            item.values && typeof item.values === 'object'
              ? Object.fromEntries(
                  Object.entries(item.values as Record<string, unknown>).map(([key, value]) => [
                    key,
                    String(value),
                  ])
                )
              : {}
          return [
            {
              id: typeof item.id === 'string' && item.id ? item.id : newId('varnt'),
              name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Default',
              values,
              objects,
              mainObjectId: typeof item.mainObjectId === 'string' ? item.mainObjectId : undefined,
            },
          ]
        })
      : []
    if (variants.length === 0) continue
    const properties = Array.isArray(record.properties)
      ? record.properties.flatMap((property): ComponentProperty[] => {
          if (!property || typeof property !== 'object') return []
          const item = property as Record<string, unknown>
          const type = item.type
          if (type !== 'variant' && type !== 'boolean' && type !== 'text' && type !== 'instance') {
            return []
          }
          return [
            {
              id: typeof item.id === 'string' && item.id ? item.id : newId('prop'),
              name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Property',
              type,
              options: Array.isArray(item.options)
                ? item.options.filter((option): option is string => typeof option === 'string')
                : undefined,
              targetNodeId: typeof item.targetNodeId === 'string' ? item.targetNodeId : undefined,
            },
          ]
        })
      : []
    out.push({
      id: typeof record.id === 'string' && record.id ? record.id : newId('cmp'),
      name: typeof record.name === 'string' && record.name.trim() ? record.name.trim() : 'Component',
      setObjectId: typeof record.setObjectId === 'string' ? record.setObjectId : undefined,
      properties,
      variants,
      thumbnail: typeof record.thumbnail === 'string' ? record.thumbnail : undefined,
    })
  }
  return out
}

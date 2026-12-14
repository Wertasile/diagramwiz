import { ColorFill, createColorFill } from "@/components/color-fill"

export type VariableType =
  | 'number'
  | 'color'
  | 'string'
  | 'boolean'
  | 'text-style'
  | 'colour-set'

// Text style 
// this 
export type TextStyleValue = {
  fontFamily: string
  fontSize: number
  fontWeight: number
  lineHeight: number
  letterSpacing: number
}

// Individual variable definitions
export type NumberVariable = {
  id: string
  name: string
  type: 'number'
  value: number
}

export type ColorVariable = {
  id: string
  name: string
  type: 'color'
  value: string
}

export type StringVariable = {
  id: string
  name: string
  type: 'string'
  value: string
}

export type BooleanVariable = {
  id: string
  name: string
  type: 'boolean'
  value: boolean
}

export type TextStyleVariable = {
  id: string
  name: string
  type: 'text-style'
  value: TextStyleValue
}

export type ColourSetVariable = {
  id: string
  name: string
  type: 'colour-set'
  value: ColorFill
}

// Global variable type
export type DesignVariable =
  | NumberVariable
  | ColorVariable
  | StringVariable
  | BooleanVariable
  | TextStyleVariable
  | ColourSetVariable

/** Prop key → variable id, stamped on Fabric objects. */
export type PropertyBindings = Record<string, string>

export type BoundFabricObject = {
  propertyBindings?: PropertyBindings
}

/** Scalar variables shown under the Values pill. */
export const PRIMITIVE_VARIABLE_TYPES: VariableType[] = [
  'number',
  'color',
  'string',
  'boolean',
]

/** Style tokens shown under Text styles / Colours pills. */
export const STYLE_VARIABLE_TYPES: VariableType[] = ['text-style', 'colour-set']

// Available variable types
export const VARIABLE_TYPES: VariableType[] = [
  ...PRIMITIVE_VARIABLE_TYPES,
  ...STYLE_VARIABLE_TYPES,
]

export const FONT_FAMILIES = [
  'Arial',
  'Helvetica',
  'Public Sans',
  'Inter',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Verdana',
  'Trebuchet MS',
] as const

// Default values
export const DEFAULT_VALUE_FOR_TYPE: {
  [K in VariableType]: Extract<DesignVariable, { type: K }>['value']
} = {
  number: 0,
  color: '#000000',
  string: '',
  boolean: false,

  'text-style': {
    fontFamily: 'Arial',
    fontSize: 16,
    fontWeight: 400,
    lineHeight: 1.5,
    letterSpacing: 0,
  },

  'colour-set': createColorFill(),
}

// Default text style variable
export const DEFAULT_TEXT_STYLE_VARIABLE: TextStyleVariable = {
  id: 'text-style-1',
  name: 'Text Style 1',
  type: 'text-style',
  value: DEFAULT_VALUE_FOR_TYPE['text-style'],
}

// Default colour set variable
export const DEFAULT_COLOUR_SET_VARIABLE: ColourSetVariable = {
  id: 'colour-set-1',
  name: 'Colour Set 1',
  type: 'colour-set',
  value: createColorFill(),
}
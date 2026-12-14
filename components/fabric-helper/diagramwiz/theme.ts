/** DiagramWiz theme tokens — light / dark palettes (Component Spec §0.3). */

export type ThemePair = { stroke: string; fill: string }

export type ThemePairName =
  | 'blue'
  | 'teal'
  | 'orange'
  | 'purple'
  | 'grey'
  | 'red'
  | 'green'
  | 'yellow'
  | 'pink'

export type DiagramTheme = {
  ink: string
  blue: ThemePair
  teal: ThemePair
  orange: ThemePair
  purple: ThemePair
  grey: ThemePair
  red: ThemePair
  green: ThemePair
  yellow: ThemePair
  pink: ThemePair
  strokeWidth: number
  fontFamily: string
  fontSize: number
}

export const THEME_LIGHT: DiagramTheme = {
  ink: '#1B2B48',
  blue: { stroke: '#1F5FA8', fill: '#EAF1FD' },
  teal: { stroke: '#0F7B7B', fill: '#E3F6F4' },
  orange: { stroke: '#E58A1F', fill: '#FFF1DC' },
  purple: { stroke: '#6B4FA3', fill: '#F1ECFA' },
  grey: { stroke: '#8A94A6', fill: '#F3F4F6' },
  red: { stroke: '#C0392B', fill: '#FDEDEC' },
  green: { stroke: '#1E8449', fill: '#E8F8F0' },
  yellow: { stroke: '#D4AC0D', fill: '#FEF9E7' },
  pink: { stroke: '#C2185B', fill: '#FCE4EC' },
  strokeWidth: 2,
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSize: 17,
}

export const THEME_DARK: DiagramTheme = {
  ink: '#FFFFFF',
  blue: { stroke: '#7EB6F6', fill: '#1A2F4A' },
  teal: { stroke: '#5AD4C8', fill: '#163836' },
  orange: { stroke: '#F0B35A', fill: '#3A2A14' },
  purple: { stroke: '#B49AE8', fill: '#2A2340' },
  grey: { stroke: '#9AA3B5', fill: '#2A2E36' },
  red: { stroke: '#F08078', fill: '#3A1E1C' },
  green: { stroke: '#6BD49A', fill: '#1A3328' },
  yellow: { stroke: '#E8D06A', fill: '#3A3418' },
  pink: { stroke: '#F072A8', fill: '#3A1E2C' },
  strokeWidth: 2,
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSize: 17,
}

/* -- C4 Model Theme ------------------------------------------------------------ */

export type C4Theme = {
  person: ThemePair
  system: ThemePair
  container: ThemePair
  component: ThemePair
  directory: ThemePair
}

export type C4ThemeSlot = keyof C4Theme

export const C4_THEME_LIGHT: C4Theme = {
  person: { stroke: '#2A7E05', fill: '#FFFFFF' },
  system: { stroke: '#08427B', fill: '#FFFFFF' },
  container: { stroke: '#1368BD', fill: '#FFFFFF' },
  component: { stroke: '#2A7E05', fill: '#FFFFFF' },
  directory: { stroke: '#0D4F8B', fill: '#438DD5' },
}

export const C4_THEME_DARK: C4Theme = {
  person: { stroke: '#2A7E05', fill: '#000000' },
  system: { stroke: '#7EB6F6', fill: '#000000' },
  container: { stroke: '#1368BD', fill: '#000000' },
  component: { stroke: '#2A7E05', fill: '#000000' },
  directory: { stroke: '#6BA8E0', fill: '#2A5A8A' },
}

/* -- Event Modeling Theme ------------------------------------------------------------ */

export type EvmTheme = {
  command: ThemePair
  event: ThemePair
  readModel: ThemePair
  automation: ThemePair
  screen: ThemePair
}

export const EVM_THEME_LIGHT: EvmTheme = {
  command: { stroke: '#1F5FA8', fill: '#5B9BD5' },
  event: { stroke: '#C0392B', fill: '#E74C3C' },
  readModel: { stroke: '#1E8449', fill: '#58D68D' },
  automation: { stroke: '#6B4FA3', fill: '#AF7AC5' },
  screen: { stroke: '#8A94A6', fill: '#F3F4F6' },
}

export const EVM_THEME_DARK: EvmTheme = {
  command: { stroke: '#7EB6F6', fill: '#2A5A8A' },
  event: { stroke: '#F08078', fill: '#8A3028' },
  readModel: { stroke: '#6BD49A', fill: '#1E5A38' },
  automation: { stroke: '#B49AE8', fill: '#4A3870' },
  screen: { stroke: '#9AA3B5', fill: '#2A2E36' },
}

export function isDocumentDark(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
}

export function getDiagramTheme(isDark?: boolean): DiagramTheme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? THEME_DARK : THEME_LIGHT
}

export function getC4Theme(isDark?: boolean): C4Theme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? C4_THEME_DARK : C4_THEME_LIGHT
}

export function getEvmTheme(isDark?: boolean): EvmTheme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? EVM_THEME_DARK : EVM_THEME_LIGHT
}

/* -- UML Class Diagram Theme ------------------------------------------------------------ */

export type UmlClsTheme = {
  class: ThemePair
  interface: ThemePair
  enumeration: ThemePair
  structured: ThemePair
  simple: ThemePair
  primitive: ThemePair
  package: ThemePair
}

export type UmlClsThemeSlot = keyof UmlClsTheme

/** Image-1 class-diagram palette (header fill = lighter tint of stroke). */
export const UML_CLS_THEME_LIGHT: UmlClsTheme = {
  class: { stroke: '#1F5FA8', fill: '#D6E6F8' },
  interface: { stroke: '#6B4FA3', fill: '#E8DFF5' },
  enumeration: { stroke: '#D4AC0D', fill: '#FBF3C8' },
  structured: { stroke: '#1E8449', fill: '#D8F0E4' },
  simple: { stroke: '#1E8449', fill: '#E8F8F0' },
  primitive: { stroke: '#8A94A6', fill: '#F3F4F6' },
  package: { stroke: '#7B8BB0', fill: '#E8ECF5' },
}

export const UML_CLS_THEME_DARK: UmlClsTheme = {
  class: { stroke: '#7EB6F6', fill: '#1A2F4A' },
  interface: { stroke: '#B49AE8', fill: '#2A2340' },
  enumeration: { stroke: '#E8D06A', fill: '#3A3418' },
  structured: { stroke: '#6BD49A', fill: '#1A3328' },
  simple: { stroke: '#6BD49A', fill: '#1A3328' },
  primitive: { stroke: '#9AA3B5', fill: '#2A2E36' },
  package: { stroke: '#A0AEC8', fill: '#2A2E3A' },
}

export function getUmlClsTheme(isDark?: boolean): UmlClsTheme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? UML_CLS_THEME_DARK : UML_CLS_THEME_LIGHT
}

export const UML_CLS_THEME: UmlClsTheme = new Proxy({} as UmlClsTheme, {
  get(_target, prop: string | symbol) {
    return getUmlClsTheme()[prop as keyof UmlClsTheme]
  },
})

/* -- UML State/Activity Diagram Theme ------------------------------------------------------------ */

export type UmlStTheme = {
  node: ThemePair
  entry_point: ThemePair
  exit_point: ThemePair
  initial: ThemePair
  final: ThemePair
  composite: ThemePair
  horizontal_fork_join: ThemePair
  vertical_fork_join: ThemePair
  shallow_history: ThemePair
  deep_history: ThemePair
  choice: ThemePair
}

export type UmlStThemeSlot = keyof UmlStTheme

/** Image-1 class-diagram palette (header fill = lighter tint of stroke). */
export const UML_ST_THEME_LIGHT: UmlStTheme = {
  node: { stroke: '#1F5FA8', fill: '#D6E6F8' },
  entry_point: { stroke: '#6B4FA3', fill: '#E8DFF5' },
  exit_point: { stroke: '#D4AC0D', fill: '#FBF3C8' },
  initial: { stroke: '#1E8449', fill: '#D8F0E4' },
  final: { stroke: '#1E8449', fill: '#E8F8F0' },
  choice: { stroke: '#8A94A6', fill: '#F3F4F6' },
  composite: { stroke: '#7B8BB0', fill: '#E8ECF5' },
  horizontal_fork_join: { stroke: '#7B8BB0', fill: '#E8ECF5' },
  vertical_fork_join: { stroke: '#7B8BB0', fill: '#E8ECF5' },
  shallow_history: { stroke: '#7B8BB0', fill: '#E8ECF5' },
  deep_history: { stroke: '#7B8BB0', fill: '#E8ECF5' },
}

export const UML_ST_THEME_DARK: UmlStTheme = {
  node: { stroke: '#7EB6F6', fill: '#1A2F4A' },
  entry_point: { stroke: '#B49AE8', fill: '#2A2340' },
  exit_point: { stroke: '#E8D06A', fill: '#3A3418' },
  initial: { stroke: '#6BD49A', fill: '#1A3328' },
  final: { stroke: '#6BD49A', fill: '#1A3328' },
  choice: { stroke: '#9AA3B5', fill: '#2A2E36' },
  composite: { stroke: '#A0AEC8', fill: '#2A2E3A' },
  horizontal_fork_join: { stroke: '#A0AEC8', fill: '#2A2E3A' },
  vertical_fork_join: { stroke: '#A0AEC8', fill: '#2A2E3A' },
  shallow_history: { stroke: '#A0AEC8', fill: '#2A2E3A' },
  deep_history: { stroke: '#A0AEC8', fill: '#2A2E3A' },
}

export function getUmlStTheme(isDark?: boolean): UmlStTheme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? UML_ST_THEME_DARK : UML_ST_THEME_LIGHT
}

export const UML_ST_THEME: UmlStTheme = new Proxy({} as UmlStTheme, {
  get(_target, prop: string | symbol) {
    return getUmlStTheme()[prop as keyof UmlStTheme]
  },
})

/* --------------------------------------------------------------------------------------------*/

/** UML Component Deployment Theme ------------------------------------------------------------ */

export type UmlCmpntDplyTheme = {
  component_node: ThemePair
  component_node_alt: ThemePair
  provided_interface: ThemePair
  required_interface: ThemePair
  start: ThemePair
  assembly: ThemePair
}

export type UmlCmpntDplyThemeSlot = keyof UmlCmpntDplyTheme

/** Image-1 class-diagram palette (header fill = lighter tint of stroke). */
export const UML_CMPNT_DPLY_THEME_LIGHT: UmlCmpntDplyTheme = {
  component_node: { stroke: '#1F5FA8', fill: '#D6E6F8' },
  component_node_alt: { stroke: '#6B4FA3', fill: '#E8DFF5' },
  provided_interface: { stroke: '#D4AC0D', fill: '#FBF3C8' },
  required_interface: { stroke: '#1E8449', fill: '#D8F0E4' },
  start: { stroke: '#1E8449', fill: '#E8F8F0' },
  assembly: { stroke: '#8A94A6', fill: '#F3F4F6' },
}

export const UML_CMPNT_DPLY_THEME_DARK: UmlCmpntDplyTheme = {
  component_node: { stroke: '#7EB6F6', fill: '#1A2F4A' },
  component_node_alt: { stroke: '#B49AE8', fill: '#2A2340' },
  provided_interface: { stroke: '#E8D06A', fill: '#3A3418' },
  required_interface: { stroke: '#6BD49A', fill: '#1A3328' },
  start: { stroke: '#6BD49A', fill: '#1A3328' },
  assembly: { stroke: '#9AA3B5', fill: '#2A2E36' },
}

export function getUmlCmpntDplyTheme(isDark?: boolean): UmlCmpntDplyTheme {
  const dark = typeof isDark === 'boolean' ? isDark : isDocumentDark()
  return dark ? UML_CMPNT_DPLY_THEME_DARK : UML_CMPNT_DPLY_THEME_LIGHT
}

export const UML_CMPNT_DPLY_THEME: UmlCmpntDplyTheme = new Proxy({} as UmlCmpntDplyTheme, {
  get(_target, prop: string | symbol) {
    return getUmlCmpntDplyTheme()[prop as keyof UmlCmpntDplyTheme]
  },
})

/* --------------------------------------------------------------------------------------------*/

const PAIR_NAMES: ThemePairName[] = [
  'blue',
  'teal',
  'orange',
  'purple',
  'grey',
  'red',
  'green',
  'yellow',
  'pink',
]

/** Live theme — always resolves to the active light/dark palette. */
export const THEME: DiagramTheme = new Proxy({} as DiagramTheme, {
  get(_target, prop: string | symbol) {
    const theme = getDiagramTheme()
    return theme[prop as keyof DiagramTheme]
  },
})

/** Live C4 theme. */
export const C4_THEME: C4Theme = new Proxy({} as C4Theme, {
  get(_target, prop: string | symbol) {
    return getC4Theme()[prop as keyof C4Theme]
  },
})

/** Live Event Modeling theme. */
export const EVM_THEME: EvmTheme = new Proxy({} as EvmTheme, {
  get(_target, prop: string | symbol) {
    return getEvmTheme()[prop as keyof EvmTheme]
  },
})

export function resolvePair(name: ThemePairName, isDark?: boolean): ThemePair {
  return getDiagramTheme(isDark)[name]
}

export function findPairName(
  fill: string | undefined,
  stroke: string | undefined,
  theme: DiagramTheme = THEME_LIGHT
): ThemePairName | null {
  if (!fill && !stroke) return null
  for (const name of PAIR_NAMES) {
    const pair = theme[name]
    if (fill && stroke) {
      if (pair.fill === fill && pair.stroke === stroke) return name
    } else if (fill && pair.fill === fill) return name
    else if (stroke && pair.stroke === stroke) return name
  }
  return null
}

export function styleFromPair(pair: ThemePair, overrides: Record<string, unknown> = {}) {
  const theme = getDiagramTheme()
  const pairName =
    (overrides.themePair as ThemePairName | undefined) ??
    findPairName(pair.fill, pair.stroke, theme) ??
    findPairName(pair.fill, pair.stroke, THEME_LIGHT) ??
    findPairName(pair.fill, pair.stroke, THEME_DARK)
  return {
    fill: pair.fill,
    stroke: pair.stroke,
    strokeWidth: theme.strokeWidth,
    themeSynced: true,
    ...(pairName ? { themePair: pairName } : {}),
    ...overrides,
  }
}

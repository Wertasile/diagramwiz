export type DeviceApparatus = 'phone' | 'tablet' | 'laptop' | 'desktop'

export type DeviceCategory = 'phone' | 'tablet' | 'desktop'

export type DevicePreset = {
  id: string
  label: string
  category: DeviceCategory
  width: number
  height: number
  apparatus: DeviceApparatus
  notch?: boolean
}

/** Figma-like frame size presets (logical CSS / design px). */
export const DEVICE_PRESETS: DevicePreset[] = [
  // Phones
  { id: 'iphone-16-pro', label: 'iPhone 16 Pro', category: 'phone', width: 402, height: 874, apparatus: 'phone', notch: true },
  { id: 'iphone-16', label: 'iPhone 16', category: 'phone', width: 393, height: 852, apparatus: 'phone', notch: true },
  { id: 'iphone-14-pro', label: 'iPhone 14 Pro', category: 'phone', width: 393, height: 852, apparatus: 'phone', notch: true },
  { id: 'iphone-14', label: 'iPhone 14 & 15', category: 'phone', width: 390, height: 844, apparatus: 'phone', notch: true },
  { id: 'iphone-se', label: 'iPhone SE', category: 'phone', width: 375, height: 667, apparatus: 'phone' },
  { id: 'android-compact', label: 'Android Compact', category: 'phone', width: 412, height: 917, apparatus: 'phone' },
  { id: 'pixel-7', label: 'Google Pixel 7', category: 'phone', width: 412, height: 915, apparatus: 'phone' },

  // Tablets
  { id: 'ipad-mini', label: 'iPad mini 8.3"', category: 'tablet', width: 744, height: 1133, apparatus: 'tablet' },
  { id: 'ipad-pro-11', label: 'iPad Pro 11"', category: 'tablet', width: 834, height: 1194, apparatus: 'tablet' },
  { id: 'ipad-pro-12', label: 'iPad Pro 12.9"', category: 'tablet', width: 1024, height: 1366, apparatus: 'tablet' },
  { id: 'surface-pro-8', label: 'Surface Pro 8', category: 'tablet', width: 912, height: 1368, apparatus: 'tablet' },

  // Desktop / laptop
  { id: 'macbook-air', label: 'MacBook Air', category: 'desktop', width: 1280, height: 832, apparatus: 'laptop', notch: true },
  { id: 'macbook-pro-14', label: 'MacBook Pro 14"', category: 'desktop', width: 1512, height: 982, apparatus: 'laptop', notch: true },
  { id: 'macbook-pro-16', label: 'MacBook Pro 16"', category: 'desktop', width: 1728, height: 1117, apparatus: 'laptop', notch: true },
  { id: 'desktop-hd', label: 'Desktop HD', category: 'desktop', width: 1440, height: 1024, apparatus: 'desktop' },
  { id: 'desktop-qhd', label: 'Desktop QHD', category: 'desktop', width: 2560, height: 1440, apparatus: 'desktop' },
  { id: 'custom', label: 'Custom', category: 'desktop', width: 320, height: 240, apparatus: 'desktop' },
]

export const DEVICE_CATEGORY_LABELS: Record<DeviceCategory, string> = {
  phone: 'Phone',
  tablet: 'Tablet',
  desktop: 'Desktop',
}

export function getDevicePreset(id: string | null | undefined): DevicePreset | undefined {
  if (!id) return undefined
  return DEVICE_PRESETS.find((p) => p.id === id)
}

export function presetsByCategory(category: DeviceCategory): DevicePreset[] {
  return DEVICE_PRESETS.filter((p) => p.category === category)
}

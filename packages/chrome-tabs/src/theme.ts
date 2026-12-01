import type { TabsColors, TabsTheme } from './types'

export type TabsPalette = Required<TabsColors>

export const DEFAULT_LIGHT_PALETTE: TabsPalette = {
  background: '#F1F1F1',
  active: '#FFFFFF',
  primary: 'rgba(0, 0, 0, 0.1)',
  text: '#252525',
}

export const DEFAULT_DARK_PALETTE: TabsPalette = {
  background: '#202124',
  active: '#35363A',
  primary: 'rgba(255, 255, 255, 0.12)',
  text: '#F1F1F1',
}

export function createTabsPalette(theme: TabsTheme = 'light', colors?: TabsColors, darkColors?: TabsColors): TabsPalette {
  const base = theme === 'dark' ? DEFAULT_DARK_PALETTE : DEFAULT_LIGHT_PALETTE
  const custom = theme === 'dark' ? darkColors : colors
  return { ...base, ...custom }
}

import { describe, expect, it } from 'vitest'
import { createTabsPalette, DEFAULT_DARK_PALETTE, DEFAULT_LIGHT_PALETTE } from './theme'

describe('createTabsPalette', () => {
  it('默认使用浅色调色板', () => {
    expect(createTabsPalette()).toEqual(DEFAULT_LIGHT_PALETTE)
  })

  it('深色主题使用内置深色调色板', () => {
    expect(createTabsPalette('dark')).toEqual(DEFAULT_DARK_PALETTE)
  })

  it('浅色自定义颜色覆盖默认值', () => {
    expect(createTabsPalette('light', { background: '#000' })).toEqual({
      ...DEFAULT_LIGHT_PALETTE,
      background: '#000',
    })
  })

  it('深色自定义颜色覆盖默认值', () => {
    expect(createTabsPalette('dark', undefined, { active: '#111' })).toEqual({
      ...DEFAULT_DARK_PALETTE,
      active: '#111',
    })
  })

  it('浅色主题忽略 darkColors，深色主题忽略 colors', () => {
    expect(createTabsPalette('light', undefined, { background: '#000' })).toEqual(DEFAULT_LIGHT_PALETTE)
    expect(createTabsPalette('dark', { background: '#FFF' })).toEqual(DEFAULT_DARK_PALETTE)
  })
})

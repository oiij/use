// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resolveGlassTheme } from './theme'

describe('resolveGlassTheme', () => {
  beforeEach(() => {
    document.documentElement.className = ''
    document.documentElement.removeAttribute('data-theme')
    document.body.innerHTML = ''
    // 页面未声明 color-scheme 时按亮色，明确写出来避免受环境默认值影响。
    document.documentElement.style.colorScheme = 'light'
  })

  afterEach(() => {
    document.documentElement.className = ''
    document.documentElement.removeAttribute('data-theme')
    document.body.innerHTML = ''
  })

  it('没有任何标记时按亮色', () => {
    expect(resolveGlassTheme()).toBe('light')
  })

  it('根节点 .dark 让整页转暗', () => {
    document.documentElement.classList.add('dark')
    expect(resolveGlassTheme()).toBe('dark')
  })

  it('嵌套的 .light 覆盖外层 .dark', () => {
    document.documentElement.classList.add('dark')
    const box = document.createElement('div')
    box.className = 'light'
    document.body.appendChild(box)
    expect(resolveGlassTheme(box)).toBe('light')
    expect(resolveGlassTheme(document.body)).toBe('dark')
  })

  it('最近的 data-theme 优先于 .dark', () => {
    document.documentElement.classList.add('dark')
    const box = document.createElement('section')
    box.setAttribute('data-theme', 'light')
    document.body.appendChild(box)
    expect(resolveGlassTheme(box)).toBe('light')
  })

  it('data-theme 只在合法取值时生效', () => {
    const box = document.createElement('section')
    box.setAttribute('data-theme', 'sepia')
    document.body.appendChild(box)
    expect(resolveGlassTheme(box)).toBe('light')
  })

  it('页面声明 color-scheme: dark 且无任何类时按暗色', () => {
    document.documentElement.style.colorScheme = 'dark'
    expect(resolveGlassTheme()).toBe('dark')
  })
})

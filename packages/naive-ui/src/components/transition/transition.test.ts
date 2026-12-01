import { describe, expect, it } from 'vitest'
import { cName, transitionCssr, transitionNames } from './transition.cssr'

const expectedNames = [
  'fade',
  'fade-up',
  'fade-down',
  'fade-left',
  'fade-right',
  'zoom',
  'zoom-up',
  'zoom-down',
  'zoom-left',
  'zoom-right',
  'slide-up',
  'slide-down',
  'slide-left',
  'slide-right',
]

describe('transitionCssr', () => {
  it('包含文档中声明的全部动画名', () => {
    expect(transitionNames).toHaveLength(expectedNames.length)
    expect(transitionNames).toEqual(expect.arrayContaining(expectedNames))
  })

  it('为每个动画生成完整的 enter/leave 类名', () => {
    const css = transitionCssr().render()
    for (const name of expectedNames) {
      expect(css).toContain(`.n-${name}-enter-active`)
      expect(css).toContain(`.n-${name}-enter-from`)
      expect(css).toContain(`.n-${name}-leave-active`)
      expect(css).toContain(`.n-${name}-leave-to`)
    }
  })

  it('按动画类型生成对应的过渡属性', () => {
    const css = transitionCssr().render()
    expect(css).toMatch(/\.n-fade-enter-active\s*\{[^}]*transition:\s*opacity/)
    expect(css).toMatch(/\.n-fade-up-enter-active\s*\{[^}]*transition:\s*transform, opacity/)
    expect(css).toMatch(/\.n-slide-left-enter-active\s*\{[^}]*transition:\s*transform/)
  })

  it('样式标识符与组件使用的块名一致', () => {
    expect(cName).toBe('n-transition')
  })
})

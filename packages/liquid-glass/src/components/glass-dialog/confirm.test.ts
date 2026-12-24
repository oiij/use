// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { confirmGlassDialog } from './confirm'

const host = () => document.body.querySelector('[data-glass-dialog-host]')
const actions = () => [...document.body.querySelectorAll<HTMLButtonElement>('.lg-dialog__action')]

function click(text: string) {
  const btn = actions().find(b => b.textContent?.trim() === text)
  if (!btn)
    throw new Error(`没找到按钮「${text}」，此刻有：${actions().map(b => b.textContent?.trim()).join(' / ')}`)
  btn.click()
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('confirmGlassDialog', () => {
  it('挂在 body 上，带标题与两个按钮，默认文案是「取消 / 确定」', async () => {
    const pending = confirmGlassDialog({ title: '删除这条记录？', description: '删除后无法恢复' })
    await Promise.resolve()
    expect(host()).not.toBeNull()
    expect(document.body.textContent).toContain('删除这条记录？')
    expect(document.body.textContent).toContain('删除后无法恢复')
    expect(actions().map(b => b.textContent?.trim())).toEqual(['取消', '确定'])
    click('取消')
    await expect(pending).resolves.toBe(false)
  })

  it('点确认 resolve true', async () => {
    const pending = confirmGlassDialog({ title: '保存？', confirmLabel: '保存' })
    await Promise.resolve()
    click('保存')
    await expect(pending).resolves.toBe(true)
  })

  it('点取消 resolve false', async () => {
    const pending = confirmGlassDialog({ title: '继续？' })
    await Promise.resolve()
    click('取消')
    await expect(pending).resolves.toBe(false)
  })

  it('自定义文案与危险色落到按钮上', async () => {
    const pending = confirmGlassDialog({
      title: '删除？',
      confirmLabel: '删除',
      cancelLabel: '算了',
      tone: 'danger',
    })
    await Promise.resolve()
    expect(actions().map(b => b.textContent?.trim())).toEqual(['算了', '删除'])
    expect(actions()[1]!.className).toContain('lg-dialog__action--danger')
    click('删除')
    await expect(pending).resolves.toBe(true)
  })

  it('多个确认框互不串味，各自 resolve 自己的结果', async () => {
    const first = confirmGlassDialog({ title: '第一个', confirmLabel: '一号确认' })
    const second = confirmGlassDialog({ title: '第二个', confirmLabel: '二号确认' })
    await Promise.resolve()
    const buttons = actions()
    buttons.find(b => b.textContent?.trim() === '一号确认')!.click()
    await expect(first).resolves.toBe(true)
    const rest = actions()
    rest.find(b => b.textContent?.trim() === '二号确认')!.click()
    await expect(second).resolves.toBe(true)
  })

  it('只落定一次：连点不会重复 resolve', async () => {
    let calls = 0
    const pending = confirmGlassDialog({ title: '一次' }).then((v) => {
      calls++
      return v
    })
    await Promise.resolve()
    click('确定')
    click('确定')
    await expect(pending).resolves.toBe(true)
    expect(calls).toBe(1)
  })
})

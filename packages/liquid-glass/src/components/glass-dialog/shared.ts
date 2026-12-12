// 跨实例共享的对话框状态。`<script setup>` 里的顶层变量是每实例独立的，
// 栈与滚动锁必须放在模块作用域，否则多层叠加时每层都以为自己在栈顶。

/** 已打开的对话框，末尾是最上层，只有它响应 Esc 与 Tab 环绕 */
export const dialogStack: symbol[] = []

const lockers = new Set<symbol>()
const bodyStyle = { overflow: '', paddingRight: '' }

/** 锁住页面滚动；多层叠加按持有者计数，最后一层关闭时才还原 `body` 样式。 */
export function lockScroll(token: symbol): void {
  if (lockers.has(token))
    return
  if (!lockers.size) {
    bodyStyle.overflow = document.body.style.overflow
    bodyStyle.paddingRight = document.body.style.paddingRight
    const gap = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (gap > 0)
      document.body.style.paddingRight = `${gap}px`
  }
  lockers.add(token)
}

/** 释放滚动锁；没有其它持有者时还原 `body` 的滚动样式。 */
export function unlockScroll(token: symbol): void {
  if (lockers.delete(token) && !lockers.size) {
    document.body.style.overflow = bodyStyle.overflow
    document.body.style.paddingRight = bodyStyle.paddingRight
  }
}

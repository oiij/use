/**
 * 计算带边缘间距的滚动位置
 *
 * 元素靠近起始边缘时向起始方向留出间距，靠近结束边缘时向结束方向留出间距，
 * 结果会被限制在 `[0, maxScrollPosition]` 内，因此到达首/尾且没有更多内容时不会产生额外间距
 *
 * 纯函数，便于单独测试与在非 DOM 环境复用
 *
 * @param scrollPosition 当前滚动位置
 * @param maxScrollPosition 最大滚动位置
 * @param startDelta 元素起始边缘相对容器起始边缘的偏移
 * @param endDelta 元素结束边缘相对容器结束边缘的偏移
 * @param gap 需要保留的间距（px）
 * @returns 目标滚动位置
 *
 * @example
 * ```ts
 * resolveScrollPosition(0, 500, 10, -400, 24) // 0，已在首端不产生额外间距
 * resolveScrollPosition(100, 500, 0, -400, 24) // 76，左侧仍有内容时留出间距
 * ```
 */
export function resolveScrollPosition(
  scrollPosition: number,
  maxScrollPosition: number,
  startDelta: number,
  endDelta: number,
  gap: number,
): number {
  let position = scrollPosition
  if (startDelta < gap)
    position += startDelta - gap
  else if (endDelta > -gap)
    position += endDelta + gap
  return Math.min(Math.max(position, 0), Math.max(maxScrollPosition, 0))
}

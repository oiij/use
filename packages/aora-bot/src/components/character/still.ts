import type { StaticOptions } from '@aora-bot/engine'
import { renderStaticSvgDataUrl } from '@aora-bot/engine'

/**
 * 缓存上限
 *
 * 一张头像是一段 percent-encoded SVG 字符串，通常几百字节到几 KB。
 * 128 条足够覆盖一个列表页里反复挂载、卸载的角色。
 */
const CACHE_LIMIT = 128

const cache = new Map<string, string>()

const warned = new Set<string>()

/**
 * 生成（并复用）角色的静态头像 data URL
 *
 * 静态渲染是纯函数：同样的选项一定得到同样的字符串，因此可以按选项内容缓存。
 * 列表里同一批角色反复挂载、或状态在几个值之间来回切换时，不必重复构建 SVG。
 *
 * 与 `renderAvatarDataUrl` 的区别：后者只接受 `shape`、`color`、`face` 等少数覆盖项，
 * 画风系列、变体与画风参数一律取默认值，因此静态图和旁边的动画角色会画成两种风格。
 * 这里直接接收完整的 `StaticOptions`，图与动画保持一致。
 *
 * @param options - 静态渲染选项
 * @returns `data:image/svg+xml,...` 形式的头像地址；渲染失败时返回空字符串
 *
 * @example
 * ```ts
 * const src = stillDataUrl({ shape: 'mochi', color: 'black', state: 'happy' })
 * ```
 *
 * **Returns** 静态头像地址
 */
export function stillDataUrl(options: StaticOptions): string {
  const key = JSON.stringify(options)
  const cached = cache.get(key)
  if (cached !== undefined)
    return cached

  let url = ''
  try {
    url = renderStaticSvgDataUrl(options)
  }
  catch (error) {
    // 主题尚未加载时引擎会抛错。这里降级为不渲染，而不是让整个渲染过程失败；
    // 失败结果不进缓存，主题装好后再渲染仍能拿到图。
    if (!warned.has(key)) {
      warned.add(key)
      console.error('[aora-bot] 静态头像渲染失败，可能是所需主题尚未加载', error)
    }
    return ''
  }

  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined)
      cache.delete(oldest)
  }
  cache.set(key, url)
  return url
}

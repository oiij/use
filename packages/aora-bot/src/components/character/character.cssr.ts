import type { CNode } from '@oiij/css-render'
import { useStyle } from '@oiij/css-render'
import { c } from '../../cssr'
import { useAoraBotStyle } from '../aora-bot/aora-bot.cssr'

/**
 * Aora 角色头像样式挂载 id
 */
export const AORA_CHARACTER_STYLE_ID = 'oiij-aora-character'

const aoraCharacterStyle = c([
  c('.aora-character', {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: '0',
    borderRadius: 'var(--aora-radius-pill, 999px)',
  }),
  // 裁剪层只包住角色本身，角标留在层外，否则右上角外移的部分会被切掉。
  c('.aora-character__media', {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    borderRadius: 'inherit',
  }),
  // 只有角色比圆形更大（`fillPx` 超出）时才真的裁剪。
  // 常态下不裁：形状是方的，猫耳、星星尖角都落在内切圆之外，按圆裁会削掉轮廓。
  c('.aora-character__media--clip', {
    overflow: 'hidden',
  }),
  // `--aora-character-fill` 让角色可以小于它所在的圆形，而圆形尺寸不变，
  // 这样一行头像里有一张内缩时仍然对齐；大于圆形时由裁剪层截断。
  c('.aora-character img', {
    display: 'block',
    width: 'var(--aora-character-fill, 100%)',
    height: 'var(--aora-character-fill, 100%)',
    objectFit: 'cover',
  }),
  c('.aora-character-picture img', {
    borderRadius: 'var(--aora-radius-pill, 999px)',
  }),
  // 群组比单个头像更宽，圆角会切掉外侧圆盘，因此这里去掉圆角。
  c('.aora-character-group', {
    position: 'relative',
    display: 'inline-block',
    flexShrink: '0',
    borderRadius: '0',
  }),
  c('.aora-character-group-item', {
    position: 'absolute',
    top: '0',
    display: 'block',
  }),
  c('.aora-character-group-item img', {
    display: 'block',
    width: '100%',
    height: '100%',
  }),
  c('.aora-character-group-overflow', {
    position: 'absolute',
    top: '0',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 'var(--aora-radius-pill, 999px)',
    background: 'var(--aora-fill)',
    color: 'var(--aora-text-muted)',
    // 字号随圆盘尺寸由内联样式给出，这里的值只在小尺寸下兜底。
    fontSize: 'var(--aora-text-xs, 0.75rem)',
    fontWeight: 'var(--aora-weight-semibold, 600)',
    fontVariantNumeric: 'tabular-nums',
    lineHeight: '1',
    padding: '0',
  }),
  // 角标默认落在右上角，并向外偏移半个身位；Badge 的 offset 可进一步微调。
  // 用独立的 `translate` 而不是 `transform`，避免和 Badge 的 offset 互相覆盖。
  c('.aora-character-badge', {
    position: 'absolute',
    top: '0',
    right: '0',
    zIndex: '1',
    translate: '35% -35%',
  }),
])

/**
 * 注入 Aora 角色头像的全局样式
 *
 * 包含单角色、群组堆叠与角标定位。同时确保 Aora Bot 的官方 tokens 已注入，
 * 因此单独使用角色组件也能取到 `--aora-status-*` 等颜色。通过
 * `@oiij/css-render` 挂载，重复调用不会重复插入。
 *
 * @example
 * ```ts
 * import { useAoraCharacterStyle } from '@oiij/aora-bot'
 *
 * useAoraCharacterStyle()
 * ```
 *
 * **Returns** 无返回值，样式会在组件挂载前注入到 `head`
 */
export function useAoraCharacterStyle(): void {
  useAoraBotStyle()
  useStyle(AORA_CHARACTER_STYLE_ID, aoraCharacterStyle)
}

/**
 * 获取 Aora 角色头像样式节点，便于自定义挂载时机
 *
 * @returns CSS Render 样式节点
 *
 * @example
 * ```ts
 * import { aoraCharacterStyleCssr } from '@oiij/aora-bot'
 *
 * const style = aoraCharacterStyleCssr()
 * style.mount({ id: 'aora-character' })
 * ```
 *
 * **Returns** Aora 角色头像的 CSS Render 样式节点
 */
export function aoraCharacterStyleCssr(): CNode {
  return aoraCharacterStyle
}

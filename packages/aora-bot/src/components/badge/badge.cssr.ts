import type { CNode } from '@oiij/css-render'
import { useStyle } from '@oiij/css-render'
import { c } from '../../cssr'
import { useAoraBotStyle } from '../aora-bot/aora-bot.cssr'

/**
 * Aora 徽标样式挂载 id
 */
export const AORA_BADGE_STYLE_ID = 'oiij-aora-badge'

const aoraBadgeStyle = c([
  // 计数徽标与状态圆点共用一套色调：`--aora-badge-ink` 由 tone 或 color 决定。
  c('.aora-badge', {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '1.125rem',
    height: '1.125rem',
    padding: '0 var(--aora-space-1, 0.25rem)',
    borderRadius: 'var(--aora-radius-pill, 999px)',
    background: 'var(--aora-badge-ink, var(--aora-status-error))',
    color: 'var(--aora-on-accent)',
    fontSize: 'var(--aora-text-xs, 0.75rem)',
    fontWeight: 'var(--aora-weight-semibold, 600)',
    fontVariantNumeric: 'tabular-nums',
    lineHeight: '1',
  }),
  // 未指定 tone 的圆点不表达“错误”，默认用强调色；计数徽标仍保持未读红。
  c('.aora-badge-dot', {
    position: 'relative',
    isolation: 'isolate',
    minWidth: '0.5625rem',
    width: '0.5625rem',
    height: '0.5625rem',
    padding: '0',
    // 圆点靠一圈底色“挖空”和底层分开，深浅两套底色由 token 给，宿主可换。
    boxShadow: '0 0 0 var(--aora-badge-gap, 2px) var(--aora-badge-gap-color, var(--aora-bg-base))',
    background: 'var(--aora-badge-ink, var(--aora-accent))',
  }),
  c('.aora-badge[data-tone="online"]', {
    '--aora-badge-ink': 'var(--aora-status-online)',
  }),
  c('.aora-badge[data-tone="busy"]', {
    '--aora-badge-ink': 'var(--aora-status-busy)',
  }),
  c('.aora-badge[data-tone="away"]', {
    '--aora-badge-ink': 'var(--aora-status-away)',
  }),
  c('.aora-badge[data-tone="offline"]', {
    '--aora-badge-ink': 'var(--aora-status-offline)',
  }),
  c('.aora-badge[data-tone="working"]', {
    '--aora-badge-ink': 'var(--aora-status-working)',
  }),
  c('.aora-badge[data-tone="attention"]', {
    '--aora-badge-ink': 'var(--aora-status-attention)',
  }),
  c('.aora-badge[data-tone="error"]', {
    '--aora-badge-ink': 'var(--aora-status-error)',
  }),
  c('.aora-badge[data-tone="info"]', {
    '--aora-badge-ink': 'var(--aora-status-info)',
  }),
  c('.aora-badge-pulse', {
    animation: 'aora-badge-pulse var(--aora-duration-pulse, 1.8s) ease-in-out infinite',
  }),
  // 扩散光环随缩放淡出，让注意力落在运动上，而不是第二个实心圆环上。
  c('.aora-badge-ring::after', {
    content: '""',
    position: 'absolute',
    inset: '0',
    zIndex: '-1',
    borderRadius: 'inherit',
    background: 'var(--aora-badge-ink, var(--aora-accent))',
    animation: 'aora-badge-ring var(--aora-duration-ring, 1.9s) ease-out infinite',
  }),
  c('@keyframes aora-badge-pulse', {
    '0%, 100%': {
      opacity: '1',
      transform: 'scale(1)',
    },
    '50%': {
      opacity: '0.55',
      transform: 'scale(0.86)',
    },
  }),
  c('@keyframes aora-badge-ring', {
    from: {
      opacity: '0.45',
      transform: 'scale(1)',
    },
    to: {
      opacity: '0',
      transform: 'scale(2.2)',
    },
  }),
  // 动效是装饰性的。保留规则而不是直接 `none`，是因为脉冲停在中间会读成“被禁用”。
  c('@media (prefers-reduced-motion: reduce)', [
    c('.aora-badge-pulse, .aora-badge-ring::after', {
      animation: 'none',
    }),
    c('.aora-badge-ring::after', {
      display: 'none',
    }),
  ]),
  c('@media (forced-colors: active)', [
    c('.aora-badge', {
      forcedColorAdjust: 'none',
    }),
    c('.aora-badge:not(.aora-badge-dot)', {
      border: '1px solid CanvasText',
      background: 'Canvas',
      color: 'CanvasText',
    }),
  ]),
])

/**
 * 注入 Aora 徽标的全局样式
 *
 * 包含计数徽标、状态圆点、脉冲与扩散光环。同时确保 Aora Bot 的官方 tokens
 * 已注入，因此单独使用徽标组件也能取到 `--aora-status-*` 等颜色。
 *
 * @example
 * ```ts
 * import { useAoraBadgeStyle } from '@oiij/aora-bot'
 *
 * useAoraBadgeStyle()
 * ```
 *
 * **Returns** 无返回值，样式会在组件挂载前注入到 `head`
 */
export function useAoraBadgeStyle(): void {
  useAoraBotStyle()
  useStyle(AORA_BADGE_STYLE_ID, aoraBadgeStyle)
}

/**
 * 获取 Aora 徽标样式节点，便于自定义挂载时机
 *
 * @returns CSS Render 样式节点
 *
 * @example
 * ```ts
 * import { aoraBadgeStyleCssr } from '@oiij/aora-bot'
 *
 * aoraBadgeStyleCssr().mount({ id: 'aora-badge' })
 * ```
 *
 * **Returns** Aora 徽标的 CSS Render 样式节点
 */
export function aoraBadgeStyleCssr(): CNode {
  return aoraBadgeStyle
}

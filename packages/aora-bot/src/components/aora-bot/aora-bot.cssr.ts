import type { CNode } from '@oiij/css-render'
import { useStyle } from '@oiij/css-render'
import { c } from '../../cssr'

/**
 * Aora Bot 样式挂载 id
 */
export const AORA_BOT_STYLE_ID = 'oiij-aora-bot'

const tokens: Record<string, string | number> = {
  '--aora-gray-50': 'oklch(98.5% .003 85)',
  '--aora-gray-100': 'oklch(96.5% .005 85)',
  '--aora-gray-200': 'oklch(93% .006 85)',
  '--aora-gray-300': 'oklch(87.5% .007 85)',
  '--aora-gray-400': 'oklch(74% .008 85)',
  '--aora-gray-500': 'oklch(60% .008 85)',
  '--aora-gray-600': 'oklch(50% .008 85)',
  '--aora-gray-700': 'oklch(40% .008 85)',
  '--aora-gray-800': 'oklch(30% .007 85)',
  '--aora-gray-850': 'oklch(25.5% .007 85)',
  '--aora-gray-900': 'oklch(21.5% .006 85)',
  '--aora-gray-950': 'oklch(18% .005 85)',
  '--aora-blue-500': 'oklch(57% .205 257)',
  '--aora-blue-600': 'oklch(51% .2 257)',
  '--aora-blue-700': 'oklch(45% .17 257)',
  '--aora-blue-400': 'oklch(70.5% .16 252)',
  '--aora-blue-300': 'oklch(77% .13 252)',
  '--aora-bg-base': 'light-dark(var(--aora-gray-50), var(--aora-gray-950))',
  '--aora-surface': 'light-dark(oklch(99.8% .002 85), var(--aora-gray-900))',
  '--aora-surface-raised': 'light-dark(oklch(100% 0 0), var(--aora-gray-850))',
  '--aora-surface-sunken': 'light-dark(var(--aora-gray-100), oklch(15% .005 85))',
  '--aora-text': 'light-dark(var(--aora-gray-900), oklch(95.5% .004 85))',
  '--aora-text-muted': 'light-dark(oklch(46% .008 85), oklch(75% .008 85))',
  '--aora-text-faint': 'light-dark(oklch(56% .008 85), oklch(63% .008 85))',
  '--aora-line': 'light-dark(oklch(20% .01 85 / .1), oklch(100% 0 0 / .1))',
  '--aora-line-strong': 'light-dark(oklch(20% .01 85 / .2), oklch(100% 0 0 / .2))',
  '--aora-fill': 'light-dark(oklch(45% .01 85 / .07), oklch(100% 0 0 / .07))',
  '--aora-fill-hover': 'light-dark(oklch(45% .01 85 / .12), oklch(100% 0 0 / .12))',
  '--aora-fill-active': 'light-dark(oklch(45% .01 85 / .18), oklch(100% 0 0 / .18))',
  '--aora-accent': 'light-dark(var(--aora-blue-500), var(--aora-blue-400))',
  '--aora-accent-hover': 'light-dark(var(--aora-blue-600), var(--aora-blue-300))',
  '--aora-accent-active': 'light-dark(var(--aora-blue-700), var(--aora-blue-300))',
  '--aora-accent-soft': 'light-dark(oklch(57% .205 257 / .1), oklch(70.5% .16 252 / .16))',
  '--aora-on-accent': 'light-dark(oklch(100% 0 0), oklch(20% .03 260))',
  '--aora-focus': 'var(--aora-accent)',
  '--aora-scrim': 'light-dark(oklch(20% .01 85 / .42), oklch(0% 0 0 / .52))',
  '--aora-on-scrim': 'oklch(100% 0 0)',
  '--aora-status-online': 'light-dark(oklch(64.1% .133 157.7), oklch(77.9% .165 157.3))',
  '--aora-status-busy': 'light-dark(oklch(62.6% .193 23), oklch(70.1% .19 21.2))',
  '--aora-status-away': 'light-dark(oklch(75.8% .14 76.7), oklch(82.7% .169 90.5))',
  '--aora-status-offline': 'light-dark(oklch(64.5% .016 277.7), oklch(59.4% .014 276))',
  '--aora-status-working': 'var(--aora-accent)',
  '--aora-status-attention': 'light-dark(oklch(69.1% .191 45), oklch(75.2% .166 51))',
  '--aora-status-error': 'light-dark(oklch(59% .195 24), oklch(73.7% .161 20))',
  '--aora-status-info': 'light-dark(oklch(54.2% .179 288), oklch(70.4% .16 289))',
  '--aora-radius-xs': '4px',
  '--aora-radius-sm': '6px',
  '--aora-radius-md': '10px',
  '--aora-radius-lg': '16px',
  '--aora-radius-pill': '999px',
  '--aora-space-1': '4px',
  '--aora-space-2': '8px',
  '--aora-text-xs': '0.75rem',
  '--aora-text-sm': '0.875rem',
  '--aora-weight-semibold': '600',
  '--aora-duration-instant': '80ms',
  '--aora-duration-fast': '.12s',
  '--aora-duration-base': '.18s',
  '--aora-duration-slow': '.28s',
  '--aora-duration-slower': '.48s',
  '--aora-ease-standard': 'cubic-bezier(.2, 0, 0, 1)',
  '--aora-ease-out': 'cubic-bezier(.16, 1, .3, 1)',
  '--aora-ease-in': 'cubic-bezier(.4, 0, 1, 1)',
  '--aora-ease-in-out': 'cubic-bezier(.65, 0, .35, 1)',
  '--aora-ease-spring': 'cubic-bezier(.22, 1.2, .36, 1)',
  // 徽标节奏与圆点挖空边：放在 tokens 里，宿主要在深色卡片/图片上叠角标时可以只换 gap 颜色。
  '--aora-duration-pulse': '1.8s',
  '--aora-duration-ring': '1.9s',
  '--aora-badge-gap': '2px',
  '--aora-badge-gap-color': 'var(--aora-bg-base)',
}

const aoraBotStyle = c([
  // tokens 挂在 `:where(:root)`：`--aora-*` 是自有命名空间，只被本包组件读取；
  // `color-scheme` 是低优先级的默认值，宿主页面自己声明（`:root`、媒体查询、主题类）即可覆盖。
  c(':where(:root)', {
    colorScheme: 'light dark',
    ...tokens,
  }),
  // 只用类名切主题的页面（Dark Reader、各类主题库）本身不会声明 `color-scheme`，
  // 这里补一层；但只认领本包组件，不再顺手改第三方 `.rp-dark` 整棵子树的配色方案。
  c(':where(.dark, [data-theme="dark"], .rp-dark) :is(.aora-bot, .aora-character, .aora-badge)', {
    colorScheme: 'dark',
  }),
  c(':where(.light, [data-theme="light"]) :is(.aora-bot, .aora-character, .aora-badge)', {
    colorScheme: 'light',
  }),
  c('@media (prefers-reduced-motion: reduce)', [
    c(':where(:root)', {
      '--aora-duration-instant': '1ms',
      '--aora-duration-fast': '1ms',
      '--aora-duration-base': '1ms',
      '--aora-duration-slow': '1ms',
      '--aora-duration-slower': '1ms',
    }),
  ]),
  c('.aora-bot', {
    '--aora-bg': 'var(--aora-bg-base, Canvas)',
    'filter': 'var(--aora-mark-filter, none)',
    'flexShrink': '0',
    'display': 'inline-flex',
    'position': 'relative',
  }),
  c('.aora-bot > svg', {
    width: '100%',
    height: 'auto',
    display: 'block',
    overflow: 'visible',
    userSelect: 'none',
  }),
])

/**
 * 注入 Aora Bot 的全局样式
 *
 * 包含官方 tokens、`color-scheme` 明暗切换、徽标强调色以及角色基础布局。
 * 通过 `@oiij/css-render` 挂载，重复调用不会重复插入。
 *
 * @example
 * ```ts
 * import { useAoraBotStyle } from '@oiij/aora-bot'
 *
 * useAoraBotStyle()
 * ```
 *
 * **Returns** 无返回值，样式会在组件挂载前注入到 `head`
 */
export function useAoraBotStyle(): void {
  useStyle(AORA_BOT_STYLE_ID, aoraBotStyle)
}

/**
 * 获取 Aora Bot 样式节点，便于自定义挂载时机
 *
 * @returns CSS Render 样式节点
 *
 * @example
 * ```ts
 * import { aoraBotStyleCssr } from '@oiij/aora-bot'
 *
 * const style = aoraBotStyleCssr()
 * style.mount({ id: 'aora-bot' })
 * ```
 *
 * **Returns** Aora Bot 的 CSS Render 样式节点
 */
export function aoraBotStyleCssr(): CNode {
  return aoraBotStyle
}

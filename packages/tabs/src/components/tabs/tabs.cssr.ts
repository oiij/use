import type { CNode } from '@oiij/css-render'
import { useBem, useStyle } from '@oiij/css-render'

const { c } = useBem()

/**
 * Tabs 样式挂载 id
 */
export const TABS_STYLE_ID = 'oiij-tabs'

const tabsStyle = c([
  c('.o-tabs', {
    position: 'relative',
    display: 'inline-flex',
    maxWidth: '100%',
    padding: '4px',
    boxSizing: 'border-box',
    borderRadius: '999px',
    background: 'var(--o-tabs-bg)',
    border: '1px solid var(--o-tabs-border)',
    isolation: 'isolate',
    verticalAlign: 'middle',
  }),
  c('.o-tabs__list', {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    width: 'max-content',
    maxWidth: '100%',
    overflowX: 'auto',
    overscrollBehaviorX: 'contain',
    scrollbarWidth: 'none',
  }),
  c('.o-tabs__list::-webkit-scrollbar', {
    display: 'none',
  }),
  c('.o-tabs__scroll', {
    position: 'absolute',
    top: '0',
    bottom: '0',
    zIndex: '20',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    padding: '0',
    border: '0',
    background: 'transparent',
    color: 'var(--o-tabs-active-bg)',
    font: 'inherit',
    cursor: 'pointer',
    transition: 'opacity .15s cubic-bezier(.4, 0, .2, 1)',
  }),
  c('.o-tabs__scroll:hover', {
    opacity: '0.7',
  }),
  c('.o-tabs__scroll:focus-visible', {
    outline: '2px solid var(--o-tabs-active-bg)',
    outlineOffset: '-4px',
  }),
  c('.o-tabs__scroll:disabled', {
    pointerEvents: 'none',
    opacity: '0',
    cursor: 'default',
  }),
  c('.o-tabs__scroll--start', {
    left: '0',
    borderRadius: '999px 0 0 999px',
  }),
  c('.o-tabs__scroll--end', {
    right: '0',
    borderRadius: '0 999px 999px 0',
  }),
  c('.o-tabs__scroll svg', {
    display: 'block',
    width: '20px',
    height: '20px',
  }),
  c('.o-tabs__fade', {
    pointerEvents: 'none',
    position: 'absolute',
    top: '0',
    bottom: '0',
    zIndex: '10',
    width: '40px',
    backdropFilter: 'blur(2px)',
  }),
  c('.o-tabs__fade--start', {
    left: '0',
    borderRadius: 'inherit',
    borderTopRightRadius: '0',
    borderBottomRightRadius: '0',
    maskImage: 'linear-gradient(to right, black, transparent)',
  }),
  c('.o-tabs__fade--end', {
    right: '0',
    borderRadius: 'inherit',
    borderTopLeftRadius: '0',
    borderBottomLeftRadius: '0',
    maskImage: 'linear-gradient(to left, black, transparent)',
  }),
  c('.o-tabs__indicator', {
    position: 'absolute',
    top: '0',
    left: '0',
    zIndex: '0',
    borderRadius: '999px',
    background: 'var(--o-tabs-active-bg)',
    boxShadow: 'var(--o-tabs-shadow)',
    pointerEvents: 'none',
    willChange: 'transform, width, height',
  }),
  c('.o-tabs__indicator.is-underline', {
    borderRadius: '0',
  }),
  c('.o-tabs__indicator.is-pill', {
    borderRadius: '999px',
  }),
  c('.o-tabs__indicator.is-segment', {
    borderRadius: '999px',
  }),
  c('.o-tabs.is-chrome', {
    padding: '6px 4px 0',
    borderRadius: '0',
    border: '0',
    background: 'color-mix(in oklab, var(--o-tabs-bg) 88%, var(--o-tabs-active-bg))',
  }),
  c('.o-tabs.is-chrome .o-tabs__list', {
    alignItems: 'flex-end',
    gap: '0',
  }),
  c('.o-tabs__tab.is-chrome', {
    minHeight: '38px',
    padding: '8px 18px 9px',
    borderRadius: '0',
  }),
  c('.o-tabs__tab.is-chrome.is-active', {
    color: 'var(--o-tabs-active-bg)',
  }),
  c('.o-tabs__indicator.is-chrome', {
    display: 'flex',
    alignItems: 'flex-end',
    borderRadius: '0',
    background: 'transparent',
  }),
  c('.o-tabs__chrome-block', {
    flex: '1',
    height: '100%',
    background: 'var(--o-tabs-active-fg)',
    borderRadius: '10px 10px 0 0',
  }),
  c('.o-tabs__chrome-corner', {
    width: '10px',
    height: '10px',
    flex: 'none',
    fill: 'var(--o-tabs-active-fg)',
  }),
  c('.o-tabs__tab', {
    position: 'relative',
    zIndex: '1',
    display: 'inline-flex',
    alignItems: 'center',
    flex: 'none',
    margin: '0',
    padding: '6px 14px',
    border: '0',
    borderRadius: '999px',
    boxSizing: 'border-box',
    background: 'transparent',
    color: 'var(--o-tabs-fg)',
    fontFamily: 'inherit',
    fontSize: '13px',
    fontWeight: '500',
    lineHeight: '1.4',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'color .18s ease, background-color .18s ease',
  }),
  c('.o-tabs__tab.is-active', {
    color: 'var(--o-tabs-active-fg)',
  }),
  c('.o-tabs__tab.is-disabled', {
    opacity: '0.4',
    cursor: 'default',
  }),
  c('.o-tabs__tab.is-disabled:hover', {
    color: 'var(--o-tabs-fg)',
  }),
  c('.o-tabs__tab:not(.is-active):hover', {
    color: 'var(--o-tabs-active-bg)',
  }),
  c('.o-tabs__tab:focus-visible', {
    outline: '2px solid var(--o-tabs-active-fg)',
    outlineOffset: '-2px',
  }),
  c('.o-tabs__icon', {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    marginRight: '6px',
    flex: 'none',
    fontSize: '16px',
  }),
  c('.o-tabs__icon-inner', {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
  }),
  c('.o-tabs__icon svg', {
    width: '1em',
    height: '1em',
  }),
  c('.o-tabs__label', {
    display: 'inline-block',
  }),
  c('.o-tabs__close', {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    margin: '0 0 0 2px',
    padding: '0',
    border: '0',
    borderRadius: '50%',
    background: 'transparent',
    color: 'var(--o-tabs-close-color)',
    cursor: 'pointer',
    opacity: '0.6',
    transition: 'opacity .15s ease, background-color .15s ease',
  }),
  c('.o-tabs__close:hover', {
    background: 'var(--o-tabs-hover-bg)',
    opacity: '1',
  }),
  c('.o-tabs__close:focus-visible', {
    outline: '2px solid var(--o-tabs-active-fg)',
    outlineOffset: '1px',
  }),
  c('.o-tabs__close svg', {
    display: 'block',
    width: '10px',
    height: '10px',
  }),
  c('.o-tabs__spinner', {
    width: '14px',
    height: '14px',
    marginRight: '6px',
    flex: 'none',
    border: '2px solid currentColor',
    borderTopColor: 'transparent',
    borderRadius: '999px',
    opacity: '0.7',
    animation: 'o-tabs-spin .6s linear infinite',
  }),
  c('@keyframes o-tabs-spin', {
    to: {
      transform: 'rotate(360deg)',
    },
  }),
  c('.o-tabs__tab.is-loading', {
    cursor: 'default',
  }),
  c('.o-tabs__tab.is-loading:not(.is-active):hover', {
    color: 'var(--o-tabs-fg)',
  }),
  c('.o-tabs.is-underline', {
    padding: '0',
    borderRadius: '0',
    background: 'transparent',
    border: '0',
  }),
  c('.o-tabs.is-underline .o-tabs__list', {
    background: 'linear-gradient(to top, var(--o-tabs-border) 0 1px, transparent 1px)',
  }),
  c('.o-tabs__tab.is-underline', {
    minHeight: '44px',
    padding: '4px 12px 10px',
    borderRadius: '8px',
  }),
  c('.o-tabs__tab.is-underline.is-active', {
    color: 'var(--o-tabs-active-bg)',
  }),
  c('.o-tabs.is-segment', {
    display: 'flex',
    width: '100%',
    padding: '2px',
  }),
  c('.o-tabs.is-segment .o-tabs__list', {
    flex: '1',
    width: 'auto',
    minWidth: '0',
    gap: '0',
  }),
  c('.o-tabs.is-segment .o-tabs__tab', {
    flex: '1',
    justifyContent: 'center',
  }),
  c('@media (prefers-reduced-motion: reduce)', [
    c('.o-tabs__tab, .o-tabs__close', {
      transition: 'none',
    }),
    c('.o-tabs__spinner', {
      animation: 'none',
    }),
  ]),
])

/**
 * 注入 Tabs 组件样式
 *
 * @example
 * ```ts
 * import { useTabsStyle } from '@oiij/tabs'
 *
 * useTabsStyle()
 * ```
 *
 * **Returns** 无返回值，样式会在挂载前注入到 `head`
 */
export function useTabsStyle(): void {
  useStyle(TABS_STYLE_ID, tabsStyle)
}

/**
 * 获取 Tabs 样式节点，便于自定义挂载时机
 *
 * @example
 * ```ts
 * import { tabsCssr } from '@oiij/tabs'
 *
 * tabsCssr().mount({ id: 'oiij-tabs' })
 * ```
 *
 * **Returns** Tabs 组件的 CSS Render 样式节点
 */
export function tabsCssr(): CNode {
  return tabsStyle
}

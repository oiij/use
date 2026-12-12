/** 组件主题色变量：默认亮色，`.dark` / `[data-theme="dark"]` 与页面的 `color-scheme` 依次覆盖。 */
export const GLASS_THEME_CSS = `
:root,.light,[data-theme=light]{
--lg-fg:#171717;
--lg-fg-muted:#737373;
--lg-fg-subtle:#6e6e75;
--lg-track:rgb(0 0 0 / .05);
--lg-surface-highlight:#fff;
--lg-clear-border:rgb(0 0 0 / .1);
--lg-clear-bg:rgb(255 255 255 / .6);
--lg-field-bg:rgb(255 255 255 / .7);
--lg-hover:rgb(0 0 0 / .08);
--lg-danger:#dc2626;
--lg-popup-bg:rgb(255 255 255 / .86);
--lg-popup-border:rgb(0 0 0 / .1);
--lg-tinted-bg:#fff;
}
.dark,[data-theme=dark]{
--lg-fg:#fff;
--lg-fg-muted:#a3a3a3;
--lg-fg-subtle:#8d8d95;
--lg-track:rgb(255 255 255 / .08);
--lg-surface-highlight:#404040;
--lg-clear-border:rgb(255 255 255 / .15);
--lg-clear-bg:rgb(255 255 255 / .1);
--lg-field-bg:rgb(23 23 23 / .7);
--lg-hover:rgb(255 255 255 / .12);
--lg-danger:#f87171;
--lg-popup-bg:rgb(23 23 23 / .86);
--lg-popup-border:rgb(255 255 255 / .14);
--lg-tinted-bg:#2b2b2b;
}
@supports (color:light-dark(#fff,#000)){
:root:not(.dark):not(.light):not([data-theme]){
--lg-fg:light-dark(#171717,#fff);
--lg-fg-muted:light-dark(#737373,#a3a3a3);
--lg-fg-subtle:light-dark(#6e6e75,#8d8d95);
--lg-track:light-dark(rgb(0 0 0 / .05),rgb(255 255 255 / .08));
--lg-surface-highlight:light-dark(#fff,#404040);
--lg-clear-border:light-dark(rgb(0 0 0 / .1),rgb(255 255 255 / .15));
--lg-clear-bg:light-dark(rgb(255 255 255 / .6),rgb(255 255 255 / .1));
--lg-field-bg:light-dark(rgb(255 255 255 / .7),rgb(23 23 23 / .7));
--lg-hover:light-dark(rgb(0 0 0 / .08),rgb(255 255 255 / .12));
--lg-danger:light-dark(#dc2626,#f87171);
--lg-popup-bg:light-dark(rgb(255 255 255 / .86),rgb(23 23 23 / .86));
--lg-popup-border:light-dark(rgb(0 0 0 / .1),rgb(255 255 255 / .14));
--lg-tinted-bg:light-dark(#fff,#2b2b2b);
}
}
`

let themeInstalled = false

/** 注入主题变量，每个页面只注入一次；服务端渲染环境下跳过。 */
export function ensureGlassTheme(): void {
  if (themeInstalled || typeof document === 'undefined')
    return
  if (document.querySelector('style[data-liquid-glass-theme]'))
    return
  const style = document.createElement('style')
  style.dataset.liquidGlassTheme = ''
  style.textContent = GLASS_THEME_CSS
  document.head.appendChild(style)
  themeInstalled = true
}

/** 当前元素所处的明暗：最近的 `data-theme` 优先，其次是最近的 `.dark` / `.light`，最后按页面的 `color-scheme` 判断。 */
export function resolveGlassTheme(el?: Element | null): 'light' | 'dark' {
  const scoped = el?.closest('[data-theme]')?.getAttribute('data-theme')
  if (scoped === 'dark' || scoped === 'light')
    return scoped
  let node: Element | null = el ?? document.documentElement
  while (node) {
    if (node.classList.contains('dark'))
      return 'dark'
    if (node.classList.contains('light'))
      return 'light'
    node = node.parentElement
  }
  // 与 CSS 的 light-dark() 同一套判断：页面声明了 color-scheme 就按它，未声明按亮色。
  const scheme = getComputedStyle(document.documentElement).colorScheme || ''
  if (scheme.includes('dark') && !scheme.includes('light'))
    return 'dark'
  if (scheme.includes('light') && !scheme.includes('dark'))
    return 'light'
  if (scheme.includes('dark') && scheme.includes('light'))
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return 'light'
}

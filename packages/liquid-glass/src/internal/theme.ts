/** 组件主题色变量：默认亮色，`.dark` / `[data-theme="dark"]` 与页面的 `color-scheme` 依次覆盖。 */
export const GLASS_THEME_CSS = `
:root,.light,[data-theme=light]{
--lg-fg:#171717;
--lg-fg-muted:#737373;
--lg-fg-subtle:#6e6e75;
--lg-track:rgb(0 0 0 / .05);
--lg-track-frosted:rgb(255 255 255 / .7);
--lg-track-highlight:rgb(0 0 0 / .075);
--lg-track-over-text:rgb(245 245 245 / .9);
--lg-fg-over-text:#525252;
--lg-surface-highlight:#fff;
--lg-clear-border:rgb(0 0 0 / .1);
--lg-clear-bg:rgb(255 255 255 / .6);
--lg-field-bg:rgb(255 255 255 / .7);
--lg-hover:rgb(0 0 0 / .08);
--lg-danger:#dc2626;
--lg-popup-bg:rgb(255 255 255 / .86);
--lg-popup-border:rgb(0 0 0 / .1);
--lg-tinted-bg:#fff;
--lg-solid-bg:#fff;
--lg-focus:#3291ff;
}
.dark,[data-theme=dark]{
--lg-fg:#fff;
--lg-fg-muted:#a3a3a3;
--lg-fg-subtle:#8d8d95;
--lg-track:rgb(255 255 255 / .08);
--lg-track-frosted:rgb(38 38 38 / .7);
--lg-track-highlight:rgb(0 0 0 / .34);
--lg-track-over-text:rgb(23 23 23 / .9);
--lg-fg-over-text:#d4d4d4;
--lg-surface-highlight:#404040;
--lg-clear-border:rgb(255 255 255 / .15);
--lg-clear-bg:rgb(255 255 255 / .1);
--lg-field-bg:rgb(23 23 23 / .7);
--lg-hover:rgb(255 255 255 / .12);
--lg-danger:#f87171;
--lg-popup-bg:rgb(23 23 23 / .86);
--lg-popup-border:rgb(255 255 255 / .14);
--lg-tinted-bg:#2b2b2b;
--lg-solid-bg:#171717;
--lg-focus:#5aa9ff;
}
@supports (color:light-dark(#fff,#000)){
:root:not(.dark):not(.light):not([data-theme]){
--lg-fg:light-dark(#171717,#fff);
--lg-fg-muted:light-dark(#737373,#a3a3a3);
--lg-fg-subtle:light-dark(#6e6e75,#8d8d95);
--lg-track:light-dark(rgb(0 0 0 / .05),rgb(255 255 255 / .08));
--lg-track-frosted:light-dark(rgb(255 255 255 / .7),rgb(38 38 38 / .7));
--lg-track-highlight:light-dark(rgb(0 0 0 / .075),rgb(0 0 0 / .34));
--lg-track-over-text:light-dark(rgb(245 245 245 / .9),rgb(23 23 23 / .9));
--lg-fg-over-text:light-dark(#525252,#d4d4d4);
--lg-surface-highlight:light-dark(#fff,#404040);
--lg-clear-border:light-dark(rgb(0 0 0 / .1),rgb(255 255 255 / .15));
--lg-clear-bg:light-dark(rgb(255 255 255 / .6),rgb(255 255 255 / .1));
--lg-field-bg:light-dark(rgb(255 255 255 / .7),rgb(23 23 23 / .7));
--lg-hover:light-dark(rgb(0 0 0 / .08),rgb(255 255 255 / .12));
--lg-danger:light-dark(#dc2626,#f87171);
--lg-popup-bg:light-dark(rgb(255 255 255 / .86),rgb(23 23 23 / .86));
--lg-popup-border:light-dark(rgb(0 0 0 / .1),rgb(255 255 255 / .14));
--lg-tinted-bg:light-dark(#fff,#2b2b2b);
--lg-solid-bg:light-dark(#fff,#171717);
--lg-focus:light-dark(#3291ff,#5aa9ff);
}
}
/* 强制色下玻璃的像素没有意义：变量一律取系统色，组件的实底与描边由 GLASS_CSS 兜底。 */
@media (forced-colors:active){
:root,.light,[data-theme=light],.dark,[data-theme=dark]{
--lg-fg:CanvasText;
--lg-fg-muted:GrayText;
--lg-fg-subtle:GrayText;
--lg-track:ButtonBorder;
--lg-track-frosted:Canvas;
--lg-track-highlight:Highlight;
--lg-track-over-text:Canvas;
--lg-fg-over-text:CanvasText;
--lg-surface-highlight:Canvas;
--lg-clear-border:ButtonBorder;
--lg-clear-bg:Canvas;
--lg-field-bg:Canvas;
--lg-hover:Highlight;
--lg-danger:CanvasText;
--lg-popup-bg:Canvas;
--lg-popup-border:ButtonBorder;
--lg-tinted-bg:Canvas;
--lg-solid-bg:Canvas;
--lg-focus:Highlight;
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

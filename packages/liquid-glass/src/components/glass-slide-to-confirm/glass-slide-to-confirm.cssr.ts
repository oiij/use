import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-slide'

/** 深色主题的选择器：文档站点用 `.dark`，其它宿主可用 `data-theme="dark"`。 */
const DARK = ':is(.dark, [data-theme=dark])'

/** 静止时轨道与填充的形状：盒子上下各多 8px，给薄膜鼓起留空间。 */
export const REST = 'inset(8px 0 round 999px)'

/**
 * 确认滑块的结构、尺寸与兜底外观。
 *
 * 颜色与几何全部走 CSS 变量或兜底值，使用方传入的 `bg-*`、`text-*` 类仍可覆盖填充色。
 */
export function glassSlideCssr() {
  return c([
    c('.lg-slide', {
      'position': 'relative',
      'isolation': 'isolate',
      'display': 'block',
      'width': '100%',
      'fontFamily': 'inherit',
      'fontWeight': '500',
      'whiteSpace': 'nowrap',
      'color': '#525252',
      'outline': 'none',
      'userSelect': 'none',
      'cursor': 'grab',
      'touchAction': 'pan-y',
      'WebkitTapHighlightColor': 'transparent',
      'borderRadius': '999px',
      '--lg-slide-fill': '#3291ff',
      '--lg-slide-fill-ink': '#fff',
    }, [
      c('&:focus-visible', {
        outline: '2px solid var(--lg-focus, #3291ff)',
        outlineOffset: '2px',
      }),
      c('&[aria-disabled="true"]', {
        cursor: 'default',
      }),
      // 动作在跑或已确认：保留焦点，但不再接受指针与键盘
      c('&[aria-readonly="true"]', {
        cursor: 'default',
      }),
      c('&[data-disabled]', {
        cursor: 'not-allowed',
        opacity: '0.4',
      }),
      c('svg', {
        flexShrink: '0',
      }),
      // 引擎把画布放在整个滑块后面的一层，尺寸由 JS 按拇指大小写
      c('.lg-slide__canvas', {
        position: 'absolute',
        zIndex: '30',
        display: 'block',
        width: '0',
        height: '0',
        maxWidth: 'none',
        pointerEvents: 'none',
      }),
      c('.lg-slide__track', {
        position: 'absolute',
        top: '0',
        right: '0',
        bottom: '0',
        left: '0',
      }),
      c('.lg-slide__bed', {
        position: 'absolute',
        top: '-8px',
        right: '0',
        bottom: '-8px',
        left: '0',
        borderRadius: '999px',
        backgroundColor: 'rgb(0 0 0 / 0.06)',
        clipPath: REST,
      }),
      // 成功时整条轨道染上的颜色，圆角而不是裁切：clip-path 会在边缘留一道暗缝
      c('.lg-slide__done', {
        position: 'absolute',
        inset: '0',
        borderRadius: '999px',
        opacity: '0',
        backgroundColor: 'var(--lg-slide-fill)',
        color: 'var(--lg-slide-fill-ink)',
      }),
      // 确认后轨道向左收进拇指，状态文字随它的左缘离开
      c('.lg-slide__status', {
        position: 'absolute',
        top: '0',
        right: '100%',
        display: 'flex',
        alignItems: 'center',
        height: '100%',
        paddingRight: '12px',
        whiteSpace: 'nowrap',
        color: '#171717',
        opacity: '0',
      }),
      c('.lg-slide__label', {
        position: 'absolute',
        top: '0',
        right: '0',
        bottom: '0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: '0 8px',
      }),
      c('.lg-slide__label--failed', {
        color: '#dc2626',
      }),
      // 微光：暗淡的标签之上叠一份点亮的同名标签，用一条移动的光带裁切
      c('.lg-slide__shimmer', {
        position: 'relative',
      }),
      c('.lg-slide__lit', {
        color: '#a3a3a3',
      }),
      c('.lg-slide__band', {
        position: 'absolute',
        inset: '0',
        color: '#000',
        transform: 'translateX(-75%)',
      }),
      c('.lg-slide__band > span', {
        position: 'absolute',
        inset: '0',
        display: 'block',
        transform: 'translateX(75%)',
      }),
      // 拇指拖出的填充：盒子比拇指上下各高 8px，标签在这里再画一份
      c('.lg-slide__fill', {
        position: 'absolute',
        top: '-4px',
        left: '4px',
        overflow: 'hidden',
        borderRadius: '999px',
        backgroundColor: 'var(--lg-slide-fill)',
        color: 'var(--lg-slide-fill-ink)',
        clipPath: REST,
      }),
      c('.lg-slide__copy', {
        position: 'absolute',
        top: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: '0 8px',
      }),
      c('.lg-slide__thumb', {
        position: 'absolute',
        top: '4px',
        left: '4px',
        zIndex: '40',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#171717',
        transition: 'color 150ms',
      }),
      // 玻璃画出来后圆盘才让位；拖动中图标取填充色的文字色
      c('.lg-slide__disc', {
        position: 'absolute',
        inset: '0',
        borderRadius: '999px',
        backgroundColor: '#fff',
        boxShadow: '0 1px 2px rgb(0 0 0 / 0.14), 0 3px 8px rgb(0 0 0 / 0.12)',
      }),
      c('.lg-slide__mark', {
        position: 'relative',
        display: 'flex',
      }),
      c('.lg-slide__mark--mirror', {
        transition: 'filter 200ms',
      }),
      c('.lg-slide__glyph', {
        display: 'flex',
      }),
      // 加载图标与对勾共用同一个小盒，透明度由弹簧写
      c('.lg-slide__stacked', {
        position: 'absolute',
        inset: '0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: '0',
      }),
      c('.lg-slide__check', {
        color: 'var(--glass-slide-ink)',
      }),
      c('.lg-slide__sr', {
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: '0',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: '0',
      }),
      c('&[data-glass-moving] .lg-slide__disc', {
        opacity: '0',
      }),
      c('&[data-glass-traveling] .lg-slide__thumb--fill', {
        color: 'var(--glass-slide-ink)',
      }),
      c('&[data-glass-traveling] .lg-slide__mark--mirror', {
        filter: 'drop-shadow(0 0 5px rgb(255 255 255 / 0.35))',
      }),
      // 暗页上静止的清透玻璃里，图标要转白才看得见（与上游的 `data-glass-tone` 同口径）
      c('&[data-glass-moving][data-state="idle"][data-glass-tone="dark"]:not([data-glass-traveling]) .lg-slide__thumb', {
        color: '#fff',
      }),
      c('@media (prefers-reduced-motion: reduce)', [
        // 减弱动效时标签保持原色，光带也不出现
        c('.lg-slide__lit', {
          color: 'inherit',
        }),
        c('.lg-slide__band', {
          display: 'none',
        }),
      ]),
    ]),
    c('.lg-slide--sm', {
      height: '40px',
      fontSize: '13px',
    }, [
      c('.lg-slide__label', { left: '40px' }),
      c('.lg-slide__copy', { left: '36px', height: '40px' }),
      c('.lg-slide__thumb', { width: '32px', height: '32px' }),
      c('.lg-slide__fill', { width: '32px', height: '48px' }),
      c('svg', { width: '16px', height: '16px' }),
    ]),
    c('.lg-slide--md', {
      height: '48px',
      fontSize: '14px',
    }, [
      c('.lg-slide__label', { left: '48px' }),
      c('.lg-slide__copy', { left: '44px', height: '48px' }),
      c('.lg-slide__thumb', { width: '40px', height: '40px' }),
      c('.lg-slide__fill', { width: '40px', height: '56px' }),
      c('svg', { width: '18px', height: '18px' }),
    ]),
    c('.lg-slide--lg', {
      height: '56px',
      fontSize: '15px',
    }, [
      c('.lg-slide__label', { left: '56px' }),
      c('.lg-slide__copy', { left: '52px', height: '56px' }),
      c('.lg-slide__thumb', { width: '48px', height: '48px' }),
      c('.lg-slide__fill', { width: '48px', height: '64px' }),
      c('svg', { width: '20px', height: '20px' }),
    ]),
    c('.lg-slide--xl', {
      height: '96px',
      fontSize: '20px',
    }, [
      c('.lg-slide__label', { left: '96px' }),
      c('.lg-slide__copy', { left: '92px', height: '96px' }),
      c('.lg-slide__thumb', { width: '88px', height: '88px' }),
      c('.lg-slide__fill', { width: '88px', height: '104px' }),
      c('svg', { width: '32px', height: '32px' }),
    ]),
    c(`${DARK} .lg-slide`, {
      color: '#d4d4d4',
    }, [
      c('.lg-slide__bed', {
        backgroundColor: 'rgb(255 255 255 / 0.1)',
      }),
      c('.lg-slide__status', {
        color: '#fff',
      }),
      c('.lg-slide__label--failed', {
        color: '#f87171',
      }),
      c('.lg-slide__lit', {
        color: '#737373',
      }),
      c('.lg-slide__band', {
        color: '#fff',
      }),
      c('.lg-slide__thumb', {
        color: '#171717',
      }),
      // 空轨道上的拇指在拖动时透出页面本身，图标改用白色
      c('&[data-glass-traveling] .lg-slide__thumb--bare', {
        color: '#fff',
      }),
    ]),
  ])
}

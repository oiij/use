import type { GlassButtonSize } from './types'
import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-button'

/** 尺寸对应的类名 */
export const buttonSizeClass: Record<GlassButtonSize, string> = {
  sm: 'lg-button--sm',
  md: 'lg-button--md',
  lg: 'lg-button--lg',
  xl: 'lg-button--xl',
}

/**
 * 按钮的结构、尺寸与 fallback 样式。
 * fallback 用 `:where()` 降低优先级，使用方的 `bg-*`、`text-*` 等类仍可覆盖。
 */
export function glassButtonCssr() {
  return c([
    c('.lg-button', {
      position: 'relative',
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
      justifyContent: 'center',
      boxSizing: 'border-box',
      fontFamily: 'inherit',
      fontWeight: '600',
      lineHeight: '1',
      whiteSpace: 'nowrap',
      userSelect: 'none',
      cursor: 'pointer',
      outline: 'none',
    }, [
      c('&:focus-visible', {
        outline: '2px solid var(--lg-focus, #3291ff)',
        outlineOffset: '2px',
      }),
      c('&:disabled, &[aria-disabled="true"]', {
        cursor: 'not-allowed',
        opacity: '0.4',
      }),
      c('svg', {
        flexShrink: '0',
      }),
    ]),
    c('.lg-button--sm', {
      height: '32px',
      gap: '6px',
      padding: '0 16px',
      fontSize: '13px',
    }, [
      c('svg', {
        width: '14px',
        height: '14px',
      }),
    ]),
    c('.lg-button--md', {
      height: '40px',
      gap: '8px',
      padding: '0 20px',
      fontSize: '14px',
    }, [
      c('svg', {
        width: '16px',
        height: '16px',
      }),
    ]),
    c('.lg-button--lg', {
      height: '48px',
      gap: '8px',
      padding: '0 24px',
      fontSize: '15px',
    }, [
      c('svg', {
        width: '18px',
        height: '18px',
      }),
    ]),
    c('.lg-button--xl', {
      height: '64px',
      gap: '10px',
      padding: '0 32px',
      fontSize: '18px',
    }, [
      c('svg', {
        width: '20px',
        height: '20px',
      }),
    ]),
    // 默认胶囊圆角；使用方传入 rounded-* 时不会添加该类
    c('.lg-button--pill', {
      borderRadius: '999px',
    }),
    // 清透玻璃的兜底外观，玻璃绘制后由引擎接管
    c(':where(.lg-button--clear)', {
      border: '1px solid var(--lg-clear-border, rgb(0 0 0 / .1))',
      backgroundColor: 'var(--lg-clear-bg, rgb(255 255 255 / .6))',
      color: 'var(--lg-fg, #171717)',
      boxShadow: '0 1px 2px rgb(0 0 0 / 0.05)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    // 引擎只能读 solid / none 的边框；着色玻璃需要重置按钮默认的 outset
    c('.lg-button--borderless', {
      borderStyle: 'solid',
      borderWidth: '0',
    }),
    c('.lg-button--bordered', {
      borderStyle: 'solid',
    }),
    c(':where(.lg-button--tinted)', {
      backgroundColor: 'transparent',
    }),
    // 玻璃判断出明暗后，文字跟随玻璃自身色调
    c('.lg-button[data-glass-tone="dark"]', {
      color: '#fff',
    }),
    c('.lg-button[data-glass-tone="light"]', {
      color: '#171717',
    }),
    // 处理中（onClick 返回 Promise）：光标改「等待」，按压由 aria-disabled 挡掉，焦点不丢
    c('.lg-button[data-glass-pending]', {
      cursor: 'progress',
    }),
    // 呼吸的点：降低动效时它淡进来就停住，不做缩放循环
    c('.lg-button__pending', {
      width: '6px',
      height: '6px',
      marginLeft: '2px',
      borderRadius: '999px',
      backgroundColor: 'currentColor',
      animation: 'lg-button-breathe 1.1s ease-in-out infinite',
    }),
    c('@keyframes lg-button-breathe', {
      '0%, 100%': { opacity: '0.25', transform: 'scale(0.8)' },
      '50%': { opacity: '1', transform: 'scale(1)' },
    }),
    c('.lg-button__sr', {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clip: 'rect(0 0 0 0)',
      whiteSpace: 'nowrap',
    }),
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-button__pending', {
        animation: 'none',
        opacity: '0.6',
      }),
    ]),
  ])
}

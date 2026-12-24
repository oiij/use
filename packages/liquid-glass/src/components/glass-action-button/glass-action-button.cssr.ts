import type { GlassActionButtonSize } from './types'
import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-action-button'

/**
 * 每个尺寸的液滴分离距离、合并后的右内边距与分隔线位置（px）。
 * 数值来自上游组件，不要随意调整，否则液滴与主体的衔接会错位。
 */
export const actionButtonSize: Record<GlassActionButtonSize, { apart: number, merged: number, cap: number }> = {
  sm: { apart: 52, merged: 30, cap: 32 },
  md: { apart: 65, merged: 36, cap: 40 },
  lg: { apart: 78, merged: 42, cap: 48 },
}

const EASE = 'cubic-bezier(.2, .8, .2, 1)'
const LABEL_MASK = 'linear-gradient(to right, transparent, #000 8px, #000 calc(100% - 8px), transparent), linear-gradient(to bottom, transparent, #000 8px, #000 calc(100% - 8px), transparent)'

/**
 * 动作按钮的结构、尺寸与兜底外观。
 * 兜底用 `:where()` 降低优先级，使用方的 `bg-*`、`text-*` 等类仍可覆盖。
 */
export function glassActionButtonCssr() {
  return c([
    c('.lg-action-button', {
      position: 'relative',
      display: 'inline-flex',
      flexShrink: '0',
      alignItems: 'center',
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
      c('&:disabled', {
        cursor: 'not-allowed',
        opacity: '0.4',
      }),
      c('&[aria-disabled="true"]', {
        cursor: 'default',
      }),
      c('svg', {
        flexShrink: '0',
      }),
      // 标签盒比文字四周各多 16px，并在外侧 8px 渐隐：逐字动画的模糊有落脚处，也不会被硬边裁切
      c('.lg-action-button__label', {
        position: 'relative',
        display: 'inline-flex',
        boxSizing: 'content-box',
        overflow: 'hidden',
        margin: '-16px',
        padding: '16px',
        transition: `width 300ms ${EASE}`,
        scale: 'var(--glass-bend, 1)',
        maskImage: LABEL_MASK,
        maskComposite: 'intersect',
        WebkitMaskImage: LABEL_MASK,
        WebkitMaskComposite: 'source-in',
      }),
      c('.lg-action-button__sizer', {
        position: 'absolute',
        visibility: 'hidden',
        pointerEvents: 'none',
      }),
      c('.lg-action-button__swap', {
        display: 'inline-flex',
      }),
      c('.lg-action-button__letters', {
        display: 'inline-flex',
      }),
      c('.lg-action-button__piece', {
        display: 'inline-flex',
      }),
      // 空闲时给液滴留出的空位，合并后弹簧关闭
      c('.lg-action-button__gap', {
        flexShrink: '0',
        transition: `width 300ms ${EASE}`,
      }),
      // 纯 CSS 兜底时的分隔线，玻璃画出后由 [data-glass-ready] 隐藏
      c('.lg-action-button__divider', {
        position: 'absolute',
        top: '8px',
        bottom: '8px',
        width: '1px',
        backgroundColor: 'currentColor',
        opacity: '0.2',
        pointerEvents: 'none',
      }),
      // 液滴：引擎按宿主高度绘制玻璃，图标本体只需停在右端，合并时向内收 3px
      c('.lg-action-button__drop', {
        position: 'absolute',
        top: '0',
        right: '0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        translate: '0 0',
        transition: `translate 300ms ${EASE}`,
        scale: 'var(--glass-bend, 1)',
      }),
      c('.lg-action-button__drop--merged', {
        translate: '-3px 0',
      }),
      c('.lg-action-button__drop-icon', {
        display: 'flex',
      }),
      c('.lg-action-button__status', {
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
      c('@media (prefers-reduced-motion: reduce)', [
        c('.lg-action-button__label, .lg-action-button__gap, .lg-action-button__drop', {
          transition: 'none',
        }),
      ]),
    ]),
    c('.lg-action-button--sm', {
      height: '32px',
      paddingLeft: '16px',
      paddingRight: '30px',
      fontSize: '13px',
    }, [
      c('.lg-action-button__drop', {
        width: '32px',
        height: '32px',
      }),
      c('.lg-action-button__drop svg', {
        width: '14px',
        height: '14px',
      }),
      c('.lg-action-button__divider', {
        right: '32px',
      }),
    ]),
    c('.lg-action-button--md', {
      height: '40px',
      paddingLeft: '20px',
      paddingRight: '36px',
      fontSize: '14px',
    }, [
      c('.lg-action-button__drop', {
        width: '40px',
        height: '40px',
      }),
      c('.lg-action-button__drop svg', {
        width: '16px',
        height: '16px',
      }),
      c('.lg-action-button__divider', {
        right: '40px',
      }),
    ]),
    c('.lg-action-button--lg', {
      height: '48px',
      paddingLeft: '24px',
      paddingRight: '42px',
      fontSize: '15px',
    }, [
      c('.lg-action-button__drop', {
        width: '48px',
        height: '48px',
      }),
      c('.lg-action-button__drop svg', {
        width: '18px',
        height: '18px',
      }),
      c('.lg-action-button__divider', {
        right: '48px',
      }),
    ]),
    // 默认胶囊圆角；使用方传入 rounded-* 时不会添加该类
    c('.lg-action-button--pill', {
      borderRadius: '999px',
    }),
    // 清透玻璃的兜底外观，玻璃绘制后由引擎接管
    c(':where(.lg-action-button--clear)', {
      border: '1px solid rgb(0 0 0 / .1)',
      backgroundColor: 'rgb(255 255 255 / .6)',
      color: '#171717',
      boxShadow: '0 1px 2px rgb(0 0 0 / 0.05)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    }),
    // 引擎只能读 solid / none 的边框；着色玻璃需要重置按钮默认的 outset
    c('.lg-action-button--borderless', {
      borderStyle: 'solid',
      borderWidth: '0',
    }),
    c('.lg-action-button--bordered', {
      borderStyle: 'solid',
    }),
    c(':where(.lg-action-button--tinted)', {
      backgroundColor: 'transparent',
    }),
    // 玻璃判断出明暗后，文字跟随玻璃自身色调
    c('.lg-action-button[data-glass-tone="dark"]', {
      color: '#fff',
    }),
    c('.lg-action-button[data-glass-tone="light"]', {
      color: '#171717',
    }),
  ])
}

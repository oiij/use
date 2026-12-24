import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-dialog'

/**
 * 入场时面板的缩放曲线：前段快、后段几乎停住的九次回弹，收尾时略微过冲再落回 1。
 * 与上游 `GlassDialog` 的 `MOTION` 一致。
 */
const SPRING = 'linear(0,0.094,0.303,0.54,0.752,0.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,0.993,0.991,0.991,0.993,0.995,1)'

/** 对话框的遮罩、玻璃面板、文案层与出入场。 */
export function glassDialogCssr() {
  return c([
    // 全屏层：只负责定位与拦截，点击穿透交给遮罩自己
    c('.lg-dialog', {
      position: 'fixed',
      inset: '0',
      zIndex: '60',
      display: 'grid',
      placeItems: 'center',
      padding: '16px',
      outline: 'none',
    }),
    // 遮罩自己带底色与模糊（与 LoadingProvider 同一套）；淡入也落在它身上，
    // 这样模糊采样的是页面而不是被 opacity 隔离后的空组
    c('.lg-dialog__backdrop', {
      position: 'absolute',
      inset: '0',
      backgroundColor: 'rgb(0 0 0 / var(--lg-dialog-dim))',
      backdropFilter: 'blur(var(--lg-dialog-blur))',
      WebkitBackdropFilter: 'blur(var(--lg-dialog-blur))',
    }),
    c('.lg-dialog__pane', {
      position: 'relative',
      isolation: 'isolate',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      width: 'min(28rem, 100%)',
      maxHeight: 'calc(100dvh - 2rem)',
      padding: '23px 22px 14px',
      border: '1px solid transparent',
      borderRadius: '38px',
      color: 'var(--lg-fg, #171717)',
      outline: 'none',
      boxShadow: '0 28px 70px rgb(0 0 0 / 0.16)',
    }, [
      c('.lg-dialog__icon', {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '48px',
        height: '48px',
        marginBottom: '-4px',
        borderRadius: '999px',
        backgroundColor: 'color-mix(in oklab, currentcolor 8%, transparent)',
        flexShrink: '0',
      }),
      c('.lg-dialog__icon svg', {
        width: '24px',
        height: '24px',
        flexShrink: '0',
      }),
      c('.lg-dialog__title', {
        margin: '0',
        fontSize: '20px',
        fontWeight: '600',
        lineHeight: '1.3',
        letterSpacing: '-0.01em',
      }),
      c('.lg-dialog__description', {
        margin: '0',
        color: 'var(--lg-fg-muted, #737373)',
        fontSize: '15px',
        lineHeight: '1.5',
      }),
      // 内容区独立滚动，避免长内容把面板撑出视口
      c('.lg-dialog__content', {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        minHeight: '0',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        // 玻璃控件的画布会溢出：左右各 8px、下滑到按钮下方约 36px。用 padding 容纳、负 margin 抵消，
        // 既保留光晕，又不会因为这些溢出多出滚动条
        paddingInline: '8px',
        marginInline: '-8px',
        paddingBottom: '40px',
        marginBottom: '-40px',
        overflowX: 'clip',
      }),
      // 操作区插槽的外壳：把内容与正文分开，并保留直接放裸按钮时的横向排列
      c('.lg-dialog__foot', {
        display: 'flex',
        gap: '10px',
        paddingTop: '4px',
      }),
      // 操作区：两枚按钮等宽并排，超过两枚（或放不下）时反向堆叠，主操作在最上面
      c('.lg-dialog__footer', {
        display: 'flex',
        flexWrap: 'wrap-reverse',
        gap: '10px',
        marginInline: '-8px',
        width: '100%',
      }),
      c('.lg-dialog__footer > *', {
        minWidth: '0',
        flex: '1 1 calc(50% - 5px)',
      }),
      c('.lg-dialog__footer--stacked', {
        flexDirection: 'column-reverse',
      }),
      c('.lg-dialog__footer--stacked > *', {
        flex: 'none',
      }),
      c('.lg-dialog__actions', {
        display: 'flex',
        gap: '10px',
        width: '100%',
      }),
    ]),
    // 无 WebGL2 时的兜底：一块磨砂面板（半透明白底 + 背景模糊 + 发丝边）。
    // 它是一层独立的底，玻璃一旦画出来，`[data-glass-ready]` 会把它藏掉，不影响真正绘制的那一版。
    c('.lg-dialog__fallback', {
      position: 'absolute',
      inset: '0',
      zIndex: '-1',
      borderRadius: 'inherit',
      backgroundColor: 'var(--lg-pane-bg, rgb(255 255 255 / 0.72))',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.1)',
    }),
    c(':is(.dark, [data-theme="dark"]) .lg-dialog__fallback', {
      backgroundColor: 'var(--lg-pane-bg-dark, rgb(24 24 27 / 0.72))',
      boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.16)',
    }),
    c('.lg-dialog--alert .lg-dialog__pane', {
      width: 'min(20rem, 100%)',
    }),
    // 抽屉：贴底、通栏、顶部圆角，面板自己带位移动画
    c('.lg-dialog--sheet', {
      padding: '0',
      placeItems: 'end center',
    }),
    c('.lg-dialog--sheet .lg-dialog__pane', {
      width: '100%',
      maxWidth: '34rem',
      maxHeight: '85dvh',
      padding: '8px 22px calc(16px + env(safe-area-inset-bottom, 0px))',
      borderRadius: '28px 28px 0 0',
      transition: `transform 420ms ${SPRING}`,
      willChange: 'transform',
    }),
    c('.lg-dialog__handle', {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: '0',
      height: '22px',
      margin: '-2px 0 4px',
      cursor: 'grab',
      touchAction: 'none',
    }, [
      c('&::before', {
        content: '""',
        width: '40px',
        height: '5px',
        borderRadius: '999px',
        backgroundColor: 'color-mix(in oklab, currentcolor 24%, transparent)',
      }),
      c('&:active', {
        cursor: 'grabbing',
      }),
    ]),
    // 拖动期间取消过渡，跟手才有手感
    c('.lg-dialog--sheet .lg-dialog__pane--dragging', {
      transition: 'none !important',
    }),
    // 抽屉出入场：遮罩淡入，面板从底部升起、向下离场
    c('.lg-dialog-sheet-enter-active .lg-dialog__backdrop', {
      transition: 'opacity 240ms ease-out',
    }),
    c('.lg-dialog-sheet-leave-active .lg-dialog__backdrop', {
      transition: 'opacity 180ms ease-in',
    }),
    c('.lg-dialog-sheet-enter-from .lg-dialog__backdrop, .lg-dialog-sheet-leave-to .lg-dialog__backdrop', {
      opacity: '0',
    }),
    c('.lg-dialog-sheet-enter-from .lg-dialog__pane', {
      transform: 'translateY(100%)',
    }),
    c('.lg-dialog-sheet-leave-active .lg-dialog__pane', {
      transition: 'transform 200ms ease-in',
    }),
    c('.lg-dialog-sheet-leave-to .lg-dialog__pane', {
      transform: 'translateY(100%)',
    }),
    // 操作按钮：胶囊，与包内其它控件同一节奏
    c('.lg-dialog__action', {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      flex: '1',
      height: '48px',
      padding: '0 20px',
      border: '0',
      borderRadius: '999px',
      fontSize: '15px',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      outline: 'none',
      transition: 'background-color 150ms, scale 150ms, filter 150ms',
      userSelect: 'none',
      color: 'var(--lg-fg, #171717)',
      backgroundColor: 'rgb(0 0 0 / 0.08)',
    }, [
      c('&:hover', {
        backgroundColor: 'rgb(0 0 0 / 0.13)',
      }),
      c('&:focus-visible', {
        outline: '2px solid var(--lg-focus, #3291ff)',
        outlineOffset: '2px',
      }),
      c('&:active', {
        scale: '0.97',
      }),
      c('&[disabled]', {
        cursor: 'not-allowed',
        opacity: '0.4',
      }),
      // 动作还没结束时按钮变淡，重复点击由组件自己挡住
      c('&[data-pending]', {
        opacity: '0.6',
        cursor: 'progress',
      }),
      c('& svg', {
        width: '16px',
        height: '16px',
        flexShrink: '0',
      }),
    ]),
    c('.lg-dialog__action--solid', {
      backgroundColor: '#0088ff',
      color: '#fff',
    }, [
      c('&:hover', {
        backgroundColor: '#0088ff',
        filter: 'brightness(0.95)',
      }),
    ]),
    c('.lg-dialog__action--danger, .lg-dialog__action--destructive', {
      color: '#ff383c',
    }),
    // 入场：整层淡入，面板按弹性曲线缩放；离场更快更短
    c('.lg-dialog-enter-active .lg-dialog__backdrop', {
      transition: 'opacity 200ms ease-out',
    }),
    c('.lg-dialog-leave-active .lg-dialog__backdrop', {
      transition: 'opacity 150ms cubic-bezier(0.23, 1, 0.32, 1)',
    }),
    c('.lg-dialog-enter-from .lg-dialog__backdrop, .lg-dialog-leave-to .lg-dialog__backdrop', {
      opacity: '0',
    }),
    c('.lg-dialog-enter-active .lg-dialog__pane', {
      transition: `scale 600ms ${SPRING}, opacity 200ms ease-out`,
    }),
    c('.lg-dialog-enter-from .lg-dialog__pane', {
      scale: '0.92',
      opacity: '0',
    }),
    c('.lg-dialog-leave-active .lg-dialog__pane', {
      transition: 'scale 150ms cubic-bezier(0.23, 1, 0.32, 1), opacity 150ms ease-out',
    }),
    c('.lg-dialog-leave-to .lg-dialog__pane', {
      scale: '0.97',
      opacity: '0',
    }),
    // 减弱动效：只留淡入淡出，缩放到 1，抽屉不做位移
    c('@media (prefers-reduced-motion: reduce)', [
      c('.lg-dialog-enter-active .lg-dialog__pane, .lg-dialog-leave-active .lg-dialog__pane', {
        transition: 'none',
      }),
      c('.lg-dialog-enter-from .lg-dialog__pane, .lg-dialog-leave-to .lg-dialog__pane', {
        scale: '1',
      }),
      c('.lg-dialog--sheet .lg-dialog__pane, .lg-dialog-sheet-leave-active .lg-dialog__pane', {
        transition: 'none',
      }),
      c('.lg-dialog-sheet-enter-from .lg-dialog__pane, .lg-dialog-sheet-leave-to .lg-dialog__pane', {
        transform: 'none',
      }),
      c('.lg-dialog-enter-active .lg-dialog__backdrop, .lg-dialog-sheet-enter-active .lg-dialog__backdrop, .lg-dialog-leave-active .lg-dialog__backdrop, .lg-dialog-sheet-leave-active .lg-dialog__backdrop', {
        transition: 'none',
      }),
    ]),
    // 深色：玻璃的边与底色换一套，操作按钮的底色取自主题变量
    c(':is(.dark, [data-theme="dark"]) .lg-dialog__action', {
      backgroundColor: 'rgb(255 255 255 / 0.1)',
    }, [
      c('&:hover', {
        backgroundColor: 'rgb(255 255 255 / 0.15)',
      }),
    ]),
    c(':is(.dark, [data-theme="dark"]) .lg-dialog__action--danger, :is(.dark, [data-theme="dark"]) .lg-dialog__action--destructive', {
      color: '#ff4245',
    }),
  ])
}

import { useBem } from '@oiij/css-render'

const { c, cB, cE, cM, cNotM, nB } = useBem()

export const tabsCssName = nB('chrome-tabs')
export const tabsItemCssName = nB('chrome-tabs-item')

const transition = 'background-color .2s cubic-bezier(.4, 0, .2, 1), color .2s cubic-bezier(.4, 0, .2, 1), opacity .2s cubic-bezier(.4, 0, .2, 1)'
const moveTransition = 'transform .2s cubic-bezier(.4, 0, .2, 1), opacity .2s cubic-bezier(.4, 0, .2, 1)'

export function tabsCssr() {
  return c([
    cB('chrome-tabs', {
      '--ct-height': '40px',
      '--ct-bg': '#F1F1F1',
      '--ct-active-bg': '#FFFFFF',
      '--ct-primary': 'rgba(0, 0, 0, 0.1)',
      '--ct-text': '#252525',
      '--ct-focus': '#1A73E8',
      'display': 'flex',
      'boxSizing': 'border-box',
      'width': '100%',
      'height': 'var(--ct-height)',
      'padding': '0 10px',
      'alignItems': 'center',
      'backgroundColor': 'var(--ct-bg)',
      'color': 'var(--ct-text)',
      transition,
    }, [
      cM('dark', {
        '--ct-focus': '#8AB4F8',
      }),
      c('div', {
        boxSizing: 'border-box',
      }),
      c('.group-move, .group-enter-active, .group-leave-active', {
        transition: moveTransition,
      }),
      c('.group-enter-from, .group-leave-to', {
        opacity: 0,
      }),
      cE('icon', {
        width: '28px',
        height: '28px',
        padding: '5px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: 'none',
        borderRadius: '10px',
        backgroundColor: 'var(--ct-active-bg)',
        color: 'inherit',
        cursor: 'pointer',
        transition,
      }, [
        c('svg', {
          width: '100%',
          height: '100%',
          fill: 'currentColor',
        }),
        c('&:hover', {
          backgroundColor: 'var(--ct-primary)',
        }),
        c('&:focus-visible', {
          outline: '2px solid var(--ct-focus)',
          outlineOffset: '1px',
        }),
      ]),
      cE('content', {
        flex: 1,
        minWidth: 0,
        height: '100%',
        marginLeft: '-6px',
        padding: '0 10px',
        overflow: 'hidden',
      }),
      cE('scroll', {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        height: '100%',
      }),
    ]),
    cB('chrome-tabs-item', {
      position: 'relative',
      height: '100%',
      flexShrink: 0,
      margin: '0 -5px',
      padding: '6px 15px 0',
      cursor: 'default',
      outline: 'none',
      userSelect: 'none',
    }, [
      c('&:first-child', {
        marginLeft: '0',
      }),
      c('&:last-child', {
        marginRight: '0',
      }),
      cM('disabled', {
        cursor: 'not-allowed',
        pointerEvents: 'none',
        opacity: 0.5,
        filter: 'grayscale(0.5)',
      }),
      c('&:focus-visible', [
        cE('content', {
          outline: '2px solid var(--ct-focus)',
          outlineOffset: '-2px',
        }),
      ]),
      cM('active', [
        cE('background', {
          opacity: 1,
        }),
      ]),
      cNotM('active', [
        c('&:hover', [
          cE('content', {
            backgroundColor: 'var(--ct-primary)',
          }),
        ]),
      ]),
      cE('content', {
        position: 'relative',
        zIndex: 1,
        height: '28px',
        display: 'flex',
        alignItems: 'center',
        gap: '5px',
        borderRadius: '10px',
        padding: '0 10px',
        transition,
      }),
      cE('label', {
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }),
      cE('slot', {
        display: 'flex',
        alignItems: 'center',
        gap: '5px',
        minWidth: 0,
      }),
      cE('icon', {
        display: 'flex',
        flexShrink: 0,
        lineHeight: 1,
      }, [
        c('svg', {
          width: '1.2em',
          height: '1.2em',
          fill: 'currentColor',
        }),
      ]),
      cE('close', {
        width: '16px',
        height: '16px',
        padding: '2px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: 'none',
        borderRadius: '50%',
        background: 'transparent',
        color: 'inherit',
        cursor: 'pointer',
        transition,
      }, [
        c('&:hover', {
          backgroundColor: 'var(--ct-primary)',
        }),
        c('&:focus-visible', {
          outline: '2px solid var(--ct-focus)',
        }),
        c('svg', {
          width: '100%',
          height: '100%',
          fill: 'currentColor',
        }),
      ]),
      cE('background', {
        position: 'absolute',
        zIndex: 0,
        left: 0,
        bottom: 0,
        width: '100%',
        height: '34px',
        display: 'flex',
        alignItems: 'flex-end',
        opacity: 0,
        transition,
      }, [
        cE('block', {
          flex: 1,
          minWidth: 0,
          height: '100%',
          borderRadius: '10px 10px 0 0',
          backgroundColor: 'var(--ct-active-bg)',
        }),
        c('svg', {
          fill: 'var(--ct-active-bg)',
        }),
      ]),
      cE('line', {
        position: 'absolute',
        right: '4px',
        bottom: '12px',
        width: '2px',
        height: '16px',
        borderRadius: '1px',
        backgroundColor: 'var(--ct-primary)',
        opacity: 0,
        transition,
      }, [
        cM('show', {
          opacity: 1,
        }),
      ]),
    ]),
  ])
}

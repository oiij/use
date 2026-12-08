import { c, cB, cE, cM, nB } from '../_utils/cssr-bem'

export const cName = nB('sender')

export function senderCssr() {
  return c([
    cB('sender', {
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      width: '100%',
      boxSizing: 'border-box',
      padding: '8px 10px',
      background: 'var(--n-sender-bg, #fff)',
      border: '1px solid var(--n-sender-border-color, #e0e0e6)',
      borderRadius: '14px',
      transition: 'border-color .2s ease',
    }, [
      c('&:focus-within', {
        borderColor: 'var(--n-sender-focus-border-color, #18a058)',
      }),
      cM('disabled', {
        background: 'var(--n-sender-disabled-bg, #f7f7fa)',
        cursor: 'not-allowed',
      }),
      cE('input', [
        c('&.n-input', {
          '--n-color': 'transparent',
          '--n-color-hover': 'transparent',
          '--n-color-focus': 'transparent',
          '--n-color-disabled': 'transparent',
          '--n-box-shadow-focus': 'none',
          '--n-padding-left': '0',
          '--n-padding-right': '0',
          '--n-padding-vertical': '0',
        }),
      ]),
      cE('footer', {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
      }),
      cE('actions', {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        minWidth: '0',
      }),
      cE('submit', {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flex: 'none',
      }, [
        c('svg g', {
          stroke: 'currentColor',
        }),
      ]),
    ]),
  ])
}

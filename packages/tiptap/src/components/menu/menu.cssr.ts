import { c, cB, cE, cM, cNotM, nB } from '../../_internal/cssr'

export const menuCssrName = nB('menu')

export function menuCssr() {
  return c([
    cB('menu', {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '1px',
      padding: '4px 8px',
      borderBottom: '1px solid hsl(var(--t-border, 240 5.9% 90%))',
      backgroundColor: 'hsl(var(--t-muted, 240 4.8% 95.9%) / 0.5)',
    }, [
      cE('file-input', {
        position: 'absolute',
        width: '0',
        height: '0',
        opacity: '0',
        pointerEvents: 'none',
      }),
      cE('button', {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '32px',
        height: '28px',
        padding: '0',
        border: 'none',
        borderRadius: '6px',
        backgroundColor: 'transparent',
        color: 'hsl(var(--t-muted-foreground, 240 3.8% 46.1%))',
        cursor: 'pointer',
        transition: 'background-color 0.15s ease, color 0.15s ease',
      }, [
        cNotM('disabled', [
          c('&:hover', {
            backgroundColor: 'hsl(var(--t-accent, 240 4.8% 95.9%))',
            color: 'hsl(var(--t-accent-foreground, 240 5.9% 10%))',
          }),
        ]),
        c('&:focus-visible', {
          outline: '2px solid hsl(var(--t-foreground, 240 10% 3.9%) / 0.4)',
          outlineOffset: '1px',
        }),
        cM('active', {
          backgroundColor: 'hsl(var(--t-foreground, 240 10% 3.9%) / 0.1)',
          color: 'hsl(var(--t-foreground, 240 10% 3.9%))',
        }),
        cM('disabled', {
          opacity: '0.35',
          cursor: 'not-allowed',
        }),
      ]),
      cE('icon', {
        display: 'block',
        width: '16px',
        height: '16px',
      }),
      cE('text', {
        fontSize: '12px',
        fontWeight: '600',
        lineHeight: '1',
      }),
    ]),
  ])
}

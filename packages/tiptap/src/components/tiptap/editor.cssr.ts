import { c, cB, cE, nB } from '../../_internal/cssr'

export const editorCssrName = nB('editor')

const monoFont = 'ui-monospace, SFMono-Regular, \'SF Mono\', Menlo, Consolas, \'Liberation Mono\', monospace'

export function editorCssr() {
  return c([
    cB('editor', {
      '--t-background': '0 0% 100%',
      '--t-foreground': '240 10% 3.9%',
      '--t-muted': '240 4.8% 95.9%',
      '--t-muted-foreground': '240 3.8% 46.1%',
      '--t-accent': '240 4.8% 95.9%',
      '--t-accent-foreground': '240 5.9% 10%',
      '--t-border': '240 5.9% 90%',
      'display': 'flex',
      'flexDirection': 'column',
      'boxSizing': 'border-box',
      'border': '1px solid hsl(var(--t-border))',
      'borderRadius': '8px',
      'overflow': 'hidden',
      'backgroundColor': 'hsl(var(--t-background))',
      'color': 'hsl(var(--t-foreground))',
    }, [
      cE('content', {
        flex: 1,
        minHeight: '200px',
        padding: '12px 16px',
        overflowY: 'auto',
      }, [
        c('.ProseMirror', {
          outline: 'none',
        }),
        c('.ProseMirror-selectednode', {
          outline: '3px solid hsl(var(--t-border))',
        }),
        c('code', {
          backgroundColor: 'hsl(var(--t-muted))',
          border: '1px solid hsl(var(--t-border))',
          borderRadius: '4px',
          padding: '0.15em 0.35em',
          fontFamily: monoFont,
          fontSize: '0.875em',
        }),
        c('pre', {
          backgroundColor: 'hsl(var(--t-muted))',
          border: '1px solid hsl(var(--t-border))',
          borderRadius: '8px',
          padding: '16px 20px',
          margin: '1em 0',
          overflowX: 'auto',
          fontFamily: monoFont,
          fontSize: '0.875em',
          lineHeight: '1.7',
        }, [
          c('code', {
            background: 'none',
            border: 'none',
            padding: '0',
            color: 'inherit',
            fontSize: 'inherit',
          }),
        ]),
      ]),
    ]),
    c(`.dark .${nB('editor')}`, {
      '--t-background': '240 10% 3.9%',
      '--t-foreground': '0 0% 98%',
      '--t-muted': '240 3.7% 15.9%',
      '--t-muted-foreground': '240 5% 64.9%',
      '--t-accent': '240 3.7% 15.9%',
      '--t-accent-foreground': '0 0% 98%',
      '--t-border': '240 3.7% 15.9%',
    }),
  ])
}

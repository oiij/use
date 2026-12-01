import { c, cB, cE, nB } from '../_utils/cssr-bem'

export const cName = nB('conversation-list')

export function conversationListCssr() {
  return c([
    cB('conversation-list', {
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
    }, [
      cE('content', {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        width: '100%',
        boxSizing: 'border-box',
      }),
      cE('system', {
        alignSelf: 'center',
        maxWidth: '80%',
        padding: '2px 10px',
        borderRadius: '10px',
        background: 'var(--n-conversation-list-system-bg, #f2f3f5)',
        color: 'var(--n-conversation-list-system-color, #999)',
        fontSize: '12px',
        lineHeight: '1.6',
        textAlign: 'center',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
      }),
      cE('empty', {
        padding: '24px 0',
        textAlign: 'center',
        fontSize: '13px',
        color: 'var(--n-conversation-list-system-color, #999)',
      }),
    ]),
  ])
}

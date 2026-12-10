import type { VNode } from 'vue'
import { Comment, defineComponent, Fragment, h, Text } from 'vue'

function isElement(value: unknown): value is VNode {
  return !!value && typeof value === 'object' && 'type' in value && 'props' in value
}

function sameProps(a: Record<string, unknown> | null, b: Record<string, unknown> | null): boolean {
  const pa = a ?? {}
  const pb = b ?? {}
  for (const key of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
    if (key === 'key')
      continue
    const x = pa[key]
    const y = pb[key]
    if (key === 'children' || key === 'innerHTML') {
      if (!sameLook(x, y))
        return false
    }
    else if ((x === null || typeof x !== 'object') && typeof x !== 'function' && (y === null || typeof y !== 'object') && typeof y !== 'function') {
      if (!Object.is(x, y) && !(typeof x === 'function' && typeof y === 'function'))
        return false
    }
  }
  return true
}

/**
 * Whether two slot results look the same: the same text, or the same element with the same
 * look. Handlers and other objects are rebuilt on every render and say nothing about the look.
 */
function sameLook(a: unknown, b: unknown): boolean {
  if (Object.is(a, b))
    return true
  if (a === null || a === undefined || b === null || b === undefined)
    return a === b
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => sameLook(item, b[i]))
  if (Array.isArray(a) && a.length === 1)
    return sameLook(a[0], b)
  if (Array.isArray(b) && b.length === 1)
    return sameLook(a, b[0])
  if (typeof a === 'function' && typeof b === 'function')
    return true
  if (!isElement(a) || !isElement(b))
    return false
  if (a.type !== b.type || a.key !== b.key)
    return false
  if (!sameProps(a.props as Record<string, unknown>, b.props as Record<string, unknown>))
    return false
  // Text and element content live on `children`, not in `props`.
  return sameLook(a.children, b.children)
}

/** Drops comments and empty values, so `["a", false]` and `["a"]` look the same. */
export function normalizeSlots(value: unknown): VNode[] {
  if (Array.isArray(value))
    return value.flatMap(item => normalizeSlots(item))
  if (value === null || value === undefined || typeof value === 'boolean')
    return []
  if (isElement(value))
    return value.type === Comment ? [] : [value]
  return [h(Text, String(value)) as VNode]
}

function render(turn: number, children: VNode[]) {
  const only = children.length === 1 ? children[0] : null
  if (turn === 0 || !children.length)
    return children
  if (only && only.type === Text) {
    const text = String(only.children ?? '')
    return h(Fragment, [
      h('span', { 'key': turn, 'aria-hidden': 'true' }, Array.from(text, (char, i) => h('span', {
        'key': i,
        'data-glass-letter': '',
        'style': { '--glass-c': i },
      }, char))),
      h('span', { class: 'sr-only' }, text),
    ])
  }
  return h('span', { 'key': turn, 'data-glass-in': '', 'style': { display: 'inline-flex' } }, children)
}

/**
 * One thing a glass button says or shows. Text comes in letter by letter and anything else
 * rises in as one piece out of a soft blur when it changes.
 */
export default defineComponent({
  name: 'GlassSwapItem',
  props: {
    content: {
      type: null,
      default: undefined,
    },
  },
  setup(props) {
    let last: VNode[] | undefined
    let turn = 0
    return () => {
      const children = normalizeSlots(props.content)
      if (!sameLook(last, children)) {
        if (last !== undefined)
          turn += 1
        last = children
      }
      return render(turn, children)
    }
  },
})

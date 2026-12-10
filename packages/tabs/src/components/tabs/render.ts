import type { PropType, VNodeChild } from 'vue'
import { defineComponent } from 'vue'

/**
 * 内部组件：原样渲染传入的 VNodeChild 内容
 *
 * @example
 * ```vue
 * <VNodeChildRender :content="label" />
 * ```
 */
export const VNodeChildRender = defineComponent({
  name: 'VNodeChildRender',
  props: {
    content: {
      type: null as unknown as PropType<VNodeChild>,
      default: undefined,
    },
  },
  setup(props) {
    return () => props.content
  },
})

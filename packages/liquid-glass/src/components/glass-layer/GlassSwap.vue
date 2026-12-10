<script lang="ts">
import { defineComponent, h } from 'vue'
import GlassSwapItem, { normalizeSlots } from './glass-swap-item'

/**
 * What a button says or shows, changing as it does in every glass button: plain text comes in
 * letter by letter, and anything else rises in as one piece out of a soft blur. Several things
 * side by side each change by themselves.
 */
export default defineComponent({
  name: 'GlassSwap',
  setup(_, { slots }) {
    return () => {
      const children = normalizeSlots(slots.default?.() ?? [])
      if (children.length <= 1)
        return h(GlassSwapItem, { content: children[0] })
      return children.map((child, i) => h(GlassSwapItem, { key: i, content: child }))
    }
  },
})
</script>

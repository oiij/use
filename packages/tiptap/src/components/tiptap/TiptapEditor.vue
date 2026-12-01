<script setup lang='ts'>
import type { EditorOptions, Extensions } from '@tiptap/core'
import { useStyle } from '@oiij/css-render'
import { provide, toRef, useTemplateRef } from 'vue'
import { TIPTAP_EDITOR_KEY } from '../../_internal/injection-keys'
import { useTipTap } from '../../composables/use-tiptap'
import { editorCssr, editorCssrName } from './editor.cssr'

const props = defineProps<{
  value?: string
  extensions?: Extensions
  options?: Partial<EditorOptions>
}>()

const emit = defineEmits<{
  (e: 'update:value', value: string): void
}>()

useStyle(editorCssrName, editorCssr())

const { editor, setContent, insertImage, onUpdate } = useTipTap(useTemplateRef<HTMLElement>('editor-ref'), {
  value: toRef(props, 'value'),
  extensions: props.extensions,
  tiptapOptions: props.options,
})

onUpdate(value => emit('update:value', value))

provide(TIPTAP_EDITOR_KEY, editor)

defineExpose({ editor, setContent, insertImage })
</script>

<template>
  <div class="t-editor">
    <slot />
    <div ref="editor-ref" class="t-editor__content" />
  </div>
</template>

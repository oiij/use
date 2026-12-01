<script setup lang='ts'>
import type { Editor } from '@tiptap/core'
import type { MenuCommand, MenuItem } from './menu-items'
import { useStyle } from '@oiij/css-render'
import { inject, shallowRef, useTemplateRef } from 'vue'
import { TIPTAP_EDITOR_KEY } from '../../_internal/injection-keys'
import { useTiptapMenu } from '../../composables/use-tiptap-menu'
import { menuItems } from './menu-items'
import { menuCssr, menuCssrName } from './menu.cssr'

const props = withDefaults(defineProps<{
  /**
   * 工具栏动作列表
   */
  items?: readonly MenuItem[]
  /**
   * 图片上传处理函数，返回图片地址；未提供时将文件转为 DataURL
   */
  upload?: (file: File) => string | Promise<string>
  /**
   * 图片文件选择框的 accept 属性
   */
  accept?: string
  /**
   * 工具栏的无障碍名称
   */
  ariaLabel?: string
}>(), {
  items: () => menuItems,
  accept: 'image/*',
  ariaLabel: '编辑器工具栏',
})

useStyle(menuCssrName, menuCssr())

const editor = inject(TIPTAP_EDITOR_KEY, shallowRef<Editor | null>(null))
const { state, exec } = useTiptapMenu(editor, props.items)

const fileInputRef = useTemplateRef<HTMLInputElement>('file-input')

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(String(reader.result ?? '')))
    reader.addEventListener('error', () => reject(reader.error))
    reader.readAsDataURL(file)
  })
}

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  const src = await (props.upload ? props.upload(file) : readAsDataURL(file))
  if (src) {
    editor.value?.chain().focus().setImage({ src, alt: file.name }).run()
  }
}

function onClick(name: MenuCommand): void {
  if (name === 'image') {
    fileInputRef.value?.click()
    return
  }
  exec(name)
}
</script>

<template>
  <div class="t-menu" role="toolbar" :aria-label="ariaLabel">
    <input
      ref="file-input"
      type="file"
      :accept="accept"
      class="t-menu__file-input"
      @change="onFileChange"
    >
    <button
      v-for="item in items"
      :key="item.name"
      type="button"
      class="t-menu__button"
      :class="{
        't-menu__button--active': state.active[item.name],
        't-menu__button--disabled': state.disabled[item.name],
      }"
      :title="item.label"
      :aria-label="item.label"
      :aria-pressed="item.isActive ? state.active[item.name] : undefined"
      :disabled="state.disabled[item.name]"
      @click="onClick(item.name)"
    >
      <svg
        v-if="item.icon"
        class="t-menu__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        v-html="item.icon"
      />
      <span v-else class="t-menu__text">{{ item.text }}</span>
    </button>
  </div>
</template>

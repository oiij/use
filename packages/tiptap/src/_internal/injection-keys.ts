import type { Editor } from '@tiptap/core'
import type { InjectionKey, ShallowRef } from 'vue'

/**
 * Tiptap 编辑器实例注入 key
 */
export const TIPTAP_EDITOR_KEY: InjectionKey<ShallowRef<Editor | null>> = Symbol('tiptap-editor')

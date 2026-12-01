import type { EditorOptions, Extensions, SetContentOptions } from '@tiptap/core'
import type { EventHookOn } from '@vueuse/core'
import type { MaybeRefOrGetter, Ref, ShallowRef, TemplateRef } from 'vue'
import { Editor } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import StarterKit from '@tiptap/starter-kit'
import { createEventHook } from '@vueuse/core'
import { getCurrentScope, onScopeDispose, ref, shallowRef, toValue, watch } from 'vue'

export type { EditorOptions }

/**
 * 编辑器可配置项，`element`、`content`、`extensions` 已由组合式函数接管
 */
/**
 * 使用 TipTap 选项类型
 */
export type UseTipTapOptions = {
  /**
   * 编辑器内容，支持 ref 或 getter，外部变化会同步到编辑器
   */
  value?: MaybeRefOrGetter<string | undefined>
  /**
   * 编辑器扩展，默认使用 StarterKit 与 Image
   */
  extensions?: Extensions
  /**
   * TipTap 选项，`element`、`content`、`extensions` 会被本函数接管
   */
  tiptapOptions?: Partial<EditorOptions>
}

/**
 * 使用 TipTap 返回值类型
 */
export type UseTipTapReturns = {
  /**
   * 编辑器实例
   */
  editor: ShallowRef<Editor | null>
  /**
   * 当前编辑器 HTML 内容
   */
  value: Ref<string>
  /**
   * 设置编辑器内容
   */
  setContent: (value: string, options?: SetContentOptions) => void
  /**
   * 获取编辑器 HTML 内容
   */
  getHTML: () => string
  /**
   * 插入图片
   */
  insertImage: (src: string, alt?: string, title?: string) => void
  /**
   * 销毁编辑器
   */
  destroy: () => void
  /**
   * 编辑器创建完成事件
   */
  onRendered: EventHookOn<[Editor]>
  /**
   * 内容更新事件
   */
  onUpdate: EventHookOn<[string]>
}

/**
 * 使用 TipTap
 *
 * 编辑器的创建与销毁跟随容器元素的生命周期，容器重新挂载时会自动重建编辑器。
 *
 * @param templateRef - 编辑器容器的模板引用
 * @param options - TipTap 选项
 * @returns 编辑器实例、内容与方法集合
 *
 * @example
 * ```vue
 * <script setup>
 * import { useTemplateRef } from 'vue'
 * import { useTipTap } from '@oiij/tiptap'
 *
 * const editorRef = useTemplateRef('editor')
 * const { value, insertImage } = useTipTap(editorRef, {
 *   value: '<p>初始内容</p>',
 * })
 * </script>
 *
 * <template>
 *   <div ref="editor" />
 * </template>
 * ```
 *
 * Returns
 * `editor` 编辑器实例、`value` 当前 HTML、`setContent` 设置内容、`getHTML` 获取内容、`insertImage` 插入图片、`destroy` 销毁编辑器，以及 `onRendered`、`onUpdate` 事件订阅方法。
 */
export function useTipTap(
  templateRef: TemplateRef<HTMLElement>,
  options: UseTipTapOptions = {},
): UseTipTapReturns {
  const { value, extensions = [StarterKit, Image], tiptapOptions } = options

  const editor = shallowRef<Editor | null>(null)
  const html = ref(toValue(value) ?? '')

  const onRenderedHook = createEventHook<[Editor]>()
  const onUpdateHook = createEventHook<[string]>()

  let mountedElement: HTMLElement | null = null

  function create(element: HTMLElement): void {
    const instance = new Editor({
      ...tiptapOptions,
      element,
      extensions,
      content: html.value,
    })

    instance.on('update', ({ editor: current, transaction }) => {
      if (!transaction.docChanged) {
        return
      }
      html.value = current.getHTML()
      onUpdateHook.trigger(html.value)
    })

    mountedElement = element
    editor.value = instance
    onRenderedHook.trigger(instance)
  }

  function destroy(): void {
    editor.value?.destroy()
    editor.value = null
    mountedElement = null
  }

  watch(
    templateRef,
    (element) => {
      if (element === mountedElement) {
        return
      }
      destroy()
      if (element) {
        create(element)
      }
    },
    { immediate: true, flush: 'post' },
  )

  watch(
    () => toValue(value),
    (next) => {
      if (next === undefined) {
        return
      }
      if (!editor.value) {
        html.value = next
        return
      }
      if (next === editor.value.getHTML()) {
        return
      }
      editor.value.commands.setContent(next, { emitUpdate: false })
      html.value = next
    },
    { flush: 'post' },
  )

  if (getCurrentScope()) {
    onScopeDispose(destroy)
  }

  /**
   * 设置编辑器内容
   *
   * @param value - 编辑器内容
   * @param setContentOptions - setContent 选项
   *
   * @example
   * ```ts
   * import { useTipTap } from '@oiij/tiptap'
   *
   * const { setContent } = useTipTap(editorRef)
   * setContent('<p>新内容</p>')
   * ```
   *
   * Returns
   * 无返回值。
   */
  function setContent(value: string, setContentOptions?: SetContentOptions): void {
    html.value = value
    if (!editor.value || value === editor.value.getHTML()) {
      return
    }
    editor.value.commands.setContent(value, { emitUpdate: false, ...setContentOptions })
  }

  /**
   * 获取编辑器 HTML 内容
   *
   * @example
   * ```ts
   * import { useTipTap } from '@oiij/tiptap'
   *
   * const { getHTML } = useTipTap(editorRef)
   * console.log(getHTML())
   * ```
   *
   * Returns
   * 当前编辑器 HTML 字符串。
   */
  function getHTML(): string {
    return editor.value?.getHTML() ?? html.value
  }

  /**
   * 插入图片
   *
   * @param src - 图片地址
   * @param alt - 图片描述（可选）
   * @param title - 图片标题（可选）
   *
   * @example
   * ```ts
   * import { useTipTap } from '@oiij/tiptap'
   *
   * const { insertImage } = useTipTap(editorRef)
   * insertImage('https://example.com/image.png', '图片描述')
   * ```
   *
   * Returns
   * 无返回值。
   */
  function insertImage(src: string, alt?: string, title?: string): void {
    editor.value?.chain().focus().setImage({ src, alt, title }).run()
  }

  return {
    editor,
    value: html,
    setContent,
    getHTML,
    insertImage,
    destroy,
    onRendered: onRenderedHook.on,
    onUpdate: onUpdateHook.on,
  }
}

import type { ShallowRef } from 'vue'
import type { GlassViewHandle, GlassViewSpec, GlassViewStats } from './glass/runtime'
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { drawAround } from '../engine/dom-snapshot'

/**
 * 把一块 canvas 注册到共享的控件玻璃渲染器。
 * `spec` 每帧重新读取，调用方把动画状态放在普通对象或 `ref` 里即可。
 *
 * 渲染器是动态加载的独立 chunk，只有页面上出现控件时才会拉取。
 *
 * @example
 * ```ts
 * const spec = { width: 120, height: 60, unit: 1, draw: (...args) => lens }
 * const { canvasRef, invalidate } = useGlassCanvas(() => spec)
 * ```
 *
 * `options.backdrop` 返回 true 时（默认），绘制前会先把画布背后的页面画进折射层，
 * 跳过画布本身、其父元素以及其它玻璃控件的画布（那些画布只是页面的镜像，可能比页面旧一帧）。
 * 这一层只供镜片折射：镜片之外的画布是透明的，真实页面直接透出，不会出现一整块重绘的背景。
 *
 * @param spec 每帧返回当前场景与镜片状态的函数
 *
 * **Returns** 画布引用、主动重绘方法与累计渲染统计
 */
export function useGlassCanvas(spec: () => GlassViewSpec, options?: {
  /** 是否把画布背后的页面画进折射层，返回 false 时跳过 */
  backdrop?: () => boolean
}): {
  /** 绑定到控件的 `<canvas ref="canvasRef">` */
  canvasRef: ShallowRef<HTMLCanvasElement | null>
  /** 手动重绘一次（光照、主题、尺寸变化时调用） */
  invalidate: () => void
  /** 该画布累计的 GPU 绘制次数与主线程耗时 */
  stats: () => GlassViewStats
} {
  const canvasRef = shallowRef<HTMLCanvasElement | null>(null)
  let handle: GlassViewHandle | null = null
  let disposed = false

  onMounted(() => {
    const canvas = canvasRef.value
    if (!canvas)
      return
    // 折射层是页面的一份拷贝，控件画布本身也只是页面的镜像：拷进来的是别的控件上一帧的像素，
    // 换主题、滚动之后可能就是过期的一块色。跳过它们，画布透明处会露出真实页面，画面一致。
    canvas.setAttribute('data-glass-skip', '')
    const withBackdrop = (): GlassViewSpec => {
      const scene = spec()
      if (options?.backdrop && !options.backdrop())
        return scene
      return {
        ...scene,
        backdrop(ctx) {
          const rect = canvas.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) {
            const host = canvas.parentElement
            drawAround(ctx, document.body, { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, 0, {
              skip: el => el === canvas || el === host || el.hasAttribute('data-glass-skip'),
            })
          }
        },
      }
    }
    void import('./glass/runtime')
      .then(({ getGlassRuntime }) => getGlassRuntime())
      // 上下文被收回且迟迟不回时把画布藏起来，露出控件自己的 CSS 外观，而不是留一张冻住的旧画面。
      .then(runtime => runtime.createView(canvas, withBackdrop, (gone) => {
        canvas.style.visibility = gone ? 'hidden' : ''
      }))
      .then((view) => {
        if (disposed) {
          view.dispose()
          return
        }
        handle = view
        view.invalidate()
      })
      .catch((error: unknown) => console.warn('Liquid glass renderer unavailable', error))
  })

  onBeforeUnmount(() => {
    disposed = true
    handle?.dispose()
    handle = null
  })

  function invalidate() {
    handle?.invalidate()
  }

  function stats(): GlassViewStats {
    return handle?.stats() ?? { renders: 0, ms: 0 }
  }

  return { canvasRef, invalidate, stats }
}

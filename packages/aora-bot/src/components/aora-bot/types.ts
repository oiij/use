import type {
  CastId,
  CharacterController,
  CharacterOptions,
  CharacterState,
  ColorId,
  EmotionId,
  FaceStyle,
  NoseId,
  StyleId,
  StyleVariant,
} from '@aora-bot/engine'
import type { ComputedRef, CSSProperties, ShallowRef } from 'vue'

/**
 * 子树共享的绘制默认值
 *
 * 由 `AoraBotAppearanceProvider` 提供，角色自身的同名 props 优先级更高。
 * 内层 Provider 未设置的字段会继承外层，设置的字段会覆盖外层。
 *
 * @example
 * ```vue
 * <AoraBotAppearanceProvider style-id="pixel" face="line" :line-weight="1.1">
 *   <AoraBot preset="mochi" state="happy" />
 * </AoraBotAppearanceProvider>
 * ```
 */
export type AoraBotAppearance = {
  /**
   * 画风系列
   */
  styleId?: StyleId
  /**
   * 画风变体，未设置时由系列选择默认值
   */
  variant?: StyleVariant
  /**
   * 画风参数
   */
  styleOptions?: Record<string, unknown>
  /**
   * 脸型
   */
  face?: FaceStyle
  /**
   * 鼻子；`null` 表示明确不绘制，未设置时由角色自身决定
   */
  nose?: NoseId | null
  /**
   * 线条权重
   */
  lineWeight?: number
}

/**
 * Aora Bot 的 Vue 封装选项
 *
 * 在引擎 `CharacterOptions` 的基础上补充了角色预置、调色板、尺寸与指针跟随等
 * 组件层能力。传入 `preset` 时，未显式指定的 `shape`、`color`、`face`、`nose`
 * 会从预置角色中读取。
 *
 * `autoPause`、`reducedMotion`、`seed`、`sourceId` 只在挂载时读取，运行中修改不会
 * 重建实例；其余选项变更会增量同步到引擎。
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useAoraBot } from '@oiij/aora-bot'
 * import { useTemplateRef } from 'vue'
 *
 * const host = useTemplateRef<HTMLSpanElement>('host')
 *
 * const { style, bounce } = useAoraBot(host, {
 *   preset: 'mochi',
 *   state: 'happy',
 *   sizePx: 96,
 * })
 * </script>
 *
 * <template>
 *   <span ref="host" :style="style" @click="bounce()" />
 * </template>
 * ```
 */
export type UseAoraBotOptions = {
  /**
   * 画风系列，默认 `vector`
   *
   * 运行中切换会替换渲染器，角色的状态与动作保持不变。
   */
  styleId?: StyleId
  /**
   * 预置角色 id，未显式指定的形状、颜色、脸型与鼻子由它补齐
   */
  preset?: CastId
  /**
   * 调色板颜色
   *
   * 通过 CSS 自定义属性注入宿主元素，不会传给引擎。
   */
  color?: ColorId
  /**
   * 情绪协议 id
   *
   * 未指定 `state` 时，按协议转换为对应动画状态；同时存在时 `state` 优先。
   */
  emotionId?: EmotionId
  /**
   * 渲染尺寸（像素）
   * @default 32
   */
  sizePx?: number
  /**
   * 任意 CSS 长度，优先级高于 `sizePx`
   */
  sizeCss?: string | number
  /**
   * 可爱脸、`eyes` 与线条脸的眼睛颜色
   */
  eyeColor?: string
  /**
   * 自动跟随指针
   *
   * 开启后全页面共享一个 `pointermove` 监听器，把指针的 viewport 坐标写入引擎的
   * `followTarget`，由引擎按自身 bbox 每帧换算成视线，滚动与缩放不需要宿主重算。
   * 开启时以指针为准，显式传入的 `followTarget` 会被忽略。
   * @default false
   */
  followPointer?: boolean
  /**
   * 有限状态自然结束并回到下一状态时触发
   */
  onSettle?: (from: CharacterState, to: CharacterState) => void
} & Omit<CharacterOptions, 'style' | 'onSettle'>

/**
 * `AoraBot` 组件的 props
 *
 * 与组合式函数选项一致，状态结束改用 `@settle` 事件接收。
 *
 * @example
 * ```vue
 * <AoraBot preset="mochi" state="thinking" :size-px="96" @settle="onSettle" />
 * ```
 */
export type AoraBotProps = Omit<UseAoraBotOptions, 'onSettle'>

/**
 * `AoraBot` 组件事件
 */
export type AoraBotEmits = {
  /**
   * 有限状态自然结束并回到下一状态
   */
  settle: [from: CharacterState, to: CharacterState]
}

/**
 * 角色动作方法
 */
type AoraBotActions = {
  /**
   * 让身体旋转指定圈数
   * @param turns - 旋转圈数，默认 1
   */
  spin: (turns?: number) => void
  /**
   * 跳跃一次
   * @param strength - 跳跃强度，1 为完整弹跳，默认 1
   */
  bounce: (strength?: number) => void
  /**
   * 撒出彩纸
   * @param count - 彩纸数量，默认 16
   */
  burst: (count?: number) => void
  /**
   * 暂停动画，保留当前帧
   */
  pause: () => void
  /**
   * 恢复动画
   */
  resume: () => void
  /**
   * 立即结束所有过渡并重绘
   */
  settle: () => void
}

/**
 * `AoraBot` 组件实例暴露的成员
 *
 * 组件实例上的状态字段已经解包为普通值，可直接在父组件中读取。
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import type { AoraBotInstance } from '@oiij/aora-bot'
 * import { useTemplateRef } from 'vue'
 *
 * const bot = useTemplateRef<AoraBotInstance>('bot')
 *
 * function celebrate() {
 *   bot.value?.spin(2)
 *   bot.value?.burst(24)
 * }
 * </script>
 *
 * <template>
 *   <AoraBot ref="bot" preset="mochi" state="celebrate" />
 * </template>
 * ```
 */
export type AoraBotInstance = AoraBotActions & {
  /**
   * 引擎控制器，挂载前为 `undefined`
   */
  readonly controller: CharacterController | undefined
  /**
   * 角色是否已经挂载完成
   */
  readonly ready: boolean
  /**
   * 角色所需的主题是否已经加载完成
   *
   * 未加载时会保持宿主尺寸并暂不渲染，加载完成后自动挂载。
   */
  readonly themesReady: boolean
  /**
   * 引擎生成的 SVG 根元素，挂载前为 `undefined`
   */
  readonly element: SVGSVGElement | undefined
  /**
   * 当前动画状态
   */
  readonly state: CharacterState
  /**
   * 宿主元素样式，包含尺寸、墨色变量与叶子颜色
   */
  readonly style: CSSProperties
}

/**
 * `useAoraBot` 返回值
 */
export type UseAoraBotReturns = AoraBotActions & {
  /**
   * 引擎控制器，挂载前为 `undefined`
   */
  controller: ShallowRef<CharacterController | undefined>
  /**
   * 角色是否已经挂载完成
   */
  ready: ComputedRef<boolean>
  /**
   * 角色所需的主题是否已经加载完成
   *
   * 未加载时会保持宿主尺寸并暂不渲染，加载完成后自动挂载。
   */
  themesReady: ComputedRef<boolean>
  /**
   * 引擎生成的 SVG 根元素，挂载前为 `undefined`
   */
  element: ComputedRef<SVGSVGElement | undefined>
  /**
   * 当前动画状态
   */
  state: ComputedRef<CharacterState>
  /**
   * 宿主元素样式，包含尺寸、墨色变量与叶子颜色
   */
  style: ComputedRef<CSSProperties>
}

import type { CharacterController, CharacterOptions, CharacterState, ColorId, ShapeId, StyleVariant } from '@aora-bot/engine'
import type { CSSProperties, MaybeRefOrGetter } from 'vue'
import type { UseAoraBotOptions, UseAoraBotReturns } from '../components/aora-bot/types'
import {
  acceptsVariant,
  castMember,
  createCharacter,
  DEFAULT_FACE,
  DEFAULT_SHAPE,
  DEFAULT_STYLE_ID,
  getInkVars,
  getLeafColor,
  getStyle,
  hasStyle,
  isThemeInstalled,
  loadThemes,
  stateForEmotion,
  themesNeeded,
} from '@aora-bot/engine'
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue'
import { useAoraBotStyle } from '../components/aora-bot/aora-bot.cssr'
import { useAoraBotAppearance } from './use-aora-bot-appearance'

const isClient = typeof window !== 'undefined' && typeof document !== 'undefined'

const EMPTY_OPTIONS: UseAoraBotOptions = {}

/**
 * 只在挂载时读取的选项
 *
 * 参与运行时同步的是引擎选项表里**除这些之外**的全部字段。原先列的是"允许同步"的
 * 白名单，一旦引擎升级新增选项，它就会静默不同步；改成黑名单后新字段默认能同步，
 * 只有确实需要重建实例的才写在这里。
 */
const STATIC_KEYS: ReadonlySet<string> = new Set(['sourceId', 'seed', 'reducedMotion', 'autoPause'])

type ResolvedAoraBotOptions = {
  color: ColorId
  eyeColor?: string
  preset?: string
  sizePx: number
  sizeCss?: string | number
  followPointer: boolean
  themes: string[]
  engine: CharacterOptions
}

/** `sameValue` 的递归深度上限 */
const SAME_VALUE_MAX_DEPTH = 4

/**
 * 结构相等，替代 `JSON.stringify` 比较
 *
 * 序列化比较有两个坑：键顺序不同会把相等的对象判成不同，`undefined` 值会被丢掉，
 * `{ a: undefined }` 与 `{}` 又会被判成相等。这里按自有键逐个比，键顺序无关，
 * 缺失与 `undefined` 区分开。
 *
 * @param a - 左值
 * @param b - 右值
 * @param depth - 当前递归深度
 * @returns 两个值是否结构相等
 */
function sameValue(a: unknown, b: unknown, depth = 0): boolean {
  if (Object.is(a, b))
    return true
  if (depth >= SAME_VALUE_MAX_DEPTH)
    return false
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
    return false

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false
    return a.every((item, index) => sameValue(item, b[index], depth + 1))
  }

  const left = a as Record<string, unknown>
  const right = b as Record<string, unknown>
  const keys = Object.keys(left)
  if (keys.length !== Object.keys(right).length)
    return false
  return keys.every(key => Object.hasOwn(right, key) && sameValue(left[key], right[key], depth + 1))
}

/**
 * 全页面共享的指针位置
 *
 * 每个实例各挂一个 `pointermove` 并在事件里读 `getBoundingClientRect`，同时有几十个
 * 角色就是几十个监听器和几十次布局读取。这里只留一个监听器记录 viewport 坐标，
 * 换算交给引擎：`followTarget` 接受 viewport 像素，引擎自己按 SVG 的 bbox 每帧换算，
 * 滚动、缩放、尺寸变化都不需要宿主再算一次。
 */
const pointerPoint = shallowRef<{ x: number, y: number } | null>(null)

let pointerHolders = 0

/** 待写入的指针位置，按帧合并 */
let pendingPoint: { x: number, y: number } | null = null

/** 已排队的动画帧句柄，`0` 表示空闲 */
let pointerFrame = 0

function flushPointer(): void {
  pointerFrame = 0
  pointerPoint.value = pendingPoint
}

function stopPointerFrame(): void {
  if (pointerFrame) {
    cancelAnimationFrame(pointerFrame)
    pointerFrame = 0
  }
  pendingPoint = null
}

function handlePointerMove(event: PointerEvent): void {
  pendingPoint = { x: event.clientX, y: event.clientY }
  // `pointermove` 一帧内可能触发多次，逐次下发会让每个跟随中的角色各收一份补丁。
  if (!pointerFrame)
    pointerFrame = requestAnimationFrame(flushPointer)
}

function handlePointerOut(event: PointerEvent): void {
  // 只有离开文档才清空；元素之间移动的 pointerout 带着 relatedTarget。
  if (event.relatedTarget)
    return
  stopPointerFrame()
  pointerPoint.value = null
}

/**
 * 取一个共享指针监听的持有权
 *
 * @returns 释放函数；重复调用幂等
 */
function holdPointer(): () => void {
  if (!isClient)
    return () => {}

  if (pointerHolders === 0) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.addEventListener('pointerout', handlePointerOut)
  }
  pointerHolders += 1

  let released = false
  return () => {
    if (released)
      return
    released = true
    pointerHolders -= 1
    if (pointerHolders > 0)
      return
    window.removeEventListener('pointermove', handlePointerMove)
    document.removeEventListener('pointerout', handlePointerOut)
    stopPointerFrame()
    pointerPoint.value = null
  }
}

function applySvgStyle(svg: SVGSVGElement): void {
  svg.style.width = '100%'
  svg.style.height = 'auto'
  svg.style.display = 'block'
  svg.style.overflow = 'visible'
  svg.style.userSelect = 'none'
}

function resolvePreset(preset: string | undefined) {
  if (!preset)
    return null
  try {
    return castMember(preset)
  }
  catch {
    return null
  }
}

/**
 * 在 Vue 中渲染并驱动一个 Aora Bot 角色
 *
 * 组合式函数负责宿主元素的生命周期、选项的增量同步、尺寸与墨色样式，
 * 以及可选的指针跟随。服务端环境下不会创建引擎实例，可安全用于 SSR。
 *
 * 传入的选项可以是普通对象，也可以是 `ref`、`reactive` 或 getter。
 * 运行中修改选项会按字段增量调用引擎的 `update`，不会重建角色；
 * `autoPause`、`reducedMotion`、`seed`、`sourceId` 仅在挂载时生效。
 *
 * 角色需要的主题会自动加载，加载期间保持宿主尺寸并暂不渲染；
 * tokens、`color-scheme` 与基础布局通过 `@oiij/css-render` 自动注入。
 *
 * @param host - 承载角色的宿主元素引用
 * @param options - 角色选项
 * @returns 控制器、就绪状态、主题状态、宿主样式与常用动作方法
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { useAoraBot } from '@oiij/aora-bot'
 * import { useTemplateRef } from 'vue'
 *
 * const host = useTemplateRef<HTMLSpanElement>('host')
 *
 * const { style, ready, themesReady, spin, bounce, burst } = useAoraBot(host, {
 *   preset: 'mochi',
 *   state: 'happy',
 *   sizePx: 96,
 *   followPointer: true,
 * })
 * </script>
 *
 * <template>
 *   <span ref="host" :style="style" @click="burst()" />
 * </template>
 * ```
 *
 * **Returns** 角色控制器、就绪状态、主题状态、宿主样式与 `spin`、`bounce`、`burst` 等动作方法
 */
export function useAoraBot(
  host: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MaybeRefOrGetter<UseAoraBotOptions>,
): UseAoraBotReturns {
  useAoraBotStyle()

  const appearance = useAoraBotAppearance()

  const controller = shallowRef<CharacterController>()
  const ready = computed(() => controller.value !== undefined)
  const element = computed(() => controller.value?.element)

  const onSettle = computed(() => (options ? toValue(options) : EMPTY_OPTIONS).onSettle)

  const themeVersion = shallowRef(0)

  // 解析选项里昂贵的那一半：预置、画风、变体协商与主题清单。
  // 跟随指针时每帧都会变的是 `followTarget`，它留在下面的 `resolved` 里，
  // 这样指针移动只重建一个选项对象，不会连带重算主题。
  const base = computed<ResolvedAoraBotOptions>(() => {
    void themeVersion.value
    const source = options ? toValue(options) : EMPTY_OPTIONS
    const ambient = appearance.value
    const member = resolvePreset(source.preset)
    const styleId = source.styleId ?? ambient.styleId ?? DEFAULT_STYLE_ID
    const requestedVariant = source.variant ?? ambient.variant
    const styleDef = hasStyle(styleId) ? getStyle(styleId) : undefined

    let variant: StyleVariant | undefined
    if (styleDef) {
      variant = requestedVariant !== undefined && acceptsVariant(styleDef, requestedVariant)
        ? requestedVariant
        : styleDef.defaultVariant
    }
    else {
      variant = requestedVariant
    }

    const shape: ShapeId = source.shape ?? member?.shape ?? DEFAULT_SHAPE
    const color: ColorId = source.color ?? member?.color ?? 'black'
    const face = source.face ?? member?.face ?? ambient.face ?? DEFAULT_FACE
    const nose = source.nose !== undefined
      ? source.nose
      : member?.nose !== undefined
        ? member.nose
        : ambient.nose
    const seed = source.seed ?? source.sourceId ?? `${shape}:${color}`
    const state: CharacterState = source.state
      ?? (source.emotionId != null ? stateForEmotion(source.emotionId) : 'idle')
    const themes = themesNeeded({
      shape,
      preset: source.preset,
      variant,
      style: styleId,
      color,
    })

    return {
      color,
      eyeColor: source.eyeColor,
      preset: source.preset,
      sizePx: source.sizePx ?? 32,
      sizeCss: source.sizeCss,
      followPointer: source.followPointer ?? false,
      themes,
      engine: {
        shape,
        state,
        variant,
        style: styleId,
        styleOptions: source.styleOptions ?? ambient.styleOptions,
        face,
        nose,
        pose: source.pose,
        poseHome: source.poseHome,
        faceTune: source.faceTune,
        gazeTarget: source.gazeTarget ?? null,
        followTarget: source.followTarget ?? null,
        ink: source.ink ?? null,
        eyeScale: source.eyeScale,
        lineWeight: source.lineWeight ?? ambient.lineWeight,
        hud: source.hud ?? null,
        emphasis: source.emphasis ?? false,
        paused: source.paused ?? false,
        // 默认为空，与引擎保持一致（`badgeColor` 为 null 时不画角标）。
        // 组件层已有 `Badge`，两者同时出现会在右上角叠在一起。
        badgeColor: source.badgeColor ?? null,
        seed,
        reducedMotion: source.reducedMotion,
        entryEffects: source.entryEffects ?? true,
        antics: source.antics ?? false,
        autoPause: source.autoPause ?? false,
        sourceId: source.sourceId,
      },
    }
  })

  const resolved = computed<ResolvedAoraBotOptions>(() => {
    const current = base.value
    const source = options ? toValue(options) : EMPTY_OPTIONS
    return {
      ...current,
      engine: {
        ...current.engine,
        gazeTarget: source.gazeTarget ?? null,
        // 跟随指针时由共享指针驱动，引擎按自身 bbox 每帧把 viewport 像素换算成视线；
        // 未开启时才使用调用方显式给的 `followTarget`。
        followTarget: current.followPointer
          ? pointerPoint.value
          : (source.followTarget ?? null),
      },
    }
  })

  const state = computed<CharacterState>(() => resolved.value.engine.state ?? 'idle')

  const themesReady = computed(() => {
    void themeVersion.value
    return resolved.value.themes.every(id => isThemeInstalled(id))
  })

  const style = computed<CSSProperties>(() => {
    const current = resolved.value
    const vars: Record<string, string> = {
      ...getInkVars(current.color),
      '--aora-leaf': getLeafColor(current.color),
    }
    if (current.eyeColor)
      vars['--aora-eye'] = current.eyeColor

    return {
      ...vars,
      width: current.sizeCss ?? `${current.sizePx}px`,
      display: 'inline-flex',
      position: 'relative',
      flexShrink: 0,
      ...(ready.value ? null : { aspectRatio: '1 / 1' }),
    }
  })

  let currentHost: HTMLElement | null = null
  let appliedEngine: CharacterOptions | undefined
  let releasePointer: (() => void) | undefined

  /**
   * 让引擎只收到真正变化过的字段
   *
   * 比对的是整个引擎选项表减去 `STATIC_KEYS`，因此引擎新增选项无需改动这里。
   *
   * @param previous - 上一次同步给引擎的选项
   * @param next - 本次解析出的选项
   * @returns 需要下发的补丁；没有任何变化时为 `undefined`
   */
  function diffOptions(previous: CharacterOptions, next: CharacterOptions): Partial<CharacterOptions> | undefined {
    const patch: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(next)) {
      if (STATIC_KEYS.has(key))
        continue
      if (!sameValue((previous as Record<string, unknown>)[key], value))
        patch[key] = value
    }
    return Object.keys(patch).length > 0 ? patch as Partial<CharacterOptions> : undefined
  }

  function sync(): void {
    const next = resolved.value.engine
    const instance = controller.value
    if (!instance) {
      appliedEngine = next
      return
    }

    const previous = appliedEngine
    appliedEngine = next
    if (!previous)
      return

    const patch = diffOptions(previous, next)
    if (patch)
      instance.update(patch)
  }

  function mount(hostElement: HTMLElement): void {
    if (!isClient)
      return

    const next = resolved.value.engine
    const instance = createCharacter(hostElement, {
      ...next,
      onSettle: (from, to) => onSettle.value?.(from, to),
    })
    applySvgStyle(instance.element)

    controller.value = instance
    appliedEngine = next
  }

  function teardown(): void {
    controller.value?.destroy()
    controller.value = undefined
    appliedEngine = undefined
  }

  function mountIfReady(): void {
    const hostElement = currentHost
    if (!hostElement || controller.value || !themesReady.value)
      return
    mount(hostElement)
  }

  watch(() => resolved.value.themes.join(','), (key) => {
    if (!key)
      return

    loadThemes(key.split(',')).then(
      () => {
        themeVersion.value += 1
      },
      (error: unknown) => {
        console.error(error)
      },
    )
  }, { immediate: true })

  watch(themesReady, (ready) => {
    if (!ready) {
      teardown()
      return
    }
    mountIfReady()
  })

  watch(() => toValue(host) ?? null, (next) => {
    if (next === currentHost)
      return

    const previous = currentHost
    currentHost = next
    if (previous || controller.value)
      teardown()
    mountIfReady()
  }, { immediate: true, flush: 'post' })

  // `deep` 仍然必要：选项可能是 `reactive` 对象，原地改嵌套字段不会换对象身份。
  // 监听的是解析后的引擎选项，所以只关心真正会下发给引擎的那些字段。
  watch(() => resolved.value.engine, sync, { deep: true })

  watch(() => resolved.value.followPointer, (enabled) => {
    if (enabled) {
      releasePointer ??= holdPointer()
      return
    }
    releasePointer?.()
    releasePointer = undefined
  }, { immediate: true })

  onScopeDispose(() => {
    releasePointer?.()
    releasePointer = undefined
    teardown()
  })

  function spin(turns = 1): void {
    controller.value?.spin(turns)
  }

  function bounce(strength = 1): void {
    controller.value?.bounce(strength)
  }

  function burst(count = 16): void {
    controller.value?.burst(count)
  }

  function pause(): void {
    controller.value?.pause()
  }

  function resume(): void {
    controller.value?.resume()
  }

  function settle(): void {
    controller.value?.settle()
  }

  return {
    controller,
    ready,
    themesReady,
    element,
    state,
    style,
    spin,
    bounce,
    burst,
    pause,
    resume,
    settle,
  }
}

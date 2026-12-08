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
  mapPointerToGaze,
  stateForEmotion,
  themesNeeded,
} from '@aora-bot/engine'
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue'
import { useAoraBotStyle } from '../components/aora-bot/aora-bot.cssr'
import { useAoraBotAppearance } from './use-aora-bot-appearance'

const isClient = typeof window !== 'undefined' && typeof document !== 'undefined'

const EMPTY_OPTIONS: UseAoraBotOptions = {}

/**
 * 运行中会增量同步到引擎的选项
 *
 * `autoPause`、`reducedMotion`、`seed`、`sourceId` 只在挂载时读取，不在此列。
 */
const UPDATE_KEYS = [
  'shape',
  'state',
  'variant',
  'style',
  'styleOptions',
  'face',
  'nose',
  'pose',
  'poseHome',
  'faceTune',
  'gazeTarget',
  'followTarget',
  'ink',
  'eyeScale',
  'lineWeight',
  'hud',
  'emphasis',
  'paused',
  'badgeColor',
  'entryEffects',
  'antics',
] as const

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

function isEqualValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b))
    return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
    return false
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  }
  catch {
    return false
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

  const resolved = computed<ResolvedAoraBotOptions>(() => {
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
        badgeColor: source.badgeColor === undefined ? 'var(--aora-accent)' : source.badgeColor,
        seed,
        reducedMotion: source.reducedMotion,
        entryEffects: source.entryEffects ?? true,
        antics: source.antics ?? false,
        autoPause: source.autoPause ?? false,
        sourceId: source.sourceId,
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
  let unbindFollow: (() => void) | undefined

  function bindFollow(): void {
    if (!isClient || unbindFollow)
      return

    const handleMove = (event: PointerEvent): void => {
      const instance = controller.value
      if (!instance || !currentHost)
        return
      const rect = currentHost.getBoundingClientRect()
      if (!rect.width)
        return
      instance.update({ gazeTarget: mapPointerToGaze(event, rect) })
    }
    const handleLeave = (): void => {
      controller.value?.update({ gazeTarget: null })
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerleave', handleLeave)
    unbindFollow = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerleave', handleLeave)
      unbindFollow = undefined
    }
  }

  function unbindFollowPointer(): void {
    unbindFollow?.()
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

    const patch: Record<string, unknown> = {}
    for (const key of UPDATE_KEYS) {
      if (!isEqualValue(previous[key], next[key]))
        patch[key] = next[key]
    }
    if (Object.keys(patch).length > 0)
      instance.update(patch as Partial<CharacterOptions>)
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
    if (resolved.value.followPointer)
      bindFollow()
  }

  function teardown(): void {
    unbindFollowPointer()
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

  watch(() => (options ? toValue(options) : EMPTY_OPTIONS), sync, { deep: true })

  watch(() => resolved.value.followPointer, (enabled) => {
    if (enabled)
      bindFollow()
    else
      unbindFollowPointer()
  })

  onScopeDispose(teardown)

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

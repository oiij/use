<script setup lang="ts">
import type { CSSProperties, VNodeChild } from 'vue'
import type { GlassView, Rgb, Spring } from '../../engine/engine'
import type { GlassSlideSize, GlassSlideState, GlassSlideSweep } from './types'
import { useStyle } from '@oiij/css-render'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useSlots, useTemplateRef, watch } from 'vue'
import { drawAround, drawDom } from '../../engine/dom-snapshot'
import { clamp, getGlassEngine, lerp, mixRgb, smooth, SPRINGS, stepSpring, surfaceColorOf } from '../../engine/engine'
import { useReducedMotion } from '../../internal/reduced-motion'
import { pullPage, sweepFrom, sweepPage } from '../../sweep'
import { ensureGlassStyles } from '../glass-layer/glass-layer-core'
import { DEFAULT_SURFACE, faceOf, FROSTED, useGlassSurface } from '../glass-layer/glass-surface'
import { cName, glassSlideCssr, REST } from './glass-slide-to-confirm.cssr'

defineOptions({ name: 'GlassSlideToConfirm' })

const props = withDefaults(defineProps<{
  /** 轨道里的指令，同时作为滑块的可访问名称，如「滑动以发送 £240」 */
  label: string
  /** 拇指到达末端后执行的动作；返回 Promise 时保持 pending 直到它 settle */
  action: () => unknown
  /** `pending` 时写在旋转图标旁的文字 */
  pendingLabel?: string
  /** 成功后写在旋转图标位置的文字 */
  successLabel?: string
  /** 失败后替换指令，直到下一次滑动 */
  errorLabel?: string
  /** 松手时拇指必须走过的比例才会确认；滑到末端本身不需要松手 */
  threshold?: number
  /** 成功后多少毫秒轨道重新打开，`0` 表示一直保持确认态 */
  resetAfter?: number
  /** 在被触碰之前每隔几秒轻推一下拇指，示意它可以滑动 */
  hint?: boolean
  /** 标签变暗，并有一道光带反复掠过 */
  shimmer?: boolean
  /** 尺寸，默认 `md` */
  size?: GlassSlideSize
  /** 覆盖填充色的类，如 `bg-emerald-500 text-white` */
  fillClassName?: string
  /** `false` 时轨道上不留填充，拇指后面不拖颜色 */
  fill?: boolean
  /** 按住时拇指边缘映出轨道周围的页面 */
  mirror?: boolean
  /** 确认时整页转场：`true` 用默认设置，或给出 `change` / `from` / `colors` / `tune` */
  sweep?: boolean | GlassSlideSweep
  /** 禁用 */
  disabled?: boolean
}>(), {
  threshold: 0.9,
  resetAfter: 0,
  hint: true,
  shimmer: true,
  size: 'md',
  fillClassName: '',
  fill: true,
  mirror: false,
  sweep: false,
  disabled: false,
})

const emit = defineEmits<{
  /** 动作抛错或 reject 时触发，拇指弹回起点 */
  error: [error: unknown]
}>()

defineSlots<{
  /** 拇指空闲时的图标，默认是一个箭头 */
  icon?: () => VNodeChild
}>()

const slots = useSlots()

useStyle(cName, glassSlideCssr())
const reduced = useReducedMotion()
// 拇指静止时是什么玻璃：外面套了 `<GlassSurfaceProvider>` 就是那一套，否则用组件默认的 `hybrid`。
// 给成 `liquid` 时它静止就是白色的，不需要按下去才变。
const rests = useGlassSurface(undefined, DEFAULT_SURFACE)

/** 拇指按 80 单位设计，光学参数以其 120 单位的镜片换算。 */
const OPTION_UNITS = 80
/** 甩一下也能确认：松手时向前速度至少 `speed` px/ms（取最后 `window` ms），且已过 `from`。 */
const FLICK = { speed: 0.6, from: 0.5, window: 80 }
const OPTICS = (OPTION_UNITS * 1.35) / 120
/** 按住或移动时镜片均匀鼓起，拇指保持圆形。 */
const SWELL = 0.12
/** 速度让拇指沿行进方向拉伸，最多 +20% 宽、−12% 高。 */
const STRETCH_W = 0.2
const STRETCH_H = 0.12
/** 填充的尾巴落后拇指约 90ms，落下时略微过冲。 */
const TAIL = { omega: 17, zeta: 0.8 }
/** 尾巴与拇指之间的桥按它们距离的这个比例收窄，最多收到这个比例的拇指半径。 */
const NECK_SLOPE = 0.2
const NECK_PINCH = 0.74
/** 按住的拇指把轨道像薄膜一样顶起：钟形高度是这个比例的轨道高…… */
const BULGE = 0.043
/** ……宽度是这么多倍拇指半径，并随速度再放宽…… */
const BULGE_REACH = 1.35
const BULGE_SPEED = 0.8
/** ……落在欠阻尼弹簧上，边缘会晃一下才停。 */
const MEMBRANE = { omega: 24, zeta: 0.32 }
/** 落在末端之外的拇指把轨道末端一起带走，比例是它越界的这部分…… */
const RUBBER_TRACK = 0.78
/** ……但轨道两端最多再往外这么远（px）。 */
const OVERFLOW = 16
/** 动作开始之后，画布再向外扩这么远（px），给成功时那一下「按下」的光晕留地方。 */
const SPILL = 72
/** 顶到起点时墙面会让出这个比例的位移（最多让到拇指内边距）。 */
const WALL_GIVE = 0.75
/** 落回起点（不是被手指推过去）时拇指改为压扁：每个拇指宽最多压这个比例，最多压这么多。 */
const SQUASH_RATE = 1.15
const SQUASH = 0.2
const SQUASH_TALL = 0.6
/** 确认后拇指的清透玻璃转成白色（再转回来）走这根弹簧。 */
const WHITEN = { omega: 24, zeta: 1 }
/** 填充随轨道一起鼓起，幅度是轨道钟形的这个比例。 */
const FILL_BULGE = 0.8
/** 从拇指下方探出这么远（px）时填充完全显示。 */
const FILL_SHOWN = 6
/** 按住空格或回车时，拇指在这个秒数内滑到末端。 */
const HOLD_SECONDS = 0.9
/** 两次空闲轻推之间的毫秒数。 */
const HINT_EVERY = 4200
/** 标签的微光：光带每秒走完一轮，覆盖每个字母左右 `spread` px。 */
const SHIMMER = { seconds: 2, spread: 2, reach: 75 }
/** 确认后轨道收进这个比例时，旋转图标接管箭头的位置。 */
const SPIN_AT = 0.6
const SPIN = { omega: 18, zeta: 1 }
/** 成功时白色圆盘溶进填充色…… */
const DISSOLVE = { omega: 40, zeta: 1 }
/** ……箭头三个点同时走向对勾。 */
const MORPH = { omega: 20, zeta: 1 }
/** 自定义图标不能弯成对勾，改为原地交换：一个缩小、模糊、淡出，另一个反过来进入。 */
const SWAP = { omega: 30, zeta: 1 }
const SWAP_SCALE = 0.25
const SWAP_BLUR = 4
/** 重新打开时，溶掉的圆盘留到轨道收进这个比例，拇指在末端等到轨道快开完。 */
const REFORM = 0.75
const REOPEN = 0.09
/** 对勾出现时拇指膨胀一下，用按钮自己的两根弹簧。 */
const POP = 0.12
const POP_KICK_X = 29
const POP_KICK_Y = 18.7
/** 轨道收进到这个比例之后，成功态才显示。 */
const DRAWN = 0.99
/** 轨道收进拇指、再开出来，都是一次不回弹的滑行。 */
const DRAW = { omega: 13.4, zeta: 1 }
/** 轨道重新打开后拇指飞回起点，比提前松手回弹更快。 */
const HOME = { omega: 22, zeta: 0.75 }

const CHEVRON = [9.5, 5.5, 16, 12, 9.5, 18.5]
const CHECK = [4.5, 12.75, 10.5, 18.75, 19.5, 5.25]

/** 拇指的标记是一条三次折线：`k` 为 0 是箭头，为 1 是对勾。 */
function markPath(k: number): string {
  const p = CHEVRON.map((from, i) => +lerp(from, CHECK[i]!, k).toFixed(2))
  return `M${p[0]} ${p[1]}L${p[2]} ${p[3]}L${p[4]} ${p[5]}`
}

type Controller = { unlock: () => void, wake: () => void }

const state = ref<GlassSlideState>('idle')
const failed = ref(false)
// 滑动被「送到」哪儿，给读屏用：一次按键的一步、末端 100、回起点 0。不是每一像素的位置
const sent = ref(0)
// 只有滑过一次之后才播放入场动画，页面加载时不播
const touched = ref(false)
const lastStatus = ref('')

const root = useTemplateRef<HTMLDivElement>('root')
const canvasEl = useTemplateRef<HTMLCanvasElement>('canvasEl')

let controller: Controller | null = null
let alive = true

const text = computed(() => (failed.value ? (props.errorLabel ?? props.label) : props.label))
// 只有指令会发光：错误文案与禁用态不发光
const shimmers = computed(() => props.shimmer && !failed.value && !props.disabled)
const statusText = computed(() => {
  if (state.value === 'pending')
    return props.pendingLabel ?? ''
  if (state.value === 'success')
    return props.successLabel ?? ''
  return ''
})
const classes = computed(() => ['lg-slide', `lg-slide--${props.size}`])
const hasIcon = computed(() => !!slots.icon)
const swapAttrs = computed(() => (touched.value ? { 'data-glass-in': '' } : {}))

// 光带的遮罩：每个字母左右 `spread` px 的柔边
const bandStyle = computed<CSSProperties>(() => {
  const mask = `linear-gradient(90deg,#0000,#000,#0000) center / ${2 * SHIMMER.spread * text.value.length}px 100% no-repeat`
  return { mask, WebkitMask: mask }
})

// 轨道左缘带走的最后一条状态，随轨道一起离开
watch(statusText, (value) => {
  if (value)
    lastStatus.value = value
}, { immediate: true })

function toIdle(didFail: boolean) {
  state.value = 'idle'
  failed.value = didFail
  controller?.unlock()
}

function run() {
  touched.value = true
  failed.value = false
  state.value = 'pending'
  // 同步抛错与 Promise reject 走同一条失败路径
  const work = Promise.resolve().then(() => props.action())
  const land = () => {
    if (alive)
      state.value = 'success'
  }
  const fail = (error: unknown) => {
    if (alive)
      toIdle(true)
    emit('error', error)
  }
  const turn: GlassSlideSweep | null = props.sweep === true ? {} : props.sweep || null
  if (!turn) {
    work.then(land, fail)
    return
  }
  // 页面在波浪之后翻过去：成功态落在 change 里，这样它位于波浪背后而不是之前。
  // Vue 的 DOM 更新是异步的，等一个 tick 再把新页面交给 View Transitions。
  const change = async () => {
    land()
    await nextTick()
    return turn.change?.()
  }
  // 以拇指为基准取转场参数：`from: 'center'` 时光环从拇指的圆盘下面开出来
  const from = sweepFrom(root.value!, turn.from)
  if (sweepPage({ ...from, colors: turn.colors, tune: turn.tune, work, change }))
    work.catch(fail)
  else
    work.then(change, fail)
}

// 状态一变就让弹簧重新读目标，微光也跟着重新判断
watch([state, shimmers], () => controller?.wake())
// 拖到一半被禁用时要真的放开那只手
watch(() => props.disabled, () => controller?.wake())

watch([state, () => props.resetAfter], ([next, after], _prev, onCleanup) => {
  if (next !== 'success' || !after)
    return
  const timer = setTimeout(toIdle, after, false)
  onCleanup(() => clearTimeout(timer))
})

let cleanup: () => void = () => {}

onMounted(() => {
  ensureGlassStyles()
  const el = root.value
  const canvas = canvasEl.value
  const ctx = canvas?.getContext('2d')
  if (!el || !canvas || !ctx)
    return

  const part = (name: string) => el.querySelector<HTMLElement>(`[data-glass-slide="${name}"]`)
  const track = part('track')
  const bed = part('bed')
  const label = part('label')
  const fill = part('fill')
  const copy = part('copy')
  const status = part('status')
  const thumb = part('thumb')
  const disc = part('disc')
  const done = part('done')
  const mark = part('mark')
  const glyph = part('glyph')
  const spinner = part('spinner')
  const check = part('check')
  if (!track || !bed || !label || !fill || !copy || !status || !thumb || !disc || !done || !mark || !spinner || !check)
    return
  // 默认箭头弯成对勾；自定义图标与对勾交换
  const ink = mark.querySelector<SVGPathElement>('[data-glass-slide="ink"]')
  const checkPath = check.querySelector<SVGPathElement>('path')
  let engine = getGlassEngine()

  // 几何（CSS px）：轨道宽高、拇指直径与内边距、拇指行程
  let W = 0
  let h = 0
  let d = 0
  let pad = 0
  let travel = 1
  let color: Rgb = [1, 1, 1]
  /** 填充的颜色：成功时玻璃也染成它 */
  let fillColor: Rgb = [0.2, 0.57, 1]
  let surface: Rgb = [1, 1, 1]
  // 轨道所在页面是暗的：静止的玻璃跟着变暗，图标转白
  let dark = false
  // 手势。`locked`：拇指的家在末端（动作正在执行或已完成）
  let input: 'none' | 'drag' | 'hold' | 'keys' = 'none'
  let locked = state.value !== 'idle'
  let arrived = locked
  // 重新打开：轨道先开，拇指在末端等
  let reopening = false
  let dragGoal = 0
  let grab = 0
  /** 正在跟随的唯一一根手指，以及它最近的轨迹（用于甩动判定） */
  let finger = -1
  let trail: { x: number, t: number }[] = []
  let hold = 0
  let keyValue = 0
  let nudged = false
  let lensOn = false
  let valueNow = ''
  const x: Spring = { x: 0, v: 0 }
  // 填充的尾巴：两侧都落后拇指。前进时拇指拉出一条变细的桥，回程时尾巴被拇指吞回去
  const tail: Spring = { x: 0, v: 0 }
  let stretchX = 1
  let stretchY = 1
  let shown = 0
  // 薄膜：被按住的拇指把轨道往外顶起多少（0…1，带一次晃动）
  const swell: Spring = { x: 0, v: 0 }
  let margin = 8
  let rim = 8
  let shaped = false
  let fillVeil = ''
  // 轨道重新打开后拇指正飞回起点
  let homing = false
  let bulged = false
  const press: Spring = { x: 0, v: 0 }
  /** 拇指静止时是什么：0 = 清透玻璃（空闲），1 = 白色（动作执行中或已确认）。 */
  const white: Spring = { x: locked || rests === 'liquid' ? 1 : 0, v: 0 }
  const collapse: Spring = { x: locked ? 1 : 0, v: 0 }
  // 拇指上的标记：旋转的占比、圆盘溶进填充的占比、箭头（0）到对勾（1）
  const spin: Spring = { x: 0, v: 0 }
  const dissolve: Spring = { x: 0, v: 0 }
  const morph: Spring = { x: 0, v: 0 }
  const swap: Spring = { x: 0, v: 0 }
  // 迎接对勾的膨胀，宽高各用一根弹簧
  const popX: Spring = { x: 0, v: 0 }
  const popY: Spring = { x: 0, v: 0 }
  let greeted = state.value === 'success'
  let marks = ''
  // 标签的微光：只在标签可见时跑（轨道收进后、离开视野、减弱动效时不跑）
  let faded = false
  let shimmering = false
  let bands: Animation[] = []
  // 视图先声明后赋值：下面的弹簧与微光在运行时要读它的可见性
  let view: GlassView
  const syncShimmer = () => {
    const band = part('band')
    const lit = band?.firstElementChild
    const on = !!band && !!lit && shimmers.value && view.visible && !faded && !reduced.value
    if (on === shimmering)
      return
    shimmering = on
    bands.forEach(one => one.cancel())
    bands = []
    if (!on || !band || !lit)
      return
    // 光带与它下面的标签相对运动，标签本身留在原处
    const to = `translateX(${SHIMMER.reach}%)`
    const from = `translateX(${-SHIMMER.reach}%)`
    const timing = { duration: SHIMMER.seconds * 1000, iterations: Infinity }
    bands = [band.animate({ transform: [from, to] }, timing), lit.animate({ transform: [to, from] }, timing)]
  }
  /**
   * 玻璃画面里的光带。画面看不见遮罩，所以光带单独画在这里：被点亮的标签，按光带当前位置裁切，
   * 并且只画在填充之前——拇指后面的标签由填充盖住。被点亮的标签每帧都一样，只取一次图缓存起来。
   */
  let scratch: HTMLCanvasElement | null = null
  let litPicture: HTMLCanvasElement | null = null
  let litKey = ''
  const forgetLit = () => void (litKey = '')
  const paintBand = (back: CanvasRenderingContext2D, origin: DOMRect) => {
    const band = shimmering ? part('band') : null
    const lit = band?.firstElementChild
    if (!band || !lit)
      return
    const at = lit.getBoundingClientRect()
    const lane = band.getBoundingClientRect()
    const wide = Math.ceil(at.width)
    const tall = Math.ceil(at.height)
    const pen = (scratch ??= document.createElement('canvas')).getContext('2d')
    const inkPen = (litPicture ??= document.createElement('canvas')).getContext('2d')
    if (!pen || !inkPen || !wide || !tall)
      return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    scratch.width = Math.ceil(wide * dpr)
    scratch.height = Math.ceil(tall * dpr)
    const look = getComputedStyle(lit)
    // 用整像素尺寸做键：标签的盒子随光带移动，宽度会在小数第四位上抖
    const key = `${wide}|${tall}|${dpr}|${lit.textContent}|${look.color}|${look.font}|${look.letterSpacing}|${look.textTransform}|${look.direction}|${document.documentElement.lang}`
    if (key !== litKey) {
      litKey = key
      litPicture!.width = scratch.width
      litPicture!.height = scratch.height
      inkPen.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawDom(inkPen, lit, { origin: at })
    }
    pen.drawImage(litPicture!, 0, 0)
    pen.setTransform(dpr, 0, 0, dpr, 0, 0)
    const mid = lane.left + lane.width / 2 - at.left
    const half = SHIMMER.spread * (lit.textContent ?? '').length
    const light = pen.createLinearGradient(mid - half, 0, mid + half, 0)
    light.addColorStop(0, 'rgba(0,0,0,0)')
    light.addColorStop(0.5, '#000')
    light.addColorStop(1, 'rgba(0,0,0,0)')
    pen.globalCompositeOperation = 'destination-in'
    pen.fillStyle = light
    pen.fillRect(0, 0, wide, tall)
    back.save()
    if (fillVeil !== 'hidden') {
      const ahead = fill.getBoundingClientRect().right - origin.left
      back.beginPath()
      back.rect(ahead, -1e4, 2e4, 2e4)
      back.clip()
    }
    back.globalAlpha = Number(label.style.opacity || 1)
    back.drawImage(scratch, at.left - origin.left, at.top - origin.top, wide, tall)
    back.restore()
  }

  const measure = () => {
    W = el.offsetWidth
    h = el.offsetHeight
    d = thumb.offsetWidth
    pad = (h - d) / 2
    travel = Math.max(1, W - h)
    margin = Math.max(0, -bed.offsetTop)
    rim = Math.max(0, pad - fill.offsetTop)
    el.style.setProperty('--glass-slide-ink', getComputedStyle(fill).color)
    copy.style.width = `${W - h}px`
    if (arrived && input === 'none')
      x.x = tail.x = travel
    if (engine) {
      const c = engine.resolveColor(getComputedStyle(disc).backgroundColor)
      color = [c[0], c[1], c[2]]
      const f = engine.resolveColor(getComputedStyle(done).backgroundColor)
      fillColor = [f[0], f[1], f[2]]
      const page = engine.resolveColor(surfaceColorOf(el.parentElement))
      surface = [page[0], page[1], page[2]]
      dark = 0.2126 * page[0] + 0.7152 * page[1] + 0.0722 * page[2] <= 0.5
      // 暗页上静止的清透玻璃里，图标要转白才看得见；`liquid` 静止就是白的，不需要转
      el.dataset.glassTone = dark && rests !== 'liquid' ? 'dark' : 'light'
    }
  }

  /** 把弹簧写进 DOM：拇指、填充、两份标签、退缩的轨道。 */
  const write = () => {
    const p = clamp(x.x / travel)
    const c = clamp(collapse.x)
    const off = c * travel
    const r = d / 2
    // 落回起点时拇指压进墙里；被手指推过去只是靠上去
    const push = input === 'drag' ? 0 : Math.max(0, -x.x)
    const squash = Math.min(SQUASH, (SQUASH_RATE * push) / d)
    // 拇指的位置：过起点时只靠到压扁后的边缘仍在轨道内
    const at = Math.max(x.x, -(pad + r * squash))
    shown = at
    // 填充从拇指压扁后的边缘开始，端帽始终藏在圆盘下
    const back = Math.min(0, shown + r * squash)
    const tailAt = Math.max(0, tail.x - off - back)
    const headAt = Math.max(0, shown - off - back)
    const gap = headAt - tailAt
    const shift = 12 * p
    const speed = clamp(Math.abs(x.v) / (22 * d))
    // 顶住起点时墙面让出一点；越过末端时轨道跟着拇指拉长
    const lead = Math.min(OVERFLOW, WALL_GIVE * Math.min(pad, Math.max(0, -at)))
    const stretch = Math.min(OVERFLOW, RUBBER_TRACK * Math.max(0, at - travel))
    stretchX = (1 + STRETCH_W * speed) * (1 - squash) * (1 + POP * popX.x)
    stretchY = (1 - STRETCH_H * speed) * (1 + SQUASH_TALL * squash) * (1 + POP * popY.x)
    disc.style.scale = Math.abs(stretchX - 1) > 0.004 || Math.abs(stretchY - 1) > 0.004 ? `${stretchX.toFixed(3)} ${stretchY.toFixed(3)}` : ''
    const fade = String(+((1 - 0.7 * p) * (1 - smooth(0, 1 / 3, c))).toFixed(3))
    // 薄膜：被按住的拇指把轨道往外顶多远，这个钟形有多宽
    const amp = Math.max(0, swell.x) * BULGE * h * (1 + BULGE_SPEED * speed)
    const reach = (BULGE_REACH * d) / 2
    thumb.style.translate = `${shown.toFixed(2)}px`
    track.style.left = `${(off - lead).toFixed(2)}px`
    track.style.right = `${(-stretch).toFixed(2)}px`
    fill.style.translate = `${(off + back).toFixed(2)}px`
    fill.style.width = `${(Math.max(tailAt, headAt) + d).toFixed(2)}px`
    // 填充的轮廓：尾巴的胶囊与拇指的圆盘，用一条随距离变细的桥连起来
    const lift = amp * FILL_BULGE
    if (gap > 0.5 || lift > 0.02) {
      const a = tailAt + r
      const b = headAt + r
      const rise = (point: number) => lift * Math.exp(-(((point - b) / reach) ** 2))
      const steps = Math.max(1, Math.round((a - r) / 6))
      let upper = ''
      let lower = ''
      for (let i = 0; i <= steps; i++) {
        const point = r + ((a - r) * i) / steps
        const up = rise(point)
        upper += `L${point.toFixed(1)} ${(rim - up).toFixed(2)}`
        lower = `L${point.toFixed(1)} ${(rim + d + up).toFixed(2)}${lower}`
      }
      let end = a
      let over = ''
      let under = ''
      if (gap > 0.5) {
        const waist = Math.min(NECK_SLOPE * gap, NECK_PINCH * r)
        const mid = (a + gap / 2).toFixed(1)
        const top = (rim + waist).toFixed(2)
        const low = (rim + d - waist).toFixed(2)
        over = `C${mid} ${top} ${mid} ${top} ${b.toFixed(1)} ${(rim - rise(b)).toFixed(2)}`
        under = `C${mid} ${low} ${mid} ${low} ${a.toFixed(1)} ${(rim + d + rise(a)).toFixed(2)}`
        end = b
      }
      const first = rise(r)
      const last = rise(end)
      const cap = (by: number) => `A${r} ${(r + by).toFixed(2)} 0 0 1 `
      fill.style.clipPath = `path('M${r} ${(rim - first).toFixed(2)}${upper}${over}${cap(last)}${end.toFixed(1)} ${(rim + d + last).toFixed(2)}${under}${lower}${cap(first)}${r} ${(rim - first).toFixed(2)}Z')`
      shaped = true
    }
    else if (shaped) {
      fill.style.clipPath = REST
      shaped = false
    }
    // 只躺在拇指下面时填充只会给它的边缘镶一圈：在实心圆盘下它藏着，在玻璃下只透出玻璃清透的部分
    const out = Math.max(tailAt, headAt) - 0.5
    const show = props.fill ? lerp(lensOn ? clamp(press.x) : 0, 1, clamp(out / FILL_SHOWN)) : 0
    const veil = show < 0.01 ? 'hidden' : show > 0.99 ? '' : String(+show.toFixed(3))
    if (veil !== fillVeil) {
      fillVeil = veil
      fill.style.visibility = veil === 'hidden' ? 'hidden' : ''
      fill.style.opacity = veil === 'hidden' ? '' : veil
    }
    // 轨道的轮廓：一条长边在拇指周围隆起的胶囊
    const width = W - off + lead + stretch
    if (amp > 0.02 && width - h > 1) {
      const R = h / 2
      const centre = pad + shown + d / 2 - off + lead
      const rise = (point: number) => amp * Math.exp(-(((point - centre) / reach) ** 2))
      const steps = Math.max(2, Math.round((width - h) / 6))
      let upper = ''
      let lower = ''
      for (let i = 0; i <= steps; i++) {
        const point = R + ((width - h) * i) / steps
        const up = rise(point)
        upper += `L${point.toFixed(1)} ${(margin - up).toFixed(2)}`
        lower = `L${point.toFixed(1)} ${(margin + h + up).toFixed(2)}${lower}`
      }
      const start = rise(R)
      const end = rise(width - R)
      const cap = (by: number) => `A${R} ${(R + by).toFixed(2)} 0 0 1 `
      bed.style.clipPath = `path('M${R} ${(margin - start).toFixed(2)}${upper}${cap(end)}${(width - R).toFixed(1)} ${(margin + h + end).toFixed(2)}${lower}${cap(start)}${R} ${(margin - start).toFixed(2)}Z')`
      bulged = true
    }
    else if (bulged) {
      bed.style.clipPath = REST
      bulged = false
    }
    label.style.translate = `${shift.toFixed(2)}px`
    label.style.opacity = fade
    faded = +fade < 0.01
    // 填充上的那份标签始终压在原标签上，无论填充从哪里开始
    copy.style.translate = `${(shift - off - back).toFixed(2)}px`
    copy.style.opacity = fade
    status.style.opacity = String(+smooth(0.5, 1, c).toFixed(3))
    const s = +clamp(spin.x).toFixed(3)
    const u = +clamp(dissolve.x).toFixed(3)
    const k = +clamp(morph.x).toFixed(3)
    // 对勾接管图标到了什么程度
    const v = +clamp(swap.x).toFixed(3)
    const next = `${s} ${u} ${k} ${v} ${lensOn}`
    if (next !== marks) {
      marks = next
      // 没有玻璃时成功的颜色比圆盘淡出早一点来、晚一点走；有玻璃时玻璃自己染上填充色
      done.style.opacity = lensOn ? '0' : String(+Math.sqrt(u).toFixed(3))
      // 灰色轨道让位，圆盘边缘不会留一道灰边
      bed.style.opacity = u > 0 ? String(+(1 - u).toFixed(3)) : ''
      // 溶掉之前交给它自己的类，玻璃仍能藏住它
      disc.style.opacity = u > 0 && !lensOn ? String(+(1 - u).toFixed(3)) : ''
      mark.style.opacity = String(+((1 - s) * (1 - v)).toFixed(3))
      spinner.style.opacity = String(s)
      check.style.opacity = String(+((1 - s) * v).toFixed(3))
      if (ink && checkPath) {
        const path = markPath(k)
        ink.setAttribute('d', path)
        checkPath.setAttribute('d', path)
      }
      else if (glyph) {
        // 自定义图标与对勾原地交换：一个缩小、模糊、淡出，另一个反过来进入
        const leave = v > 0 && v < 1
        glyph.style.scale = leave ? String(+lerp(1, SWAP_SCALE, v).toFixed(3)) : ''
        glyph.style.filter = leave ? `blur(${+(SWAP_BLUR * v).toFixed(2)}px)` : ''
        check.style.scale = leave ? String(+lerp(SWAP_SCALE, 1, v).toFixed(3)) : ''
        check.style.filter = leave ? `blur(${+(SWAP_BLUR * (1 - v)).toFixed(2)}px)` : ''
      }
    }
    // 这一帧拇指走到哪儿（百分比）写在 `data-glass-value` 上：`pullPage` 读它让页面倾身。
    // `aria-valuenow` 不放这个：那是「滑动被送到了哪儿」（一步、末端、或者又回了起点），不是每一像素
    const now = String(Math.round(p * 100))
    if (now !== valueNow)
      el.setAttribute('data-glass-value', (valueNow = now))
  }

  const stopLens = () => {
    if (!lensOn)
      return
    lensOn = false
    press.x = press.v = 0
    delete el.dataset.glassMoving
    delete el.dataset.glassTraveling
    view.dirty = true
  }
  const startLens = () => {
    if (lensOn || !engine || !view.visible || reduced.value)
      return
    measure()
    lensOn = true
  }
  const commit = () => {
    locked = true
    input = 'none'
    sent.value = 100
    el.style.cursor = ''
  }

  /**
   * 轨道在屏幕上的盒子，在玻璃要绘制的那一帧开头读取，早于本帧写拇指、轨道与填充：
   * 若在写之后才读，浏览器会在滑动的每一帧重新布局整页。
   */
  let early: DOMRect | null = null
  let active = false
  /** 所有弹簧走一步。由玻璃引擎驱动；没有 WebGL2 时用自己的循环。 */
  const step = (dt: number, still: boolean) => {
    let goal = locked ? travel : 0
    if (input === 'drag') {
      // 手指可以越过起点：拇指跟过去得越来越少；但不会越过末端，到了就确认
      goal = dragGoal < 0 ? (pad * dragGoal) / (d / 2 - dragGoal) : Math.min(dragGoal, travel)
    }
    else if (input === 'keys') {
      goal = keyValue * travel
    }
    else if (input === 'hold') {
      hold = still ? 1 : Math.min(1, hold + dt / HOLD_SECONDS)
      goal = hold * travel
      if (hold >= 1)
        commit()
    }
    let moving = false
    if (still) {
      x.x = tail.x = goal
      x.v = tail.v = swell.x = swell.v = 0
      white.x = locked || rests === 'liquid' ? 1 : 0
      white.v = 0
      stopLens()
    }
    else {
      const following = input === 'drag' || input === 'hold'
      if (input !== 'none')
        homing = false
      const a = stepSpring(x, goal, following ? SPRINGS.drag : homing ? HOME : SPRINGS.slide, dt)
      if (!a)
        homing = false
      // 镜片直到离目标 6% 拇指宽以内才停下
      const open = lensOn && (following || Math.abs(x.x - goal) > d * 0.06)
      const b = lensOn && stepSpring(press, open ? 1 : 0, SPRINGS.press, dt)
      if (lensOn) {
        const landing = locked && input === 'none' && !props.fill && press.x > 0.5
        if (!open && !landing)
          delete el.dataset.glassTraveling
        else if ('glassMoving' in el.dataset)
          el.dataset.glassTraveling = ''
      }
      const c = stepSpring(tail, x.x, TAIL, dt)
      const e = stepSpring(swell, following ? 1 : 0, MEMBRANE, dt)
      // 动作一开跑，拇指的清透玻璃就转成白色（再回到清透时慢慢转回来）
      const f = stepSpring(white, locked || rests === 'liquid' ? 1 : 0, WHITEN, dt)
      moving = a || b || c || e || f
    }
    // 拇指到达末端：动作开始，轨道收进拇指。
    // 用单侧比较：掉帧时弹簧可能一步跨过末端的窄窗口，落点已经在外面也算到达
    if (locked && !arrived && !reopening && x.x >= travel - d * 0.06) {
      arrived = true
      nudged = true
      run()
    }
    const target = arrived ? 1 : 0
    let closing = false
    if (still) {
      collapse.x = target
      collapse.v = 0
    }
    else {
      closing = stepSpring(collapse, target, DRAW, dt)
    }
    // 轨道重新打开：拇指回家
    let freed = false
    if (reopening && collapse.x <= REOPEN) {
      reopening = locked = false
      freed = homing = true
    }
    const now = state.value
    // 成功在轨道收进拇指之后才显示，无论它来得多快
    const confirmed = now === 'success' && input === 'none' && collapse.x > DRAWN
    // 对勾的第一帧踢一下膨胀，每次成功一次
    if (confirmed && !greeted && !still) {
      popX.v += POP_KICK_X
      popY.v += POP_KICK_Y
      // 点亮拇指玻璃本体，按「按下」的方式：光会向外晕出一圈（画布已为它多留了 SPILL）
      engine?.light(view, { on: disc, press: true, brief: true })
    }
    greeted = confirmed
    const spinGoal = now === 'pending' && collapse.x > SPIN_AT ? 1 : 0
    // 重新打开时，轨道放开拇指之后圆盘再成形
    const dissolveGoal = confirmed || (now !== 'success' && dissolve.x > 0.5 && collapse.x > REFORM) ? 1 : 0
    const morphGoal = confirmed ? 1 : 0
    let marking = false
    if (still) {
      spin.x = spinGoal
      dissolve.x = swap.x = dissolveGoal
      morph.x = morphGoal
      popX.x = popY.x = 0
      spin.v = dissolve.v = morph.v = swap.v = popX.v = popY.v = 0
    }
    else {
      // 旋转图标轻轻进来，离开时和圆盘一样快
      const a = stepSpring(spin, spinGoal, spinGoal ? SPIN : DISSOLVE, dt)
      const b = stepSpring(dissolve, dissolveGoal, DISSOLVE, dt)
      const c = stepSpring(morph, morphGoal, MORPH, dt)
      // 默认箭头随圆盘溶解弯成对勾；自定义图标按自己的节奏交换
      const e = stepSpring(swap, dissolveGoal, ink ? DISSOLVE : SWAP, dt)
      const f = stepSpring(popX, 0, SPRINGS.hoverX, dt)
      const g = stepSpring(popY, 0, SPRINGS.hoverY, dt)
      marking = a || b || c || e || f || g
    }
    write()
    syncShimmer()
    // 玻璃清透地压在发光标签上时，每帧都要取图：光带在画面里移动
    const glinting = shimmering && lensOn && press.x > 0.05
    return moving || closing || marking || freed || glinting || (input === 'hold' && !still)
  }

  /** 一帧：先在写 DOM 之前量出轨道的盒子，再走弹簧。 */
  const tick = (dt: number, still: boolean) => {
    early = active && lensOn ? el.getBoundingClientRect() : null
    active = step(dt, still)
    return active
  }

  let raf = 0
  let last = 0
  const loop = (now: number) => {
    raf = 0
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60
    last = now
    if (tick(dt, reduced.value))
      raf = requestAnimationFrame(loop)
    else
      last = 0
  }
  const wake = () => {
    if (engine)
      engine.wake()
    else if (!raf)
      raf = requestAnimationFrame(loop)
  }

  view = {
    canvas,
    ctx,
    dirty: false,
    visible: false,
    step: tick,
    lens: (refresh) => {
      if (!lensOn || !engine)
        return null
      // 切换主题（或任何要求重新取色的时刻）：拇指静止时也是玻璃，这里重新读它自己、填充与页面的颜色
      if (refresh) {
        measure()
        forgetLit()
      }
      const p = clamp(press.x, -0.12, 1.15)
      const pc = clamp(press.x)
      // 静止时是这套组件自己的清透玻璃（`hybrid`），按住时让位给镜片，只有确认后才变白
      const pale = clamp(white.x)
      const frost = (1 - pc) * pale
      const open = Math.max(pc, 1 - pale)
      // 这一帧玻璃里还剩多少「面」：清透时才铺满面，越白越少
      const share = Math.min((1 - pc) * (1 - pale), 0.9999)
      const face = share > 0.002 && rests !== 'liquid' ? faceOf(rests, d, d, dark) : undefined
      if (face) {
        face.share = share
        face.frost = FROSTED.frost
      }
      // 拇指两侧留出阴影的空间：它的远侧软边大约到 0.6 个拇指宽；
      // 动作开始后（会成功点亮一次）再让出光晕的位置，和上游一样。
      const spill = state.value !== 'idle' ? SPILL : 0
      const padX = Math.round(d * 0.75 + 12) + OVERFLOW + spill
      const padTop = Math.round(d * 0.3 + 6)
      const padBottom = Math.round(d * 1.1 + 8)
      const box = early ?? el.getBoundingClientRect()
      early = null
      const cx = pad + shown + d / 2
      const gl = engine
      return {
        left: -padX,
        top: -padTop,
        width: W + 2 * padX,
        height: h + padTop + padBottom,
        unit: d / OPTION_UNITS,
        cx: padX + cx,
        cy: padTop + h / 2,
        hx: (d / 2) * (1 + SWELL * p) * stretchX,
        hy: (d / 2) * (1 + SWELL * p) * stretchY,
        radius: 999,
        bodyX: 0,
        bevel: lerp(OPTION_UNITS * 0.42, 62 * OPTICS, pc),
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * OPTICS * lerp(0.6, 1, pc),
        shadowOffset: 22 * OPTICS * lerp(0.5, 1, pc),
        strength: 1,
        face,
        color: mixRgb(color, fillColor, clamp(dissolve.x)),
        surface,
        edgeClear: 0,
        refraction: {
          // 拇指下面是什么：轨道、标签与填充
          paint: (back) => {
            back.translate(padX, padTop)
            drawDom(back, el, {
              origin: box,
              skip: element => element === canvas || element === thumb || (element as HTMLElement).dataset.glassSlide === 'band',
              onStale: () => {
                view.dirty = true
                gl.wake()
              },
            })
            paintBand(back, box)
          },
          refract: lerp(6, 37, open) * OPTICS * lerp(0.06, 1, open),
          magnify: 0.12 * pc,
          dispersion: 0.12 * open,
          blurCenter: lerp(0.35, 4, frost),
          blurEdge: lerp(2.2, 4, frost),
          frost,
          // 拇指移动的每一帧都要重画整条轨道，而拇指只读它周围的部分：所以只上传那一块
          part: true,
        },
        cursorLight: true,
        pointerLight: true,
        // `mirror`：按住（清透）时拇指边缘映出的，是轨道周围的页面
        reflection: props.mirror
          ? {
              height: d,
              paint: (around, reach) => {
                drawAround(around, document.body, { left: box.left - padX, top: box.top - padTop, width: W + 2 * padX, height: h + padTop + padBottom }, reach, {
                  skip: element => element === canvas || element === thumb || element.hasAttribute('data-glass-skip'),
                  onStale: () => {
                    view.dirty = true
                    gl.wake()
                  },
                })
              },
            }
          : undefined,
        screenX: box.left + cx,
        screenY: box.top + h / 2,
      }
    },
    // 实心圆盘在镜片画出第一帧之后才隐藏；图标只在玻璃清透时取填充的文字色
    drawn: () => {
      if (!lensOn || 'glassMoving' in el.dataset)
        return
      el.dataset.glassMoving = ''
      if (input !== 'none' || press.x > 0.05)
        el.dataset.glassTraveling = ''
    },
    // GPU 上下文没了：退回普通圆盘，用自己的循环
    lost: () => {
      engine = null
      stopLens()
      wake()
    },
  }

  const usable = () => !locked && !props.disabled && state.value === 'idle'
  const localX = (e: PointerEvent) => e.clientX - el.getBoundingClientRect().left
  const onMove = (e: PointerEvent) => {
    if (input !== 'drag' || e.pointerId !== finger)
      return
    dragGoal = localX(e) - grab
    const t = e.timeStamp
    trail.push({ x: dragGoal, t })
    while (trail.length > 2 && t - trail[0]!.t > FLICK.window)
      trail.shift()
    // 末端自己会确认，不等手指抬起：在某些系统手势里 `pointerup` 可能永远不来
    if (dragGoal >= travel)
      commit()
    wake()
  }
  const onUp = (e: PointerEvent) => {
    if (input !== 'drag' || e.pointerId !== finger)
      return
    finger = -1
    el.style.cursor = ''
    const way = clamp(dragGoal, 0, travel) / travel
    const first = trail[0]
    const speed = first && e.timeStamp - first.t > 0 && e.timeStamp - first.t <= FLICK.window * 2 ? (dragGoal - first.x) / (e.timeStamp - first.t) : 0
    trail = []
    if (e.type === 'pointerup' && (way >= props.threshold || (way >= FLICK.from && speed >= FLICK.speed))) {
      commit()
    }
    else {
      input = 'none'
      sent.value = 0
    }
    wake()
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || input === 'drag' || !usable())
      return
    const at = localX(e)
    const left = pad + x.x
    // 只有拇指能开始滑动：轨道别处的按压什么也不做
    if (at < left - 10 || at > left + d + 10)
      return
    nudged = true
    input = 'drag'
    finger = e.pointerId
    grab = at - x.x
    dragGoal = x.x
    trail = [{ x: x.x, t: e.timeStamp }]
    // 手指离开轨道时滑动仍然继续（脚本化的指针无法被捕获）
    try {
      el.setPointerCapture(e.pointerId)
    }
    catch {}
    el.style.cursor = 'grabbing'
    startLens()
    wake()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (!usable())
      return
    const k = e.key
    const by = k === 'ArrowRight' || k === 'ArrowUp' ? 0.1 : k === 'ArrowLeft' || k === 'ArrowDown' ? -0.1 : k === 'PageUp' ? 0.2 : k === 'PageDown' ? -0.2 : 0
    const holds = k === ' ' || k === 'Enter'
    if (!by && !holds && k !== 'Home' && k !== 'End')
      return
    e.preventDefault()
    if (input === 'drag' || (holds && e.repeat))
      return
    nudged = true
    if (holds) {
      input = 'hold'
      hold = clamp(x.x / travel)
    }
    else {
      keyValue = k === 'Home' ? 0 : k === 'End' ? 1 : clamp((input === 'keys' ? keyValue : 0) + by)
      input = 'keys'
      if (keyValue >= 0.999) {
        commit()
      }
      else {
        if (keyValue <= 0.001)
          input = 'none'
        sent.value = Math.round(keyValue * 100)
      }
    }
    startLens()
    wake()
  }
  const letGo = () => {
    if (input !== 'hold' && input !== 'keys')
      return
    input = 'none'
    wake()
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (input === 'hold' && (e.key === ' ' || e.key === 'Enter'))
      letGo()
  }

  controller = {
    unlock: () => {
      if (!locked)
        return
      // 轨道先开；拇指在末端等，然后以白色圆盘的样子回家：玻璃只在手指下打开
      arrived = false
      reopening = true
      input = 'none'
      sent.value = 0
      wake()
    },
    wake: () => {
      // 拖到一半被禁用：放开这根手指，滑块回到起点，不留半开的镜片
      if (props.disabled && !arrived && !reopening) {
        if (finger !== -1 && el.hasPointerCapture(finger))
          el.releasePointerCapture(finger)
        finger = -1
        trail = []
        el.style.cursor = ''
        input = 'none'
        sent.value = 0
        locked = false
      }
      syncShimmer()
      wake()
    },
  }

  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onUp)
  el.addEventListener('keydown', onKeyDown)
  el.addEventListener('keyup', onKeyUp)
  el.addEventListener('blur', letGo)
  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry!.isIntersecting
    // 拇指静止时也是玻璃：先是白色，确认后变成填充色
    if (view.visible) {
      startLens()
      view.dirty = true
      wake()
    }
    syncShimmer()
  })
  io.observe(el)
  const ro = new ResizeObserver(() => {
    measure()
    write()
    if (lensOn)
      view.dirty = true
    wake()
  })
  ro.observe(el)
  // 字体加载完成后，发光的标签要重新取图
  document.fonts?.addEventListener('loadingdone', forgetLit)
  // 空闲轻推：一次小推动，弹簧会把它送回，直到拇指被碰过
  const nudge = setInterval(() => {
    if (nudged || !props.hint || !usable() || input !== 'none' || !view.visible || reduced.value || document.hidden)
      return
    x.v = 8 * d
    wake()
  }, HINT_EVERY)
  measure()
  write()
  // 静止的玻璃（`hybrid` / `frosted` 面）由引擎的第二个 program 画：在它第一帧之前先备好
  if (rests !== 'liquid')
    engine?.prepare()
  engine?.add(view)

  // 开启转场时，拖动的过程里页面就已经朝波浪来的方向倾身；sweepPage 会从它停下的位置接着播。
  // `lean: false` 跳过它：页面动效多时，倾身的整页快照会把拖动拖慢
  // 开启转场时，拖动的过程里页面就已经朝波浪来的方向倾身；sweepPage 会从它停下的位置接着播
  let stopPull = () => {}
  const pulling = () => {
    stopPull()
    stopPull = () => {}
    if (props.sweep)
      stopPull = pullPage(el)
  }
  pulling()
  const stopWatching = watch(() => !!props.sweep, pulling)

  cleanup = () => {
    engine?.remove(view)
    stopWatching()
    stopPull()
    cancelAnimationFrame(raf)
    clearInterval(nudge)
    bands.forEach(one => one.cancel())
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    io.disconnect()
    ro.disconnect()
    document.fonts?.removeEventListener('loadingdone', forgetLit)
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointercancel', onUp)
    el.removeEventListener('keydown', onKeyDown)
    el.removeEventListener('keyup', onKeyUp)
    el.removeEventListener('blur', letGo)
    el.style.cursor = ''
    delete el.dataset.glassMoving
    delete el.dataset.glassTraveling
    el.style.removeProperty('--glass-slide-ink')
    controller = null
  }
})

onBeforeUnmount(() => {
  alive = false
  cleanup()
})
</script>

<template>
  <div
    ref="root"
    role="slider"
    :tabindex="disabled ? -1 : 0"
    :aria-label="label"
    :aria-valuemin="0"
    :aria-valuemax="100"
    :aria-valuenow="sent"
    :aria-valuetext="statusText || undefined"
    :aria-busy="state === 'pending'"
    :aria-readonly="state !== 'idle' || undefined"
    :aria-disabled="disabled || undefined"
    data-glass-host
    :data-state="state"
    :data-disabled="disabled ? '' : undefined"
    :class="classes"
  >
    <canvas ref="canvasEl" class="lg-slide__canvas" aria-hidden="true" />

    <!-- 轨道。确认后它的左缘收进拇指，把状态文字一起带走 -->
    <span aria-hidden="true" class="lg-slide__track" data-glass-slide="track">
      <span class="lg-slide__bed" data-glass-slide="bed" />
      <!-- 成功的圆盘走圆角而不是裁切：clip-path 会在边缘留一道暗缝 -->
      <span class="lg-slide__done" :class="fillClassName" data-glass-slide="done" />
      <span class="lg-slide__status" data-glass-slide="status">
        <span :key="lastStatus" v-bind="swapAttrs">{{ lastStatus }}</span>
      </span>
    </span>

    <span
      aria-hidden="true"
      class="lg-slide__label"
      :class="{ 'lg-slide__label--failed': failed }"
      data-glass-slide="label"
    >
      <span v-if="shimmers" class="lg-slide__shimmer">
        <span class="lg-slide__lit">{{ text }}</span>
        <span
          class="lg-slide__band"
          data-glass-slide="band"
          :style="bandStyle"
        ><span>{{ text }}</span></span>
      </span>
      <template v-else>
        {{ text }}
      </template>
    </span>

    <!-- 拇指拖出的填充，带着自己那份标签 -->
    <span aria-hidden="true" class="lg-slide__fill" :class="fillClassName" data-glass-slide="fill">
      <span class="lg-slide__copy" data-glass-slide="copy">{{ text }}</span>
    </span>

    <!-- 拇指：引擎画的磨砂白玻璃，实心圆盘只是兜底 -->
    <span
      aria-hidden="true"
      class="lg-slide__thumb"
      :class="fill ? 'lg-slide__thumb--fill' : 'lg-slide__thumb--bare'"
      data-glass-slide="thumb"
    >
      <span class="lg-slide__disc" data-glass-slide="disc" />
      <span class="lg-slide__mark" :class="{ 'lg-slide__mark--mirror': mirror }" data-glass-slide="mark">
        <span class="lg-slide__glyph" data-glass-slide="glyph">
          <slot name="icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.25"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path data-glass-slide="ink" :d="markPath(0)" />
            </svg>
          </slot>
        </span>
      </span>
      <span class="lg-slide__stacked" data-glass-slide="spinner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          data-glass-spin
        >
          <path d="M21 12a9 9 0 1 1-6.22-8.56" />
        </svg>
      </span>
      <span class="lg-slide__stacked lg-slide__check" data-glass-slide="check">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          :stroke-width="hasIcon ? 2.5 : 2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path :d="markPath(1)" />
        </svg>
      </span>
    </span>

    <span role="status" class="lg-slide__sr">{{ statusText || (failed ? (errorLabel ?? '') : '') }}</span>
  </div>
</template>

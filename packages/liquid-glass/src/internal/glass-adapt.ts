// 磨砂或清透的玻璃如何回应它背后的内容，使落在玻璃上的文字保持可读。
// 移植自 moerat 的 Liquid Glass（https://github.com/unzoid/liquid-glass，`core/adapt.ts` 与
// `measure.frag.glsl` @918891d，MIT），数值照原样。读一次页面，得出一个「略作调整」的表面：
//
// - `frosted`：压在文字上时把色调推向文字的反面，并投影更深；压在平光亮处投影更淡。
// - `clear`：本身没有色调。压在亮内容上、文字为浅色时加一层暗色（最多 35%，压在文字上更多）；
//   压在平亮的页面上则文字转深，不需要那层暗色。

/** 玻璃背后看到的东西，取值 0–1：平均亮度、变化幅度、亮部占比、细节量（多为文字）。 */
export type GlassLevels = { luma: number, contrast: number, bright: number, detail: number }

/**
 * 自适应算法会改动的表面字段子集。
 *
 * 与引擎的 `GlassFace` 相比这里只有「会被改写」的那几个，接入方把自己的面参数传进来即可，
 * 不需要依赖引擎类型。
 */
export type GlassAdaptFace = {
  /** 磨砂偏离量（CSS px） */
  frost?: number
  /** 暗色层的不透明度 0–1 */
  dim?: number
  /** 抬升 */
  lift: number
  /** 增益 */
  gain: number
  /** 曲率 */
  curve: number
  /** 饱和度 */
  saturation: number
  /** 投影 */
  shadow: { alpha: number, [key: string]: unknown }
}

/** 一次读取沉淀进玻璃所需秒数；页面要求换文字明暗前需持续多久；以及换过去需要多久。 */
const SETTLE = { frosted: 0.29, clear: 0.55, hold: 0.35, fade: 0.5 }
/** 清透玻璃的暗色层、亮笔画文字给它加的份量，以及它压在文字上的磨砂（偏离，px）。 */
const CLEAR = { dim: 0.35, busy: 0.25, frost: 3 }
const SHADOW = { text: 1.5, light: 0.5 }
/** 一次读数的变化至少要这么大才会被处理：任一份量、清透玻璃的暗色层、它的磨砂。 */
const STEP = { reading: 0.03, dim: 0.06, frost: 1 }
const GRID = 16
/** 图片最多读这么大（每边 px）。 */
const READ = 384

function smooth(from: number, to: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const busyOf = (levels: GlassLevels) => smooth(0.1, 0.4, levels.detail)

let reader: CanvasRenderingContext2D | null | undefined
/** 读出图片某一块的亮度统计（图片自身 px；`scale`：多少个图片 px 构成一个 CSS px），空处按 `fill` 颜色铺底。 */
export function readLevels(picture: HTMLCanvasElement, box: { x: number, y: number, w: number, h: number }, scale: number, fill: string): GlassLevels | null {
  if (typeof document === 'undefined')
    return null
  if (reader === undefined)
    reader = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  // 每 1.5 CSS px 一个采样点，足以把文字和色块分开：取样框保持 CSS 尺寸，除非它太大。
  const w = Math.max(2, Math.min(READ, Math.round(box.w / scale)))
  const h = Math.max(2, Math.min(READ, Math.round(box.h / scale)))
  if (!reader)
    return null
  if (reader.canvas.width < w || reader.canvas.height < h) {
    reader.canvas.width = Math.max(reader.canvas.width, w)
    reader.canvas.height = Math.max(reader.canvas.height, h)
  }
  reader.fillStyle = fill
  reader.fillRect(0, 0, w, h)
  reader.drawImage(picture, box.x, box.y, box.w, box.h, 0, 0, w, h)
  let data: Uint8ClampedArray
  try {
    data = reader.getImageData(0, 0, w, h).data
  }
  catch {
    return null // 跨站图片：页面可以画它，但不能读它。
  }
  const at = (x: number, y: number) => {
    const i = (Math.min(h - 1, y) * w + Math.min(w - 1, x)) * 4
    return (0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!) / 255
  }
  let sum = 0
  let squares = 0
  let bright = 0
  let detail = 0
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      // 每个格子里固定的抖动，避免采样网格正好压住一行行文字。
      const a = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
      const b = Math.abs(Math.sin(x * 39.3468 + y * 11.135) * 43758.5453) % 1
      const px = Math.floor(((x + a) / GRID) * w)
      const py = Math.floor(((y + b) / GRID) * h)
      const l = at(px, py)
      // 往后 1.5 px：取相邻两点的中点。
      detail += Math.abs((at(px + 1, py) + at(px + 2, py)) / 2 - l) + Math.abs((at(px, py + 1) + at(px, py + 2)) / 2 - l)
      sum += l
      squares += l * l
      bright += l >= 0.6 ? 1 : 0
    }
  }
  const n = GRID * GRID
  // 磨砂后面的页面比实际更粗，相隔几 px 的笔画在那里也糊在一起了。
  const coarse = Math.min(2, Math.max(1, 1 / scale))
  const luma = sum / n
  return { luma, contrast: Math.min(1, 2 * Math.sqrt(Math.max(0, squares / n - luma * luma))), bright: bright / n, detail: Math.min(1, (2 * detail * coarse) / n) }
}

function clearLook(levels: GlassLevels) {
  const busy = busyOf(levels)
  // 亮部占比算两份：黑底白字同样需要那层暗色。
  const dim = CLEAR.dim * smooth(0.3, 0.75, Math.max(levels.luma, 2 * levels.bright)) + CLEAR.busy * busy * smooth(0.03, 0.2, levels.bright)
  return { dim, frost: CLEAR.frost * busy }
}

/** 清透玻璃压在平亮页面上用深色字，其余用浅色字；处在分界附近时保持原样。 */
function toneOver(levels: GlassLevels, was: 'light' | 'dark'): 'light' | 'dark' {
  return was === 'light' ? (levels.luma < 0.6 || levels.contrast > 0.32 ? 'dark' : 'light') : levels.luma > 0.7 && levels.contrast < 0.22 ? 'light' : 'dark'
}

/**
 * 一次读数该用深色标签还是浅色标签，只读一次、没有过渡的场景用（例如给宿主写 `--lg-on-glass`）。
 *
 * 判据与清透玻璃看页面明暗的那套阈值一致：页面亮就用深色字，页面暗或文字密集就用浅色字。
 *
 * @example
 * ```ts
 * // 亮的平页面：深色字
 * pickOnGlass({ luma: 0.82, contrast: 0.1, bright: 0.9, detail: 0.05 }) // 'dark'
 * // 文字密集或页面偏暗：浅色字，配合玻璃的暗色层
 * pickOnGlass({ luma: 0.5, contrast: 0.45, bright: 0.4, detail: 0.8 }) // 'light'
 * ```
 */
export function pickOnGlass(levels: GlassLevels): 'light' | 'dark' {
  const pageDark = levels.luma < 0.6 || levels.contrast > 0.32
  const pageLight = levels.luma > 0.7 && levels.contrast < 0.22
  const page = pageDark ? 'dark' : pageLight ? 'light' : (levels.luma >= 0.65 ? 'light' : 'dark')
  return page === 'dark' ? 'light' : 'dark'
}

/**
 * 一块玻璃对它的页面的回应：告诉它读到了什么，它随引擎的帧推进，最后改动一个面。
 *
 * @example
 * ```ts
 * const adapting = createAdapting(false, isDark)
 * if (adapting.read(levels)) {
 *   // 下一帧起推进，直到 step 返回 false
 * }
 * if (adapting.step(dt, reducedMotion))
 *   adapting.apply(face)
 * ```
 */
export function createAdapting(clear: boolean, dark: boolean) {
  let target: GlassLevels | null = null
  let shown: GlassLevels | null = null
  let tone: 'light' | 'dark' = dark ? 'dark' : 'light'
  let labels = dark ? 1 : 0
  let calling = 0
  const matters = (next: GlassLevels) => {
    if (!target)
      return true
    if (!clear)
      return (Object.keys(next) as (keyof GlassLevels)[]).some(key => Math.abs(next[key] - target![key]) > STEP.reading)
    const now = clearLook(target)
    const then = clearLook(next)
    return toneOver(next, tone) !== toneOver(target, tone) || Math.abs(then.dim - now.dim) >= STEP.dim || Math.abs(then.frost - now.frost) >= STEP.frost
  }
  return {
    /** 收下一次读数；返回玻璃是否有事可做。 */
    read: (levels: GlassLevels) => {
      if (!matters(levels))
        return false
      target = levels
      return true
    },
    /** 是否还在动。`still`：不要运动，立刻取用读到的值。 */
    step: (dt: number, still: boolean) => {
      if (!target)
        return false
      const first = !shown
      let moving = false
      if (!shown || still) {
        shown = target
      }
      else if (shown !== target) {
        const k = 1 - Math.exp(-Math.min(dt, 0.1) / (clear ? SETTLE.clear : SETTLE.frosted))
        const next = { ...shown }
        for (const key of Object.keys(next) as (keyof GlassLevels)[]) next[key] += (target[key] - next[key]) * k
        moving = (Object.keys(next) as (keyof GlassLevels)[]).some(key => Math.abs(next[key] - target![key]) > 0.004)
        shown = moving ? next : target
      }
      if (clear) {
        const wanted = toneOver(target, tone)
        calling = wanted === tone ? 0 : calling + dt
        // 第一次读数立刻决定：在此之前什么都没显示过。
        if (wanted !== tone && (first || still || calling >= SETTLE.hold)) {
          tone = wanted
          calling = 0
        }
        const to = tone === 'dark' ? 1 : 0
        labels = first || still ? to : labels < to ? Math.min(to, labels + dt / SETTLE.fade) : Math.max(to, labels - dt / SETTLE.fade)
        moving ||= labels !== to || calling > 0
      }
      return moving
    },
    /** 清透玻璃上文字的明暗，读过页面之后才给值（磨砂玻璃上是玻璃自己的）。 */
    tone: () => (clear && target ? tone : null),
    /** `called`：玻璃自身的强色要求的文字明暗，优先于背后的内容（`labelsOn`）。 */
    apply: (face: GlassAdaptFace, called: 'light' | 'dark' | null = null) => {
      if (!shown)
        return
      const busy = busyOf(shown)
      if (clear) {
        const look = clearLook(shown)
        face.frost = Math.max(face.frost ?? 0, Math.round(look.frost / 1.5) * 1.5)
        const light = called ? (called === 'light' ? 1 : 0) : labels
        face.dim = look.dim * light * light * (3 - 2 * light)
        return
      }
      const veil = Math.round(busy * 12) / 64
      face.lift = face.lift * (1 - veil) + ((called ? called === 'light' : dark) ? 0 : veil)
      face.gain *= 1 - veil
      face.curve *= 1 - veil
      face.saturation *= 1 - veil
      const flat = shown.luma * (1 - busy) * (1 - smooth(0.1, 0.4, shown.contrast))
      face.shadow = { ...face.shadow, alpha: Math.min(1, face.shadow.alpha * (1 + SHADOW.text * busy) * (1 - SHADOW.light * smooth(0.6, 0.95, flat))) }
    },
  }
}

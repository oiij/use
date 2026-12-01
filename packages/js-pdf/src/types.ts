import type { ImageOptions, TextOptions } from 'jspdf'

/**
 * 颜色值。
 *
 * - `string`：CSS 颜色字符串，如 `'#ff0000'`、`'red'`
 * - `number`：灰度值（0-255）
 * - `[r, g, b]`：RGB 颜色
 * - `[c, m, y, k]`：CMYK 颜色
 *
 * @example
 * ```ts
 * const colors: Color[] = ['red', 128, [0, 0, 255], [0, 100, 100, 0]]
 * ```
 */
export type Color = string | number | [number, number, number] | [number, number, number, number]

/**
 * 字体样式，取值与 jsPDF 内置字体一致。
 *
 * @example
 * ```ts
 * const style: FontStyle = 'bolditalic'
 * ```
 */
export type FontStyle = 'normal' | 'bold' | 'italic' | 'bolditalic'

/**
 * 字体粗细。
 *
 * @example
 * ```ts
 * const weights: FontWeight[] = ['normal', 'bold', 400, 700]
 * ```
 */
export type FontWeight = number | 'normal' | 'bold'

/**
 * 文本样式。
 *
 * @example
 * ```ts
 * const style: TextStyle = { fontSize: 16, fontStyle: 'bold', textColor: '#333333' }
 * ```
 */
export type TextStyle = {
  /** 字体大小（pt） */
  fontSize?: number
  /** 字体名称，需为 jsPDF 已注册的字体，如 `'helvetica'` */
  fontName?: string
  /** 字体样式 */
  fontStyle?: FontStyle
  /** 字体粗细 */
  fontWeight?: FontWeight
  /** 文本颜色 */
  textColor?: Color
}

/**
 * 绘制样式。
 *
 * @example
 * ```ts
 * const style: DrawStyle = { fillColor: 'red', drawColor: 'black', lineWidth: 2, style: 'FD' }
 * ```
 */
export type DrawStyle = {
  /** 填充颜色 */
  fillColor?: Color
  /** 描边颜色 */
  drawColor?: Color
  /** 线宽 */
  lineWidth?: number
  /** 绘制模式：`S` 描边、`F` 填充、`FD`/`DF` 填充并描边 */
  style?: 'S' | 'F' | 'FD' | 'DF' | null
}

/**
 * 全局样式，文本样式与绘制样式的合集。
 *
 * @example
 * ```ts
 * const style: PDFStyle = { fontSize: 12, textColor: '#333333', lineWidth: 1 }
 * ```
 */
export type PDFStyle = TextStyle & DrawStyle

/**
 * 可直接交给 jsPDF 的图片数据。
 */
export type ImageData = ImageOptions['imageData']

/**
 * 图片数据源，支持直接传入，或通过同步/异步函数延迟加载。
 *
 * @example
 * ```ts
 * const source: ImageSource = () => new Promise<HTMLImageElement>((resolve) => {
 *   const img = new Image()
 *   img.src = '/logo.png'
 *   img.onload = () => resolve(img)
 * })
 * ```
 */
export type ImageSource = ImageData | (() => ImageData) | (() => Promise<ImageData>)

/**
 * 文本数据行，等价于 jsPDF 的 `TextOptions` 加上文本样式。
 *
 * @example
 * ```ts
 * const row: TextRow = { type: 'text', text: 'Hello', x: 10, y: 10, fontSize: 20 }
 * ```
 */
export type TextRow = TextOptions & TextStyle & {
  type: 'text'
}

/**
 * 图片数据行。
 *
 * @example
 * ```ts
 * const row: ImageRow = { type: 'image', imageData: 'data:image/png;base64,...', x: 10, y: 20, width: 80, height: 80 }
 * ```
 */
export type ImageRow = Omit<ImageOptions, 'imageData'> & {
  type: 'image'
  /** 图片数据，或其延迟加载函数 */
  imageData: ImageSource
}

/**
 * 圆形数据行。
 *
 * @example
 * ```ts
 * const row: CircleRow = { type: 'circle', x: 50, y: 50, r: 20, fillColor: 'red', style: 'F' }
 * ```
 */
export type CircleRow = DrawStyle & {
  type: 'circle'
  /** 圆心 x 坐标 */
  x: number
  /** 圆心 y 坐标 */
  y: number
  /** 半径 */
  r: number
}

/**
 * 线段数据行。
 *
 * @example
 * ```ts
 * const row: LineRow = { type: 'line', x1: 10, y1: 10, x2: 100, y2: 10, lineWidth: 2 }
 * ```
 */
export type LineRow = DrawStyle & {
  type: 'line'
  /** 起点 x 坐标 */
  x1: number
  /** 起点 y 坐标 */
  y1: number
  /** 终点 x 坐标 */
  x2: number
  /** 终点 y 坐标 */
  y2: number
}

/**
 * 多线段数据行。
 *
 * @example
 * ```ts
 * const row: LinesRow = { type: 'lines', lines: [[0, 0], [10, 10]], x: 20, y: 20, closed: true }
 * ```
 */
export type LinesRow = DrawStyle & {
  type: 'lines'
  /** 相对坐标点数组 */
  lines: number[][]
  /** 起点 x 坐标 */
  x: number
  /** 起点 y 坐标 */
  y: number
  /** 缩放比例 */
  scale?: [number, number]
  /** 是否闭合路径 */
  closed?: boolean
}

/**
 * PDF 数据行，通过 `type` 区分文本、图片、圆形、线段与多线段。
 *
 * @example
 * ```ts
 * const rows: PDFDataRow[] = [
 *   { type: 'text', text: 'Hello', x: 10, y: 10 },
 *   { type: 'circle', x: 30, y: 30, r: 10, fillColor: 'blue', style: 'F' }
 * ]
 * ```
 */
export type PDFDataRow = TextRow | ImageRow | CircleRow | LineRow | LinesRow

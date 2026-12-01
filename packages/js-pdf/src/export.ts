import type { jsPDF, jsPDFOptions } from 'jspdf'
import { jsPDF as JsPDF } from 'jspdf'

/**
 * Canvas 导出为 PDF 的选项。
 *
 * @example
 * ```ts
 * const options: CanvasToPdfOptions = { format: 'jpeg', pdfOptions: { orientation: 'portrait' } }
 * ```
 */
export type CanvasToPdfOptions = {
  /** 页面没有记录 pt 尺寸时的回退 DPI，默认 96 */
  dpi?: number
  /** 写入 PDF 的图片格式，默认 `png` */
  format?: 'png' | 'jpeg'
  /** 其余 jsPDF 初始化选项，`unit` 与 `format` 会被页面尺寸覆盖 */
  pdfOptions?: jsPDFOptions
}

/**
 * Canvas 打包为 ZIP 的选项。
 *
 * @example
 * ```ts
 * const options: CanvasToZipOptions = { name: 'invoice', format: 'png' }
 * ```
 */
export type CanvasToZipOptions = {
  /** 压缩包内文件名前缀，默认 `page` */
  name?: string
  /** 图片格式，默认 `jpeg` */
  format?: 'png' | 'jpeg'
  /** JPEG 质量（0-1），默认 0.92 */
  quality?: number
}

const MM_PER_POINT = 25.4 / 72
const MM_PER_INCH = 25.4

function getCanvasSize(canvas: HTMLCanvasElement, dpi: number): [number, number] {
  const widthPt = Number(canvas.dataset.pdfWidthPt)
  const heightPt = Number(canvas.dataset.pdfHeightPt)

  if (widthPt > 0 && heightPt > 0) {
    return [widthPt * MM_PER_POINT, heightPt * MM_PER_POINT]
  }

  return [canvas.width / dpi * MM_PER_INCH, canvas.height / dpi * MM_PER_INCH]
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      }
      else {
        reject(new Error('Canvas 转换为 Blob 失败'))
      }
    }, mimeType, quality)
  })
}

/**
 * 将 Canvas 数组转换为 PDF 实例，页面尺寸按 Canvas 记录的原始 pt 尺寸换算。
 *
 * 由 `openPdf` / `renderPdfPage` 生成的 Canvas 自带尺寸信息；其它来源的 Canvas 会按 `dpi` 回退换算。
 *
 * @param canvases - Canvas 数组，每项对应 PDF 的一页
 * @param options - 导出选项
 *
 * @example
 * ```ts
 * import { canvasesToPdf, openPdf } from '@oiij/js-pdf'
 *
 * const { pages } = await openPdf('/file.pdf')
 * const pdf = canvasesToPdf(pages.map(page => page.canvas), { format: 'jpeg' })
 * pdf.save('output.pdf')
 * ```
 * @returns 已写入所有页面的 jsPDF 实例
 */
export function canvasesToPdf(canvases: HTMLCanvasElement[], options: CanvasToPdfOptions = {}): jsPDF {
  const [firstCanvas] = canvases
  if (!firstCanvas) {
    throw new Error('canvases 不能为空')
  }

  const dpi = options.dpi ?? 96
  const format = options.format === 'jpeg' ? 'JPEG' : 'PNG'
  const [width, height] = getCanvasSize(firstCanvas, dpi)
  const pdf = new JsPDF({ ...options.pdfOptions, unit: 'mm', format: [width, height] })

  canvases.forEach((canvas, index) => {
    const [pageWidth, pageHeight] = getCanvasSize(canvas, dpi)
    if (index > 0) {
      pdf.addPage([pageWidth, pageHeight])
    }
    pdf.addImage(canvas, format, 0, 0, pageWidth, pageHeight)
  })

  return pdf
}

/**
 * 将 Canvas 数组打包为 ZIP Blob。
 *
 * @param canvases - Canvas 数组
 * @param options - 压缩选项
 *
 * @example
 * ```ts
 * import { canvasesToZip, downloadBlob, openPdf } from '@oiij/js-pdf'
 *
 * const { pages } = await openPdf('/file.pdf')
 * const zip = await canvasesToZip(pages.map(page => page.canvas), { name: 'invoice' })
 * downloadBlob(zip, 'invoice.zip')
 * ```
 * @returns ZIP 文件的 Blob
 */
export async function canvasesToZip(canvases: HTMLCanvasElement[], options: CanvasToZipOptions = {}): Promise<Blob> {
  if (!canvases.length) {
    throw new Error('canvases 不能为空')
  }

  const { name = 'page', format = 'jpeg', quality = 0.92 } = options
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg'
  const extension = format === 'png' ? 'png' : 'jpg'
  const padding = String(canvases.length).length
  const { default: JsZip } = await import('jszip')
  const zip = new JsZip()

  await Promise.all(canvases.map(async (canvas, index) => {
    const blob = await canvasToBlob(canvas, mimeType, format === 'jpeg' ? quality : undefined)
    zip.file(`${name}-${String(index + 1).padStart(padding, '0')}.${extension}`, blob)
  }))

  return zip.generateAsync({ type: 'blob' })
}

/**
 * 触发浏览器下载 Blob。
 *
 * @param blob - 要下载的数据
 * @param fileName - 下载文件名
 *
 * @example
 * ```ts
 * import { canvasesToZip, downloadBlob, openPdf } from '@oiij/js-pdf'
 *
 * const { pages } = await openPdf('/file.pdf')
 * downloadBlob(await canvasesToZip(pages.map(page => page.canvas)), 'pages.zip')
 * ```
 * Returns: 无返回值。
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  anchor.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

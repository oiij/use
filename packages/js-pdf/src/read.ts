import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'

/**
 * PDF 数据源。
 *
 * 注意：`ArrayBuffer`/`Uint8Array` 的所有权会转移给 pdf.js worker，传入后不可复用。
 *
 * @example
 * ```ts
 * const sources: PdfSource[] = [
 *   'https://example.com/file.pdf',
 *   new URL('/file.pdf', location.href),
 *   file,
 *   await file.arrayBuffer()
 * ]
 * ```
 */
export type PdfSource = string | URL | Blob | ArrayBuffer | Uint8Array

/**
 * 打开 PDF 的选项。
 *
 * @example
 * ```ts
 * const options: OpenPdfOptions = { scale: 2, pageNumbers: [1, 2], concurrency: 4 }
 * ```
 */
export type OpenPdfOptions = {
  /** 渲染缩放，默认取 `devicePixelRatio` 且不小于 2 */
  scale?: number
  /** 只渲染指定页码（从 1 开始），默认渲染全部页面 */
  pageNumbers?: number[]
  /** 并发渲染的页面数量，默认 4 */
  concurrency?: number
  /** pdf.js worker 地址，未设置时使用全局配置或 unpkg 默认地址 */
  workerSrc?: string
  /** 用于中断加载与渲染 */
  signal?: AbortSignal
}

/**
 * 渲染后的 PDF 页面。
 *
 * @example
 * ```ts
 * const { pages } = await openPdf('/file.pdf')
 * document.body.append(...pages.map(page => page.canvas))
 * ```
 */
export type PdfPage = {
  /** pdf.js 页面对象 */
  page: PDFPageProxy
  /** 渲染结果 Canvas */
  canvas: HTMLCanvasElement
  /** 页面原始宽度（pt） */
  widthPt: number
  /** 页面原始高度（pt） */
  heightPt: number
}

/**
 * PDF 文档。
 *
 * @example
 * ```ts
 * const pdfDocument = await openPdf('/file.pdf')
 * await pdfDocument.destroy()
 * ```
 */
export type PdfDocument = {
  /** pdf.js 文档对象 */
  pdf: PDFDocumentProxy
  /** 已渲染的页面 */
  pages: PdfPage[]
  /**
   * 释放 Canvas 与 pdf.js 资源。
   *
   * @example
   * ```ts
   * const pdfDocument = await openPdf('/file.pdf')
   * await pdfDocument.destroy()
   * ```
   * @returns 完成时 resolve 的 Promise
   */
  destroy: () => Promise<void>
}

let defaultWorkerSrc: string | undefined

/**
 * 设置全局 pdf.js worker 地址。
 *
 * 不调用时默认使用与 `pdfjs-dist` 版本匹配的 unpkg CDN 地址。若存在离线、CSP 或内网要求，
 * 应在首次调用 `openPdf` 前设置本地 worker。
 *
 * @param src - worker 文件地址
 *
 * @example
 * ```ts
 * import { setPdfWorkerSrc } from '@oiij/js-pdf'
 *
 * setPdfWorkerSrc(new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href)
 * ```
 * Returns: 无返回值。
 */
export function setPdfWorkerSrc(src: string): void {
  defaultWorkerSrc = src
}

async function loadPdfjs(workerSrc?: string) {
  const pdfjs = await import('pdfjs-dist')
  const src = workerSrc ?? defaultWorkerSrc ?? `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`
  if (pdfjs.GlobalWorkerOptions.workerSrc !== src) {
    pdfjs.GlobalWorkerOptions.workerSrc = src
  }
  return pdfjs
}

async function toDocumentParams(source: PdfSource) {
  if (typeof source === 'string') {
    return { url: source }
  }
  if (source instanceof URL) {
    return { url: source.href }
  }
  if (source instanceof ArrayBuffer) {
    return { data: source }
  }
  if (source instanceof Uint8Array) {
    return { data: source }
  }
  if (typeof Blob !== 'undefined' && source instanceof Blob) {
    return { data: await source.arrayBuffer() }
  }
  throw new TypeError('不支持的 PDF 数据源')
}

function resolvePageNumbers(total: number, pageNumbers?: number[]): number[] {
  const numbers = pageNumbers ?? Array.from({ length: total }, (_, index) => index + 1)
  return [...new Set(numbers)].filter(pageNumber => pageNumber >= 1 && pageNumber <= total)
}

function defaultScale(): number {
  return Math.max(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, 2)
}

async function mapLimit<T, R>(items: T[], limit: number, task: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results = Array.from<R>({ length: items.length })
  let cursor = 0

  async function run(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor++
      results[index] = await task(items[index] as T, index)
    }
  }

  const size = Math.max(1, Math.min(limit, items.length))
  await Promise.all(Array.from({ length: size }, run))
  return results
}

/**
 * 将单个 PDF 页面渲染为 Canvas。
 *
 * Canvas 上的 `data-pdf-width-pt`、`data-pdf-height-pt` 会记录页面原始尺寸，供导出 PDF 时使用。
 *
 * @param page - pdf.js 页面对象
 * @param options - 渲染选项
 * @param options.scale - 渲染缩放，默认取 `devicePixelRatio` 且不小于 2
 *
 * @example
 * ```ts
 * import { openPdf, renderPdfPage } from '@oiij/js-pdf'
 *
 * const { pdf } = await openPdf('/file.pdf', { pageNumbers: [] })
 * const page = await pdf.getPage(1)
 * const rendered = await renderPdfPage(page, { scale: 2 })
 * document.body.append(rendered.canvas)
 * ```
 * @returns 页面渲染结果
 */
export async function renderPdfPage(page: PDFPageProxy, options: { scale?: number } = {}): Promise<PdfPage> {
  const scale = options.scale ?? defaultScale()
  const baseViewport = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale })

  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  canvas.dataset.pdfWidthPt = String(baseViewport.width)
  canvas.dataset.pdfHeightPt = String(baseViewport.height)

  await page.render({ canvas, viewport }).promise

  return {
    page,
    canvas,
    widthPt: baseViewport.width,
    heightPt: baseViewport.height,
  }
}

/**
 * 打开并渲染 PDF。
 *
 * 页面会按 `concurrency` 并发渲染，避免一次性占用过多内存。
 *
 * @param source - PDF 数据源，支持 URL、Blob、ArrayBuffer 等
 * @param options - 打开与渲染选项
 *
 * @example
 * ```ts
 * import { openPdf } from '@oiij/js-pdf'
 *
 * const pdfDocument = await openPdf('https://example.com/file.pdf', {
 *   scale: 2,
 *   pageNumbers: [1, 2]
 * })
 *
 * for (const { canvas } of pdfDocument.pages) {
 *   document.body.append(canvas)
 * }
 *
 * await pdfDocument.destroy()
 * ```
 * @returns PDF 文档对象，包含已渲染的页面
 */
export async function openPdf(source: PdfSource, options: OpenPdfOptions = {}): Promise<PdfDocument> {
  const { scale, pageNumbers, concurrency = 4, workerSrc, signal } = options

  signal?.throwIfAborted()

  const pdfjs = await loadPdfjs(workerSrc)
  const loadingTask = pdfjs.getDocument(await toDocumentParams(source))
  const pdf = await loadingTask.promise

  try {
    const numbers = resolvePageNumbers(pdf.numPages, pageNumbers)
    const pages = await mapLimit(numbers, concurrency, async (pageNumber) => {
      signal?.throwIfAborted()
      return renderPdfPage(await pdf.getPage(pageNumber), { scale })
    })

    return {
      pdf,
      pages,
      async destroy() {
        for (const item of pages) {
          item.canvas.width = 0
          item.canvas.height = 0
        }
        await loadingTask.destroy()
      },
    }
  }
  catch (error) {
    await loadingTask.destroy()
    throw error
  }
}

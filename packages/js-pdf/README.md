# @oiij/js-pdf

[![NPM version](https://img.shields.io/npm/v/@oiij/js-pdf)](https://www.npmjs.com/package/@oiij/js-pdf)
[![MIT-license](https://img.shields.io/npm/l/@oiij/js-pdf)](https://github.com/oiij/use/blob/main/packages/js-pdf/LICENSE)

## 简介

基于 jsPDF 与 pdf.js 的浏览器端 PDF 工具库，提供 PDF 生成、渲染、导出能力。`pdfjs-dist` 与 `jszip` 均为按需动态加载，不会进入首屏包体。

## 安装

```bash
pnpm add @oiij/js-pdf jspdf pdfjs-dist jszip
```

`jspdf`、`pdfjs-dist`、`jszip` 为 peer 依赖，需要一并安装。

## 快速开始

### 生成 PDF

```ts
import { generatePDF } from '@oiij/js-pdf'

const pdf = await generatePDF(
  [
    { type: 'text', text: 'Hello World', x: 10, y: 10 },
    {
      type: 'image',
      imageData: () => new Promise<HTMLImageElement>((resolve) => {
        const img = new Image()
        img.src = '/logo.png'
        img.onload = () => resolve(img)
      }),
      x: 10,
      y: 20,
      width: 80,
      height: 80
    },
    { type: 'circle', x: 50, y: 60, r: 10, fillColor: 'red', style: 'F' }
  ],
  { orientation: 'portrait' },
  { fontSize: 16, textColor: '#333333' }
)

pdf.save('example.pdf')
```

图片数据会先并行解析，再按数据行顺序绘制。

### 打开并渲染 PDF

```ts
import { openPdf } from '@oiij/js-pdf'

const pdfDocument = await openPdf('https://example.com/file.pdf', {
  scale: 2,
  pageNumbers: [1, 2],
  concurrency: 4
})

for (const { canvas } of pdfDocument.pages) {
  document.body.append(canvas)
}

// 释放 Canvas 与 pdf.js 资源
await pdfDocument.destroy()
```

`openPdf` 支持 `string | URL | Blob | ArrayBuffer | Uint8Array`。注意传入 `ArrayBuffer`/`Uint8Array` 时，所有权会转移给 pdf.js worker，之后不可复用。

### 配置 pdf.js worker

默认使用与 `pdfjs-dist` 版本匹配的 unpkg CDN 地址。离线、CSP 或内网环境请改为本地 worker：

```ts
import { setPdfWorkerSrc } from '@oiij/js-pdf'

setPdfWorkerSrc(new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href)
```

也可以在单次调用中覆盖：`openPdf(source, { workerSrc: '/pdf.worker.min.mjs' })`。

### Canvas 导出为 PDF / ZIP

```ts
import { canvasesToPdf, canvasesToZip, downloadBlob, openPdf } from '@oiij/js-pdf'

const { pages } = await openPdf('/file.pdf')
const canvases = pages.map(page => page.canvas)

// 导出 PDF
canvasesToPdf(canvases, { format: 'jpeg' }).save('output.pdf')

// 导出 ZIP
downloadBlob(await canvasesToZip(canvases, { name: 'invoice' }), 'invoice.zip')
```

由 `openPdf` / `renderPdfPage` 生成的 Canvas 会记录页面原始尺寸（pt），导出时页面比例不会因设备像素比而失真。

## API

### `generatePDF(data, options?, globalStyle?): Promise<jsPDF>`

生成 PDF 文档。

| 参数          | 类型           | 说明                         |
| ------------- | -------------- | ---------------------------- |
| `data`        | `PDFDataRow[]` | PDF 数据行数组，按顺序绘制   |
| `options`     | `jsPDFOptions` | jsPDF 初始化选项             |
| `globalStyle` | `PDFStyle`     | 全局样式，作为数据行的默认值 |

### `openPdf(source, options?): Promise<PdfDocument>`

打开并渲染 PDF。

| 参数      | 类型             | 说明                                                 |
| --------- | ---------------- | ---------------------------------------------------- |
| `source`  | `PdfSource`      | `string \| URL \| Blob \| ArrayBuffer \| Uint8Array` |
| `options` | `OpenPdfOptions` | 渲染选项                                             |

返回 `PdfDocument`：

| 属性      | 类型                  | 说明                  |
| --------- | --------------------- | --------------------- |
| `pdf`     | `PDFDocumentProxy`    | pdf.js 文档对象       |
| `pages`   | `PdfPage[]`           | 已渲染的页面          |
| `destroy` | `() => Promise<void>` | 释放 Canvas 与 worker |

`OpenPdfOptions`：

| 属性          | 类型          | 默认值                     | 说明                  |
| ------------- | ------------- | -------------------------- | --------------------- |
| `scale`       | `number`      | `max(devicePixelRatio, 2)` | 渲染缩放              |
| `pageNumbers` | `number[]`    | 全部页面                   | 指定页码（从 1 开始） |
| `concurrency` | `number`      | `4`                        | 并发渲染数量          |
| `workerSrc`   | `string`      | 全局配置或 unpkg           | pdf.js worker 地址    |
| `signal`      | `AbortSignal` | -                          | 中断加载与渲染        |

### `renderPdfPage(page, options?): Promise<PdfPage>`

手动渲染单个页面，适合需要按需渲染大文档的场景。

### `canvasesToPdf(canvases, options?): jsPDF`

将 Canvas 数组转换为 PDF 实例，每个 Canvas 对应一页。

### `canvasesToZip(canvases, options?): Promise<Blob>`

将 Canvas 数组打包为 ZIP Blob，不再自动触发下载。

### `downloadBlob(blob, fileName): void`

触发浏览器下载。

### `setPdfWorkerSrc(src): void`

设置全局 pdf.js worker 地址。

## 类型

```ts
type Color = string | number | [number, number, number] | [number, number, number, number]

type TextStyle = {
  fontSize?: number
  fontName?: string
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic'
  fontWeight?: number | 'normal' | 'bold'
  textColor?: Color
}

type DrawStyle = {
  fillColor?: Color
  drawColor?: Color
  lineWidth?: number
  style?: 'S' | 'F' | 'FD' | 'DF' | null
}

type PDFStyle = TextStyle & DrawStyle

type PDFDataRow = TextRow | ImageRow | CircleRow | LineRow | LinesRow
```

`Color` 的数值元组含义遵循 jsPDF：`[r, g, b]` 为 RGB，`[c, m, y, k]` 为 CMYK，单个数字为灰度。

## 在线文档

[在线文档](https://oiij-use.vercel.app/js-pdf/js-pdf)

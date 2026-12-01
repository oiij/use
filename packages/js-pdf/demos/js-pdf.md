# JsPDF

## 功能描述

**JsPDF** 是一个用于 PDF 操作的工具库，支持 PDF 文档的创建、渲染和导出。

## 安装

```bash
pnpm add @oiij/js-pdf jspdf pdfjs-dist jszip
```

## 依赖

- `jspdf`: ^4.2.1
- `pdfjs-dist`: ^6.3.289（按需动态加载）
- `jszip`: ^3.10.1（按需动态加载）

## 基本使用

<demo vue="./js-pdf.vue" title="JsPDF" />

## API

### `generatePDF(data, options?, globalStyle?)`

生成 PDF 文档，返回 `Promise<jsPDF>`。

| 参数          | 类型           | 说明                         |
| ------------- | -------------- | ---------------------------- |
| `data`        | `PDFDataRow[]` | PDF 数据行数组，按顺序绘制   |
| `options`     | `jsPDFOptions` | jsPDF 初始化选项             |
| `globalStyle` | `PDFStyle`     | 全局样式，作为数据行的默认值 |

### `openPdf(source, options?)`

打开并渲染 PDF，返回 `Promise<PdfDocument>`。

| 参数      | 类型             | 说明                                                 |
| --------- | ---------------- | ---------------------------------------------------- |
| `source`  | `PdfSource`      | `string \| URL \| Blob \| ArrayBuffer \| Uint8Array` |
| `options` | `OpenPdfOptions` | 渲染选项                                             |

`PdfDocument`：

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

### `renderPdfPage(page, options?)`

手动渲染单个页面，适合按需渲染大文档。

### `canvasesToPdf(canvases, options?)`

将 Canvas 数组转换为 PDF 实例，每个 Canvas 对应一页。

### `canvasesToZip(canvases, options?)`

将 Canvas 数组打包为 `Promise<Blob>`，不再自动触发下载。

### `downloadBlob(blob, fileName)`

触发浏览器下载。

### `setPdfWorkerSrc(src)`

设置全局 pdf.js worker 地址。

## 类型定义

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

## 使用示例

### 生成简单 PDF

```ts
import { generatePDF } from '@oiij/js-pdf'

const pdf = await generatePDF([
  { type: 'text', text: 'Hello World', x: 10, y: 10, fontSize: 20 }
])

pdf.save('hello.pdf')
```

### 生成带图片的 PDF

```ts
import { generatePDF } from '@oiij/js-pdf'

const pdf = await generatePDF([
  { type: 'text', text: '带图片的 PDF', x: 10, y: 10 },
  {
    type: 'image',
    imageData: () => new Promise<HTMLImageElement>((resolve) => {
      const img = new Image()
      img.src = 'https://example.com/image.jpg'
      img.onload = () => resolve(img)
    }),
    x: 10,
    y: 20,
    width: 100,
    height: 100
  }
])

pdf.save('image.pdf')
```

### 生成带图形的 PDF

```ts
import { generatePDF } from '@oiij/js-pdf'

const pdf = await generatePDF([
  { type: 'circle', x: 50, y: 50, r: 20, fillColor: 'red', style: 'F' },
  { type: 'line', x1: 10, y1: 80, x2: 100, y2: 80, drawColor: 'blue', lineWidth: 2 },
  {
    type: 'lines',
    lines: [[10, 0], [0, 10], [-10, 0], [0, -10]],
    x: 80,
    y: 50,
    drawColor: 'green',
    closed: true
  }
])

pdf.save('shapes.pdf')
```

### 读取并渲染 PDF

```ts
import { openPdf } from '@oiij/js-pdf'

const { pages, destroy } = await openPdf('https://example.com/file.pdf', {
  pageNumbers: [1]
})

for (const { canvas } of pages) {
  document.body.append(canvas)
}

await destroy()
```

### 读取 PDF 并导出为 ZIP

```ts
import { canvasesToZip, downloadBlob, openPdf } from '@oiij/js-pdf'

const { pages } = await openPdf('/file.pdf')
downloadBlob(await canvasesToZip(pages.map(page => page.canvas), { name: 'pages' }), 'pages.zip')
```

### 全局样式配置

```ts
import { generatePDF } from '@oiij/js-pdf'

const pdf = await generatePDF(
  [
    { type: 'text', text: '标题', x: 10, y: 10 },
    { type: 'text', text: '正文内容', x: 10, y: 30 }
  ],
  { orientation: 'landscape' },
  { fontSize: 16, fontName: 'helvetica', textColor: '#333333' }
)

pdf.save('styled.pdf')
```

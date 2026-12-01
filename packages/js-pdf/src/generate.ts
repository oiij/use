import type { jsPDF, jsPDFOptions } from 'jspdf'
import type {
  CircleRow,
  Color,
  DrawStyle,
  FontStyle,
  FontWeight,
  ImageData,
  ImageRow,
  ImageSource,
  LineRow,
  LinesRow,
  PDFDataRow,
  PDFStyle,
  TextRow,
} from './types'
import { jsPDF as JsPDF } from 'jspdf'

type ResolvedStyle = {
  fontSize: number
  fontName: string
  fontStyle: FontStyle
  fontWeight?: FontWeight
  textColor: Color
  fillColor: Color
  drawColor: Color
  lineWidth: number
  style: NonNullable<DrawStyle['style']>
}

function applyTextColor(pdf: jsPDF, color: Color): void {
  if (typeof color === 'string') {
    pdf.setTextColor(color)
  }
  else if (typeof color === 'number') {
    pdf.setTextColor(color)
  }
  else if (color.length === 3) {
    pdf.setTextColor(color[0], color[1], color[2])
  }
  else {
    pdf.setTextColor(color[0], color[1], color[2], color[3])
  }
}

function applyFillColor(pdf: jsPDF, color: Color): void {
  if (typeof color === 'string') {
    pdf.setFillColor(color)
  }
  else if (typeof color === 'number') {
    pdf.setFillColor(color, color, color)
  }
  else if (color.length === 3) {
    pdf.setFillColor(color[0], color[1], color[2])
  }
  else {
    pdf.setFillColor(color[0], color[1], color[2], color[3])
  }
}

function applyDrawColor(pdf: jsPDF, color: Color): void {
  if (typeof color === 'string') {
    pdf.setDrawColor(color)
  }
  else if (typeof color === 'number') {
    pdf.setDrawColor(color)
  }
  else if (color.length === 3) {
    pdf.setDrawColor(color[0], color[1], color[2])
  }
  else {
    pdf.setDrawColor(color[0], color[1], color[2], color[3])
  }
}

function resolveStyle(pdf: jsPDF, globalStyle: PDFStyle = {}): ResolvedStyle {
  const font = pdf.getFont()
  return {
    fontSize: globalStyle.fontSize ?? pdf.getFontSize(),
    fontName: globalStyle.fontName ?? font.fontName,
    fontStyle: (globalStyle.fontStyle ?? font.fontStyle) as FontStyle,
    fontWeight: globalStyle.fontWeight,
    textColor: globalStyle.textColor ?? pdf.getTextColor(),
    fillColor: globalStyle.fillColor ?? pdf.getFillColor(),
    drawColor: globalStyle.drawColor ?? pdf.getDrawColor(),
    lineWidth: globalStyle.lineWidth ?? pdf.getLineWidth(),
    style: globalStyle.style ?? 'S',
  }
}

function drawText(pdf: jsPDF, row: TextRow, style: ResolvedStyle): void {
  const {
    text,
    x,
    y,
    fontSize = style.fontSize,
    fontName = style.fontName,
    fontStyle = style.fontStyle,
    fontWeight = style.fontWeight,
    textColor = style.textColor,
    ...options
  } = row

  pdf.setFontSize(fontSize)
  pdf.setFont(fontName, fontStyle, fontWeight)
  applyTextColor(pdf, textColor)
  pdf.text(text, x, y, options)
}

function drawImage(pdf: jsPDF, row: ImageRow, imageData: ImageData): void {
  const { type: _type, imageData: _source, ...options } = row
  pdf.addImage({ ...options, imageData })
}

function drawCircle(pdf: jsPDF, row: CircleRow, style: ResolvedStyle): void {
  applyFillColor(pdf, row.fillColor ?? style.fillColor)
  applyDrawColor(pdf, row.drawColor ?? style.drawColor)
  pdf.setLineWidth(row.lineWidth ?? style.lineWidth)
  pdf.circle(row.x, row.y, row.r, row.style ?? style.style)
}

function drawLine(pdf: jsPDF, row: LineRow, style: ResolvedStyle): void {
  applyFillColor(pdf, row.fillColor ?? style.fillColor)
  applyDrawColor(pdf, row.drawColor ?? style.drawColor)
  pdf.setLineWidth(row.lineWidth ?? style.lineWidth)
  pdf.line(row.x1, row.y1, row.x2, row.y2, row.style ?? style.style)
}

function drawLines(pdf: jsPDF, row: LinesRow, style: ResolvedStyle): void {
  const { lines, x, y, scale, closed } = row
  applyFillColor(pdf, row.fillColor ?? style.fillColor)
  applyDrawColor(pdf, row.drawColor ?? style.drawColor)
  pdf.setLineWidth(row.lineWidth ?? style.lineWidth)
  pdf.lines(lines, x, y, scale, row.style ?? style.style, closed)
}

async function resolveImageData(source: ImageSource): Promise<ImageData> {
  return typeof source === 'function' ? await source() : source
}

/**
 * 根据数据行生成 PDF。
 *
 * 图片数据会先并行解析，再按数据行顺序绘制，因此支持异步加载且不会阻塞其它元素。
 *
 * @param data - PDF 数据行数组，按数组顺序绘制
 * @param options - jsPDF 初始化选项
 * @param globalStyle - 全局样式，作为每条数据行的默认值
 *
 * @example
 * ```ts
 * import { generatePDF } from '@oiij/js-pdf'
 *
 * const pdf = await generatePDF(
 *   [
 *     { type: 'text', text: 'Hello World', x: 10, y: 10 },
 *     {
 *       type: 'image',
 *       imageData: () => new Promise<HTMLImageElement>((resolve) => {
 *         const img = new Image()
 *         img.src = '/logo.png'
 *         img.onload = () => resolve(img)
 *       }),
 *       x: 10,
 *       y: 20,
 *       width: 80,
 *       height: 80
 *     }
 *   ],
 *   { orientation: 'portrait' },
 *   { fontSize: 16, textColor: '#333333' }
 * )
 *
 * pdf.save('example.pdf')
 * ```
 * @returns 已绘制完成的 jsPDF 实例
 */
export async function generatePDF(data: PDFDataRow[], options?: jsPDFOptions, globalStyle?: PDFStyle): Promise<jsPDF> {
  const pdf = new JsPDF(options)
  const style = resolveStyle(pdf, globalStyle)

  const images = new Map<ImageRow, ImageData>()
  await Promise.all(data.map(async (row) => {
    if (row.type === 'image') {
      images.set(row, await resolveImageData(row.imageData))
    }
  }))

  for (const row of data) {
    switch (row.type) {
      case 'text':
        drawText(pdf, row, style)
        break
      case 'image': {
        const imageData = images.get(row)
        if (imageData !== undefined) {
          drawImage(pdf, row, imageData)
        }
        break
      }
      case 'circle':
        drawCircle(pdf, row, style)
        break
      case 'line':
        drawLine(pdf, row, style)
        break
      case 'lines':
        drawLines(pdf, row, style)
        break
    }
  }

  return pdf
}

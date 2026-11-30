/**
 * 算术运算验证码配置
 */
export type OperationConfig = {
  /**
   * 运算数字范围（0 到 figure-1）
   * @default 10
   */
  figure?: number
  /**
   * 运算符类型，不指定则随机选择，可选值为 '+' | '-' | '*'
   */
  arith?: '+' | '-' | '*'
}

/**
 * 字符验证码配置
 */
export type CharacterConfig = {
  /**
   * 验证码长度
   * @default 4
   */
  length?: number
  /**
   * 字符池，从中随机选择字符
   * @default '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
   */
  characterPool?: string
}

/**
 * 验证码生成结果
 */
export type ImageVerifyCode = {
  /**
   * 验证码正确答案
   */
  answer: string
  /**
   * 用于绘制到画布上的展示文本
   */
  display: string
}

/**
 * 验证码绘制配置
 */
export type ImageVerifyRenderOptions = {
  /**
   * 画布宽度（像素）
   */
  width: number
  /**
   * 画布高度（像素）
   */
  height: number
  /**
   * 需要绘制的展示文本
   */
  display: string
  /**
   * 干扰线数量
   */
  disturbLine: number
  /**
   * 干扰点数量
   */
  disturbPoint: number
}

const DEFAULT_CHARACTER_POOL = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const ARITHMETIC_OPERATORS = ['+', '-', '*'] as const

function randomNum(min: number, max: number) {
  return Math.floor(Math.random() * (max - min) + min)
}

function randomColor(min: number, max: number) {
  const r = randomNum(min, max)
  const g = randomNum(min, max)
  const b = randomNum(min, max)
  return `rgb(${r},${g},${b})`
}

function drawLine(ctx: CanvasRenderingContext2D, width: number, height: number, length: number) {
  for (let i = 0; i < length; i += 1) {
    ctx.beginPath()
    ctx.moveTo(randomNum(0, width), randomNum(0, height))
    ctx.lineTo(randomNum(0, width), randomNum(0, height))
    ctx.strokeStyle = randomColor(180, 230)
    ctx.closePath()
    ctx.stroke()
  }
}

function drawPoint(ctx: CanvasRenderingContext2D, width: number, height: number, length: number) {
  for (let i = 0; i < length; i += 1) {
    ctx.beginPath()
    ctx.arc(randomNum(0, width), randomNum(0, height), 1, 0, 2 * Math.PI)
    ctx.closePath()
    ctx.fillStyle = randomColor(150, 200)
    ctx.fill()
  }
}

function drawCharacter(ctx: CanvasRenderingContext2D, text: string, index: number, total: number, width: number, height: number) {
  ctx.fillStyle = randomColor(50, 160)
  ctx.font = `${randomNum((height * 2) / 4, (height * 3) / 4)}px SimHei`
  ctx.textBaseline = 'top'
  const x = index * ((width - 10) / total)
  const y = randomNum(5, height / 4)
  ctx.fillText(text, x + 5, y)
}

/**
 * 生成算术运算验证码
 *
 * 根据运算符计算答案，并生成用于展示的算式文本
 *
 * @param config 算术运算配置，不传则使用默认配置
 * @returns 包含正确答案与展示文本的对象
 *
 * @example
 * ```ts
 * generateOperationCode({ figure: 10, arith: '+' })
 * // { answer: '7', display: '3 + 4 = ?' }
 * ```
 *
 * @example
 * ```ts
 * generateOperationCode({ arith: '-' })
 * // 减法会自动保证被减数不小于减数，结果不为负
 * ```
 */
export function generateOperationCode(config?: OperationConfig): ImageVerifyCode {
  const { figure = 10, arith } = config ?? {}
  const max = Math.max(2, Math.floor(figure))
  let num1 = randomNum(0, max)
  let num2 = randomNum(0, max)
  const operator = arith ?? ARITHMETIC_OPERATORS[randomNum(0, ARITHMETIC_OPERATORS.length)] ?? '+'

  switch (operator) {
    case '+':
      return { answer: `${num1 + num2}`, display: `${num1} + ${num2} = ?` }
    case '-':
      if (num1 < num2)
        [num1, num2] = [num2, num1]
      return { answer: `${num1 - num2}`, display: `${num1} - ${num2} = ?` }
    default:
      return { answer: `${num1 * num2}`, display: `${num1} × ${num2} = ?` }
  }
}

/**
 * 生成字符验证码
 *
 * 从字符池中随机取出指定长度的字符作为验证码
 *
 * @param config 字符验证码配置，不传则使用默认配置
 * @returns 包含正确答案与展示文本的对象
 *
 * @example
 * ```ts
 * generateCharacterCode({ length: 4 })
 * // { answer: 'a1B2', display: 'a1B2' }
 * ```
 *
 * @example
 * ```ts
 * generateCharacterCode({ length: 6, characterPool: '0123456789' })
 * // { answer: '204815', display: '204815' }
 * ```
 */
export function generateCharacterCode(config?: CharacterConfig): ImageVerifyCode {
  const { length = 4, characterPool = DEFAULT_CHARACTER_POOL } = config ?? {}
  const pool = characterPool || DEFAULT_CHARACTER_POOL
  const size = Math.max(1, Math.floor(length))
  let answer = ''

  for (let i = 0; i < size; i += 1)
    answer += pool.charAt(randomNum(0, pool.length))

  return { answer, display: answer }
}

/**
 * 校验用户输入是否与验证码答案一致
 *
 * 比较时忽略大小写与首尾空格，空输入或空答案一律视为不通过
 *
 * @param input 用户输入
 * @param code 验证码答案
 * @returns 是否匹配
 *
 * @example
 * ```ts
 * matchCode(' ab12 ', 'AB12') // true
 * matchCode('', '') // false
 * ```
 */
export function matchCode(input: string, code: string) {
  const value = input.trim()
  return value !== '' && code !== '' && value.toUpperCase() === code.toUpperCase()
}

/**
 * 将验证码文本与干扰元素绘制到画布
 *
 * @param ctx Canvas 2D 上下文
 * @param options 绘制配置
 *
 * @example
 * ```ts
 * const ctx = canvas.getContext('2d')
 * if (ctx)
 *   renderImageVerify(ctx, { width: 120, height: 40, display: 'a1B2', disturbLine: 10, disturbPoint: 40 })
 * ```
 */
export function renderImageVerify(ctx: CanvasRenderingContext2D, options: ImageVerifyRenderOptions) {
  const { width, height, display, disturbLine, disturbPoint } = options

  ctx.fillStyle = randomColor(180, 230)
  ctx.fillRect(0, 0, width, height)

  for (let i = 0; i < display.length; i += 1)
    drawCharacter(ctx, display.charAt(i), i, display.length, width, height)

  drawLine(ctx, width, height, disturbLine)
  drawPoint(ctx, width, height, disturbPoint)
}

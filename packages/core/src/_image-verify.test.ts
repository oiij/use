import { describe, expect, it } from 'vitest'
import { generateCharacterCode, generateOperationCode, matchCode } from './_image-verify'

function parseOperation(display: string) {
  const numbers = (display.match(/\d+/g) ?? []).map(Number)
  return { left: Number(numbers[0]), right: Number(numbers[1]) }
}

describe('generateOperationCode', () => {
  it('加法答案正确且数字在 figure 范围内', () => {
    for (let i = 0; i < 50; i += 1) {
      const { answer, display } = generateOperationCode({ figure: 10, arith: '+' })
      const { left, right } = parseOperation(display)

      expect(left).toBeGreaterThanOrEqual(0)
      expect(left).toBeLessThan(10)
      expect(right).toBeGreaterThanOrEqual(0)
      expect(right).toBeLessThan(10)
      expect(answer).toBe(String(left + right))
    }
  })

  it('减法结果不为负且答案正确', () => {
    for (let i = 0; i < 50; i += 1) {
      const { answer, display } = generateOperationCode({ figure: 10, arith: '-' })
      const { left, right } = parseOperation(display)

      expect(left).toBeGreaterThanOrEqual(right)
      expect(answer).toBe(String(left - right))
    }
  })

  it('乘法答案正确', () => {
    for (let i = 0; i < 50; i += 1) {
      const { answer, display } = generateOperationCode({ figure: 10, arith: '*' })
      const { left, right } = parseOperation(display)

      expect(answer).toBe(String(left * right))
    }
  })

  it('figure 为 0 或负数时仍能生成有效验证码', () => {
    for (const figure of [0, -5]) {
      const { answer, display } = generateOperationCode({ figure, arith: '+' })

      expect(answer).toMatch(/^\d+$/)
      expect(display).toContain('= ?')
    }
  })
})

describe('generateCharacterCode', () => {
  it('默认生成 4 位字符', () => {
    expect(generateCharacterCode().answer).toHaveLength(4)
  })

  it('只从指定字符池中取字符', () => {
    const { answer } = generateCharacterCode({ length: 6, characterPool: '01' })

    expect(answer).toMatch(/^[01]{6}$/)
  })

  it('空字符池回退到默认字符池', () => {
    expect(generateCharacterCode({ characterPool: '' }).answer).toHaveLength(4)
  })

  it('长度至少为 1', () => {
    expect(generateCharacterCode({ length: 0 }).answer).toHaveLength(1)
  })
})

describe('matchCode', () => {
  it('忽略大小写与首尾空格', () => {
    expect(matchCode(' ab12 ', 'AB12')).toBe(true)
  })

  it('空输入或空答案均不通过', () => {
    expect(matchCode('', '')).toBe(false)
    expect(matchCode('   ', 'AB12')).toBe(false)
    expect(matchCode('AB12', '')).toBe(false)
  })

  it('答案不一致时不通过', () => {
    expect(matchCode('ab13', 'AB12')).toBe(false)
  })
})

import type { ChatMessage } from '../types'
import { describe, expect, it } from 'vitest'
import { buildQuoteSnapshot, createMessageId, normalizeInput, resolveMediaType } from './message-utils'

describe('resolveMediaType', () => {
  it('按 MIME 前缀推导消息类型', () => {
    expect(resolveMediaType('image/png')).toBe('image')
    expect(resolveMediaType('video/mp4')).toBe('video')
    expect(resolveMediaType('audio/mpeg')).toBe('audio')
    expect(resolveMediaType('application/pdf')).toBe('file')
  })
})

describe('normalizeInput', () => {
  it('字符串简写归一化为 content', () => {
    expect(normalizeInput('你好')).toEqual({ content: '你好' })
  })

  it('对象输入保留全部可选字段', () => {
    const input = normalizeInput({
      content: '看这个',
      type: 'image',
      mentions: ['u2'],
      quoteId: 'm1',
      metadata: { width: 100 },
    })
    expect(input).toMatchObject({ content: '看这个', type: 'image', mentions: ['u2'], quoteId: 'm1' })
  })
})

describe('buildQuoteSnapshot', () => {
  const base: ChatMessage = {
    id: 'm1',
    channelId: 'lobby',
    senderId: 'u1',
    sender: { id: 'u1', name: '壹', availability: 'online' },
    content: '原始内容',
    type: 'text',
    status: 'sent',
    createdAt: 1,
  }

  it('只保留发送时刻的关键字段', () => {
    expect(buildQuoteSnapshot(base)).toEqual({
      id: 'm1',
      senderId: 'u1',
      senderName: '壹',
      content: '原始内容',
      type: 'text',
      createdAt: 1,
    })
  })

  it('被引用消息已撤回时清空内容并标记 recalled', () => {
    const snapshot = buildQuoteSnapshot({ ...base, content: '', recalled: true })
    expect(snapshot.content).toBe('')
    expect(snapshot.recalled).toBe(true)
  })
})

describe('createMessageId', () => {
  it('连续生成的标识不重复', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createMessageId()))
    expect(ids.size).toBe(50)
  })
})

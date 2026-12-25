import type { AgentLike } from './identity'
import { CORE_COLOR_IDS, CORE_SHAPE_IDS } from '@aora-bot/engine'
import { describe, expect, it } from 'vitest'
import {
  agentColor,
  agentFace,
  agentNose,
  agentShape,
  CHARACTER_SIZES,
  characterStateForAgent,
  hasPicture,
  isGroup,
} from './identity'

describe('agentShape / agentColor / agentFace', () => {
  it('同一个 id 总是得到同一个形状与颜色', () => {
    expect(agentShape({ id: 'agent-1' })).toBe(agentShape({ id: 'agent-1' }))
    expect(agentColor({ id: 'agent-1' })).toBe(agentColor({ id: 'agent-1' }))
  })

  it('显式字段优先于 preset', () => {
    const explicit: AgentLike = { id: 'agent-1', shape: CORE_SHAPE_IDS[0], color: CORE_COLOR_IDS[0], preset: 'mochi' }
    expect(agentShape(explicit)).toBe(CORE_SHAPE_IDS[0])
    expect(agentColor(explicit)).toBe(CORE_COLOR_IDS[0])
  })

  it('preset 优先于 id 派生', () => {
    expect(agentShape({ id: 'agent-1', preset: 'mochi' })).toBe(agentShape({ id: 'whatever', preset: 'mochi' }))
  })

  it('脸型缺省回落到默认脸型', () => {
    expect(agentFace({ id: 'agent-1' })).toBeTypeOf('string')
    expect(agentFace({ id: 'agent-1', face: 'line' })).toBe('line')
  })
})

describe('agentNose', () => {
  it('非线稿脸不绘制鼻子', () => {
    expect(agentNose({ id: 'agent-1', face: 'cute' })).toBeNull()
  })

  it('线稿脸显式关闭就是 null', () => {
    expect(agentNose({ id: 'agent-1', face: 'line', nose: null })).toBeNull()
  })

  it('线稿脸稳定派生鼻子', () => {
    const a = agentNose({ id: 'agent-1', face: 'line' })
    expect(a).not.toBeNull()
    expect(agentNose({ id: 'agent-1', face: 'line' })).toBe(a)
  })
})

describe('hasPicture / isGroup', () => {
  it('pictureUrl 决定是否走图片', () => {
    expect(hasPicture({ id: 'a', pictureUrl: 'https://example.com/a.png' })).toBe(true)
    expect(hasPicture({ id: 'a', pictureUrl: '' })).toBe(false)
  })

  it('至少一个成员才算群组', () => {
    expect(isGroup({ id: 'g', members: [{ id: 'a' }] })).toBe(true)
    expect(isGroup({ id: 'g', members: [] })).toBe(false)
    expect(isGroup({ id: 'g' })).toBe(false)
  })
})

describe('characterStateForAgent', () => {
  it('awaitingUser 压过一切', () => {
    expect(characterStateForAgent({ awaitingUser: true, running: true, composing: true, activity: 'search' })).toBe('waiting')
  })

  it('可识别动作比布尔值更具体', () => {
    expect(characterStateForAgent({ running: true, activity: 'search' })).toBe('searching')
  })

  it('未识别动作被忽略，退回布尔值', () => {
    expect(characterStateForAgent({ running: true, activity: '自创动作' })).toBe('working')
    expect(characterStateForAgent({ activity: '' })).toBe('idle')
  })

  it('composing 优先于 running', () => {
    expect(characterStateForAgent({ running: true, composing: true })).toBe('writing')
  })

  it('空事实是 idle', () => {
    expect(characterStateForAgent()).toBe('idle')
    expect(characterStateForAgent({})).toBe('idle')
  })
})

describe('cHARACTER_SIZES', () => {
  it('档位像素单调递增', () => {
    const values = Object.values(CHARACTER_SIZES)
    expect(values).toEqual([...values].sort((a, b) => a - b))
  })
})

import { describe, expect, it, vi } from 'vitest'
import { LiveHub } from './live-hub'

describe('直播房间表', () => {
  it('登记后在列表与单个查询里可见', () => {
    const hub = new LiveHub()
    const result = hub.start('ab12cd', { host: 'h1', source: 'screen', title: '评审' })
    expect(result.ok).toBe(true)
    expect(hub.get('ab12cd')).toMatchObject({
      room: 'ab12cd',
      host: 'h1',
      source: 'screen',
      title: '评审',
      viewers: 0,
    })
    expect(hub.list()).toHaveLength(1)
    expect(hub.size).toBe(1)
  })

  it('房间号非法直接拒绝', () => {
    const hub = new LiveHub()
    expect(hub.start('含空格 的号', { host: 'h1', source: 'camera' })).toEqual({ ok: false, reason: 'invalid' })
    expect(hub.start('', { host: 'h1', source: 'camera' })).toEqual({ ok: false, reason: 'invalid' })
    expect(hub.start('a'.repeat(65), { host: 'h1', source: 'camera' })).toEqual({ ok: false, reason: 'invalid' })
    expect(hub.size).toBe(0)
  })

  it('同一主播重复登记视为续播，保留开播时间', () => {
    const hub = new LiveHub()
    const first = hub.start('ab12cd', { host: 'h1', source: 'screen' })
    const second = hub.start('ab12cd', { host: 'h1', source: 'camera', title: '换标题' })
    expect(second.ok).toBe(true)
    if (first.ok && second.ok) {
      expect(second.room.startedAt).toBe(first.room.startedAt)
      expect(second.room.source).toBe('camera')
      expect(second.room.title).toBe('换标题')
    }
  })

  it('不同主播抢占同一房间号返回 occupied', () => {
    const hub = new LiveHub()
    hub.start('ab12cd', { host: 'h1', source: 'screen' })
    expect(hub.start('ab12cd', { host: 'h2', source: 'camera' })).toEqual({ ok: false, reason: 'occupied' })
    expect(hub.get('ab12cd')?.host).toBe('h1')
  })

  it('心跳同步观看人数并续期', () => {
    const hub = new LiveHub()
    hub.start('ab12cd', { host: 'h1', source: 'screen' })
    expect(hub.heartbeat('ab12cd', 'h1', 3)).toEqual({ ok: true })
    expect(hub.get('ab12cd')?.viewers).toBe(3)
    expect(hub.heartbeat('ab12cd', 'h1', -2)).toEqual({ ok: true })
    expect(hub.get('ab12cd')?.viewers).toBe(0)
  })

  it('非主播不能续期或结束', () => {
    const hub = new LiveHub()
    hub.start('ab12cd', { host: 'h1', source: 'screen' })
    expect(hub.heartbeat('ab12cd', 'h2', 1)).toEqual({ ok: false, reason: 'forbidden' })
    expect(hub.stop('ab12cd', 'h2')).toEqual({ ok: false, reason: 'forbidden' })
    expect(hub.get('ab12cd')?.host).toBe('h1')
  })

  it('未开播的房间心跳与下播返回 not-found', () => {
    const hub = new LiveHub()
    expect(hub.heartbeat('nope', 'h1', 0)).toEqual({ ok: false, reason: 'not-found' })
    expect(hub.stop('nope', 'h1')).toEqual({ ok: false, reason: 'not-found' })
  })

  it('主播下播后房间消失', () => {
    const hub = new LiveHub()
    hub.start('ab12cd', { host: 'h1', source: 'screen' })
    expect(hub.stop('ab12cd', 'h1')).toEqual({ ok: true })
    expect(hub.get('ab12cd')).toBeUndefined()
    expect(hub.list()).toEqual([])
  })

  it('列表按开播时间倒序', () => {
    const hub = new LiveHub()
    vi.spyOn(Date, 'now').mockReturnValueOnce(1_000).mockReturnValueOnce(2_000)
    hub.start('old', { host: 'h1', source: 'screen' })
    hub.start('new', { host: 'h2', source: 'camera' })
    expect(hub.list().map(room => room.room)).toEqual(['new', 'old'])
    vi.restoreAllMocks()
  })

  it('心跳超时的房间被清理，续期后不会误删', () => {
    vi.useFakeTimers()
    try {
      const hub = new LiveHub({ idleTimeout: 1_000 })
      hub.start('keep', { host: 'h1', source: 'screen' })
      hub.start('drop', { host: 'h2', source: 'camera' })

      vi.advanceTimersByTime(800)
      hub.heartbeat('keep', 'h1', 1)
      vi.advanceTimersByTime(600)

      expect(hub.list().map(room => room.room)).toEqual(['keep'])
      expect(hub.get('drop')).toBeUndefined()
    }
    finally {
      vi.useRealTimers()
    }
  })
})

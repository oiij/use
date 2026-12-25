import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createChatServer } from './app'

let dir = ''
let app: ReturnType<typeof createChatServer>['app']

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'chat-upload-'))
  app = createChatServer({ uploads: { dir, maxSize: 64 } }).app
})

afterAll(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('本地直传路由', () => {
  it('pUT /upload 落盘后可通过 GET /uploads 读回', async () => {
    const body = new Uint8Array([137, 80, 78, 71])
    const put = await app.fetch(new Request('http://localhost/upload?name=demo.png', { method: 'PUT', body }))
    expect(put.status).toBe(200)
    expect(await put.json()).toEqual({ url: '/uploads/demo.png' })

    const get = await app.fetch(new Request('http://localhost/uploads/demo.png'))
    expect(get.status).toBe(200)
    expect(get.headers.get('content-type')).toBe('image/png')
    expect(new Uint8Array(await get.arrayBuffer())).toEqual(body)
  })

  it('非法文件名返回 400，避免路径穿越', async () => {
    const put = await app.fetch(new Request('http://localhost/upload?name=../evil.png', { method: 'PUT', body: new Uint8Array([1]) }))
    expect(put.status).toBe(400)
  })

  it('超过上限的文件返回 413', async () => {
    const put = await app.fetch(new Request('http://localhost/upload?name=big.bin', { method: 'PUT', body: new Uint8Array(65) }))
    expect(put.status).toBe(413)
  })

  it('不存在的文件返回 404', async () => {
    const get = await app.fetch(new Request('http://localhost/uploads/none.png'))
    expect(get.status).toBe(404)
  })

  it('oPTIONS 预检返回 204 与跨域头', async () => {
    const response = await app.fetch(new Request('http://localhost/upload', { method: 'OPTIONS' }))
    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
    expect(response.headers.get('access-control-allow-methods')).toContain('PUT')
  })

  it('pUT 成功与失败响应都带跨域头，浏览器才不报跨域', async () => {
    const ok = await app.fetch(new Request('http://localhost/upload?name=cors.png', {
      method: 'PUT',
      body: new Uint8Array([1, 2]),
      headers: { 'origin': 'http://localhost:5173', 'content-type': 'image/png' },
    }))
    expect(ok.status).toBe(200)
    expect(ok.headers.get('access-control-allow-origin')).toBe('*')

    const tooBig = await app.fetch(new Request('http://localhost/upload?name=big2.bin', {
      method: 'PUT',
      body: new Uint8Array(65),
      headers: { origin: 'http://localhost:5173' },
    }))
    expect(tooBig.status).toBe(413)
    expect(tooBig.headers.get('access-control-allow-origin')).toBe('*')

    const missing = await app.fetch(new Request('http://localhost/uploads/none2.png', {
      headers: { origin: 'http://localhost:5173' },
    }))
    expect(missing.status).toBe(404)
    expect(missing.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('oPTIONS 回显自定义请求头', async () => {
    const response = await app.fetch(new Request('http://localhost/upload', {
      method: 'OPTIONS',
      headers: { 'access-control-request-headers': 'x-oss-meta,content-type' },
    }))
    expect(response.headers.get('access-control-allow-headers')).toBe('x-oss-meta,content-type')
  })
})

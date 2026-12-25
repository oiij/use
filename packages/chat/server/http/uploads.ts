import type { H3 } from 'h3'
import type { ChatServerOptions } from '../core/types'
import { Buffer } from 'node:buffer'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { defineEventHandler, getQuery, getRouterParam } from 'h3'

/** 允许落盘的文件名，避免路径穿越 */
const SAFE_NAME = /^[\w.-]{1,128}$/
/** 单文件默认上限：20MB */
const DEFAULT_MAX_UPLOAD = 20 * 1024 * 1024

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.pdf': 'application/pdf',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.zip': 'application/zip',
}

/** 本地直传目录配置 */
export type ChatUploadStoreOptions = NonNullable<ChatServerOptions['uploads']>

function mimeOf(name: string): string {
  return MIME_BY_EXT[extname(name).toLowerCase()] ?? 'application/octet-stream'
}

function resolveName(raw: unknown): string {
  if (typeof raw !== 'string' || !SAFE_NAME.test(raw) || raw.includes('..')) {
    throw new Error('invalid file name')
  }
  return raw
}

/**
 * 注册本地直传路由
 *
 * 提供 `PUT /upload?name=` 落盘与 `GET /uploads/:name` 读取，配合客户端 `presign`
 * 即可在不接入对象存储的情况下跑通媒体消息；生产环境建议直传对象存储。
 * @param app h3 应用实例
 * @param options 直传目录配置
 * @example
 * registerUploadRoutes(app, { dir: './data/uploads' })
 */
export function registerUploadRoutes(app: H3, options: ChatUploadStoreOptions): void {
  const publicPath = options.publicPath ?? '/uploads'
  const maxSize = options.maxSize ?? DEFAULT_MAX_UPLOAD
  const cors = options.cors ?? '*'

  /** 直传链路上的每个响应都要带跨域头（含失败响应），否则浏览器会报跨域错误而非真实状态码 */
  function corsHeaders(extra: Record<string, string> = {}): Record<string, string> {
    return {
      'access-control-allow-origin': cors,
      'access-control-allow-methods': 'PUT, OPTIONS',
      'access-control-allow-headers': 'content-type',
      ...extra,
    }
  }

  function json(body: unknown, status: number): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: corsHeaders({ 'content-type': 'application/json; charset=utf-8' }),
    })
  }

  app.options('/upload', defineEventHandler((event) => {
    // 回显预检声明的请求头，业务自定义头（如 x-oss-*）也能通过预检
    const requested = event.req.headers.get('access-control-request-headers')
    return new Response(null, {
      status: 204,
      headers: corsHeaders(requested ? { 'access-control-allow-headers': requested } : {}),
    })
  }))

  app.put('/upload', defineEventHandler(async (event) => {
    try {
      const name = resolveName(getQuery<{ name?: string }>(event).name)
      const body = Buffer.from(await event.req.arrayBuffer())
      if (body.byteLength === 0) {
        return json({ message: 'empty body' }, 400)
      }
      if (body.byteLength > maxSize) {
        return json({ message: `file exceeds ${maxSize} bytes` }, 413)
      }
      await mkdir(options.dir, { recursive: true })
      await writeFile(join(options.dir, name), body)
      return json({ url: `${publicPath}/${name}` }, 200)
    }
    catch (error) {
      return json({ message: error instanceof Error ? error.message : 'upload failed' }, 400)
    }
  }))

  app.get(`${publicPath}/:name`, defineEventHandler(async (event) => {
    try {
      const name = resolveName(getRouterParam(event, 'name'))
      const file = await readFile(join(options.dir, name))
      return new Response(file, {
        headers: corsHeaders({
          'content-type': mimeOf(name),
          'cache-control': 'public, max-age=3600',
        }),
      })
    }
    catch {
      return json({ message: 'file not found' }, 404)
    }
  }))
}

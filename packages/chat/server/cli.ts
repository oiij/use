#!/usr/bin/env node
import { join } from 'node:path'
import process from 'node:process'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'
import { JsonFileStorage } from './core/storage/json-file'
import { createChatServer } from './http/app'
import { createWsHooks } from './http/ws'

const port = Number(process.env.CHAT_PORT ?? process.env.PORT ?? 3000)
const hostname = process.env.CHAT_HOST ?? '0.0.0.0'
const dataDir = process.env.CHAT_DATA_DIR
const uploadDir = process.env.CHAT_UPLOAD_DIR ?? join(dataDir ?? '.chat-data', 'uploads')

const { app, bus } = createChatServer({
  storage: dataDir ? new JsonFileStorage(dataDir) : undefined,
  // 演示用本地直传目录，生产环境应改为对象存储预签名
  uploads: { dir: uploadDir, cors: process.env.CHAT_UPLOAD_CORS ?? '*' },
  getUserProfile: (id) => {
    return {
      id,
      avatar: `https://picsum.photos/200/200?random=${id}`,
    }
  },
})

const listener = await listen(toNodeHandler(app), { port, hostname, ws: { hooks: createWsHooks(bus) }, showURL: false })

const info = `[@oiij/chat] server listening on ${listener.url}`
console.log(dataDir ? `${info} (data dir: ${dataDir})` : info)
console.log(`[@oiij/chat] upload dir: ${uploadDir} -> PUT /upload?name=  GET /uploads/:name`)

#!/usr/bin/env node
import process from 'node:process'
import { createWsHooks } from '@oiij/web-rtc/server'
import { toNodeHandler } from 'h3/node'
import { listen } from 'listhen'
import { createLiveServer } from './index'

const port = Number(process.env.LIVE_PORT ?? process.env.PORT ?? 4200)
const hostname = process.env.LIVE_HOST ?? '0.0.0.0'
const path = process.env.LIVE_PATH ?? '/ws'
const cors = process.env.LIVE_CORS ?? '*'

const { app, live, rtc } = createLiveServer({ path, cors })

const listener = await listen(toNodeHandler(app), {
  port,
  hostname,
  ws: { hooks: createWsHooks(rtc) },
  showURL: false,
})

console.log(`[@oiij/use-live] live server listening on ${listener.url} (ws path: ${path})`)
console.log(`[@oiij/use-live] room catalog: ${new URL('/live', listener.url).href}, current rooms: ${live.size}`)

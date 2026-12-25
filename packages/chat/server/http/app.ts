import type { H3Event } from 'h3'
import type { ChatAuthorizeAction, ChatServerOptions } from '../core/types'
import { defineEventHandler, defineWebSocketHandler, getQuery, getRouterParam, H3, HTTPError, readBody } from 'h3'
import { ChatBus } from '../core/chat-bus'
import { createChatAuthMiddleware, getChatUserId } from './auth'
import { registerUploadRoutes } from './uploads'
import { createWsHooks } from './ws'

/**
 * 校验当前请求对目标通道的访问权限
 * 仅在请求携带已鉴权身份（启用了 `onConnect`）时校验，未启用鉴权时保持原有放行行为
 */
async function assertChannelAccess(event: H3Event, bus: ChatBus, action: ChatAuthorizeAction, channelId: string): Promise<void> {
  const userId = getChatUserId(event)
  if (!userId) {
    return
  }
  if (!(await bus.authorize(action, userId, channelId))) {
    throw new HTTPError({ statusCode: 403, message: 'channel access denied' })
  }
}

/**
 * 创建聊天服务 h3 应用
 * 组装 REST 路由与 WebSocket 入口，返回可被独立运行或嵌入其他服务的 h3 实例
 * @example
 * import { createChatServer, JsonFileStorage } from '@oiij/chat/server'
 * import { serve } from 'h3'
 *
 * const { app } = createChatServer({
 *   storage: new JsonFileStorage('./data'),
 *   onMessage: (ctx, message) => message,
 * })
 * serve(app, { port: 3000 })
 */
export function createChatServer(options: ChatServerOptions = {}): { app: H3, bus: ChatBus } {
  const bus = new ChatBus(options)
  const app = new H3()

  if (options.onConnect) {
    const guard = createChatAuthMiddleware(options.onConnect)
    app.use('/channels', guard)
    app.use('/channels/**', guard)
  }

  app.get('/channels', defineEventHandler(() => bus.listChannels()))

  app.post('/channels', defineEventHandler(async (event) => {
    const body = await readBody<{ name?: string, participantIds?: string[], metadata?: Record<string, unknown> }>(event)
    if (!body?.name) {
      throw new HTTPError({ statusCode: 400, message: 'channel name is required' })
    }
    return bus.createChannel({
      name: body.name,
      participantIds: body.participantIds,
      metadata: body.metadata,
    })
  }))

  app.get('/channels/:id/messages/search', defineEventHandler(async (event) => {
    const channelId = getRouterParam(event, 'id')
    if (!channelId) {
      throw new HTTPError({ statusCode: 400, message: 'channel id is required' })
    }
    const query = getQuery<{ q?: string, limit?: string }>(event)
    await assertChannelAccess(event, bus, 'read', channelId)
    return bus.searchMessages(channelId, query.q ?? '', query.limit ? Number(query.limit) : undefined)
  }))

  app.get('/channels/:id/messages', defineEventHandler(async (event) => {
    const channelId = getRouterParam(event, 'id')
    if (!channelId) {
      throw new HTTPError({ statusCode: 400, message: 'channel id is required' })
    }
    const query = getQuery<{ before?: string, limit?: string }>(event)
    await assertChannelAccess(event, bus, 'read', channelId)
    return bus.listMessages(channelId, {
      before: query.before ? Number(query.before) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
    })
  }))

  app.delete('/channels/:id/messages/:mid', defineEventHandler(async (event) => {
    const channelId = getRouterParam(event, 'id')
    const messageId = getRouterParam(event, 'mid')
    if (!channelId || !messageId) {
      throw new HTTPError({ statusCode: 400, message: 'channel id and message id are required' })
    }
    await assertChannelAccess(event, bus, 'read', channelId)
    const removed = await bus.deleteMessage(channelId, messageId, getChatUserId(event))
    if (!removed) {
      throw new HTTPError({ statusCode: 403, message: 'only the sender can delete a message' })
    }
    return { ok: true }
  }))

  app.all('/ws', defineWebSocketHandler(createWsHooks(bus)))

  if (options.uploads) {
    registerUploadRoutes(app, options.uploads)
  }

  return { app, bus }
}

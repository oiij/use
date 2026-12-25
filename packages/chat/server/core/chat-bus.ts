import type { Peer } from 'crossws'
import type { ChatAttachment, ChatAvailability, ChatChannel, ChatMention, ChatMessage, ChatQuotedMessage, ChatUser, ClientWireMessage, ServerWireMessage } from '../../src/types'
import type { ChatBroadcaster } from './broadcast/types'
import type { ChatAuthorizeAction, ChatMessageContext, ChatServerOptions } from './types'
import { Buffer } from 'node:buffer'
import { createId } from './id'
import { resolveChatIdentity } from './identity'
import { MemoryStorage } from './storage/memory'

const DEFAULT_HEARTBEAT = 30_000
const DEFAULT_HISTORY_LIMIT = 50
const DEFAULT_SEARCH_LIMIT = 20
const MAX_MENTIONS = 50
/** 单次「标记已读」最多处理的消息条数 */
const MAX_READ_BATCH = 5000
/** 单条消息正文的最大字符数 */
const MAX_CONTENT_LENGTH = 8000
/** 单条消息最多携带的附件数量 */
const MAX_ATTACHMENTS = 10
/** 单条消息 metadata 序列化后的最大字节数 */
const MAX_METADATA_BYTES = 4096
/** 单个连接每秒最多可发送的消息条数（send/edit/delete/recall/read 合并计数） */
const MAX_WRITES_PER_SECOND = 20
/** 连续多少个心跳周期没有消息视为失活 */
const IDLE_HEARTBEAT_FACTOR = 3

function send(peer: Peer, message: ServerWireMessage): void {
  peer.send(JSON.stringify(message))
}

function normalizeAttachments(input: ChatAttachment[] | undefined): ChatAttachment[] | null | undefined {
  if (input == null) {
    return undefined
  }
  if (!Array.isArray(input)) {
    return null
  }
  const attachments: ChatAttachment[] = []
  for (const item of input) {
    if (
      !item
      || typeof item.url !== 'string'
      || item.url.length === 0
      || typeof item.mimeType !== 'string'
      || item.mimeType.length === 0
      || typeof item.size !== 'number'
      || !Number.isFinite(item.size)
    ) {
      return null
    }
    attachments.push({
      id: typeof item.id === 'string' && item.id ? item.id : createId(),
      url: item.url,
      mimeType: item.mimeType,
      size: item.size,
      ...(typeof item.name === 'string' && item.name ? { name: item.name } : {}),
      ...(typeof item.width === 'number' ? { width: item.width } : {}),
      ...(typeof item.height === 'number' ? { height: item.height } : {}),
      ...(typeof item.duration === 'number' ? { duration: item.duration } : {}),
      ...(typeof item.thumbnailUrl === 'string' && item.thumbnailUrl ? { thumbnailUrl: item.thumbnailUrl } : {}),
    })
  }
  return attachments
}

function normalizeMentionIds(input: string[] | undefined): string[] | null | undefined {
  if (input == null) {
    return undefined
  }
  if (!Array.isArray(input)) {
    return null
  }
  const ids: string[] = []
  for (const item of input) {
    if (typeof item !== 'string') {
      return null
    }
    if (item.length === 0 || ids.includes(item)) {
      continue
    }
    ids.push(item)
  }
  if (ids.length > MAX_MENTIONS) {
    return null
  }
  return ids.length > 0 ? ids : undefined
}

/**
 * 聊天消息总线
 * 负责通道订阅、消息持久化、广播分发与业务钩子调用，是后端的核心调度器
 * @example
 * import { ChatBus } from '@oiij/chat/server'
 * const bus = new ChatBus({ storage: new JsonFileStorage('./data') })
 */
export class ChatBus {
  private readonly options: ChatServerOptions
  private readonly storage: NonNullable<ChatServerOptions['storage']>
  private readonly heartbeat: number
  private readonly broadcaster?: ChatBroadcaster
  private readonly subscribers = new Map<string, Set<Peer>>()
  private readonly presenceStates = new Map<string, { availability: ChatAvailability, statusText?: string }>()
  private readonly lastSeen = new Map<Peer, number>()
  /** 每连接的写操作秒级窗口，连接断开后随 WeakMap 自动回收 */
  private readonly writeRates = new WeakMap<Peer, { windowStart: number, count: number }>()
  private sweepTimer: ReturnType<typeof setInterval> | undefined

  constructor(options: ChatServerOptions = {}) {
    this.options = options
    this.storage = options.storage ?? new MemoryStorage()
    this.heartbeat = options.heartbeat ?? DEFAULT_HEARTBEAT
    this.broadcaster = options.broadcaster
    this.broadcaster?.onLocal(payload => this.deliverLocal(payload.channelId, payload.message))
  }

  /** 获取心跳间隔（毫秒） */
  getHeartbeat(): number {
    return this.heartbeat
  }

  /**
   * 连接鉴权
   * 从请求头或查询参数解析 userId 与 token，调用 onConnect 钩子决定是否放行
   * @returns 放行时返回 { userId }，拒绝时返回 null
   */
  async authenticate(request: Request): Promise<{ userId: string } | null> {
    const identity = resolveChatIdentity(request)
    if (!identity) {
      return null
    }
    if (this.options.onConnect) {
      const allowed = await this.options.onConnect({ ...identity, request })
      if (allowed === false) {
        return null
      }
    }
    return { userId: identity.userId }
  }

  /** 列出全部通道 */
  listChannels(): Promise<ChatChannel[]> | ChatChannel[] {
    return this.storage.listChannels()
  }

  /** 创建通道 */
  async createChannel(input: { name: string, participantIds?: string[], metadata?: Record<string, unknown> }): Promise<ChatChannel> {
    const now = Date.now()
    const channel: ChatChannel = {
      id: createId(),
      name: input.name,
      participantIds: input.participantIds ?? [],
      createdAt: now,
      updatedAt: now,
      metadata: input.metadata,
    }
    await this.storage.saveChannel(channel)
    return channel
  }

  /** 分页列出通道历史消息，按创建时间正序（旧 → 新）返回 */
  async listMessages(channelId: string, options: { before?: number, limit?: number }): Promise<{ messages: ChatMessage[], hasMore: boolean }> {
    const limit = options.limit ?? DEFAULT_HISTORY_LIMIT
    const messages = await this.storage.listMessages(channelId, { before: options.before, limit: limit + 1 })
    const hasMore = messages.length > limit
    return { messages: messages.slice(0, limit).reverse(), hasMore }
  }

  /**
   * 按关键字检索通道内的消息
   * 存储适配器实现了 `searchMessages` 时下推检索，否则回退为内存过滤
   * @param channelId 目标通道标识
   * @param query 检索关键字，大小写不敏感
   * @param limit 最多返回的条数，默认为 20
   * @returns 命中的消息列表（按创建时间倒序）与是否存在更多结果
   */
  async searchMessages(channelId: string, query: string, limit = DEFAULT_SEARCH_LIMIT): Promise<{ messages: ChatMessage[], hasMore: boolean }> {
    const keyword = query.trim()
    if (!keyword) {
      return { messages: [], hasMore: false }
    }
    if (this.storage.searchMessages) {
      const messages = await this.storage.searchMessages(channelId, keyword, limit + 1)
      return { messages: messages.slice(0, limit), hasMore: messages.length > limit }
    }
    const all = await this.storage.listMessages(channelId, { limit: Number.MAX_SAFE_INTEGER })
    const lowered = keyword.toLowerCase()
    const matched = all.filter(message => message.content.toLowerCase().includes(lowered))
    return { messages: matched.slice(0, limit), hasMore: matched.length > limit }
  }

  /**
   * 删除单条消息
   * @param channelId 目标通道标识
   * @param messageId 待删除的消息标识
   * @param actor 发起删除的用户标识，传入时会校验「仅本人或授权管理员可删」，省略时不校验
   * @returns 是否删除成功，越权或无此消息时返回 false
   */
  async deleteMessage(channelId: string, messageId: string, actor?: string): Promise<boolean> {
    if (actor) {
      const message = await this.getMessage(channelId, messageId)
      if (!message) {
        return false
      }
      if (!(await this.canManage('delete', actor, channelId, message.senderId))) {
        return false
      }
    }
    await this.storage.deleteMessage(channelId, messageId)
    return true
  }

  /**
   * 处理一条客户端 WebSocket 消息
   * @param peer 当前连接的 crossws Peer
   * @param wire 解析后的客户端协议消息
   */
  async handleMessage(peer: Peer, wire: ClientWireMessage): Promise<void> {
    this.touch(peer)
    switch (wire.type) {
      case 'subscribe':
        return this.handleSubscribe(peer, wire.channelId)
      case 'unsubscribe':
        this.handleUnsubscribe(peer, wire.channelId)
        return
      case 'send':
        if (!this.allowWrite(peer, wire.id, wire.channelId)) {
          return
        }
        return this.handleSend(peer, wire)
      case 'typing':
        return this.handleTyping(peer, wire.channelId)
      case 'read':
        if (!this.allowWrite(peer, undefined, wire.channelId)) {
          return
        }
        return this.handleRead(peer, wire)
      case 'edit':
        if (!this.allowWrite(peer, wire.id, wire.channelId)) {
          return
        }
        return this.handleEdit(peer, wire)
      case 'delete':
        if (!this.allowWrite(peer, wire.id, wire.channelId)) {
          return
        }
        return this.handleDelete(peer, wire)
      case 'recall':
        if (!this.allowWrite(peer, wire.id, wire.channelId)) {
          return
        }
        return this.handleRecall(peer, wire)
      case 'set-presence':
        this.handleSetPresence(peer, wire)
        return
      case 'ping':
        send(peer, { type: 'pong' })
    }
  }

  /** 记录连接活跃时间，并在首个连接接入时启动失活扫描 */
  private touch(peer: Peer): void {
    this.lastSeen.set(peer, Date.now())
    if (this.sweepTimer) {
      return
    }
    this.sweepTimer = setInterval(() => this.sweep(), this.heartbeat)
  }

  /** 断开连续多个心跳周期没有消息的连接，休眠或断网残留的死连接会在此被清理 */
  private sweep(): void {
    const now = Date.now()
    const threshold = this.heartbeat * IDLE_HEARTBEAT_FACTOR
    for (const [peer, seenAt] of this.lastSeen) {
      if (now - seenAt <= threshold) {
        continue
      }
      this.lastSeen.delete(peer)
      this.removePeer(peer)
      try {
        peer.close(1001, 'heartbeat timeout')
      }
      catch {
        // 连接已断开时忽略
      }
    }
    if (this.lastSeen.size === 0) {
      this.stopSweep()
    }
  }

  private stopSweep(): void {
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer)
      this.sweepTimer = undefined
    }
  }

  private getUserId(peer: Peer): string {
    return (peer.context as { userId?: string }).userId ?? 'anonymous'
  }

  private async resolveProfile(userId: string): Promise<ChatUser> {
    const profile = await this.options.getUserProfile?.(userId)
    const presence = this.presenceStates.get(userId)
    const statusText = presence ? presence.statusText : profile?.statusText
    return {
      id: userId,
      ...(typeof profile?.name === 'string' ? { name: profile.name } : {}),
      ...(typeof profile?.avatar === 'string' ? { avatar: profile.avatar } : {}),
      availability: presence?.availability ?? profile?.availability ?? 'online',
      ...(typeof statusText === 'string' && statusText ? { statusText } : {}),
      ...(profile?.metadata && typeof profile.metadata === 'object' ? { metadata: profile.metadata } : {}),
    }
  }

  /**
   * 频道级授权
   * 优先调用 `onAuthorize` 钩子（返回 false 拒绝），未提供时按频道参与者列表判断：
   * 频道不存在或 `participantIds` 为空视为公开通道直接放行，以兼容按需创建的临时通道
   * @param action 待授权动作
   * @param userId 发起动作的用户标识
   * @param channelId 目标通道标识
   * @returns 是否放行
   * @example
   * const allowed = await bus.authorize('subscribe', 'user-1', 'lobby')
   */
  async authorize(action: ChatAuthorizeAction, userId: string, channelId: string): Promise<boolean> {
    if (this.options.onAuthorize) {
      return (await this.options.onAuthorize({ action, userId, channelId })) !== false
    }
    if (action !== 'subscribe' && action !== 'read') {
      return false
    }
    const channel = await this.storage.getChannel(channelId)
    if (!channel || channel.participantIds.length === 0) {
      return true
    }
    return channel.participantIds.includes(userId)
  }

  /**
   * 非本人消息的操作授权
   * 本人操作直接放行；他人消息只有 `onAuthorize` 显式返回 `true` 才允许（用于管理员/审核）
   */
  private async canManage(action: ChatAuthorizeAction, userId: string, channelId: string, senderId: string): Promise<boolean> {
    if (senderId === userId) {
      return true
    }
    if (!this.options.onAuthorize) {
      return false
    }
    return (await this.options.onAuthorize({ action, userId, channelId })) === true
  }

  private async listUsers(channelId: string): Promise<ChatUser[]> {
    const peers = this.subscribers.get(channelId)
    if (!peers) {
      return []
    }
    const userIds = [...new Set([...peers].map(peer => this.getUserId(peer)))]
    return Promise.all(userIds.map(userId => this.resolveProfile(userId)))
  }

  private broadcastPresence(channelId: string): void {
    void this.emitPresence(channelId).catch(() => {})
  }

  private async emitPresence(channelId: string): Promise<void> {
    const peers = this.subscribers.get(channelId)
    if (!peers || peers.size === 0) {
      return
    }
    const users = await this.listUsers(channelId)
    if (!this.subscribers.has(channelId)) {
      return
    }
    this.deliverLocal(channelId, { type: 'presence', channelId, users })
  }

  private async handleSubscribe(peer: Peer, channelId: string): Promise<void> {
    const userId = this.getUserId(peer)
    if (!(await this.authorize('subscribe', userId, channelId))) {
      send(peer, { type: 'error', message: 'subscribe forbidden', channelId })
      return
    }
    peer.subscribe(channelId)
    const peers = this.subscribers.get(channelId)
    if (peers) {
      peers.add(peer)
    }
    else {
      this.subscribers.set(channelId, new Set([peer]))
      await this.broadcaster?.subscribe?.(channelId)
    }
    this.broadcastPresence(channelId)
    const { messages, hasMore } = await this.listMessages(channelId, { limit: DEFAULT_HISTORY_LIMIT })
    send(peer, { type: 'history', channelId, messages, hasMore })
  }

  private handleUnsubscribe(peer: Peer, channelId: string): void {
    peer.unsubscribe(channelId)
    const peers = this.subscribers.get(channelId)
    if (!peers) {
      return
    }
    peers.delete(peer)
    if (peers.size === 0) {
      this.subscribers.delete(channelId)
      void this.broadcaster?.unsubscribe?.(channelId)
      return
    }
    this.broadcastPresence(channelId)
  }

  /**
   * 清理一条连接的全部订阅
   * 连接关闭时由 WebSocket 生命周期钩子调用，避免订阅表残留已失效的连接
   * @param peer 即将关闭的 crossws Peer
   */
  removePeer(peer: Peer): void {
    this.lastSeen.delete(peer)
    const userId = this.getUserId(peer)
    for (const [channelId, peers] of this.subscribers) {
      peers.delete(peer)
      if (peers.size === 0) {
        this.subscribers.delete(channelId)
        void this.broadcaster?.unsubscribe?.(channelId)
        continue
      }
      this.broadcastPresence(channelId)
    }
    const connected = [...this.subscribers.values()].some(peers =>
      [...peers].some(item => this.getUserId(item) === userId),
    )
    if (!connected) {
      this.presenceStates.delete(userId)
    }
  }

  /**
   * 关闭消息总线
   * 释放跨实例广播适配器占用的订阅资源
   */
  async close(): Promise<void> {
    this.stopSweep()
    this.lastSeen.clear()
    this.subscribers.clear()
    this.presenceStates.clear()
    await this.broadcaster?.close?.()
  }

  private deliverLocal(channelId: string, message: ServerWireMessage, exclude?: Peer): void {
    const peers = this.subscribers.get(channelId)
    if (!peers) {
      return
    }
    const raw = JSON.stringify(message)
    for (const peer of peers) {
      if (peer !== exclude) {
        peer.send(raw)
      }
    }
  }

  private broadcast(channelId: string, message: ServerWireMessage, exclude?: Peer): void {
    this.deliverLocal(channelId, message, exclude)
    void this.broadcaster?.publish(channelId, message)
  }

  /** 写操作秒级限流，超出上限时回一条 error 并丢弃本次操作 */
  private allowWrite(peer: Peer, refId: string | undefined, channelId: string): boolean {
    const now = Date.now()
    const bucket = this.writeRates.get(peer)
    if (!bucket || now - bucket.windowStart >= 1_000) {
      this.writeRates.set(peer, { windowStart: now, count: 1 })
      return true
    }
    if (bucket.count >= MAX_WRITES_PER_SECOND) {
      send(peer, { type: 'error', message: 'rate limit exceeded', ...(refId ? { refId } : {}), channelId })
      return false
    }
    bucket.count += 1
    return true
  }

  private async handleSend(peer: Peer, wire: Extract<ClientWireMessage, { type: 'send' }>): Promise<void> {
    const userId = this.getUserId(peer)
    if (typeof wire.content !== 'string' || wire.content.length > MAX_CONTENT_LENGTH) {
      send(peer, { type: 'error', message: `content must be a string within ${MAX_CONTENT_LENGTH} characters`, refId: wire.id, channelId: wire.channelId })
      return
    }
    const attachments = normalizeAttachments(wire.attachments)
    if (attachments === null) {
      send(peer, { type: 'error', message: 'invalid attachment', refId: wire.id, channelId: wire.channelId })
      return
    }
    if (attachments) {
      if (attachments.length > MAX_ATTACHMENTS) {
        send(peer, { type: 'error', message: `too many attachments, at most ${MAX_ATTACHMENTS}`, refId: wire.id, channelId: wire.channelId })
        return
      }
      for (const attachment of attachments) {
        const allowed = await this.options.onAttachment?.({ attachment, userId, channelId: wire.channelId })
        if (allowed === false) {
          send(peer, { type: 'error', message: 'attachment is not allowed', refId: wire.id, channelId: wire.channelId })
          return
        }
      }
    }
    const mentionIds = normalizeMentionIds(wire.mentions)
    if (mentionIds === null) {
      send(peer, { type: 'error', message: 'invalid mentions', refId: wire.id, channelId: wire.channelId })
      return
    }
    if (wire.metadata != null) {
      if (typeof wire.metadata !== 'object' || Buffer.byteLength(JSON.stringify(wire.metadata), 'utf8') > MAX_METADATA_BYTES) {
        send(peer, { type: 'error', message: `metadata must be a JSON object within ${MAX_METADATA_BYTES} bytes`, refId: wire.id, channelId: wire.channelId })
        return
      }
    }
    let quote: ChatQuotedMessage | undefined
    if (wire.quoteId != null) {
      if (typeof wire.quoteId !== 'string' || wire.quoteId.length === 0) {
        send(peer, { type: 'error', message: 'invalid quoteId', refId: wire.id, channelId: wire.channelId })
        return
      }
      const quoted = await this.getMessage(wire.channelId, wire.quoteId)
      if (!quoted) {
        send(peer, { type: 'error', message: 'quoted message not found', refId: wire.id, channelId: wire.channelId })
        return
      }
      quote = {
        id: quoted.id,
        senderId: quoted.senderId,
        ...(quoted.sender?.name ? { senderName: quoted.sender.name } : {}),
        content: quoted.recalled ? '' : quoted.content,
        type: quoted.type,
        createdAt: quoted.createdAt,
        ...(quoted.recalled ? { recalled: true } : {}),
      }
    }
    let mentions: ChatMention[] | undefined
    if (mentionIds) {
      mentions = await Promise.all(mentionIds.map(async (id) => {
        const profile = await this.resolveProfile(id)
        return profile.name ? { id, name: profile.name } : { id }
      }))
    }
    const message: ChatMessage = {
      id: wire.id,
      channelId: wire.channelId,
      senderId: userId,
      sender: await this.resolveProfile(userId),
      content: wire.content,
      type: wire.messageType ?? 'text',
      status: 'sent',
      createdAt: Date.now(),
      metadata: wire.metadata,
      attachments,
      mentions,
      quote,
    }
    const ctx: ChatMessageContext = {
      userId,
      channelId: wire.channelId,
      broadcast: msg => this.broadcast(wire.channelId, { type: 'message', message: msg }, peer),
    }
    const result = await this.options.onMessage?.(ctx, message)
    const finalMessage = result ?? message
    await this.storage.saveMessage(finalMessage)
    const delivered = this.countOtherSubscribers(wire.channelId, peer) > 0
    this.broadcast(wire.channelId, { type: 'message', message: finalMessage }, peer)
    send(peer, { type: 'status', id: finalMessage.id, channelId: finalMessage.channelId, status: 'sent' })
    if (delivered) {
      // 至少投递到一个其他在线客户端，状态推进到 delivered
      send(peer, { type: 'status', id: finalMessage.id, channelId: finalMessage.channelId, status: 'delivered' })
    }
  }

  /** 统计通道内除指定连接外的在线订阅者数量 */
  private countOtherSubscribers(channelId: string, exclude: Peer): number {
    const peers = this.subscribers.get(channelId)
    if (!peers) {
      return 0
    }
    let count = 0
    for (const peer of peers) {
      if (peer !== exclude) {
        count += 1
      }
    }
    return count
  }

  private handleTyping(peer: Peer, channelId: string): void {
    this.broadcast(channelId, { type: 'typing', channelId, userId: this.getUserId(peer) }, peer)
  }

  private handleSetPresence(peer: Peer, wire: Extract<ClientWireMessage, { type: 'set-presence' }>): void {
    if (!['online', 'busy', 'away'].includes(wire.availability)) {
      send(peer, { type: 'error', message: 'invalid availability' })
      return
    }
    if (wire.statusText != null && typeof wire.statusText !== 'string') {
      send(peer, { type: 'error', message: 'invalid statusText' })
      return
    }
    const statusText = wire.statusText?.trim()
    if (statusText && statusText.length > 100) {
      send(peer, { type: 'error', message: 'statusText is too long' })
      return
    }
    const userId = this.getUserId(peer)
    this.presenceStates.set(userId, {
      availability: wire.availability,
      ...(statusText ? { statusText } : {}),
    })
    for (const [channelId, peers] of this.subscribers) {
      if ([...peers].some(item => this.getUserId(item) === userId)) {
        this.broadcastPresence(channelId)
      }
    }
  }

  private async handleRead(peer: Peer, wire: Extract<ClientWireMessage, { type: 'read' }>): Promise<void> {
    const userId = this.getUserId(peer)
    if (!(await this.authorize('read', userId, wire.channelId))) {
      send(peer, { type: 'error', message: 'read forbidden', channelId: wire.channelId })
      return
    }
    const messages = await this.storage.listMessages(wire.channelId, { limit: MAX_READ_BATCH })
    let boundary = Number.POSITIVE_INFINITY
    if (wire.messageId) {
      const target = messages.find(message => message.id === wire.messageId)
      if (target) {
        boundary = target.createdAt
      }
    }
    const readIds: string[] = []
    const updated: ChatMessage[] = []
    for (const message of messages) {
      if (message.createdAt > boundary || message.senderId === userId) {
        continue
      }
      const readBy = message.readBy ?? []
      if (readBy.includes(userId)) {
        continue
      }
      message.readBy = [...readBy, userId]
      updated.push(message)
      readIds.push(message.id)
    }
    if (updated.length > 0) {
      // 批量落盘：一次写入替代逐条写，避免「标记已读」产生成千上万次写操作
      if (this.storage.saveMessages) {
        await this.storage.saveMessages(updated)
      }
      else {
        for (const message of updated) {
          await this.storage.saveMessage(message)
        }
      }
      this.broadcast(wire.channelId, { type: 'read', channelId: wire.channelId, userId, messageIds: readIds }, peer)
    }
  }

  private async handleRecall(peer: Peer, wire: Extract<ClientWireMessage, { type: 'recall' }>): Promise<void> {
    const userId = this.getUserId(peer)
    const message = await this.getMessage(wire.channelId, wire.id)
    if (!message) {
      return
    }
    if (!(await this.canManage('recall', userId, wire.channelId, message.senderId))) {
      send(peer, { type: 'error', message: 'only the sender can recall a message', refId: wire.id, channelId: wire.channelId })
      return
    }
    message.recalled = true
    message.content = ''
    await this.storage.saveMessage(message)
    this.broadcast(wire.channelId, { type: 'message-updated', channelId: wire.channelId, message }, peer)
  }

  private async getMessage(channelId: string, id: string): Promise<ChatMessage | null> {
    if (this.storage.getMessage) {
      return await this.storage.getMessage(channelId, id)
    }
    const list = await this.storage.listMessages(channelId, { limit: 1000 })
    return list.find(message => message.id === id) ?? null
  }

  private async handleEdit(peer: Peer, wire: Extract<ClientWireMessage, { type: 'edit' }>): Promise<void> {
    const userId = this.getUserId(peer)
    const message = await this.getMessage(wire.channelId, wire.id)
    if (!message) {
      return
    }
    if (!(await this.canManage('edit', userId, wire.channelId, message.senderId))) {
      send(peer, { type: 'error', message: 'only the sender can edit a message', refId: wire.id, channelId: wire.channelId })
      return
    }
    message.content = wire.content
    await this.storage.saveMessage(message)
    this.broadcast(wire.channelId, { type: 'message-updated', channelId: wire.channelId, message }, peer)
  }

  private async handleDelete(peer: Peer, wire: Extract<ClientWireMessage, { type: 'delete' }>): Promise<void> {
    const userId = this.getUserId(peer)
    const message = await this.getMessage(wire.channelId, wire.id)
    if (!message) {
      return
    }
    if (!(await this.canManage('delete', userId, wire.channelId, message.senderId))) {
      send(peer, { type: 'error', message: 'only the sender can delete a message', refId: wire.id, channelId: wire.channelId })
      return
    }
    await this.storage.deleteMessage(wire.channelId, wire.id)
    this.broadcast(wire.channelId, { type: 'message-deleted', channelId: wire.channelId, id: wire.id }, peer)
  }
}

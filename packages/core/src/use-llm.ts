import type { EventHookOn } from '@vueuse/core'
import type { Ref, ShallowRef } from 'vue'
import { createEventHook, promiseTimeout, tryOnScopeDispose, useDebounceFn, useTimeoutFn } from '@vueuse/core'
import { ref, shallowRef, watch } from 'vue'

/**
 * 对话角色类型
 * - system: 系统提示词
 * - user: 用户消息
 * - assistant: 模型回复
 */
export type LLMRole = 'system' | 'user' | 'assistant'

/**
 * 对话消息
 * 描述单条对话消息的角色与文本内容
 * @example
 * const message: LLMMessage = { role: 'user', content: '你好' }
 */
export type LLMMessage = {
  /** 消息角色，无默认值（必填） */
  role: LLMRole
  /** 消息文本内容，无默认值（必填） */
  content: string
  /** 思考/推理内容，仅用于展示不会随请求发送，默认为 undefined */
  reasoning?: string
}

/**
 * 流式分片内容
 * 描述单个流式分片中解析出的正文增量与思考/推理增量，两者可同时存在
 * @example
 * const chunk: LLMChunk = { reasoning: '先分析问题……', content: '答案是 42' }
 */
export type LLMChunk = {
  /** 正文增量，默认为 '' */
  content?: string
  /** 思考/推理增量，默认为 '' */
  reasoning?: string
}

/**
 * LLM 请求配置
 * 描述接口地址、鉴权信息以及附加的请求头与请求体
 * @example
 * const options: LLMRequestOptions = {
 *   baseURL: 'https://api.deepseek.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'deepseek-chat'
 * }
 */
export type LLMRequestOptions = {
  /** 接口基础地址，默认为 'https://api.openai.com/v1' */
  baseURL?: string
  /** 接口路径，会与 baseURL 拼接，默认为 '/chat/completions' */
  endpoint?: string
  /** 接口密钥，为空时不携带 Authorization 请求头，默认为 '' */
  apiKey?: string
  /** 模型名称，默认为 'gpt-4o-mini' */
  model?: string
  /** 附加请求头，默认为 {} */
  headers?: Record<string, string>
  /** 附加请求体字段，默认为 {} */
  body?: Record<string, unknown>
}

/**
 * 持久化适配器
 * 描述自定义存储介质需要实现的最小接口
 * @example
 * const adapter: LLMStorageAdapter = {
 *   getItem: key => localStorage.getItem(key),
 *   setItem: (key, value) => localStorage.setItem(key, value),
 *   removeItem: key => localStorage.removeItem(key)
 * }
 */
export type LLMStorageAdapter = {
  /** 读取存储内容，无默认值（必填） */
  getItem: (key: string) => string | null | Promise<string | null>
  /** 写入存储内容，无默认值（必填） */
  setItem: (key: string, value: string) => void | Promise<void>
  /** 移除存储内容，默认为 undefined */
  removeItem?: (key: string) => void | Promise<void>
}

/**
 * 持久化存储类型
 * - 'localStorage': 使用浏览器本地存储
 * - 'sessionStorage': 使用浏览器会话存储
 * - LLMStorageAdapter: 自定义存储适配器
 * - false: 关闭持久化
 */
export type LLMStorage = 'localStorage' | 'sessionStorage' | LLMStorageAdapter | false

/**
 * useLLM 配置选项
 * 在请求配置基础上增加初始消息、持久化、自定义 fetch 与分片解析能力
 * @example
 * const options: UseLLMOptions = {
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o-mini',
 *   messages: [{ role: 'system', content: '你是一个助手' }],
 *   storageKey: '__USE_LLM__',
 *   parseChunk: data => (data as any)?.choices?.[0]?.delta?.content
 * }
 */
export type UseLLMOptions = LLMRequestOptions & {
  /** 初始对话消息，默认为 [] */
  messages?: LLMMessage[]
  /** 持久化存储，默认为 'localStorage' */
  storage?: LLMStorage
  /** 持久化键名，默认为 '__USE_LLM__' */
  storageKey?: string
  /** 自定义 fetch 实现，默认为 globalThis.fetch */
  fetch?: typeof fetch
  /** 自定义分片解析函数，返回字符串视为正文增量，返回 LLMChunk 可同时给出正文与推理增量，返回空值表示跳过，默认为兼容 OpenAI、DeepSeek、Ollama 与 Anthropic 的格式解析 */
  parseChunk?: ParseChunk
  /** 流中断后自动重试次数，默认为 1（0 表示不重试） */
  retry?: number
  /** 重试延迟（毫秒），默认为 1000 */
  retryDelay?: number
  /**
   * 分片空闲超时（毫秒），超过该时间未收到任何增量即判定流已中断并重试，默认为 30000
   * 浏览器休眠、系统挂起或网络切换导致的流中断会由此超时兜底，传 0 关闭
   */
  stallTimeout?: number
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

function extractChunk(data: unknown): LLMChunk {
  if (typeof data === 'string') {
    return { content: data }
  }
  if (!data || typeof data !== 'object') {
    return {}
  }
  const record = data as Record<string, any>
  if (record.type === 'content_block_delta' && record.delta && typeof record.delta === 'object') {
    const delta = record.delta as Record<string, any>
    if (delta.type === 'thinking_delta') {
      return { reasoning: readString(delta.thinking) }
    }
    if (delta.type === 'text_delta') {
      return { content: readString(delta.text) }
    }
  }
  if (typeof record.type === 'string' && record.type.startsWith('response.')) {
    const delta = readString(record.delta)
    if (record.type.startsWith('response.reasoning')) {
      return { reasoning: delta }
    }
    if (record.type === 'response.output_text.delta') {
      return { content: delta }
    }
  }
  const choice = Array.isArray(record.choices) ? record.choices[0] : undefined
  const message = record.message && typeof record.message === 'object' ? record.message : undefined
  const content = [
    choice?.delta?.content,
    choice?.message?.content,
    choice?.text,
    record.content,
    record.response,
    message?.content,
  ].map(readString).find(Boolean)
  const reasoning = [
    choice?.delta?.reasoning_content,
    choice?.delta?.reasoning,
    choice?.delta?.thinking,
    choice?.message?.reasoning_content,
    choice?.message?.reasoning,
    choice?.message?.thinking,
    message?.reasoning_content,
    message?.reasoning,
    message?.thinking,
    record.reasoning_content,
    record.reasoning,
    record.thinking,
  ].map(readString).find(Boolean)
  return { content, reasoning }
}

type ParseChunk = (data: unknown, raw: string) => string | LLMChunk | undefined | null

function normalizeChunk(result: string | LLMChunk | undefined | null): LLMChunk {
  if (typeof result === 'string') {
    return { content: readString(result) }
  }
  if (!result || typeof result !== 'object') {
    return {}
  }
  return {
    content: readString(result.content),
    reasoning: readString(result.reasoning),
  }
}

function isPromise<T>(value: unknown): value is Promise<T> {
  return !!value && typeof (value as Promise<T>).then === 'function'
}

function resolveStorage(storage: LLMStorage | undefined): LLMStorageAdapter | null {
  if (storage === false) {
    return null
  }
  if (storage && typeof storage === 'object') {
    return storage
  }
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return storage === 'sessionStorage' ? window.sessionStorage : window.localStorage
  }
  catch {
    return null
  }
}

function normalizeStoredMessages(value: unknown): LLMMessage[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  const list: LLMMessage[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const record = item as LLMMessage
    if (typeof record.content !== 'string') {
      continue
    }
    list.push({
      role: record.role === 'system' || record.role === 'user' || record.role === 'assistant' ? record.role : 'user',
      content: record.content,
      ...(typeof record.reasoning === 'string' ? { reasoning: record.reasoning } : {}),
    })
  }
  return list
}

function applyPayload(payload: string, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
  if (payload === '[DONE]') {
    return true
  }
  let data: unknown
  try {
    data = JSON.parse(payload)
  }
  catch {
    data = payload
  }
  write(normalizeChunk(parseChunk ? parseChunk(data, payload) : extractChunk(data)))
  return false
}

function consumeLine(line: string, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
  const value = line.trim()
  if (!value || value.startsWith(':')) {
    return false
  }
  const payload = value.startsWith('data:') ? value.slice(5).trim() : value
  if (!payload) {
    return false
  }
  return applyPayload(payload, parseChunk, write)
}

function consumeText(text: string, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
  const value = text.trim()
  if (!value) {
    return
  }
  if (value.startsWith('data:')) {
    for (const line of value.split('\n')) {
      if (consumeLine(line, parseChunk, write)) {
        return
      }
    }
    return
  }
  applyPayload(value, parseChunk, write)
}

async function readStream(stream: ReadableStream<Uint8Array>, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let ended = false
  while (!ended) {
    const chunk = await reader.read()
    buffer += decoder.decode(chunk.value, { stream: !chunk.done })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (consumeLine(line, parseChunk, write)) {
        ended = true
        break
      }
    }
    if (chunk.done) {
      if (!ended && buffer.trim()) {
        consumeLine(buffer, parseChunk, write)
      }
      ended = true
    }
  }
  await reader.cancel()
  reader.releaseLock()
}

/**
 * 流式 LLM 请求配置
 * 在基础请求配置上指定消息列表、中断信号与增量回调
 * @example
 * const options: StreamLLMOptions = {
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o-mini',
 *   messages: [{ role: 'user', content: '你好' }],
 *   emit: delta => console.log(delta)
 * }
 */
export type StreamLLMOptions = LLMRequestOptions & {
  /** 请求消息列表，无默认值（必填） */
  messages: LLMMessage[]
  /** 请求中断信号，默认为 undefined */
  signal?: AbortSignal
  /** 正文增量回调，无默认值（必填） */
  emit: (delta: string) => void
  /** 思考/推理增量回调，未提供时推理内容会被忽略，默认为 undefined */
  emitReasoning?: (delta: string) => void
  /** 自定义 fetch 实现，默认为 globalThis.fetch */
  fetch?: typeof fetch
  /** 自定义分片解析函数，默认为兼容 OpenAI、DeepSeek、Ollama 与 Anthropic 的格式解析 */
  parseChunk?: ParseChunk
  /** 流中断后自动重试次数，默认为 0（不重试） */
  retry?: number
  /** 重试延迟（毫秒），默认为 1000 */
  retryDelay?: number
  /** 分片空闲超时（毫秒），超过该时间未收到任何增量视为流已中断，默认为 0（不启用） */
  stallTimeout?: number
  /** 每次重试前的回调，用于清空已累积的增量内容，默认为 undefined */
  onRetry?: (error: Error, attempt: number) => void
}

/** HTTP 层失败（非 2xx），携带状态码用于判断是否值得重试 */
class LLMResponseError extends Error {
  readonly status: number

  constructor(status: number, detail: string) {
    super(`LLM request failed with status ${status}${detail ? `: ${detail}` : ''}`)
    this.name = 'LLMResponseError'
    this.status = status
  }
}

/**
 * 发起一次流式 LLM 请求
 * 兼容 OpenAI Chat Completions 协议，负责地址拼接、请求头/请求体组装与 SSE 分片解析，
 * 并通过 emit 回调实时返回正文增量、通过可选的 emitReasoning 回调返回思考/推理增量；请求失败时抛出 Error
 *
 * @param options 流式请求配置
 *
 * @example
 * ```ts
 * const controller = new AbortController()
 *
 * await streamLLM({
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o-mini',
 *   messages: [{ role: 'user', content: '你好' }],
 *   signal: controller.signal,
 *   emit: delta => console.log('正文:', delta),
 * })
 * ```
 *
 * @example
 * ```ts
 * // 同时接收推理过程与正文
 * await streamLLM({
 *   baseURL: 'https://api.deepseek.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'deepseek-reasoner',
 *   messages: [{ role: 'user', content: '9.11 和 9.8 哪个大？' }],
 *   emit: delta => console.log('正文:', delta),
 *   emitReasoning: delta => console.log('思考:', delta),
 * })
 * ```
 */
async function streamOnce(options: StreamLLMOptions): Promise<void> {
  const {
    baseURL = 'https://api.openai.com/v1',
    endpoint = '/chat/completions',
    apiKey = '',
    model = 'gpt-4o-mini',
    headers = {},
    body = {},
    messages,
    signal,
    emit,
    emitReasoning,
    fetch: fetcher = globalThis.fetch,
    parseChunk,
    stallTimeout = 0,
  } = options
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    ...headers,
  }
  const url = `${baseURL.replace(/\/+$/, '')}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  if (!fetcher) {
    throw new Error('fetch is not available in current environment')
  }

  const inner = new AbortController()
  const forwardAbort = () => inner.abort()
  if (signal?.aborted) {
    inner.abort()
  }
  signal?.addEventListener('abort', forwardAbort, { once: true })

  let stalled = false
  // 每收到一个增量就重新计时，休眠或网络切换导致长时间无数据时主动中断并交由上层重试
  const { start: startStallTimer, stop: stopStallTimer } = useTimeoutFn(() => {
    stalled = true
    inner.abort()
  }, stallTimeout, { immediate: false })
  const armStall = () => {
    if (stallTimeout <= 0 || inner.signal.aborted) {
      return
    }
    startStallTimer()
  }

  const write = (chunk: LLMChunk) => {
    armStall()
    if (chunk.content) {
      emit(chunk.content)
    }
    if (chunk.reasoning) {
      emitReasoning?.(chunk.reasoning)
    }
  }

  try {
    armStall()
    const response = await fetcher(url, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify({
        ...body,
        model,
        messages,
        stream: true,
      }),
      signal: inner.signal,
    })
    if (!response.ok) {
      const detail = await response.text()
      throw new LLMResponseError(response.status, detail)
    }
    const contentType = response.headers.get('content-type') ?? ''
    if (response.body && !contentType.includes('application/json')) {
      await readStream(response.body, parseChunk, write)
    }
    else {
      consumeText(await response.text(), parseChunk, write)
    }
  }
  catch (error) {
    if (stalled && !signal?.aborted) {
      throw new Error(`LLM stream stalled for ${stallTimeout}ms`)
    }
    throw error
  }
  finally {
    stopStallTimer()
    signal?.removeEventListener('abort', forwardAbort)
  }
}

/**
 * 发起一次流式 LLM 请求
 * 兼容 OpenAI Chat Completions 协议，负责地址拼接、请求头/请求体组装与 SSE 分片解析，
 * 并通过 emit 回调实时返回正文增量、通过可选的 emitReasoning 回调返回思考/推理增量；请求失败时抛出 Error。
 * 配置 `retry` 与 `stallTimeout` 后，浏览器休眠、系统挂起或网络切换导致的流中断会自动重试
 *
 * @param options 流式请求配置
 *
 * @example
 * ```ts
 * const controller = new AbortController()
 *
 * await streamLLM({
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o-mini',
 *   messages: [{ role: 'user', content: '你好' }],
 *   signal: controller.signal,
 *   emit: delta => console.log('正文:', delta),
 * })
 * ```
 *
 * @example
 * ```ts
 * // 同时接收推理过程与正文
 * await streamLLM({
 *   baseURL: 'https://api.deepseek.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'deepseek-reasoner',
 *   messages: [{ role: 'user', content: '9.11 和 9.8 哪个大？' }],
 *   emit: delta => console.log('正文:', delta),
 *   emitReasoning: delta => console.log('思考:', delta),
 * })
 * ```
 *
 * @example
 * ```ts
 * // 流中断自动重试，并在重试前清空已累积的内容
 * await streamLLM({
 *   apiKey: 'sk-xxx',
 *   messages: [{ role: 'user', content: '写一篇长文' }],
 *   retry: 2,
 *   stallTimeout: 30_000,
 *   onRetry: () => resetBuffers(),
 *   emit: delta => (buffer += delta),
 * })
 * ```
 */
export async function streamLLM(options: StreamLLMOptions): Promise<void> {
  const { retry = 0, retryDelay = 1000, onRetry } = options
  const attempts = Math.max(0, retry)
  for (let attempt = 0; ; attempt++) {
    try {
      await streamOnce(options)
      return
    }
    catch (error) {
      const reason = error instanceof Error ? error : new Error(String(error))
      const aborted = !!options.signal?.aborted
      // 4xx 属于请求本身有问题，重试无意义
      const retryable = !aborted
        && attempt < attempts
        && !(reason instanceof LLMResponseError && reason.status < 500)
      if (!retryable) {
        throw reason
      }
      onRetry?.(reason, attempt + 1)
      await promiseTimeout(Math.max(0, retryDelay))
      if (options.signal?.aborted) {
        throw reason
      }
    }
  }
}

/**
 * 流式 LLM 请求器
 * 基于原生 fetch 封装的流式对话组合式函数，兼容 OpenAI Chat Completions 协议，
 * 支持 SSE 流式增量输出、思考/推理过程输出、中断请求、重置对话以及自定义分片解析
 *
 * @param options 请求配置选项
 * @returns 对话状态、请求方法以及事件钩子
 *
 * @example
 * ```ts
 * // 基本用法
 * const { content, loading, send } = useLLM({
 *   apiKey: 'sk-xxx',
 *   model: 'gpt-4o-mini',
 * })
 *
 * await send('用一句话介绍 Vue3')
 * ```
 *
 * @example
 * ```ts
 * // 指定服务商并自定义请求体
 * const { content, send } = useLLM({
 *   baseURL: 'https://api.deepseek.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'deepseek-chat',
 *   body: { temperature: 0.7 },
 * })
 *
 * send([
 *   { role: 'system', content: '你是一个前端专家' },
 *   { role: 'user', content: '解释一下响应式原理' },
 * ])
 * ```
 *
 * @example
 * ```ts
 * // 中断请求与监听分片
 * const { loading, content, send, abort, onChunk, onDone, onError } = useLLM()
 *
 * onChunk((delta, full) => console.log('增量:', delta, '累计:', full))
 * onDone(full => console.log('完成:', full))
 * onError(err => console.error('失败:', err))
 *
 * send('写一首关于秋天的短诗')
 * abort()
 * ```
 *
 * @example
 * ```ts
 * // 接收思考过程（如 deepseek-reasoner、GLM-Z1 等推理模型）
 * const { content, reasoning, send, onReasoning } = useLLM({
 *   baseURL: 'https://api.deepseek.com/v1',
 *   apiKey: 'sk-xxx',
 *   model: 'deepseek-reasoner',
 * })
 *
 * onReasoning((delta, full) => console.log('思考:', delta, '累计:', full))
 *
 * await send('9.11 和 9.8 哪个大？')
 * console.log(reasoning.value, content.value)
 * ```
 *
 * @example
 * ```ts
 * // 非流式响应或自定义协议：从分片中同时返回正文与推理
 * const { content, reasoning, send } = useLLM({
 *   parseChunk: (data) => {
 *     const delta = (data as any)?.choices?.[0]?.delta ?? {}
 *     return { content: delta.content, reasoning: delta.reasoning_content }
 *   },
 * })
 * ```
 *
 * @example
 * ```ts
 * // 持久化对话记录，并在刷新后恢复
 * const { messages, send } = useLLM({
 *   apiKey: 'sk-xxx',
 *   storage: 'localStorage',
 *   storageKey: '__USE_LLM__',
 * })
 *
 * await send('你好')
 * console.log(messages.value)
 * ```
 */
export function useLLM(options?: UseLLMOptions): UseLLMReturns {
  const {
    baseURL = 'https://api.openai.com/v1',
    endpoint = '/chat/completions',
    apiKey = '',
    model = 'gpt-4o-mini',
    headers = {},
    body = {},
    messages: initialMessages = [],
    storageKey = '__USE_LLM__',
    retry = 1,
    retryDelay = 1_000,
    stallTimeout = 30_000,
    parseChunk,
  } = options ?? {}
  const fetcher = options?.fetch ?? globalThis.fetch
  const storage = resolveStorage(options?.storage ?? 'localStorage')

  const messages: Ref<LLMMessage[]> = ref(initialMessages.map(message => ({ ...message })))
  const content: Ref<string> = ref('')
  const reasoning: Ref<string> = ref('')
  const loading: Ref<boolean> = ref(false)
  const completed: Ref<boolean> = ref(false)
  const error: Ref<Error | null> = ref(null)
  const controller: ShallowRef<AbortController | null> = shallowRef(null)

  const onChunkEvent = createEventHook<[delta: string, content: string, reasoning: string]>()
  const onReasoningEvent = createEventHook<[delta: string, reasoning: string]>()
  const onDoneEvent = createEventHook<[content: string]>()
  const onErrorEvent = createEventHook<[error: Error]>()

  let requestId = 0
  let hydrated = false
  // 落盘做 300ms 防抖，交给 @vueuse/core 管理定时器与清理
  const persistDebounced = useDebounceFn(() => write(), 300)

  function restore(raw: string | null | undefined) {
    if (!raw) {
      return false
    }
    try {
      const data = JSON.parse(raw) as { messages?: unknown }
      const list = normalizeStoredMessages(data.messages)
      if (!list || !list.length) {
        return false
      }
      messages.value = list
      for (let index = list.length - 1; index >= 0; index--) {
        const message = list[index]!
        if (message.role === 'assistant') {
          content.value = message.content
          reasoning.value = message.reasoning ?? ''
          break
        }
      }
      return true
    }
    catch {
      return false
    }
  }

  function snapshot() {
    return JSON.stringify({
      version: 1,
      messages: messages.value.filter(message => message.role !== 'assistant' || message.content || message.reasoning),
    })
  }

  function write() {
    if (!storage || !hydrated) {
      return
    }
    try {
      const result = storage.setItem(storageKey, snapshot())
      if (isPromise(result)) {
        result.catch(() => {})
      }
    }
    catch {}
  }

  function persist() {
    if (!storage || !hydrated) {
      return
    }
    persistDebounced()
  }

  function hydrate() {
    if (!storage) {
      hydrated = true
      return
    }
    try {
      const raw = storage.getItem(storageKey)
      if (isPromise<string | null>(raw)) {
        raw
          .then((value) => {
            restore(value)
            hydrated = true
          })
          .catch(() => {
            hydrated = true
          })
        return
      }
      restore(raw)
      hydrated = true
    }
    catch {
      hydrated = true
    }
  }

  /**
   * 发送对话请求
   * 将输入追加到对话记录后发起流式请求，正文增量实时写入 content，思考/推理增量实时写入 reasoning
   *
   * @param input 用户输入的文本、单条消息或多条消息
   * @param overrides 本次请求的配置覆盖项
   * @returns 请求完成的 Promise
   *
   * @example
   * ```ts
   * const { send } = useLLM({ apiKey: 'sk-xxx' })
   *
   * await send('你好')
   * await send({ role: 'user', content: '继续' })
   * await send([{ role: 'user', content: '换个话题' }], { model: 'gpt-4o' })
   * ```
   */
  async function send(input: string | LLMMessage | LLMMessage[], overrides?: Partial<LLMRequestOptions>) {
    const currentId = ++requestId
    if (loading.value) {
      abort()
    }

    const request = overrides ?? {}
    const inputs: LLMMessage[] = typeof input === 'string'
      ? [{ role: 'user', content: input }]
      : Array.isArray(input) ? input : [input]

    messages.value.push(...inputs.map(message => ({ ...message })))
    const assistantIndex = messages.value.push({ role: 'assistant', content: '', reasoning: '' }) - 1
    const assistant = messages.value[assistantIndex]
    const payloadMessages = messages.value
      .slice(0, -1)
      .map(message => ({ role: message.role, content: message.content }))
    const emit = (delta: string) => {
      if (currentId !== requestId) {
        return
      }
      content.value += delta
      if (assistant) {
        assistant.content += delta
      }
      onChunkEvent.trigger(delta, content.value, reasoning.value)
    }
    const emitReasoning = (delta: string) => {
      if (currentId !== requestId) {
        return
      }
      reasoning.value += delta
      if (assistant) {
        assistant.reasoning = (assistant.reasoning ?? '') + delta
      }
      onReasoningEvent.trigger(delta, reasoning.value)
    }

    content.value = ''
    reasoning.value = ''
    error.value = null
    completed.value = false
    loading.value = true

    const abortController = new AbortController()
    controller.value = abortController

    try {
      await streamLLM({
        baseURL: request.baseURL ?? baseURL,
        endpoint: request.endpoint ?? endpoint,
        apiKey: request.apiKey ?? apiKey,
        model: request.model ?? model,
        headers: { ...headers, ...request.headers },
        body: { ...body, ...request.body },
        messages: payloadMessages,
        fetch: fetcher,
        parseChunk,
        signal: abortController.signal,
        emit,
        emitReasoning,
        retry,
        retryDelay,
        stallTimeout,
        onRetry: () => {
          // 重新生成会从零开始输出，先清空已累积的正文与推理
          content.value = ''
          reasoning.value = ''
          if (assistant) {
            assistant.content = ''
            assistant.reasoning = ''
          }
        },
      })
      if (currentId === requestId) {
        completed.value = true
        onDoneEvent.trigger(content.value)
      }
    }
    catch (err) {
      if (!abortController.signal.aborted && currentId === requestId) {
        const reason = err instanceof Error ? err : new Error(String(err))
        error.value = reason
        onErrorEvent.trigger(reason)
      }
    }
    finally {
      const index = assistant ? messages.value.indexOf(assistant) : -1
      if (assistant && index !== -1 && !assistant.content && !assistant.reasoning) {
        messages.value.splice(index, 1)
      }
      if (currentId === requestId) {
        loading.value = false
        controller.value = null
      }
    }
  }

  /**
   * 中断当前请求
   * 调用后流式读取会被终止，已输出的内容会保留
   *
   * @example
   * ```ts
   * const { send, abort } = useLLM({ apiKey: 'sk-xxx' })
   *
   * send('写一段很长的文本')
   * abort()
   * ```
   */
  function abort() {
    controller.value?.abort()
    controller.value = null
  }

  /**
   * 重置对话
   * 中断当前请求并清空对话记录、输出内容、错误与完成状态，持久化内容会同步覆盖为初始消息
   *
   * @example
   * ```ts
   * const { send, reset } = useLLM({ apiKey: 'sk-xxx', messages: [{ role: 'system', content: '你是助手' }] })
   *
   * await send('你好')
   * reset()
   * ```
   */
  function reset() {
    abort()
    messages.value = initialMessages.map(message => ({ ...message }))
    content.value = ''
    reasoning.value = ''
    error.value = null
    completed.value = false
  }

  hydrate()
  watch(messages, persist, { deep: true })

  tryOnScopeDispose(() => {
    abort()
    if (persistDebounced.isPending) {
      persistDebounced.flush()
    }
  })

  return {
    messages,
    content,
    reasoning,
    loading,
    completed,
    error,
    controller,
    send,
    abort,
    reset,
    onChunk: onChunkEvent.on,
    onReasoning: onReasoningEvent.on,
    onDone: onDoneEvent.on,
    onError: onErrorEvent.on,
  }
}

/**
 * useLLM 函数的返回类型
 * 包含对话记录、流式输出内容、思考/推理内容、请求状态、控制方法与事件钩子
 * @example
 * const llm: UseLLMReturns = useLLM({ apiKey: 'sk-xxx' })
 */
export type UseLLMReturns = {
  /** 对话记录 */
  messages: Ref<LLMMessage[]>
  /** 流式输出的正文内容 */
  content: Ref<string>
  /** 流式输出的思考/推理内容 */
  reasoning: Ref<string>
  /** 是否正在请求中 */
  loading: Ref<boolean>
  /** 是否已完成本次请求 */
  completed: Ref<boolean>
  /** 请求错误 */
  error: Ref<Error | null>
  /** 当前请求的中断控制器 */
  controller: ShallowRef<AbortController | null>
  /** 发送对话请求 */
  send: (input: string | LLMMessage | LLMMessage[], overrides?: Partial<LLMRequestOptions>) => Promise<void>
  /** 中断当前请求 */
  abort: () => void
  /** 重置对话 */
  reset: () => void
  /** 正文与推理增量事件 */
  onChunk: EventHookOn<[delta: string, content: string, reasoning: string]>
  /** 思考/推理增量事件 */
  onReasoning: EventHookOn<[delta: string, reasoning: string]>
  /** 请求完成事件 */
  onDone: EventHookOn<[content: string]>
  /** 请求失败事件 */
  onError: EventHookOn<[error: Error]>
}

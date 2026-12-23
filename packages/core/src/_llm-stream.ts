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
 * 自定义分片解析函数
 * 返回字符串视为正文增量，返回 LLMChunk 可同时给出正文与推理增量，返回空值表示跳过
 */
export type ParseChunk = (data: unknown, raw: string) => string | LLMChunk | undefined | null

/**
 * 读取非空字符串，其余情况返回 undefined
 * @param value 待读取的值
 * @returns 非空字符串或 undefined
 * @example
 * readString('abc') // 'abc'
 * readString('') // undefined
 */
export function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

/**
 * 从 OpenAI / DeepSeek / Ollama / Anthropic 等常见分片结构里提取增量内容
 * @param data 解析后的分片数据
 * @returns 正文与推理增量
 * @example
 * extractChunk({ choices: [{ delta: { content: '你好' } }] }) // { content: '你好' }
 */
export function extractChunk(data: unknown): LLMChunk {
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

/**
 * 把自定义解析函数的返回值规整为 LLMChunk
 * @param result 解析函数返回值
 * @returns 规整后的分片内容
 * @example
 * normalizeChunk('hi') // { content: 'hi' }
 */
export function normalizeChunk(result: string | LLMChunk | undefined | null): LLMChunk {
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

/**
 * 处理单条 SSE 数据负载
 * @param payload 数据负载（不含 `data:` 前缀）
 * @param parseChunk 自定义解析函数
 * @param write 增量写出回调
 * @returns 是否为流结束标记 `[DONE]`
 * @example
 * applyPayload('[DONE]', undefined, () => {}) // true
 */
export function applyPayload(payload: string, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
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

/**
 * 处理单行 SSE 文本
 * 跳过空行、注释行，兼容带或不带 `data:` 前缀的行
 * @param line 单行文本
 * @param parseChunk 自定义解析函数
 * @param write 增量写出回调
 * @returns 是否为流结束标记
 * @example
 * consumeLine('data: {"choices":[{"delta":{"content":"你"}}]}', undefined, console.log)
 */
export function consumeLine(line: string, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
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

/**
 * 处理一段可能包含多行的 SSE 文本
 * @param text 文本片段
 * @param parseChunk 自定义解析函数
 * @param write 增量写出回调
 * @example
 * consumeText('data: {"content":"你好"}\n', undefined, console.log)
 */
export function consumeText(text: string, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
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

/**
 * 逐块读取流并按行解析
 * 支持跨块的半行数据，遇到 `[DONE]` 立即结束并释放读取器
 * @param stream 响应体流
 * @param parseChunk 自定义解析函数
 * @param write 增量写出回调
 * @example
 * await readStream(response.body!, undefined, chunk => console.log(chunk.content))
 */
export async function readStream(stream: ReadableStream<Uint8Array>, parseChunk: ParseChunk | undefined, write: (chunk: LLMChunk) => void) {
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

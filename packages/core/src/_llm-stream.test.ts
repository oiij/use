import type { LLMChunk } from './_llm-stream'
import { describe, expect, it } from 'vitest'
import { consumeLine, consumeText, extractChunk, normalizeChunk, readStream } from './_llm-stream'

function collect() {
  const chunks: LLMChunk[] = []
  return { chunks, write: (chunk: LLMChunk) => chunks.push(chunk) }
}

function streamOf(parts: string[]) {
  const encoder = new TextEncoder()
  let index = 0
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index < parts.length) {
        controller.enqueue(encoder.encode(parts[index]!))
        index += 1
        return
      }
      controller.close()
    },
  })
}

describe('extractChunk', () => {
  it('解析 OpenAI 兼容结构与纯文本', () => {
    expect(extractChunk('hi')).toEqual({ content: 'hi' })
    expect(extractChunk({ choices: [{ delta: { content: '你' } }] })).toEqual({ content: '你' })
    expect(extractChunk({ choices: [{ delta: { reasoning_content: '想' } }] })).toEqual({ content: undefined, reasoning: '想' })
    expect(extractChunk({ choices: [{ message: { reasoning: '想', content: '好' } }] })).toEqual({ content: '好', reasoning: '想' })
  })

  it('解析 Anthropic 与 Responses API 事件', () => {
    expect(extractChunk({ type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: '推理' } })).toEqual({ reasoning: '推理' })
    expect(extractChunk({ type: 'content_block_delta', delta: { type: 'text_delta', text: '正文' } })).toEqual({ content: '正文' })
    expect(extractChunk({ type: 'response.reasoning_summary_text.delta', delta: '思考' })).toEqual({ reasoning: '思考' })
    expect(extractChunk({ type: 'response.output_text.delta', delta: '回答' })).toEqual({ content: '回答' })
  })

  it('无法识别的数据返回空对象', () => {
    expect(extractChunk(null)).toEqual({})
    expect(extractChunk({ foo: 1 })).toEqual({ content: undefined, reasoning: undefined })
  })
})

describe('normalizeChunk', () => {
  it('字符串视为正文，空值视为空分片', () => {
    expect(normalizeChunk('hi')).toEqual({ content: 'hi' })
    expect(normalizeChunk(null)).toEqual({})
    expect(normalizeChunk({ content: '', reasoning: 'r' })).toEqual({ content: undefined, reasoning: 'r' })
  })
})

describe('consumeLine / consumeText', () => {
  it('跳过空行、注释行与缺少负载的 data 行', () => {
    const { chunks, write } = collect()
    expect(consumeLine('', undefined, write)).toBe(false)
    expect(consumeLine(': keep-alive', undefined, write)).toBe(false)
    expect(consumeLine('data:', undefined, write)).toBe(false)
    expect(chunks).toHaveLength(0)
  })

  it('兼容带与不带 data: 前缀的负载，并在 [DONE] 处返回 true', () => {
    const { chunks, write } = collect()
    expect(consumeLine('data: {"choices":[{"delta":{"content":"你"}}]}', undefined, write)).toBe(false)
    expect(consumeLine('{"choices":[{"delta":{"content":"好"}}]}', undefined, write)).toBe(false)
    expect(consumeLine('data: [DONE]', undefined, write)).toBe(true)
    expect(chunks).toEqual([{ content: '你' }, { content: '好' }])
  })

  it('自定义解析函数优先于默认解析', () => {
    const { chunks, write } = collect()
    consumeLine('data: whatever', data => ({ content: `p:${String(data)}`, reasoning: 'r' }), write)
    expect(chunks).toEqual([{ content: 'p:whatever', reasoning: 'r' }])
  })

  it('多行文本按行依次消费', () => {
    const { chunks, write } = collect()
    consumeText('data: {"choices":[{"delta":{"content":"a"}}]}\ndata: {"choices":[{"delta":{"content":"b"}}]}\n', undefined, write)
    expect(chunks).toEqual([{ content: 'a' }, { content: 'b' }])
  })
})

describe('readStream', () => {
  it('跨块拼接半行数据，遇到 [DONE] 后不再解析后续内容', async () => {
    const { chunks, write } = collect()
    const stream = streamOf([
      'data: {"choices":[{"delta":{"cont',
      'ent":"你"}}]}\n',
      'data: [DONE]\n',
      'data: {"choices":[{"delta":{"content":"忽略"}}]}\n',
    ])

    await readStream(stream, undefined, write)

    expect(chunks).toEqual([{ content: '你' }])
  })

  it('流结束时补处理无换行结尾的残留负载', async () => {
    const { chunks, write } = collect()
    await readStream(streamOf(['data: {"choices":[{"delta":{"content":"尾"}}]}']), undefined, write)
    expect(chunks).toEqual([{ content: '尾' }])
  })
})

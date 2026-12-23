import { describe, expect, it, vi } from 'vitest'
import { effectScope, isReadonly } from 'vue'
import { useLLM } from './use-llm'

function sseResponse(chunks: string[]) {
  const body = `${chunks.map(chunk => `data: ${chunk}\n\n`).join('')}data: [DONE]\n\n`
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  })
}

function delta(content?: string, reasoning?: string) {
  return JSON.stringify({
    choices: [{
      delta: {
        ...(content ? { content } : {}),
        ...(reasoning ? { reasoning_content: reasoning } : {}),
      },
    }],
  })
}

function createLLM(options: Parameters<typeof useLLM>[0]) {
  const scope = effectScope()
  const api = scope.run(() => useLLM(options))!
  return { api, dispose: () => scope.stop() }
}

describe('useLLM', () => {
  it('把 SSE 分片拼成正文，并写入 assistant 消息', async () => {
    const fetcher = vi.fn().mockResolvedValue(sseResponse([
      delta('你'),
      delta('好'),
      delta(undefined, '思考中'),
    ]))

    const { api, dispose } = createLLM({ apiKey: 'sk-test', model: 'test-model', fetch: fetcher })

    await api.send('你好')

    expect(api.content.value).toBe('你好')
    expect(api.reasoning.value).toBe('思考中')
    expect(api.completed.value).toBe(true)
    expect(api.loading.value).toBe(false)
    expect(api.error.value).toBeNull()

    const roles = api.messages.value.map(message => message.role)
    expect(roles).toEqual(['user', 'assistant'])
    expect(api.messages.value[1]?.content).toBe('你好')
    expect(api.messages.value[1]?.reasoning).toBe('思考中')

    dispose()
  })

  it('请求体按配置拼接，并带上 Authorization', async () => {
    const fetcher = vi.fn().mockResolvedValue(sseResponse([delta('ok')]))
    const { api, dispose } = createLLM({
      apiKey: 'sk-test',
      model: 'test-model',
      baseURL: 'https://example.com/v1',
      fetch: fetcher,
    })

    await api.send('hi')

    const [url, init] = fetcher.mock.calls[0]!
    expect(String(url)).toBe('https://example.com/v1/chat/completions')
    expect(init?.method).toBe('POST')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer sk-test')
    expect(JSON.parse(String(init?.body))).toMatchObject({ model: 'test-model', stream: true })

    dispose()
  })

  it('非 2xx 响应写入 error，且不残留空的 assistant 消息', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('unauthorized', { status: 401 }))
    const { api, dispose } = createLLM({ apiKey: 'sk-test', model: 'test-model', fetch: fetcher })

    await api.send('你好')

    expect(api.error.value).toBeInstanceOf(Error)
    expect(api.completed.value).toBe(false)
    expect(api.loading.value).toBe(false)
    expect(api.messages.value.map(message => message.role)).toEqual(['user'])

    dispose()
  })

  it('abort 后保留已输出内容且不写入 error', async () => {
    const fetcher = vi.fn((_url: string, init: { signal: AbortSignal }) => new Promise<Response>((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    }))

    const { api, dispose } = createLLM({ apiKey: 'sk-test', model: 'test-model', fetch: fetcher as unknown as typeof fetch })

    const pending = api.send('你好')
    api.abort()
    await pending

    expect(api.error.value).toBeNull()
    expect(api.loading.value).toBe(false)

    dispose()
  })

  it('状态字段只读，messages 可写', () => {
    const { api, dispose } = createLLM({ fetch: vi.fn() as unknown as typeof fetch })

    expect(api.messages.value).toEqual([])
    expect(isReadonly(api.content)).toBe(true)
    expect(isReadonly(api.reasoning)).toBe(true)
    expect(isReadonly(api.loading)).toBe(true)
    expect(isReadonly(api.completed)).toBe(true)
    expect(isReadonly(api.messages)).toBe(false)

    dispose()
  })
})

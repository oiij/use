import { describe, expect, it } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useDataRequest } from './use-data-request'

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function createRequest(response: (params: Record<string, unknown>) => { list: { id: number }[], count: number }) {
  const calls: Record<string, unknown>[] = []
  const scope = effectScope()
  const request = scope.run(() => useDataRequest<Record<string, unknown>, { list: { id: number }[], count: number }, { id: number }>(
    (params: Record<string, unknown>) => {
      calls.push(params)
      return Promise.resolve(response(params))
    },
    { manual: true },
  ))!
  return { calls, request, scope }
}

describe('useDataRequest 分页收敛', () => {
  it('总数缩水后 page 被夹回 pageCount，并补拉正确页', async () => {
    const { calls, request, scope } = createRequest(params => params.page === 1
      ? { list: [{ id: 1 }], count: 5 }
      : { list: [], count: 5 })

    request.runParams({ page: 3 })
    await flush()
    await flush()

    expect(request.pagination.value.page).toBe(1)
    // 第二次请求是补拉出来的 page 1
    expect(calls.at(-1)?.page).toBe(1)
    scope.stop()
  })

  it('返回非空结果时只夹页码，不额外发请求（避免覆盖乐观更新）', async () => {
    const { calls, request, scope } = createRequest(() => ({ list: [{ id: 1 }], count: 5 }))

    request.runParams({ page: 3 })
    await flush()
    await flush()

    expect(request.pagination.value.page).toBe(1)
    expect(calls).toHaveLength(1)
    scope.stop()
  })

  it('page 小于 1 时归一到 1', async () => {
    const { request, scope } = createRequest(() => ({ list: [], count: 0 }))

    request.runParams({ page: 0 })
    await flush()

    expect(request.pagination.value.page).toBe(1)
    scope.stop()
  })

  it('补拉不会形成请求循环', async () => {
    const { calls, request, scope } = createRequest(() => ({ list: [], count: 5 }))

    request.runParams({ page: 3 })
    await flush()
    await flush()
    await flush()

    expect(calls.length).toBeLessThanOrEqual(2)
    scope.stop()
  })
})

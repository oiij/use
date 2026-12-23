import type { DataObject } from './use-data-request'
import { describe, expect, it } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useDataRequest } from './use-data-request'

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function createRequest(options: Record<string, unknown> = {}) {
  const calls: DataObject[] = []
  const scope = effectScope()
  const request = scope.run(() => useDataRequest<DataObject, DataObject, DataObject>(
    (params: DataObject) => {
      calls.push(params)
      // count 给足，避免页码收敛（page 超界）参与这些「参数合并」用例的断言
      return Promise.resolve({ list: [], count: 100 })
    },
    options,
  ))!
  return { calls, request, scope }
}

describe('useDataRequest getQuery', () => {
  it('manual 模式首次请求前 getQuery 返回默认参数种子', () => {
    const { request, scope } = createRequest({ defaultParams: { tenant: 't1' }, manual: true })

    expect(request.getQuery()).toEqual({ page: 1, pageSize: 10, tenant: 't1' })
    scope.stop()
  })

  it('manual 模式首次 runParams 会带上 defaultParams 与分页兜底', async () => {
    const { calls, request, scope } = createRequest({ defaultParams: { tenant: 't1' }, manual: true })

    request.runParams({ page: 2 })
    await flush()

    expect(calls[0]).toEqual({ page: 2, pageSize: 10, tenant: 't1' })
    expect(request.getQuery()).toEqual({ page: 2, pageSize: 10, tenant: 't1' })
    scope.stop()
  })

  it('非 manual 模式增量合并行为不变', async () => {
    const { calls, request, scope } = createRequest({ defaultParams: { tenant: 't1' } })
    await flush()

    request.runParams({ page: 2 })
    await flush()

    expect(calls.at(-1)).toEqual({ page: 2, pageSize: 10, tenant: 't1' })
    scope.stop()
  })
})

describe('useDataRequest setParams', () => {
  it('manual 模式首次请求前的增量会合并进 getQuery 并随首次请求发出', async () => {
    const { calls, request, scope } = createRequest({ defaultParams: { tenant: 't1' }, manual: true })

    request.setParams({ type: 'admin' })
    expect(request.getQuery()).toEqual({ page: 1, pageSize: 10, tenant: 't1', type: 'admin' })

    request.runParams({ page: 2 })
    await flush()

    expect(calls[0]).toEqual({ page: 2, pageSize: 10, tenant: 't1', type: 'admin' })
    scope.stop()
  })

  it('已有参数时原地合并，不发起请求', async () => {
    const { calls, request, scope } = createRequest({ defaultParams: { tenant: 't1' } })
    await flush()
    const before = calls.length

    request.setParams({ type: 'admin' })
    await flush()

    expect(calls.length).toBe(before)
    expect(request.getQuery()).toEqual({ page: 1, pageSize: 10, tenant: 't1', type: 'admin' })
    expect(request.params.value?.[0]).toEqual({ page: 1, pageSize: 10, tenant: 't1', type: 'admin' })
    scope.stop()
  })
})

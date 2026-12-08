import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

type PackageInfo = {
  name: string
  version: string
}

type Result = {
  name: string
  local: string
  remote: string | null
  error?: string
}

const CONCURRENCY = 6
const RETRIES = 1

const currentDir = dirname(fileURLToPath(import.meta.url))
const packagesDir = resolve(currentDir, '../packages')

const packages = readdirSync(packagesDir)
  .map(dir => resolve(packagesDir, dir, 'package.json'))
  .filter(file => existsSync(file))
  .map(file => JSON.parse(readFileSync(file, 'utf8')) as PackageInfo)

async function fetchRemoteVersion(name: string): Promise<string | null> {
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}/latest`
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
      if (response.status === 404)
        return null
      if (!response.ok)
        throw new Error(`HTTP ${response.status}`)
      const { version } = await response.json() as { version: string }
      return version
    }
    catch (error) {
      if (attempt === RETRIES)
        throw error
    }
  }
  return null
}

const results: Result[] = []
for (let i = 0; i < packages.length; i += CONCURRENCY) {
  const batch = packages.slice(i, i + CONCURRENCY)
  const batchResults = await Promise.all(batch.map(async (pkg): Promise<Result> => {
    try {
      return { name: pkg.name, local: pkg.version, remote: await fetchRemoteVersion(pkg.name) }
    }
    catch (error) {
      return {
        name: pkg.name,
        local: pkg.version,
        remote: null,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }))
  results.push(...batchResults)
}

function isDiff(item: Result): boolean {
  return item.remote !== null && item.remote !== item.local
}

results.sort((a, b) => Number(isDiff(b)) - Number(isDiff(a)))

console.table(results.map(item => ({
  name: item.name,
  local: item.local,
  npm: item.remote ?? '-',
  status: item.error ? `请求失败: ${item.error}` : item.remote === null ? '未发布' : item.remote === item.local ? '一致' : '版本不同',
})))

if (results.some(isDiff)) {
  process.exitCode = 1
}

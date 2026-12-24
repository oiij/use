#!/usr/bin/env node
/**
 * liquid-glass 的 vendored 文件同步工具（零依赖，Node 20+）。
 *
 *   node scripts/sync-upstream.mjs              报告每个 vendored 文件与上游的差异
 *   node scripts/sync-upstream.mjs --check      CI 用：清单登记的 syncedSha 与实际文件不符时报错
 *   node scripts/sync-upstream.mjs --diff <本地路径>   打印某个文件的完整差异
 *   node scripts/sync-upstream.mjs --write <本地路径>  用上游版本覆盖（state 必须是 stale/synced，forked 拒绝）
 *
 * 上游仓库是 React 站点，只有清单里登记的纯 TS 文件被 vendored；组件层是 Vue 重写，不参与同步。
 * 环境变量 LG_UPSTREAM_DIR 可指定已克隆的上游目录，默认克隆到系统临时目录。
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = join(PKG, 'vendor.manifest.json')
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const upstreamRoot = process.env.LG_UPSTREAM_DIR ?? join(tmpdir(), 'liquid-glass-upstream')

const args = process.argv.slice(2)
const flag = name => args.includes(name)
function value(name) {
  const at = args.indexOf(name)
  return at < 0 ? undefined : args[at + 1]
}

function git(cwd, ...rest) {
  return execFileSync('git', rest, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')

/** 把上游检出到 manifest 登记的 commit 上，返回上游仓库根目录。 */
function ensureUpstream() {
  const { repo, commit } = manifest.upstream
  if (!existsSync(join(upstreamRoot, '.git'))) {
    console.log(`克隆上游 ${repo} → ${upstreamRoot}`)
    execFileSync('git', ['clone', '--depth', '1', repo, upstreamRoot], { stdio: 'inherit' })
  }
  if (git(upstreamRoot, 'rev-parse', 'HEAD') !== commit) {
    console.log(`检出上游 ${commit.slice(0, 7)}`)
    try {
      git(upstreamRoot, 'fetch', '--depth', '1', 'origin', commit)
    }
    catch {
      // 已有该 commit，或远端拒绝按 sha 取：直接检出，由下面的 rev-parse 判定成败。
    }
    git(upstreamRoot, 'checkout', '--detach', commit)
  }
  return upstreamRoot
}

/** `git diff --no-index --numstat` 的一行：[新增, 删除]，不同则不为 null。 */
function numstat(before, after) {
  let out = ''
  try {
    out = git(PKG, 'diff', '--no-index', '--numstat', '--', before, after)
  }
  catch (e) {
    out = e.stdout?.toString?.() ?? ''
  }
  const [add, del] = (out.split('\n')[0] ?? '').split('\t')
  return add && del ? { add: Number(add), del: Number(del) } : null
}

const pad = (text, width) => String(text).padEnd(width)

function report() {
  const up = ensureUpstream()
  const rows = []
  for (const file of manifest.files) {
    const local = join(PKG, file.local)
    const upstream = join(up, manifest.upstream.root, file.upstream)
    if (!existsSync(local)) {
      rows.push({ name: file.local, state: 'MISSING', delta: '', note: '本地文件不存在' })
      continue
    }
    if (!existsSync(upstream)) {
      rows.push({ name: file.local, state: 'NO-UPSTREAM', delta: '', note: '上游已无此文件（被改名或删除）' })
      continue
    }
    const localSha = sha(local)
    const upSha = sha(upstream)
    const delta = numstat(local, upstream)
    const deltaText = delta ? `+${delta.add}/-${delta.del}` : '同'
    let state
    if (file.state === 'forked')
      state = 'FORKED'
    else if (localSha === upSha)
      state = 'SYNCED'
    else if (file.syncedSha && localSha === file.syncedSha)
      state = 'PATCHED' // 已同步，之后做过本地修补（类型断言、路径改写之外的手改），差异是登记的
    else if (file.syncedSha)
      state = 'LOCAL-EDIT' // 登记过基线，但文件在登记之后又被改过：要么登记，要么回退
    else
      state = 'BEHIND'
    rows.push({ name: file.local, state, delta: deltaText, note: file.note ?? '' })
  }
  const widths = { name: Math.max(...rows.map(r => r.name.length)), state: 11, delta: 9 }
  console.log(`\n上游 ${manifest.upstream.repo} @ ${manifest.upstream.commit.slice(0, 7)}（${manifest.upstream.release}）`)
  console.log('差异列：+ 上游新增行数 / - 本地独有行数\n')
  for (const r of rows)
    console.log(`${pad(r.name, widths.name)}  ${pad(r.state, widths.state)}  ${pad(r.delta, widths.delta)}  ${r.note}`)
  const behind = rows.filter(r => r.state === 'BEHIND').length
  const edited = rows.filter(r => r.state === 'LOCAL-EDIT').length
  const forked = rows.filter(r => r.state === 'FORKED' || r.state === 'NO-UPSTREAM').length
  const synced = rows.filter(r => r.state === 'SYNCED' || r.state === 'PATCHED').length
  console.log(`\n${rows.length} 个文件：${synced} 已同步（含本地补丁），${behind} 落后上游，${forked} 本地分叉，${edited} 有未登记的本地改动。\n`)
  return { rows, behind, edited }
}

function check() {
  const { edited, rows } = report()
  const broken = rows.filter(r => r.state === 'MISSING' || r.state === 'LOCAL-EDIT')
  if (edited || broken.length) {
    console.error('vendored 文件与清单登记不一致：改过它们就把 vendor.manifest.json 的 syncedSha 一起更新，或者用 --write 同步上游。')
    process.exit(1)
  }
  // 落后上游不算失败：那是待办的同步工作，不是错误。
  console.log('清单一致。')
}

function diff(name) {
  const up = ensureUpstream()
  const file = manifest.files.find(f => f.local === name || f.local.endsWith(`/${name}`))
  if (!file)
    throw new Error(`清单里没有 ${name}`)
  const upstream = join(up, manifest.upstream.root, file.upstream)
  try {
    // 与报告同一方向（本地在前、上游在后），这样 `+` 恒为「上游新增」、`-` 恒为「本地独有」。
    execFileSync('git', ['diff', '--no-index', '--', join(PKG, file.local), upstream], { cwd: PKG, stdio: 'inherit' })
  }
  catch {
    // 有差异时 git diff 退出码为 1，差异已直接打到终端。
  }
}

/** 把本地现状登记为基线：同步后做过本地修补（例如补齐 noUncheckedIndexedAccess 的断言）时用它收尾。 */
function pin(name) {
  const files = name ? manifest.files.filter(f => f.local === name || f.local.endsWith(`/${name}`)) : manifest.files
  if (!files.length)
    throw new Error(`清单里没有 ${name}`)
  for (const file of files) {
    const local = join(PKG, file.local)
    if (!existsSync(local))
      continue
    file.syncedSha = sha(local)
    if (file.state !== 'forked')
      file.state = 'synced'
    console.log(`${file.local} 登记为 synced（${file.syncedSha.slice(0, 12)}）`)
  }
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
}

function write(name) {
  const up = ensureUpstream()
  const file = manifest.files.find(f => f.local === name || f.local.endsWith(`/${name}`))
  if (!file)
    throw new Error(`清单里没有 ${name}`)
  if (file.state === 'forked')
    throw new Error(`${file.local} 是本地分叉（${file.note}）：必须三方合并，不能整文件覆盖。`)
  const upstream = join(up, manifest.upstream.root, file.upstream)
  // 上游的同目录 import 在包里换了位置，按清单登记的映射改写，路径差异不算本地改动。
  let text = readFileSync(upstream, 'utf8')
  for (const [from, to] of Object.entries(manifest.upstream.importRewrites ?? {}))
    text = text.split(from).join(to)
  writeFileSync(join(PKG, file.local), text)
  file.state = 'synced'
  file.syncedSha = sha(join(PKG, file.local))
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`${file.local} 已取上游版本，清单登记为 synced（${file.syncedSha.slice(0, 12)}）。`)
}

if (flag('--help') || flag('-h')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 14).join('\n').replace(/^ \* ?/gm, ''))
}
else if (flag('--check')) {
  check()
}
else if (flag('--diff')) {
  diff(value('--diff') ?? '')
}
else if (flag('--write')) {
  write(value('--write') ?? '')
}
else if (flag('--pin')) {
  pin(value('--pin'))
}
else {
  report()
}

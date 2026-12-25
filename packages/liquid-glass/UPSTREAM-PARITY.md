# 上游对照存档（本地 ↔ bilalgursen/liquid-glass v4.0.3）

这份文件记录**本地 `packages/liquid-glass` 与上游逐文件、逐语义的对照结论**，用于回答三件事：

1. 上游这块是怎么写的？
2. 本地是照抄、主动替换，还是没做？
3. 差异的根因是什么、属于必修还是留档？

> 规矩：**引擎严格对标上游，本地只做组件适配**；差异必须区分方向（本地主动改 / 上游有本地缺 / 只是语言适配）；只在用户明确要求时提交推送。

## 基准

| 项 | 值 |
| --- | --- |
| 上游仓库 | `https://github.com/bilalgursen/liquid-glass` |
| 版本 / commit | `v4.0.3` / `38ed8b9b2792e80cc6878230f395318a9c1d4d61`（2026-12-24） |
| 上游源码根 | `src/components/liquid-glass` |
| 本地包根 | `packages/liquid-glass/src` |
| 本地克隆（供对照） | `%TEMP%\lg-upstream`（工作区干净，HEAD = 38ed8b9） |
| 机器记录 | `vendor.manifest.json`（vendored 条目 + `syncedSha`） |

注意：`docs/`、`.vitepress/`、`routes/`、`perf/` 不在对照范围（上游站点与压测宿主，本地不移植）。

## 方法与核对深度

分六批，按「核心 → 玻璃层 → 波 → 浮层 → 控件 → 其余」推进。每个文件按下列深度之一标注：

- **A**：逐 hunk / 逐段读完，差异行全部归因（可直接据此判断是否必修）。
- **B**：公开面（props / 事件 / 常量 / 导出）+ 关键分支对照，实现细节未逐行读。
- **C**：只有文件级度量（行数、numstat），语义待核。

度量方式：`Measure-Object -Line` 取行数、`git diff --no-index --numstat` 取增删行，两侧同名常量用脚本抽取后比对字面值。

## 文件级度量总表（第一批跑出）

| 本地文件 | 本地行 | 上游行 | + | - | 上游对应 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| `engine/engine.ts` | 4057 | 4034 | 115 | 26 | `engine.ts` | synced + 补丁 |
| `engine/dom-snapshot.ts` | 1015 | 1015 | 18 | 18 | `dom-snapshot.ts` | synced |
| `controls/glass/draw.ts` | 101 | 101 | — | — | `controls/glass/draw.ts` | 完全一致 |
| `controls/glass/physics.ts` | 141 | 141 | — | — | `controls/glass/physics.ts` | 完全一致 |
| `controls/glass/tokens.ts` | 43 | 43 | — | — | `controls/glass/tokens.ts` | 完全一致 |
| `controls/glass/runtime.ts` | 914 | 854 | 91 | 30 | `controls/glass/runtime.ts` | forked（双画布） |
| `controls/useGlassCanvas.ts` | 91 | 47 | 85 | 41 | `controls/glass/useGlassCanvas.ts` | Vue 化 |
| `internal/glass-adapt.ts` | 220 | 157 | 112 | 48 | `glass-adapt.ts` | patched |
| `sweep/glass-gather.ts` | 668 | 636 | 40 | 6 | `glass-gather.ts` | synced + 补丁 |
| `sweep/glass-sweep.ts` | 1700 | 1634 | 78 | 10 | `glass-sweep.ts` | forked |
| `sweep/glass-wave-model.ts` | 730 | 730 | — | — | `glass-wave-model.ts` | 完全一致 |
| `sweep/glass-wave-renderer.ts` | 909 | 899 | 13 | 2 | `glass-wave-renderer.ts` | synced + 补丁 |
| `components/glass-layer/glass-layer-core.ts` | 1448 | 1485 | 524 | 566 | `glass-layer.tsx` | forked（手工移植） |
| `components/glass-layer/glass-surface.ts` | 156 | 132 | 100 | 76 | `glass-surface.tsx` | forked（Vue 化） |
| `components/glass-tab-bar/glass-tab-bar-motion.ts` | 308 | 300 | 11 | 3 | `glass-tab-bar-motion.ts` | synced + 2 处适配 |

## 批 1：核心层（A 级）

### `engine/engine.ts`（115 / 26）

上游怎么做：单文件 WebGL2 引擎，`createEngine()` 建一台，`getGlassEngine()` 取用；监听直接挂在 `window` / `documentElement`；`faceFinish` 只有加法光泽。

本地是否主动替换：**是，且全部是生命周期与宿主适配，没有改渲染语义**。逐 hunk 归因：

| 差异 | 根因 | 必修？ |
| --- | --- | --- |
| `// @ts-nocheck` 首行 | 上游此文件本就跳过类型检查（vendored 原样），本地沿用 | 否 |
| `GlassEngine.dispose()` 新增 | HMR / SPA 换页要拆引擎，否则监听与 GL 上下文累积 | 否（必需） |
| 全部 `window` / `documentElement` / `matchMedia` 监听改挂 `AbortController.signal` | `dispose()` 一次摘干净 | 否 |
| 两个 `MutationObserver` 具名（`themeWatch` / `scopedThemeWatch`）、`resize` 监听 | 同上，可 `disconnect` | 否 |
| `surfaceColorOf()` 读 `--lg-surface` | 渐变 / 背景图容器没有 `backgroundColor`，会一路穿到页面底色，玻璃最外 1px 压出白线 | 否（本地补丁，已被 face 侧复用） |
| `webglcontextlost` → `preventDefault` + `orphanViews = new Set(views)` | 不 `preventDefault` 浏览器收一次就停发上下文 | 否（P0 已修） |
| `webglcontextrestored` → 新建引擎并 `add` 回原 views | 上下文恢复后 program / 纹理作废，只能换引擎 | 否 |
| `faceFinish` 里的压暗注释块 | 历史上把背光侧压暗 34%，玻璃一大就成了又宽又硬灰带，**已回退成上游原样**，只留说明 | 否 |

结论：除上表外与上游逐行一致；无「上游有、本地缺」项。

### `engine/dom-snapshot.ts`（18 / 18）

差异全部是 `noUncheckedIndexedAccess` 下的非空断言（`tokens[len-1]!`、`list[0]![0]`、`gradient[3]!`、`deferred[i]!.element`、`sides[0]!.line` 等），另有一处 `inset[1]!` 解构默认值 `sides = ''`。**零逻辑差异**。

### `controls/glass/{draw,physics,tokens}.ts`、`sweep/glass-wave-model.ts`

`git diff --no-index --numstat` 无输出 → **逐字节一致**。

### `controls/glass/runtime.ts`（+91 / -30，forks）

上游怎么做：一张画布，`bakeGlass` 采页面、`uBg` 单纹理；主题从 `documentElement` 判定。

本地是否主动替换：**是，双画布改造**。

| 差异 | 根因 |
| --- | --- |
| `ownCanvas` / `pageCanvas` 双画布，`uOwn` 采样 | 控件自绘层只供透镜内采样，镜片外保留透明让真实页面透出（透镜放大条内内容的需求） |
| 新增 `backdrop(ctx)` 选项 | 页面拷贝作为可选层 |
| `resolveGlassTheme(el)` 替代上游的主题判定 | 支持 `data-theme` 作用域与 `--lg-*` token |
| `refreshAll` | 主题切换 / 滚动 / 缩放后统一重拍 |
| `GONE_AFTER` / `onGone` | 上下文迟迟不回时退回 CSS 外观 |
| `UNIFORMS` 具名表 + `pow(abs())`、`sdfSlope` `dot>0` 守卫、v3 注释块 | 上游 3 处 GLSL 未定义行为守卫 + `noUncheckedIndexedAccess` |

### `controls/useGlassCanvas.ts`（91 ↔ 47）

上游是 React hook（`useGlassCanvas` 建 `<canvas>` + 观察 `ResizeObserver` + `engine.add`）。本地是 Vue composable，多出 `useGlassCap.ts`（本地新文件，控件的「上下文丢失 → CSS 外观」上限计时）。属于**语言适配 + 上下文兜底**，无渲染差异。

### `internal/glass-adapt.ts`（+112 / -48，patched）

上游 `import type { GlassFace }` 直接用引擎类型；本地改用自足的 `GlassAdaptFace`（只含会被改写的字段）+ `GlassLevels`，并新增 `pickOnGlass()`（只读取版本，供 `--lg-on-glass` 使用）。算法与常量照上游，12 个单测保护。

### 上游有、本地不移植（核心层）

| 上游文件 | 行数 | 为什么不移植 |
| --- | --- | --- |
| `controls/glass/refractionMap.ts` | 85 | 它把折射烘成 `feDisplacementMap` 位图，供 CSS `backdrop-filter` 的折衷路线用；本地引擎直接做折射，全库无引用（上游仓库内也搜不到引用，属实验/备用件） |
| `controls/shared.ts` | 32 | React hooks（`useSyncedState` / `useElementSize` / `focusRing` / `Theme`），只被上游 `Checkbox` / `Switch` / `RangeSlider` 使用；本地这三个是 Vue 重写，等价能力已在组件内部实现 |

## 批 2：玻璃层（A 级）

### `components/glass-layer/glass-surface.ts` ↔ `glass-surface.tsx`

逐条比对常量字面值：`FROSTED`（frost 10、light/dark 四组 tone、shadow 四套）、`CLEAR`、`HYBRID`、`DEFAULT_SURFACE`、`labelsOn` 阈值（0.45 / 0.52 / 0.78）、`frameOf`、`faceOf` 的全部算式（`panel`、`range`、`made`、`bezel`、`pull`、`shadow` 插值）**全部一致**。

| 差异 | 方向 | 根因 |
| --- | --- | --- |
| React `createContext` → `provide/inject`（`provideGlassSurface` / `injectGlassSurface` / `useGlassSurface`） | 语言适配 | Vue 没有 context，语义等价 |
| 新增 `FACE_ROOM = 84` | 本地新增 | 与引擎 `FACE_REACH` 同值，磨砂面吸色半径；画布留不够就会被切成硬边 |
| 新增 `GlassFaceKind` 类型 | 本地新增 | 收口 `faceOf` 的参数口径 |
| `surfacedDark` 遇 `darkSurface='liquid'` 归一为 `null` | **本地主动改** | 上游会把这个值直接交给 `faceOf`，得到一块 frosted 面；本地按「`liquid` 不长面」处理。上游实际无人传该值，行为差只存在于非法输入 |

### `components/glass-layer/glass-layer-core.ts` ↔ `glass-layer.tsx`

上游怎么做：一个 React 组件（`useRef` + `useEffect` 建宿主、每帧 `drive` 读数），`GlassReveal` / `GlassSwap` / `GlassStyles` / `followGlass` / `stretchGlass` 同文件导出。

本地是否主动替换：**是，整体改写为「纯函数 + handle」**（`createGlassSurface(canvas, opts)` 返回 `GlassSurfaceHandle`），组件壳在 `GlassLayer.vue`。几何、弹簧、留白公式逐条照上游。

`vendor.manifest.json` 已记录的 5 条差异，本轮逐条验证成立：

1. `FACE_ROOM` 留白（`faceRoom` / `padBottom` / `aboveFor` 都把它算进 `Math.max`）。
2. ~~`frameRoom` 本地恒 `14`，上游 `fixedWidth ? 14 : 26`~~ —— **本轮实测更正：两边一致**，都是 `const frameRoom = !frame ? 0 : fixedWidth ? 14 : 26`（上游 L1047 / 本地 L973）。manifest 此处原描述有误，已同步改正。
3. `faceOf` 用当前高度 `h`，上游用 `restHeight ?? h`（本地无人传 `restHeight` 时等价）。
4. 背后压字：上游吃引擎回报的 `found.text`（`readPage` 里写 `found = { pinned, touched, loose, text, within }`），默认对无色 clear 玻璃（`covers`）生效；本地自采样 `textBehind`（500ms）+ `overLevel` 弹簧，且只在 `optics.overText` 打开时生效，`found` 里因此没有 `text` / `within`。
5. `OVER_TEXT.in/out`：上游 `14 / 7`，本地 `90 / 160` —— **不是同一单位**（上游给弹簧时间常数，本地给进/出的毫秒时长），数值不可直接比较。

**本轮新查出、manifest 未记的差异**：

| # | 差异 | 上游怎么做 | 本地怎么做 | 根因 | 影响 | 级别 |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | `stretchGlass` 少第四个参数 | `stretchGlass(host, sx, sy, most)`，`most` 是「最多拉伸多少」；`GlassTabBar` 传 `STRETCH = 0.18`，玻璃层据此算画布留白（`most` → `besideFor(most)` → `padX` / `pullRoom`） | `stretchGlass(host, sx, sy)`，`most` 改由 `PULL` 推导：`px===1&&py===1 ? 0 : max(w,h)<=PULL.smallUntil(72) ? PULL.smallStretchMax(0.2) : PULL.stretchMax(0.12)` | 本地引擎每帧 `stepPull` 会把 `view.pulled` 收回，本地另开 `stretchedOf` 通道接管，改签名时丢了 `most` | tab-bar 长边 > 72px 时留白按 **12%**，上游按 **18%**；`TAB_BAR.pull = 32px`，条宽 < 约 267px 时拉满即超过 12% → 玻璃边缘可能被画布裁掉 | **P1 已修**：签名改四参，`hand?.most` 优先，`GlassTabBar` 传 `STRETCH = 0.18` |
| D2 | `padBottom` 组合方式 | `Math.max(face ? faceRoom + face.shadow.y : !cast ? above : 阴影项 + beside, outward)` —— 有面时**只取面的那一项** | `Math.max(!cast ? above : 阴影项 + beside, outward, face ? faceRoom + face.shadow.y : 0, frameRoom)` —— 四项全部参与 `Math.max` | 本地把 face 分支并入统一取最大，并额外算 `frameRoom` | 有面的玻璃画布更高（多画 / 多上传），非视觉错误 | **P2 已修**：改回上游分支式（`!frame ? 0 : fixedWidth ? 14 : 26` 仍在，但只在无面/有阴影分支生效） |
| D3 | 重建依赖多一项 | `[material, backdrop, live, roomX, roomY, fixedWidth, except, trigger, disabled, swell, flash, pull]` | 同上 + `!!optics.frame` | 画布留白在创建时定死，`frame` 变化必须重建（上游靠调用方不动态改） | 本地更稳 | 否（本地主动改进，留档） |
| D4 | `found` 字段 | `{ pinned, touched, loose, text, within }` | `{ pinned, touched, loose }` | 同已知差异 4（自采样 overText） | 无（`text`/`within` 本地不用） | 否 |

其余逐常量比对：`GROW` / `GROW_WIDE` / `HOVER_*` / `PRESS_SCALE` / `PULSE*` / `SETTLE` / `NOD_AT` / `BUD` / `DROPLET_GAP` / `MAX_GROW_PX` / `READ_EVERY` / `OVER_TEXT.tint 0.85` / `blur 3` / `after 500` 等**值全部一致**；差异行集中在：Vue ref → 闭包变量、`tuneRef.current.x` → `opts.x`、`canvasRef` → `canvasEl`、`!` 断言。

### `GlassReveal.vue` / `GlassSwap.vue` / `glass-swap-item.ts` ↔ 上游同文件内组件

| 组件 | 上游怎么做 | 本地怎么做 | 判定 |
| --- | --- | --- | --- |
| `GlassReveal` | props `word: ReactNode` / `shown` / `keep`；`GLASS_REVEAL = 320ms cubic-bezier(0.4,0,0.6,1)`；`keep` 用 `max(var(--glass-open,0), shown?1:0)` 展开宽度；非 `keep` 用 grid 叠放 + `w-0` 占位 | 词改成 `#word` 插槽，图标是默认插槽；320ms 曲线同值（`glass-reveal.cssr.ts`）；`open` 的 `max()` 表达式、`calc(word*open)`、`w-0` 语义一致；测量用 `ResizeObserver` + `inlineBoxWidth()`（补 `padding`、`Math.ceil`） | 等价 + 3 处适配（插槽化、宽度取整补偿、CSS 走 cssr） |
| `GlassSwap` | `turn` 计数：首帧不播，内容变了才 `turn+1`；字符串/数字 → 逐字母 `data-glass-letter` + `--glass-c` + `sr-only` 原文；其它 → `data-glass-in` `inline-flex`；数组 → 逐项递归 | `glass-swap-item.ts` 同语义；`normalizeSlots()` 先去注释/布尔、数组摊平；`sameLook` 增加单元素数组解包与 `innerHTML` 比较 | 等价 + Vue 插槽归一 |
| `sameLook` | 只比 `type` / `key` / 非对象非函数的值；两个函数视为相同 | 同口径（函数对函数跳过、对象跳过），多比 `innerHTML` | 等价 |

## 批 3：波与聚集（A 级）

### `sweep/glass-gather.ts`（+40 / -6）

| 差异 | 根因 | 必修？ |
| --- | --- | --- |
| import 指到 `../engine/*` | 目录搬迁 | 否 |
| `UNIFORMS` 具名表 + `at: { readonly [K in UniformName]: … }` | `noUncheckedIndexedAccess` 下 `at[name]` 不再可能缺字段（上游用 `Record<string, …>`） | 否 |
| `IDLE_RELEASE = 15_000` + `armRelease()` | 浏览器上下文有数（桌面 16），gather 只在一两秒里真干活；闲置就 `WEBGL_lose_context` 交还，下次重建；正在跑（`running`）时不放 | 否（本地新增） |
| `webglcontextlost` → `preventDefault` | 让丢失可恢复 | 否（P0） |

其余（shader、`uKeep*`、span/reach、`drawDom` 用法）与上游一致。

### `sweep/glass-sweep.ts`（+78 / -10）

| 差异 | 根因 |
| --- | --- |
| `// @ts-nocheck` + 中文头注释 | vendored 原样、不参与本地风格 |
| import 指到 `../engine/*` | 目录搬迁 |
| 两处 `webglcontextlost` 加 `preventDefault` | 让丢失可恢复 |
| `IDLE_RELEASE` + `touchWave()` | 15s 无转场就把卷动层交还：先看 `[data-sweep-band]` 还在不在（在就再等一轮），放手时删画布、`pictures`、`style[data-sweep-cut]`，并 `renderer.release()` |
| `if (wave !== undefined) return wave` → `if (wave) { touchWave(); return wave }` 加 `if (wave === null) return null` | 配合「放手后 `wave` 回到 undefined」；`null` 仍表示「本页不支持」 |
| `curtail` | 转场途中再次按下：先把上一场收干净（画布、倾身、inert），再播新的；上游此时会直接降级成「什么都没播」 |
| `guard`（两处 `setTimeout(finish, … + 2_000)`） | 帧被节流/停住时波浪走不到结尾，`playing` 永久为真、之后每次 sweep 都被挡；到点强制收场 |
| `if (plain && phase === 'waiting')` 加花括号换行 | 纯格式 |
| 注释补 `aria-valuenow` 回退说明 | 代码两边一致（`getAttribute('data-glass-value') ?? getAttribute('aria-valuenow')`），上游注释滞后，本地注释已改准 |

上游 v4.0.3 已有的能力本地均已具备：`onLight` / `lightStyle` 浅色页波浪、`plain` 与 `AT_ONCE` 分流、`pullPage` 认 `[data-glass-value]`、边光从整条边铺开、canvas 尺寸幂等守卫、`warmSweep` 图标重拍、`focusout`。

### `sweep/glass-wave-renderer.ts`（+13 / -2）

新增 `release()`（`WEBGL_lose_context` 交还，缺扩展时静默）；两处 `!` 断言（`SCREEN_UNIFORMS[i]!`、`palette.colors[i]!`）。其余一致。

### `sweep/glass-wave-model.ts`

**逐字节一致**（numstat 无输出）。

## 批 4：浮层族（popup 为 A，其余为 B）

上游这一族是**组合式 API**（`@base-ui-components/react` 的 Menu / Popover），本地是 **Vue 组合式 + 单体 Root**。这是本包最大的一类「本地主动替换」，方向已定，不再回退。

| 项 | 上游怎么做 | 本地怎么做 | 判定 |
| --- | --- | --- | --- |
| `glass-popup.tsx`（1758） | `useGlassPopup({ matchWidth, opening, from, tempo, surface })` 返回 morph 对象；配 `GlassPopupSurface` / `GlassPopupAnchor` / `GlassPopupText` / `spellLabel` / `GlassPopupContext`；导出 `SURFACE_CARD` / `OVER_CENTER` / `OVER_EDGE` | `GlassPopup.vue` 把 hook 选项做成 props（`matchWidth/opening/from/tempo/surface` + `align/placement/sideOffset/over/defaultOpen/closeOnEscape/closeOnOutsidePress/autofocus/haspopup/contentClass/disabled`），morph 逻辑搬进 `popup-morph.ts`（1826），`surface` 走 `setSurface()` 热切；部件 `GlassPopupSurface/Anchor/Text/List` 齐备 | 语言适配；`surface` **已对齐**（默认 `hybrid`，`lensFor` 内出 `face`/`frame`） |
| popup 形状与曲线 | `X.mid` / `Y.mid` / `axis()` 采样，`rx/ry` 按缩放外扩，`itemRevealEnd(place) = min(place, LAST_STAGGERED_PLACE=7) * itemsGap + itemsFade` | 形状改为 body↔content 的 `lerp(body.cx, c.left + c.width/2, px)` 一族；`px/py` 用本地 `LEAD/FOLLOW` 幂曲线；入场时间改用上游同式 `itemRevealEnd`（三处：`--glass-items`、`arriving`、关闭回溯 `shown`） | 形状模型本地重写（B 级，需实机核）；入场节奏**已对齐上游** |
| `OVER_CENTER` / `OVER_EDGE` / `FACE_SPREAD = 56` | Tailwind data 属性类 + 常量 | 走 `glass-popup.cssr.ts` | 需逐条核 cssr 是否等价（B 级待验） |
| `LINE` / `PANEL_LINE` / `GLASS_POPUP_CSS` | 无 | 本地新增（描边 token 与样式表入口） | 本地新增，留档 |
| `glass-menu.tsx`（211） | Root + Trigger + Content + Item + CheckboxItem + RadioGroup + RadioItem + Group + Label + Shortcut + Separator + Sub + SubTrigger + SubContent（14 个） | 同 14 个部件（`GlassMenu*.vue`），Root 的 `MenuProps` 换成本地 `align/placement/sideOffset/defaultOpen/disabled/trigger` | 语言适配，部件面一致 |
| `glass-dropdown-menu.tsx`（128） | Root / Trigger / Content / Item / Separator（5） | `GlassDropdownMenu.vue` / `GlassDropdownMenuItem.vue` / `GlassDropdownMenuSeparator.vue`（3 个文件，Trigger 与 Content 并在 Root 里） | B 级：形态差异待核 |
| `glass-popover.tsx`（136） | Root / Trigger / Content / Title / Description / Close（6） | 只有 `GlassPopover.vue` 单体（`title` / `description` / `closeOnEscape` / `closeOnOutsidePress` / …） | **本地单体化**（P2，决策项） |
| `glass-select.tsx`（184） | 单体 13 props：`value/defaultValue/onValueChange/surface/className/options/search/empty/label/name/placeholder/disabled/tempo` | 单体 13 props：`v-model` + emit（`updateValue`）、`surface`、`contentClass/placement/sideOffset` | 语言适配；`surface` **已对齐**（透传 `GlassPopup`） |

## 批 5：控件族（B 级）

公开面（props / 事件 / 插槽）已逐项对照，语义细节未逐行读。

| 组件 | 上游 | 本地 | 判定 |
| --- | --- | --- | --- |
| Button | `icon/children/className/asChild/*size/tinted/clear` | `#icon` / 默认插槽、`size/tinted/clear`、`tag`（多态）、`pendingAnnouncement` | 适配；`tag` 与 `pendingAnnouncement` 本地新增 |
| ActionButton | `onAction` / `onActionError` / `icon` | emit `action` / `error`、`#icon` | 适配 |
| ButtonGroup | 部件族 + Item 的 `reveal`（`GlassReveal keep` + `aria-label`） | 部件族齐全，`GlassButtonGroupItem.vue` 的 `reveal` 同口径 | 一致 |
| Badge | `children/className` | 插槽 / `class` | 一致 |
| Card | `surface/blur/look/floating…` | 同 | 一致（前轮已对齐，默认 `frosted`） |
| Dialog | `stack` / `inline` / `pull` / `iconPosition` / `action` / `type` / `asChild` | `dragToClose` / `title` / `description` / `closeOnEscape` / `closeOnOutsidePress` / `initialFocus` / `restoreFocus` / `preventScroll` / `surface` / `optics…` | **待核**：`stack` / `inline` / `pull` / `iconPosition` 在本地无对应（P2） |
| Input | `start` / `end`（ReactNode）、`clearable`、`clearLabel`、`controller`、`onValueChange`、`onShownChange` | `#start` / `#end` / `#error` 插槽、`clearable`、`clearLabel`、`v-model` | 适配；`controller` 无对应（待决） |
| Search | `onAction` / `onQueryChange` / `onLayerChange` | emit `action` / `queryChange` / `layerChange`、`defaultQuery` | 适配 |
| Tabs | `options: GlassTabOption[]`，`label: ReactNode`、`icon?: ReactNode` | `options`，`label: string`、`icon?: IconName`（内置图标名）、`ariaLabel` | **主动替换**：图标由节点改图标名；文字限定 `string` |
| TabBar | 组合式（`TabsList` / `TabsTab`，`keepMounted`） | 单体：`v-model` + `items` + `floating/material/glass` | 主动替换（本地补的组件，见规矩③） |
| SlideToConfirm | `onConfirm` / `onConfirmError` / `icon` / `children` | emit `change` / `error`、`label`、`action`、`sweep` | 适配（前轮已 A 级对齐过玻璃态与无障碍） |
| Lens | `ownSurface` | `surface`（`props.surface ?? injectGlassSurface() ?? 'liquid'`） | 一致（本地早已等价实现 `ownSurface`，命名不同） |
| Switch / Checkbox / Slider | 上游 `controls/{Switch,Checkbox,RangeSlider}.tsx`（201 / 205 / 245 行，Tailwind + 原生 input） | Vue 重写（`GlassSwitch` / `GlassCheckbox` / `GlassSlider`），props 大幅扩展（`lensScale` / `trail` / `swell` / `startIcon` / `restFrost` …） | 主动替换（本地是玻璃化控件，非上游薄封装） |
| Icon | `controls/Icon.tsx`（70 行） | `components/icon`（`IconName` 名表） | 主动替换 |

## 批 6：toast / slide / lens / 未移植 / 导出面（A 级）

### `glass-toast`（上游 757 行，`notVendored`）

前一轮已按 P0 / P1 全量对齐并落地（玻璃跟随、`data-glass-skip`、被压住内容隐藏、超额走 `dismiss` 离场、头部 `headed = open && staying > 1`、动作 pending、描述多行、`aria-live`、`Esc` / `F6`、`aria-label`）。常量与上游一一核对（`TINT 0.6`、`BLUR 10.25`、`SLACK`、`GAP 10`、`ROW 44`、`HEAD 54`、`ARRIVE` / `LEAVE` / `LEAD` / `OPTICS` / `DARK`）。

本地主动偏离（已拍板，保留）：

1. 组合式部件 `GlassToastTitle/Description/Action/Close` + `toast-context.ts`（上游用渲染函数 `children(item)`）。
2. `#toast` 插槽自定义渲染（形态差异，待决）。
3. `data` 载荷、`onAction` / `onCancel` 别名、`TOAST_HAZE.bottom = 16`（上游 0）、暗色角落钮、头部按钮 `GlassReveal` 两种状态。

### `glass-lens.tsx`（738）

`GlassLens.vue` 手工移植，三处适配：镜片画布与页面快照分开（page 缓存 / `overGlass` 复制轨道画布）、胶囊底按镜片形状 `roundRect` 清底、有面时 `refraction.frost = 0` 且 `blur` 取 `face.frost`。

### `glass-slide-to-confirm.tsx`（1154）

前轮已按 `rests` / `face` / `pale` 与无障碍语义对齐。

### 上游有、本地未移植

| 上游文件 | 行数 | 状态 |
| --- | --- | --- |
| `glass-carousel.tsx` | 1541 | 未移植 |
| `glass-accordion.tsx` | 812 | 未移植 |
| `glass-date-reel.tsx` | 797 | 未移植 |
| `glass-counter.tsx` | 329 | 未移植（`GlassCounter` / `REEL`，上游一级导出） |
| `perf/` | — | 不移植（压测宿主） |

### 导出面

上游 `index.ts` 只做**精选一级导出**（12 组 + tempo + surface + layer），其余组件走子路径 / 文档。本地 `src/index.ts` 用 `export *` 导出 23 个组件 + `icon` + engine（`disposeGlass` / `glassTempo` / `QUICK` / `setGlassTempo`）+ `glass-adapt`（`createAdapting` / `pickOnGlass` / `readLevels`）+ `on-glass` + `sweep`。

| 上游导出 | 本地对应 | 差异 |
| --- | --- | --- |
| `GlassSurfaceProvider` | `provideGlassSurface` | 改名（Vue 无 Provider 组件） |
| `useGlassSurface` | `useGlassSurface` | 同名，但本地需在 `setup` 内调用 |
| `useGlassTempo` | `useGlassTempo(() => props.tempo)` | **已补**（`internal/use-glass-tempo.ts`）：返回 `ComputedRef<GlassTempo>`，用 `onGlassTempo` 订阅、`onBeforeUnmount` 摘掉，语义与上游 `useSyncExternalStore` 一致；`GlassSearch` 的手工订阅可逐步改为它 |
| `GlassCounter` / `REEL` | 无 | 未移植 |
| `GLASS_REVEAL` | `glassRevealCssr()`（cssr） | 从 Tailwind 类常量改为样式表 |
| `GLASS_CSS` | `GLASS_CSS` / `LIQUID_GLASS_CSS` | 本地多一份 `EXTRA_CSS` |

## 必修清单

| 级别 | 项 | 依据 | 状态 |
| --- | --- | --- | --- |
| P1 | D1 `stretchGlass` 补 `most`（或本地按 tab-bar 的 `0.18` 计算留白），修拉满时画布不够 | 批 2 D1 | **已修**（`most` 第四参 + `STRETCH = 0.18`） |
| P2 | popup 入场丢掉 `LAST_STAGGERED_PLACE = 7` 上限，长列表入场变慢 | 批 4 | **已修**（`itemRevealEnd(place)`） |
| P2 | `padBottom` 改回上游分支口径（省画布与上传） | 批 2 D2 | **已修** |
| P2 | 无 `useGlassTempo` 统一订阅（各组件自查） | 批 6 | **已补**（`internal/use-glass-tempo.ts`，随 `glass-layer` 导出） |
| P2 | `GlassPopup` / `GlassSelect` / `GlassLens` 缺 `surface` / `ownSurface` | 批 4、5 | **已落地**：`popup-morph.ts` 加 `kind` + `setSurface()`，`lensFor` 按上游算出控制柄的 `face`（`share/frost/spread/kitLight`）与 `frame`；`createGlassPopupMorph({ surface })`；`GlassPopup` 加 `surface` prop（默认 `useGlassSurface(props.surface, 'hybrid')`，与上游 `DEFAULT_SURFACE` 一致）并用 `watch` 热切；`GlassMenu` / `GlassDropdownMenu` / `GlassPopover` / `GlassSelect` 透传。`GlassLens` 本已有等价 `surface` prop（`props.surface ?? provided ?? 'liquid'`，对应上游 `ownSurface`），无需改 |
| P2 | Dialog `stack` / `inline` / `pull` / `iconPosition` 无对应 | 批 5 | 待核（属形态决策，需先定本地 Dialog 是否多面板堆叠） |
| P2 | Popover 单体化（上游 6 部件） | 批 4 | 待决（形态差异，未拍板） |

## 待核（B 级未逐行）

- `SURFACE_CARD` 材质：上游 `surface: 'liquid'` + `optics.frame: true, borderAlpha: 0`（浮层面板直接吃引擎自身的液面 + 画 `frame` 边）；本地 `SURFACE_CARD` 只有 `tint/blur/optics`，边靠 `LINE`（`alpha 0.08 / width 0.3`）细线模拟。**属主动替换**，外观等价但走的是两条路；是否改成上游口径（会影响菜单子菜单卡的描边）待定。
- popup 触发器在非渲染上下文（自动化标签页里 rAF 不跑）永远拿不到 `data-glass-ready`：此时 `data-glass-ready` 清空 CSS 兜底背景的规则不生效，`.lg-popup__trigger` 的 `rgba(255,255,255,.6)` 兜底会在暗色页上露出白胶囊。**上游同位置一样依赖 ready 才透明**，但上游示例的触发按钮自带 `dark:` 变体类；本地 cssr 无暗色兜底 —— 属适配缺口（低优先，真机 rAF 正常时看不到），可补 `[data-glass-tone='dark']` 兜底。
- popup 形状插值（`cx/cy/hx/hy` 的 `lerp` + `LEAD/FOLLOW`）与上游 `X.mid/Y.mid/axis` 的等效性。
- `OVER_CENTER` / `OVER_EDGE` / `FACE_SPREAD = 56` 在 `glass-popup.cssr.ts` 里的等价实现。
- DropdownMenu 的 Trigger / Content 合并进 Root 后的键盘与摆位行为。
- Dialog：`glass-dialog.tsx`（267）逐段。
- 控件族各 `.vue` 的键盘 / 焦点 / 表单语义（本轮只核了公开面）。

## 不移植的理由（汇总）

| 上游 | 理由 |
| --- | --- |
| `controls/glass/refractionMap.ts` | CSS `feDisplacementMap` 折衷路线，本地引擎直接折射；上游仓库内也无引用 |
| `controls/shared.ts` | React hooks，本地三个控件已 Vue 重写 |
| `glass-carousel` / `accordion` / `date-reel` / `counter` | 尚未移植；如需要，按「组件适配」补，不动引擎 |
| `perf/` | 上游压测宿主 |

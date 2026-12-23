# AGENTS.md

> 本文件是项目面向 AI Agent 的**单一事实源**。

## 项目概览

- **项目**：`@oiij/use-monorepo` — Vue 3 组合式函数、组件与工具函数 Monorepo（pnpm workspaces）
- **作者 / 许可**：oiij / MIT
- **仓库**：https://github.com/oiij/use
- **包管理**：仅使用 pnpm（`preinstall` 通过 `only-allow pnpm` 强制）

主要包：`@oiij/use`（core）、`@oiij/utils`、`@oiij/directives`、`@oiij/naive-ui`、`@oiij/css-render`、`@oiij/chat`、`@oiij/ai-editor`、`@oiij/tiptap`、`@oiij/e-charts`、`@oiij/three-js` 等，完整列表见 `README.md`。

## 仓库结构

```text
packages/<name>/         各发布包
  src/                   源码
  demos/                 VitePress 演示与文档（<name>.vue + <name>.md）
.vitepress/              文档站点配置与主题
.agents/skills/          Agent 技能库（配合 skills-lock.json）
.trae/rules/             Trae 工作区规则
```

## 常用命令

在仓库根目录执行：

| 命令                              | 说明                                                         |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm docs:dev`                   | 启动 VitePress 文档开发服务器                                |
| `pnpm docs:build`                 | 构建文档站点                                                 |
| `pnpm lint` / `pnpm lint:fix`     | ESLint 检查 / 自动修复                                       |
| `pnpm type:check`                 | `vue-tsc --noEmit`，覆盖 `packages/**/*.vue` 与 `.vitepress` |
| `pnpm test`                       | Vitest                                                       |
| `pnpm pkg:build`                  | 构建全部包（先构建 `@oiij/use`、`@oiij/css-render`）         |
| `pnpm --filter @oiij/<pkg> build` | 单独构建某个包（`vue-tsc --noEmit && tsdown`）               |
| `pnpm check:versions`             | 对比各包本地版本与 npm `latest` 版本，有差异时退出码为 1     |

Git 钩子：pre-commit 自动执行 `pnpm lint-staged && pnpm type:check`。

## 技术栈

| 工具       | 版本       | 用途                             |
| ---------- | ---------- | -------------------------------- |
| Vue        | ^3.5.42    | 框架                             |
| TypeScript | 6.0.3      | 类型检查                         |
| pnpm       | workspaces | 包管理                           |
| tsdown     | ^0.23.0    | 打包（unbundle + dts）           |
| VitePress  | ^1.6.4     | 文档站点                         |
| Vitest     | ^5.0.0     | 测试                             |
| ESLint     | ^10.10.0   | 代码检查（@antfu/eslint-config） |
| UnoCSS     | ^66.10.0   | 原子化 CSS                       |
| Naive UI   | ^2.45.3    | UI 组件库                        |

## UI 与样式

- **UnoCSS**：`presetWind3` + `presetAttributify` + `presetIcons` + `presetTypography` + `presetWebFonts` + `oiijPreset`；优先使用工具类与 attributify 写法（如 `flex items-center gap-4`）。
- **图标**：`presetIcons`（scale 1.2），可使用 CSS 形式图标类。
- **字体**：DM Sans / DM Serif Display / DM Mono。
- **Naive UI**：优先使用现成组件；主题相关颜色、字号取自 `useThemeVars()`，通过 CSS 变量注入，不在样式中硬编码主题色。
- **包内组件样式**：使用 `@oiij/css-render` 的 `useStyle(cName, cssr())`，不写 `<style scoped>` 硬编码样式。
- **文档站点**：自定义 VitePress 主题位于 `.vitepress/theme/`，demo 通过 `vitepress-demo-plugin` 渲染。

## 编码规范

- **Vue**：仅使用 Composition API + `<script setup lang='ts'>`（仓库风格为单引号）；组件使用 PascalCase。
- **TypeScript**：使用 `type` 而非 `interface`。
- **JSDoc**：导出的函数与类型必须补充中文注释与 `@example`；导出的函数需声明明确返回值类型；`return` / `defineExpose` 暴露的方法在原方法处补充注释与示例；未暴露的内部函数不加注释。详见 `.trae/rules/js-doc.md`。
- **复用**：优先使用仓库既有工具（`@oiij/use`、`@oiij/css-render`、`@vueuse/core`），避免重复造轮子。
- **克制**：不做超出需求的抽象与扩展；优先编辑已有文件，避免新增无关文件。

## 组件开发约定

以 `packages/naive-ui/src/components/sender/` 为参考模板：

1. **目录结构**：`Xxx.vue` + `<name>.cssr.ts` + `index.ts`。
2. **样式**：用 `@oiij/css-render` 的 `useStyle(cName, cssr())` 注入样式；颜色、字号等取自 `useThemeVars()` 并写成 CSS 变量（如 `--n-sender-bg`），不要使用 `<style scoped>` 硬编码主题色。
3. **类型导出**：`index.ts` 中 `export { default as NXxx } from './Xxx.vue'`，Props 类型附中文注释与示例。
4. **注册**：在 `src/components/index.ts` 中新增 `export * from './<name>'`。
5. **Demo 与文档**：在 `packages/<pkg>/demos/` 同步新增 `<name>.vue` 与 `<name>.md`，VitePress 侧边栏会自动收录；文档使用 `<demo vue="./<name>.vue" title="Xxx" />`，并包含 Props / Events / Slots / Expose 表格与类型定义。
6. **验证**：`pnpm lint`、`pnpm type:check`、相关包 `build`；涉及交互时用浏览器验证 demo 页面。

## 文档约定

- 文档与注释统一使用中文。
- 文档中的类型定义保持与源码一致；API 表格按需列出默认值与说明。
- 文档中 `## 依赖` 段的版本必须与所在包 `package.json` 的 `peerDependencies` 一致（`dependencies` 兜底），内部 `@oiij/*` 包写 `workspace:^`，不得手写与实际声明不同的版本号。
- `peerDependencies` 表达「最低可用版本」，不跟随开发时安装的 patch：`vue` 写 `^3.5.0`、`@vueuse/core` 写 `^14.0.0`，第三方库保持 `^<已验证 minor>.0`；开发实际版本放在 `devDependencies`。
- 文档路径由 `.vitepress/config.ts` 的 rewrites 规则决定：`packages/:pkg/demos/:name` → `/:pkg/:name`。

## 提交与质量门禁

- 使用 Conventional Commits（`feat` / `fix` / `refactor` / `docs` / `chore` 等），描述使用中文。
- pre-commit 会自动执行 `lint-staged`（ESLint 修复）与 `vue-tsc --noEmit`，提交前需保证通过。
- 仅在用户明确要求时执行提交、推送或破坏性 Git 操作。

## Agent 禁止事项

- 不要修改 `node_modules`、`dist` 或自动生成的产物。
- 不要使用 npm / yarn，始终使用 pnpm。
- 不要新建无关文档或示例文件；文档只在对应 `demos/` 目录内维护。
- 不要移除或跳过 pre-commit 钩子，不要绕过 hooks 提交。

## 注意事项

- `pnpm docs:dev` 启动时若因 UnoCSS 拉取 Google Fonts 超时而退出，检查网络后重试；该问题与业务代码无关。
- 包产物由 `dist/` 提供（`exports` 指向 `dist`），修改源码后如需被文档站点或下游包使用，需重新构建对应包。

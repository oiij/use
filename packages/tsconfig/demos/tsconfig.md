# tsconfig

## 功能描述

**@oiij/tsconfig** 是 `@oiij/use` 仓库共享的 TypeScript 配置，面向 Vite / tsdown 等现代前端工程，开启严格模式与打包友好的编译选项。

## 安装

```bash
# 使用 pnpm
pnpm add -D @oiij/tsconfig

# 使用 npm
npm install -D @oiij/tsconfig

# 使用 yarn
yarn add -D @oiij/tsconfig
```

## 基本使用

在项目根目录的 `tsconfig.json` 中继承：

```json
{
  "extends": "@oiij/tsconfig/tsconfig.json",
  "compilerOptions": {
    "paths": {
      "~/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

## 配置项

| 选项                               | 值              | 说明                                       |
| ---------------------------------- | --------------- | ------------------------------------------ |
| `target`                           | `ESNext`        | 最新 ECMAScript 特性                       |
| `module`                           | `ESNext`        | ES 模块系统                                |
| `moduleResolution`                 | `bundler`       | 适配 Vite / webpack / esbuild 等打包工具   |
| `jsx`                              | `preserve`      | 保留 JSX 语法，交给框架处理                |
| `lib`                              | `ESNext`, `DOM` | 支持最新语法和浏览器 DOM API               |
| `isolatedModules`                  | `true`          | 确保每个文件可独立编译，打包工具必需       |
| `resolveJsonModule`                | `true`          | 允许导入 JSON 文件                         |
| `resolvePackageJsonExports`        | `true`          | 支持 package.json `exports` 字段           |
| `allowJs`                          | `true`          | 允许编译 JavaScript 文件                   |
| `strict`                           | `true`          | 启用所有严格类型检查                       |
| `noUncheckedIndexedAccess`         | `true`          | 索引访问自动包含 `undefined`               |
| `noUnusedLocals`                   | `true`          | 检查未使用的局部变量                       |
| `noUnusedParameters`               | `true`          | 检查未使用的函数参数                       |
| `noImplicitReturns`                | `true`          | 确保所有代码路径都有返回值                 |
| `noImplicitOverride`               | `true`          | 要求使用 `override` 关键字显式重写父类方法 |
| `noFallthroughCasesInSwitch`       | `true`          | 防止 switch 穿透                           |
| `esModuleInterop`                  | `true`          | 兼容 CommonJS 默认导出                     |
| `forceConsistentCasingInFileNames` | `true`          | 文件名大小写一致性                         |
| `skipLibCheck`                     | `true`          | 跳过 `.d.ts` 类型检查                      |

## 说明

- 本包仅包含配置文件，无需构建产物，`files` 中只发布 `tsconfig.json`。
- 需要按项目类型（如 Vue、Node）补充 `types`、`paths`、`include` 等字段。

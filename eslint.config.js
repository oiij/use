import antfu from '@antfu/eslint-config'

export default antfu({
  unocss: true,
  formatters: true,
  vue: {
    componentNameCasing: 'PascalCase',
  },
  rules: {
    'ts/consistent-type-definitions': ['error', 'type'],
    'e18e/ban-dependencies': ['off'],
    'e18e/prefer-static-regex': ['off'],
    'pnpm/json-enforce-catalog': ['off'],
  },
  ignores: [
    '.agents',
    // ESLint 10 在遍历时会把 `.md` 当 ESM 加载并抛 ERR_UNKNOWN_FILE_EXTENSION，
    // 让 `eslint .` 整体失败；文档格式交由 VitePress 侧负责
    '**/*.md',
    'packages/liquid-glass/src/engine/**',
    'packages/liquid-glass/src/controls/glass/**',
    'packages/liquid-glass/src/sweep/glass-**',
  ],
})

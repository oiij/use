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
    'packages/liquid-glass/src/engine/**',
    'packages/liquid-glass/src/controls/glass/**',
    'packages/liquid-glass/src/sweep/glass-**',
  ],
})

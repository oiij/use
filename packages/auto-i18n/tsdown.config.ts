import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/setup-auto-i18n.ts',
  ],
  unbundle: true,
})

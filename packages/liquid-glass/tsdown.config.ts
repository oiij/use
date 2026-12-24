import { defineConfig } from 'tsdown'
import Vue from 'unplugin-vue/rolldown'

export default defineConfig({
  platform: 'neutral',
  plugins: [Vue({ isProduction: true })],
  dts: { vue: true },
  unbundle: true,
  // 子路径入口：让使用方能只引一个组件或 sweep 子系统，不必整包解析。
  entry: ['src/index.ts', 'src/sweep/index.ts', 'src/components/*/index.ts'],
})

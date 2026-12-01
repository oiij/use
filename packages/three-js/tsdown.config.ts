import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: [
    './src/index.ts',
    './src/plugins/index.ts',
    './src/utils/index.ts',
  ],
  unbundle: true,
  sourcemap: true,
  external: [
    'vue',
    '@vueuse/core',
    'three',
    /^three\//,
    'postprocessing',
    'cannon-es',
    'tweakpane',
    '@tweakpane/core',
    '@tweakpane/plugin-essentials',
    '@tweenjs/tween.js',
  ],
})

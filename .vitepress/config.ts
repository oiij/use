import { resolve } from 'node:path'
import Unocss from 'unocss/vite'
import { defineConfig } from 'vitepress'
import { vitepressDemoPlugin } from 'vitepress-demo-plugin'
import { conversionPath } from './util'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: '@OIIJ/USE',
  description: 'Some Composables And Utils Functions for VUE.',
  head: [
    ['meta', { name: 'theme-color', content: '#ffffff' }],
    ['link', { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'mask-icon', href: '/logo.svg', color: '#ffffff' }],
    ['meta', {
      name: 'keywords',
      content: 'Some Composables And Utils Functions for VUE.',
    }],
    ['link', { rel: 'apple-touch-icon', href: '/logo.svg', sizes: '192x192' }],
  ],
  ignoreDeadLinks: true,
  rewrites: {
    'docs/index.md': 'index.md',
    'docs/install.md': 'install.md',
    'docs/examples.md': 'examples.md',
    'packages/:pkg/demos/:name': ':pkg/:name',
  },
  srcExclude: [
    '**/README.md',
  ],
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    logo: '/logo.svg',
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Examples', link: '/examples' },
    ],
    sidebar: [
      {
        text: 'Install',
        link: '/install',
      },
      {
        text: 'Examples',
        link: '/examples',

      },
      {
        text: 'Core',
        items: [
          ...conversionPath('packages/core/demos', '/core'),
        ],
      },
      {
        text: 'NaiveUI',
        items: [
          ...conversionPath('packages/naive-ui/demos', '/naive-ui'),
        ],
      },
      {
        text: 'directives',
        items: [
          ...conversionPath('packages/directives/demos', '/directives'),
        ],
      },
      {
        text: 'AoraBot',
        items: [
          ...conversionPath('packages/aora-bot/demos', '/aora-bot'),
        ],
      },
      {
        text: 'Liquid Glass',
        items: [
          ...conversionPath('packages/liquid-glass/demos', '/liquid-glass'),
        ],
      },
      {
        text: 'addons',
        items: [
          ...conversionPath('packages/ai-editor/demos', '/ai-editor'),
          ...conversionPath('packages/auto-i18n/demos', '/auto-i18n'),
          ...conversionPath('packages/auto-router/demos', '/auto-router'),
          ...conversionPath('packages/chat/demos', '/chat'),
          ...conversionPath('packages/css-render/demos', '/css-render'),
          ...conversionPath('packages/e-charts/demos', '/e-charts'),
          ...conversionPath('packages/emoji-picker/demos', '/emoji-picker'),
          ...conversionPath('packages/hucre/demos', '/hucre'),
          ...conversionPath('packages/js-pdf/demos', '/js-pdf'),
          ...conversionPath('packages/math-curve-loaders/demos', '/math-curve-loaders'),
          ...conversionPath('packages/ogl/demos', '/ogl'),
          ...conversionPath('packages/spline/demos', '/spline'),
          ...conversionPath('packages/tabs/demos', '/tabs'),
          ...conversionPath('packages/three-js/demos', '/three-js'),
          ...conversionPath('packages/tiptap/demos', '/tiptap'),
          ...conversionPath('packages/tsconfig/demos', '/tsconfig'),
          ...conversionPath('packages/unocss-preset/demos', '/unocss-preset'),
          ...conversionPath('packages/use-live/demos', '/use-live'),
          ...conversionPath('packages/v-charts/demos', '/v-charts'),
          ...conversionPath('packages/viselect/demos', '/viselect'),
          ...conversionPath('packages/vite-plugin-deploy/demos', '/vite-plugin-deploy'),
          ...conversionPath('packages/web-rtc/demos', '/web-rtc'),
        ],
      },

    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/oiij/use' },
    ],
  },
  markdown: {
    config(md) {
      md.use(vitepressDemoPlugin)
    },
  },
  vite: {
    plugins: [
      Unocss() as any,
    ],
    resolve: {
      alias: {
        '~': resolve(__dirname, '../../packages'),
      },
    },
    ssr: {
      noExternal: ['naive-ui', 'vueuc'],
    },
  },
})

<script setup lang='ts'>
import { NConfigProviders } from '@oiij/naive-ui/components'
import { darkTheme, dateEnUS, dateZhCN, enUS, NAlert, NButton, NCard, NFlex, NSwitch, NTag, zhCN } from 'naive-ui'
import { computed, h, ref } from 'vue'

const dark = ref(false)
const english = ref(false)
const globalStyle = ref(false)
const lastApi = ref('')

const configProviderProps = computed(() => ({
  theme: dark.value ? darkTheme : undefined,
  locale: english.value ? enUS : zhCN,
  dateLocale: english.value ? dateEnUS : dateZhCN,
}))

function record(api: string) {
  lastApi.value = `${new Date().toLocaleTimeString('zh-CN')} 调用 window.${api}`
}

// 这些方法在组件外（路由守卫、请求拦截器、定时器）也能调用
function showMessage() {
  record('$message')
  window.$message.success('来自 window.$message 的成功提示')
  window.$message.info('max=2、duration=1500 由 messageProviderProps 控制')
}

function showDialog() {
  record('$dialog')
  window.$dialog.warning({
    title: '确认删除',
    content: '这段内容会调用 window.$dialog.warning，可在任意 ts 模块中触发。',
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: () => {
      window.$message.success('对话框已确认')
    },
  })
}

function showModal() {
  record('$modal')
  window.$modal.create({
    title: 'window.$modal.create',
    preset: 'card',
    style: { width: '420px' },
    content: () => h(NFlex, { vertical: true, size: 'small' }, {
      default: () => [
        h('span', 'ModalProvider 提供的命令式模态框，可以渲染任意 VNode。'),
        h(NTag, { size: 'small', type: 'success' }, { default: () => 'preset: card' }),
      ],
    }),
  })
}

function showNotification() {
  record('$notification')
  window.$notification.info({
    title: '通知标题',
    content: 'notificationProviderProps 里设置了 placement 与 max。',
    meta: '20:24',
    duration: 3000,
  })
}

function runLoadingBar() {
  record('$loadingBar')
  window.$loadingBar.start()
  setTimeout(() => {
    window.$loadingBar.finish()
  }, 1200)
}

function showLoading() {
  record('$loading')
  window.$loading?.show({ text: 'window.$loading 全屏加载', duration: 1200 })
}
</script>

<template>
  <NConfigProviders
    :global-style="globalStyle"
    :config-provider-props="configProviderProps"
    :loading-bar-provider-props="{ loadingBarStyle: { loading: { backgroundColor: '#2080f0' } } }"
    :loading-provider-props="{ blur: true, mask: true }"
    :notification-provider-props="{ placement: 'bottom-right', max: 2 }"
    :message-provider-props="{ placement: 'top', max: 2, duration: 1500, closable: true }"
  >
    <NCard title="NConfigProviders">
      <NFlex vertical size="medium">
        <NAlert type="info" :bordered="false">
          一次挂载 NConfigProvider + LoadingBar / Loading / Dialog / Modal / Notification / Message 六个 Provider，并把实例挂到 window.$*，在任何非 setup 上下文都能直接调用。
        </NAlert>

        <NFlex align="center" size="small" wrap>
          <span class="demo-config-label">暗色主题</span>
          <NSwitch v-model:value="dark" size="small" />
          <span class="demo-config-label">英文 locale</span>
          <NSwitch v-model:value="english" size="small" />
          <span class="demo-config-label">globalStyle</span>
          <NSwitch v-model:value="globalStyle" size="small" />
        </NFlex>

        <NFlex size="small" wrap>
          <NButton type="primary" @click="showMessage">
            $message
          </NButton>
          <NButton @click="showDialog">
            $dialog.warning
          </NButton>
          <NButton @click="showModal">
            $modal.create
          </NButton>
          <NButton @click="showNotification">
            $notification.info
          </NButton>
          <NButton @click="runLoadingBar">
            $loadingBar
          </NButton>
          <NButton @click="showLoading">
            $loading.show
          </NButton>
        </NFlex>

        <NFlex vertical size="small">
          <span class="demo-config-label">最近调用</span>
          <NTag :bordered="false" type="success">
            {{ lastApi || '尚未调用' }}
          </NTag>
        </NFlex>

        <NFlex vertical size="small">
          <span class="demo-config-label">当前生效的 provider 配置</span>
          <pre class="demo-config-code">{{ JSON.stringify({
            configProviderProps: { dark, locale: english ? 'enUS' : 'zhCN' },
            messageProviderProps: { placement: 'top', max: 2, duration: 1500, closable: true },
            notificationProviderProps: { placement: 'bottom-right', max: 2 },
            loadingProviderProps: { blur: true, mask: true },
          }, null, 2) }}</pre>
        </NFlex>
      </NFlex>
    </NCard>
  </NConfigProviders>
</template>

<style scoped>
.demo-config-label {
  min-width: 100px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-config-code {
  padding: 12px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>

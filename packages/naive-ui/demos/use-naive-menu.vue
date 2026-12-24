<script setup lang='ts'>
import type { RouteRecordRaw } from 'vue-router'
import { useNaiveMenu } from '@oiij/naive-ui'
import { NIcon, NInput, NMenu, NRadio, NRadioGroup, NSelect, NSwitch, NTag } from 'naive-ui'
import { computed, h, ref } from 'vue'

declare module 'vue-router' {
  // eslint-disable-next-line ts/consistent-type-definitions
  interface RouteMeta {
    title?: string
    icon?: string
    sort?: number
    root?: boolean
    hidden?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', redirect: '/home', meta: { title: '首页', icon: '🏠', sort: 1 } },
  { path: '/about', name: 'About', redirect: '/about-us', meta: { title: '关于我们', icon: 'ℹ️', sort: 2 } },
  {
    path: '/user',
    name: 'User',
    meta: { title: '用户管理', icon: '👤', sort: 3 },
    children: [
      { path: 'profile', name: 'Profile', redirect: '/user/profile', meta: { title: '个人资料', icon: '📝' } },
      // root: true → 提升为顶级菜单
      { path: 'settings', name: 'Settings', redirect: '/user/settings', meta: { title: '账户设置', icon: '⚙️', root: true } },
    ],
  },
  {
    path: '/admin',
    name: 'Admin',
    meta: { title: '管理中心', icon: '🛠️', sort: 4 },
    children: [
      { path: 'dashboard', name: 'Dashboard', redirect: '/admin/dashboard', meta: { title: '仪表盘', hidden: true } },
      { path: 'users', name: 'AdminUsers', redirect: '/admin/users', meta: { title: '成员列表' } },
    ],
  },
]

const mode = ref<'function' | 'string'>('function')
const useCustomOption = ref(false)
const collapsed = ref(false)
const menuValue = ref<string | number>('Home')
const keyword = ref('')

// 同一份路由用三种配置各建一份菜单，切换时直接换数据源
const functionMenu = useNaiveMenu(routes, {
  hidden: route => !!route.meta?.hidden,
  root: route => !!route.meta?.root,
  labelField: 'title',
  keyField: 'name',
  iconField: 'icon',
  // 图标字符串 → NIcon 渲染
  renderIcon: icon => h(NIcon, null, { default: () => icon }),
})

const stringMenu = useNaiveMenu(routes, {
  hidden: 'hidden',
  root: 'root',
  labelField: 'title',
  keyField: 'name',
  iconField: 'icon',
  renderIcon: icon => h(NIcon, null, { default: () => icon }),
})

const customMenu = useNaiveMenu(routes, {
  hidden: route => !!route.meta?.hidden,
  root: route => !!route.meta?.root,
  labelField: 'title',
  keyField: 'name',
  iconField: 'icon',
  renderIcon: icon => h(NIcon, null, { default: () => icon }),
  // 完全自定义菜单项：这里在 label 后加标记，并透传 meta
  createMenuOption: route => ({
    key: String(route.name ?? route.path),
    label: `${route.meta?.title ?? route.path} · 自定义`,
    icon: route.meta?.icon ? () => h(NIcon, null, { default: () => route.meta?.icon }) : undefined,
    meta: route.meta,
  }),
})

const currentMenu = computed(() => {
  if (useCustomOption.value)
    return customMenu
  return mode.value === 'function' ? functionMenu : stringMenu
})

const menuOptions = computed(() => currentMenu.value.menuOptions.value)
const flattenedMenuOptions = computed(() => currentMenu.value.flattenedMenuOptions.value)

const searchOptions = computed(() => flattenedMenuOptions.value
  .filter(menu => !keyword.value || String(menu.label ?? '').includes(keyword.value))
  .map(menu => ({ label: String(menu.label ?? menu.key), value: menu.key as string | number })))

const flatCount = computed(() => flattenedMenuOptions.value.length)
</script>

<template>
  <div class="demo-naive-menu">
    <div class="demo-naive-menu-panel">
      <NMenu
        v-model:value="menuValue"
        :options="menuOptions"
        :collapsed="collapsed"
        :collapsed-width="64"
        :collapsed-icon-size="20"
      />
    </div>

    <div class="demo-naive-menu-controls">
      <div class="demo-naive-menu-row">
        <span class="demo-naive-menu-label">hidden / root 写法</span>
        <NRadioGroup v-model:value="mode" size="small">
          <NRadio value="function">
            函数
          </NRadio>
          <NRadio value="string">
            字段名
          </NRadio>
        </NRadioGroup>
      </div>

      <div class="demo-naive-menu-row">
        <span class="demo-naive-menu-label">collapsed</span>
        <NSwitch v-model:value="collapsed" size="small" />
        <span class="demo-naive-menu-label">createMenuOption</span>
        <NSwitch v-model:value="useCustomOption" size="small" />
        <NTag size="small" :bordered="false">
          当前选中：{{ menuValue }}
        </NTag>
      </div>

      <div class="demo-naive-menu-row">
        <span class="demo-naive-menu-label">扁平化搜索（{{ flatCount }} 项）</span>
        <NInput v-model:value="keyword" placeholder="输入标题过滤" size="small" style="width: 200px" />
        <NSelect
          :options="searchOptions"
          size="small"
          placeholder="选择后跳转菜单"
          style="width: 220px"
          @update:value="value => (menuValue = value)"
        />
      </div>

      <pre class="demo-naive-menu-code">{{ JSON.stringify(menuOptions, null, 2) }}</pre>
    </div>
  </div>
</template>

<style scoped>
.demo-naive-menu {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.demo-naive-menu-panel {
  flex: none;
  width: 240px;
  padding: 12px 0;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 12px;
}

.demo-naive-menu-controls {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.demo-naive-menu-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.demo-naive-menu-label {
  min-width: 160px;
  font-size: 12px;
  opacity: 0.65;
}

.demo-naive-menu-code {
  padding: 12px;
  margin: 0;
  overflow: auto;
  font-size: 12px;
  line-height: 1.7;
  background-color: var(--vp-c-bg-soft, #fafafc);
  border-radius: 8px;
}
</style>

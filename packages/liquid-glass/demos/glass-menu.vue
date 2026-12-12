<script setup lang="ts">
import {
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuGroup,
  GlassMenuItem,
  GlassMenuLabel,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuSeparator,
  GlassMenuSub,
  GlassMenuSubContent,
  GlassMenuSubTrigger,
} from '@oiij/liquid-glass'
import { ref } from 'vue'

const sidebar = ref(true)
const preview = ref(false)
const sort = ref('name')
const message = ref('点开菜单试试')
</script>

<template>
  <div class="menu-demo">
    <div class="menu-demo__stage">
      <GlassMenu align="center">
        <template #trigger="{ attrs }">
          <button v-bind="attrs" type="button" class="lg-popup__trigger">
            <span aria-hidden="true">⋯</span>
            视图
          </button>
        </template>

        <template #default>
          <GlassMenuGroup>
            <GlassMenuLabel>显示</GlassMenuLabel>
            <GlassMenuCheckboxItem v-model:value="sidebar" :index="0">
              侧边栏
            </GlassMenuCheckboxItem>
            <GlassMenuCheckboxItem v-model:value="preview" :index="1">
              预览
            </GlassMenuCheckboxItem>
          </GlassMenuGroup>

          <GlassMenuSeparator :index="2" />

          <GlassMenuGroup>
            <GlassMenuLabel>排序</GlassMenuLabel>
            <GlassMenuRadioGroup v-model:value="sort">
              <GlassMenuRadioItem value="name" :index="3">
                名称
              </GlassMenuRadioItem>
              <GlassMenuRadioItem value="date" :index="4">
                修改日期
              </GlassMenuRadioItem>
              <GlassMenuRadioItem value="size" :index="5">
                大小
              </GlassMenuRadioItem>
            </GlassMenuRadioGroup>
          </GlassMenuGroup>

          <GlassMenuSeparator :index="6" />

          <GlassMenuSub>
            <GlassMenuSubTrigger :index="7">
              移动到
            </GlassMenuSubTrigger>
            <GlassMenuSubContent>
              <GlassMenuItem :index="0" @click="message = '已移动到收藏夹'">
                收藏夹
              </GlassMenuItem>
              <GlassMenuItem :index="1" @click="message = '已移动到归档'">
                归档
              </GlassMenuItem>
              <GlassMenuItem :index="2" @click="message = '新建文件夹'">
                新建文件夹…
              </GlassMenuItem>
            </GlassMenuSubContent>
          </GlassMenuSub>

          <GlassMenuItem :index="8" shortcut="⌘R" @click="message = '已刷新'">
            刷新
          </GlassMenuItem>

          <GlassMenuSeparator :index="9" />

          <GlassMenuItem :index="10" destructive @click="message = '已删除'">
            删除
          </GlassMenuItem>
        </template>
      </GlassMenu>

      <p class="menu-demo__hint">
        {{ message }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.menu-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 420px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image:
    linear-gradient(to right, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(0 0 0 / 6%) 1px, transparent 1px),
    linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
  background-size:
    40px 40px,
    40px 40px,
    100% 100%;
}

.dark .menu-demo {
  background-color: #0b1020;
  background-image:
    linear-gradient(to right, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(to bottom, rgb(255 255 255 / 8%) 1px, transparent 1px),
    linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.menu-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  min-height: 356px;
  justify-content: center;
}

.menu-demo__hint {
  margin: 0;
  font-size: 13px;
  color: #52525b;
}

.dark .menu-demo__hint {
  color: #a1a1aa;
}
</style>

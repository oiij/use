<script setup lang='ts'>
import { NCard, NFlex, NText } from 'naive-ui'

const shortcuts = [
  { name: 'flex-center', desc: 'flex + 水平垂直居中' },
  { name: 'i-flex-center', desc: 'inline-flex + 水平垂直居中' },
  { name: 'flex-col-center', desc: '纵向排列并居中' },
  { name: 'flex-1-hidden', desc: '占满剩余空间并隐藏溢出' },
  { name: 'wh-full', desc: '宽高 100%' },
  { name: 'transition-base', desc: '300ms 过渡动画' },
]
</script>

<template>
  <NFlex vertical :size="16">
    <NCard title="line-clamp-2 多行截断" size="small">
      <div class="line-clamp-2 max-w-md border border-solid border-gray-200 rounded p-3 text-sm leading-relaxed">
        这是一段用于演示多行文本截断的示例内容。超过两行的部分会被隐藏，并在末尾自动追加省略号，适合卡片摘要、列表描述等场景。
        通过 line-clamp-N 规则，可以按任意行数进行截断，无需额外编写样式。
      </div>
    </NCard>

    <NCard title="快捷类" size="small">
      <NFlex :size="12" wrap>
        <div
          v-for="item in shortcuts"
          :key="item.name"
          class="flex-center transition-base h-16 w-44 border border-solid border-gray-200 rounded px-3"
        >
          <NFlex vertical align="center" :size="2">
            <NText code>
              {{ item.name }}
            </NText>
            <NText depth="3" class="text-xs">
              {{ item.desc }}
            </NText>
          </NFlex>
        </div>
      </NFlex>
    </NCard>
  </NFlex>
</template>

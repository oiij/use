<script setup lang="ts">
import { confirmGlassDialog, GlassButton, GlassDialog, GlassDialogClose, GlassDialogFooter } from '@oiij/liquid-glass'
import { ref, watch } from 'vue'

const invite = ref(false)
const remove = ref(false)
const nested = ref(false)
const share = ref(false)
const note = ref('')
const invited = ref(0)
const mates = ['林知遥', '周未', '陆时', '程野']

function onClose(what: string, reason: string, value?: string) {
  note.value = `${what}：${reason}${value ? ` · ${value}` : ''}`
}

// 返回 Promise 的 action 会让按钮进入 pending，等它结束再关
async function send() {
  await new Promise((resolve) => {
    setTimeout(resolve, 600)
  })
  invited.value += 1
}

async function ask() {
  const ok = await confirmGlassDialog({
    title: '提交这份草稿？',
    description: '提交后审核期间不能再修改。',
    confirmLabel: '提交',
  })
  note.value = ok ? '命令式：已确认' : '命令式：已取消'
}

// 外层关掉时一并收起里层，避免下次打开时两层同时出现
watch(invite, (value) => {
  if (!value)
    nested.value = false
})
</script>

<template>
  <div class="gd-demo">
    <div class="gd-demo__blobs" aria-hidden="true">
      <span class="gd-demo__blob gd-demo__blob--sky" />
      <span class="gd-demo__blob gd-demo__blob--rose" />
      <span class="gd-demo__blob gd-demo__blob--amber" />
    </div>

    <div class="gd-demo__stage">
      <div class="gd-demo__row">
        <GlassDialog
          v-model:open="invite"
          title="邀请协作者"
          description="对方会收到一封邮件，点开后即可编辑这个工作区。"
          @close="(reason, value) => onClose('邀请', reason, value)"
        >
          <template #trigger="{ attrs }">
            <GlassButton material="tinted" class="bg-sky-500/80 text-white" v-bind="attrs">
              邀请协作者
            </GlassButton>
          </template>

          <ul class="gd-demo__perks">
            <li>可以编辑所有页面</li>
            <li>可以邀请其他成员</li>
            <li>随时可以移除</li>
          </ul>

          <GlassDialog
            v-model:open="nested"
            title="第二层对话框"
            description="按 Esc 只关掉最上面这一层，焦点随后回到下层的按钮。"
          >
            <template #trigger="{ attrs }">
              <GlassButton class="self-start" v-bind="attrs">
                再套一层
              </GlassButton>
            </template>
          </GlassDialog>

          <template #footer>
            <GlassDialogFooter>
              <GlassDialogClose>取消</GlassDialogClose>
              <GlassDialogClose variant="solid" :action="send">
                发送邀请
              </GlassDialogClose>
            </GlassDialogFooter>
          </template>
        </GlassDialog>

        <GlassDialog
          v-model:open="remove"
          size="alert"
          title="删除这条记录？"
          description="删除后无法恢复，相关附件也会一并移除。"
          @close="(reason, value) => onClose('删除', reason, value)"
        >
          <template #trigger="{ attrs }">
            <GlassButton v-bind="attrs">
              删除记录
            </GlassButton>
          </template>

          <template #footer>
            <GlassDialogFooter>
              <GlassDialogClose>保留</GlassDialogClose>
              <GlassDialogClose variant="destructive" value="delete">
                删除
              </GlassDialogClose>
            </GlassDialogFooter>
          </template>
        </GlassDialog>

        <GlassButton @click="ask">
          命令式确认
        </GlassButton>

        <GlassDialog
          v-model:open="share"
          variant="sheet"
          title="分享这个工作区"
          description="拖动顶部把手向下可以关掉抽屉。"
          @close="(reason, value) => onClose('抽屉', reason, value)"
        >
          <template #trigger="{ attrs }">
            <GlassButton material="tinted" class="bg-violet-500/80 text-white" v-bind="attrs">
              打开抽屉
            </GlassButton>
          </template>

          <div class="gd-demo__mates">
            <span v-for="who in mates" :key="who" class="gd-demo__mate">{{ who }}</span>
          </div>

          <template #footer>
            <GlassDialogFooter>
              <GlassDialogClose>取消</GlassDialogClose>
              <GlassDialogClose variant="solid" value="copy">
                复制链接
              </GlassDialogClose>
              <GlassDialogClose variant="solid" value="send">
                发给成员
              </GlassDialogClose>
            </GlassDialogFooter>
          </template>
        </GlassDialog>
      </div>

      <p class="gd-demo__hint">
        {{ note || '点按钮打开；Esc、点遮罩、或操作区都能关闭，关闭后焦点回到触发器' }}
        <span v-if="invited"> · 已发送 {{ invited }} 次邀请</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.gd-demo {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  min-height: 220px;
  padding: 32px 24px;
  background-color: #eef2ff;
  background-image: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #fdf2f8 100%);
}

.dark .gd-demo {
  background-color: #0b1020;
  background-image: linear-gradient(135deg, #0b1020 0%, #171233 48%, #2a0f2e 100%);
}

.gd-demo__blobs {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gd-demo__blob {
  position: absolute;
  display: block;
  border-radius: 999px;
}

.gd-demo__blob--sky {
  width: 170px;
  height: 170px;
  top: -46px;
  left: 6%;
  background: radial-gradient(circle at 30% 30%, #38bdf8, #0ea5e9);
}

.gd-demo__blob--rose {
  width: 140px;
  height: 140px;
  right: 10%;
  bottom: -44px;
  background: radial-gradient(circle at 30% 30%, #fb7185, #e11d48);
}

.gd-demo__blob--amber {
  width: 110px;
  height: 110px;
  right: 32%;
  top: 8%;
  background: radial-gradient(circle at 30% 30%, #fcd34d, #f59e0b);
}

.gd-demo__stage {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: flex-start;
}

.gd-demo__row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.gd-demo__hint {
  margin: 0;
  font-size: 12px;
  color: #475569;
}

.dark .gd-demo__hint {
  color: #cbd5e1;
}

.gd-demo__perks {
  margin: 0;
  padding-left: 18px;
  color: #475569;
  font-size: 14px;
  line-height: 1.7;
}

.gd-demo__mates {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.gd-demo__mate {
  padding: 8px 14px;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.06);
  font-size: 14px;
  color: #334155;
}

.dark .gd-demo__mate {
  background: rgb(255 255 255 / 0.1);
  color: #e2e8f0;
}

.dark .gd-demo__perks {
  color: #cbd5e1;
}
</style>

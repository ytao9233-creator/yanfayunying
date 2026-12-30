<script setup lang="ts">
import { ref } from 'vue'
import SeaSaltAssistant from 'sea-salt-assistant'
import 'sea-salt-assistant/style.css'
const dark = ref(false)
const search = ref(false)
const message = ref('')
const items = [
  { id: 1, label: '项目管理' },
  { id: 2, label: '中心看板' },
]
function switchMode() {
  search.value = !search.value
  message.value = ''
}
function launch() {
  if (!search.value) message.value = '已收到打开助手事件，可在此唤起业务侧对话框。'
}
</script>
<template>
  <main :class="{ dark }">
    <h1>海盐蓝助手</h1>
    <button @click="dark = !dark">切换深浅色</button>
    <button @click="switchMode">
      {{ search ? '切换到事件模式' : '切换到搜索模式' }}
    </button>
    <p>将右侧鲸鱼拖向左上方，再滚动页面测试复位。</p>
    <p aria-live="polite">{{ message }}</p>
    <SeaSaltAssistant
      :key="String(search)"
      :theme="dark ? 'dark' : 'light'"
      :items="search ? items : undefined"
      @open="launch"
      @select="message = '已选择 ' + items.find((item) => item.id === $event)?.label"
      @reset="message = '已复位'"
    />
  </main>
</template>
<style scoped>
main {
  min-height: 160vh;
  padding: 6vw;
  background: #edf5ff;
  color: #263e65;
  font: 16px/1.6 sans-serif;
}
main.dark {
  background: #101d31;
  color: #e3edff;
}
button {
  background: #275edf;
  color: white;
  border: 0;
  padding: 10px 16px;
  margin: 0 12px 10px 0;
  cursor: pointer;
  border-radius: 8px;
}
</style>

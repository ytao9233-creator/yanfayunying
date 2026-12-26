<template>
  <!-- 外层固定容器 - 固定高度，防止滚动条影响布局 -->
  <div v-if="store.state.tabs.length > 0" class="tabs-container">
    <!-- 内层滚动容器 -->
    <div class="tabs-bar-wrapper" role="tablist" aria-label="打开的页面">
      <div
        v-for="tab in store.state.tabs"
        :key="tab.path"
        :class="['tab-item', { 'tab-item-active': activeTabName === tab.path }]"
        role="tab"
        tabindex="0"
        :aria-selected="activeTabName === tab.path"
        @click="onClickTab(tab)"
        @keydown.enter.prevent="onClickTab(tab)"
        @keydown.space.prevent="onClickTab(tab)"
      >
        <span class="tab-label">{{ tab.label }}</span>
        <button type="button" class="tab-close" :aria-label="`关闭${tab.label}`" @click.stop="onCloseTab(tab.path)">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from '@boe/plugin-router'
import { useStore } from '@boe/plugin-model'

const store = useStore('menu')
const router = useRouter()
const route = useRoute()

const activeTabName = computed(() => store.state.currentTabPath || route.path)

const onClickTab = (tab: any) => {
  const path = tab.path
  if (path !== route.path) {
    router.push(path)
  }
}

const onCloseTab = (path: string) => {
  store.closeTab(path)
  // Navigation sync
  if (store.state.currentTabPath !== route.path) {
    router.push(store.state.currentTabPath || '/')
  }
}

import './Tabs.css'
</script>

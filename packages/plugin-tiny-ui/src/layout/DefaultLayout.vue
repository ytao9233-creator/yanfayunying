<template>
  <div class="tpl-canvas boe-app-layout">
    <LayoutMenu>
      <template #custom-header="{ collapsed }"><slot name="custom-menu-header" :collapsed="collapsed" /></template>
      <template #footer="{ collapsed }"><slot name="menu-footer" :collapsed="collapsed" /></template>
    </LayoutMenu>
    <div class="tpl-main">
      <LayoutNavBar><template #tabs><LayoutTabs /></template></LayoutNavBar>
      <main class="tpl-content boe-content-surface-stack" :class="{ 'is-presentation-mode': isPresentationMode }">
        <transition v-if="$slots.default" name="fade-transform" mode="out-in">
          <div :key="route.fullPath" class="boe-page-view"><slot /></div>
        </transition>
        <router-view v-else v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <keep-alive><component :is="Component" :key="route.fullPath" class="boe-page-view" /></keep-alive>
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from '@boe/plugin-router'
import LayoutNavBar from './components/NavBar.vue'
import LayoutMenu from './components/Menu.vue'
import LayoutTabs from './components/Tabs.vue'
import './DefaultLayout.less'

const route = useRoute()
const isPresentationMode = ref(false)
const onPresentationModeChange = (event: Event) => {
  isPresentationMode.value = Boolean((event as CustomEvent<{ enabled?: boolean }>).detail?.enabled)
}
onMounted(() => window.addEventListener('boe:presentation-mode', onPresentationModeChange))
onBeforeUnmount(() => window.removeEventListener('boe:presentation-mode', onPresentationModeChange))
</script>

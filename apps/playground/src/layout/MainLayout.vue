<template>
  <div ref="shell" class="menu-module-details">
    <DefaultLayout>
      <slot />
      <PcAssistant v-if="$route.meta.requiresAuth" />
    </DefaultLayout>
  </div>
</template>

<script setup lang="ts">
import PcAssistant from '../components/sea-salt/PcAssistant.vue'
import '@boe/plugin-tiny-ui/layout/style.css'
import '../styles/boe-shell.css'
import { DefaultLayout } from '@boe/plugin-tiny-ui/layout'
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { syncSubmenuAccessibility } from '../vendor/boe/menu-module-runtime.js'
const shell = ref<HTMLElement>()
let observer: MutationObserver | undefined
onMounted(() => {
  const menu = shell.value?.querySelector('.boe-menu')
  if (!menu) return
  const sync = () =>
    menu
      .querySelectorAll('[data-menu-group]')
      .forEach((group) => syncSubmenuAccessibility(menu, group))
  observer = new MutationObserver(sync)
  observer.observe(menu, { subtree: true, childList: true, attributeFilter: ['class'] })
  sync()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

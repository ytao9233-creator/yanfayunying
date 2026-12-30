<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { tabs } from '../vendor/boe/tabs-module-runtime.js'
const root = ref<HTMLElement>()
onMounted(() => tabs.install(root.value))
</script>
<template>
  <div ref="root" class="boe-tabs-host">
    <div class="tabs-module-details">
      <div role="tablist" class="boe-tabs-line"><slot /></div>
    </div>
  </div>
</template>
<style scoped>
.boe-tabs-host {
  min-width: 0;
  width: 100%;
}
</style>

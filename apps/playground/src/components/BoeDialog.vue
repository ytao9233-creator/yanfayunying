<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, useId } from 'vue'
import { installDialog } from '../vendor/boe/dialog-module-runtime.js'
import '../vendor/boe/dialog-module.css'
withDefaults(defineProps<{ title: string; divider?: boolean }>(), { divider: true })
const emit = defineEmits<{ close: [] }>()
const titleId = useId()
const root = ref<HTMLElement>()
let cleanup: (() => void) | undefined
let origin: HTMLElement
onMounted(() => {
  origin = (document.activeElement as HTMLElement) || document.body
  cleanup = installDialog(root.value, () => emit('close'), origin)
})
onBeforeUnmount(() => {
  cleanup?.()
  origin?.focus()
})
</script>
<template>
  <Teleport to="body">
    <div ref="root" class="dialog-module-details">
      <div data-dialog-layer class="boe-dialog-backdrop">
        <section
          class="boe-dialog"
          :class="{ 'boe-dialog--divider': divider }"
          data-dialog="form"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
        >
          <header class="boe-dialog__header">
            <h3 :id="titleId" class="boe-dialog__title">{{ title }}</h3>
            <button type="button" data-dialog-close class="boe-dialog__close" aria-label="关闭">
              ×
            </button>
          </header>
          <div class="boe-dialog__content"><slot /></div>
          <footer class="boe-dialog__footer"><slot name="footer" /></footer>
        </section>
      </div>
    </div>
  </Teleport>
</template>
<style scoped>
.boe-dialog {
  min-width: 0;
  max-width: 100%;
  max-height: 100%;
  overflow: auto;
}
</style>

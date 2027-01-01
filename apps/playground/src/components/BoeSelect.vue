<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { installSelects } from '../vendor/boe/select-module-runtime.js'
type Value = string | number
const props = defineProps<{
  options: { value: Value; label: Value; disabled?: boolean }[]
  placeholder?: string
  clearable?: boolean
  disabled?: boolean
  ariaLabel?: string
  panelMinWidth?: number
}>()
const model = defineModel<Value>()
const label = computed(
  () =>
    props.options.find((o) => String(o.value) === String(model.value))?.label ??
    (model.value || undefined)
)
const root = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
let cleanup: (() => void) | undefined
let observer: MutationObserver
function position() {
  const box = trigger.value!.getBoundingClientRect()
  const el = popup.value!
  if (!el.matches(':popover-open')) return
  const width = Math.min(innerWidth - 16, Math.max(box.width, props.panelMinWidth ?? 120))
  const up =
    innerHeight - box.bottom < Math.min(el.offsetHeight, 236) && box.top > innerHeight - box.bottom
  Object.assign(el.style, {
    position: 'fixed',
    margin: '0',
    inset: 'auto',
    width: width + 'px',
    left: Math.min(innerWidth - width - 8, Math.max(8, box.left)) + 'px',
    top: up ? 'auto' : box.bottom + 4 + 'px',
    bottom: up ? innerHeight - box.top + 4 + 'px' : 'auto',
  })
}
function sync() {
  const el = popup.value!
  if (trigger.value?.getAttribute('aria-expanded') === 'true') {
    if (!el.matches(':popover-open')) el.showPopover()
    position()
  } else if (el.matches(':popover-open')) el.hidePopover()
}
onMounted(() => {
  const el = root.value!
  cleanup = installSelects(el)
  trigger.value!.setAttribute(
    'aria-label',
    props.ariaLabel ||
      el.previousElementSibling?.textContent?.trim() ||
      props.placeholder ||
      '请选择'
  )
  observer = new MutationObserver(sync)
  observer.observe(trigger.value!, { attributes: true, attributeFilter: ['aria-expanded'] })
  window.addEventListener('scroll', position, true)
  window.addEventListener('resize', position)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cleanup?.()
  window.removeEventListener('scroll', position, true)
  window.removeEventListener('resize', position)
})
function choose(value: Value) {
  if (!props.disabled) model.value = value
}
</script>
<template>
  <div ref="root" class="select-module-details" @keydown.enter.stop>
    <div
      class="boe-select select-component-token-scope"
      :class="{ 'is-disabled': disabled }"
      data-select
    >
      <button
        ref="trigger"
        :disabled="disabled"
        type="button"
        class="boe-select-trigger"
        aria-haspopup="listbox"
        aria-expanded="false"
      >
        <span class="boe-select-value" :class="{ 'boe-select-placeholder': label == null }">{{
          label ?? placeholder ?? '请选择'
        }}</span>
        <span class="boe-select-arrow boe-control-suffix"
          ><svg
            class="boe-control-chevron-down"
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
          >
            <path d="M3 6l5 5 5-5" stroke="currentColor" /></svg
        ></span>
      </button>
      <button
        v-if="clearable && !disabled && model != null && model !== ''"
        type="button"
        class="boe-control-inline-clear"
        aria-label="清除选择"
        @click="choose('')"
      >
        ×
      </button>
      <div ref="popup" popover="manual" class="boe-select-dropdown">
        <div role="listbox" class="boe-select-options">
          <div
            v-for="o in options"
            :key="o.value"
            class="boe-select-option"
            :class="{ 'is-selected': o.value === model, 'is-disabled': o.disabled }"
            :aria-selected="o.value === model"
            role="option"
            tabindex="-1"
            @click="!o.disabled && choose(o.value)"
            @keydown.enter="!o.disabled && choose(o.value)"
            @keydown.space="!o.disabled && choose(o.value)"
          >
            {{ o.label }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.select-module-details {
  flex: 1;
  min-width: 0;
}
.select-module-details .boe-select {
  width: 100%;
}
.boe-control-inline-clear {
  position: absolute;
  inset-inline-end: 30px;
  top: calc(50% - 6px);
}
.boe-select:has(.boe-control-inline-clear) .boe-select-value {
  margin-inline-end: 16px;
}
</style>

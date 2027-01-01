<script setup lang="ts">
import { onMounted, onUpdated, ref } from 'vue'
import { button } from '../vendor/boe/button-module-runtime.js'
withDefaults(
  defineProps<{
    type?: string
    nativeType?: 'button' | 'submit' | 'reset'
    size?: string
    disabled?: boolean
    loading?: boolean
  }>(),
  { type: 'default', size: 'md' }
)
const el = ref<HTMLButtonElement>()
onMounted(() => button.install(el.value))
onUpdated(() => button.sync(el.value))
</script>
<template>
  <button
    ref="el"
    :type="nativeType ?? 'button'"
    class="button-component-token-scope"
    data-boe-component="button"
    :data-boe-disabled="!!disabled"
    :data-boe-loading="!!loading"
    :data-boe-variant="type"
    :data-boe-size="size === 'mini' || size === 'small' ? 'sm' : size"
  >
    <slot />
  </button>
</template>

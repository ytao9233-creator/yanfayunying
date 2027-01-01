<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ clearable?: boolean }>()
const model = defineModel<string>()
</script>
<template>
  <span class="boe-input-wrap"
    ><input
      v-bind="$attrs"
      v-model="model"
      class="boe-input"
      :type="clearable ? 'search' : 'text'"
      :aria-label="String($attrs['aria-label'] || $attrs.placeholder || '输入内容')"
  /></span>
</template>
<style scoped>
.boe-input-wrap {
  display: flex;
  flex: 1;
  min-width: 0;
}
.boe-input {
  width: 100%;
  min-width: 0;
  height: var(--boe-component-input-height-default);
  padding-inline: var(--boe-component-input-padding-x-default);
  font-size: var(--boe-component-input-font-size-default);
  color: var(--boe-component-input-text-default);
  background: var(--boe-component-input-background-default);
  border: 1px solid var(--boe-component-input-border-default);
  border-radius: var(--radius-control);
}
.boe-input:hover {
  border-color: var(--boe-component-input-border-hover);
}
.boe-input:focus {
  outline: none;
  border-color: var(--boe-component-input-border-focus);
}
</style>

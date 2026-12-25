<script setup lang="ts">
defineProps<{ title?: string }>()
</script>
<template>
  <section
    class="boe-card card-container boe-content-surface"
    :class="
      title ? 'boe-content-surface--content' : 'boe-card--titleless boe-content-surface--filter'
    "
  >
    <header v-if="title" class="boe-card-header">
      <h3 class="boe-card-title">{{ title }}</h3>
      <slot name="actions" />
    </header>
    <div class="boe-card-body"><slot /></div>
  </section>
</template>
<style scoped>
/* BOE card-module.css adapted for the layout's boe-content-surface */
.boe-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  padding: 0;
  font-family: var(--font-family-base, inherit);
  color: var(--color-text-primary, inherit);
}
.boe-card-header {
  height: 48px;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  box-shadow: inset 0 -1px 0 var(--color-border-light, #d7dae0);
}
.boe-card-title {
  color: var(--color-text-primary, inherit);
  font-size: var(--font-size-t08, 16px);
  font-weight: 700;
  line-height: 24px;
  margin: 0;
}
.boe-card-body {
  flex: 1;
  min-width: 0;
  padding: 16px;
  color: var(--color-text-secondary, inherit);
  font-size: 14px;
  line-height: 24px;
}
</style>

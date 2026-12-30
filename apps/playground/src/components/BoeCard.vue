<script setup lang="ts">
defineProps<{ title?: string }>()
</script>
<template>
  <section
    class="boe-card"
    :data-boe-card="title ? 'titled' : 'titleless'"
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

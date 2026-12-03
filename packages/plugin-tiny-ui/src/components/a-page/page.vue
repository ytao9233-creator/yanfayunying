<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="erp-page">
    <div class="page-header">
      <h1 class="text-xl font-bold mb-4">{{ title }}</h1>
      <div class="actions">
        <slot name="actions"></slot>
      </div>
    </div>
    <div class="page-content">
      <slot></slot>
    </div>
  </div>
</template>

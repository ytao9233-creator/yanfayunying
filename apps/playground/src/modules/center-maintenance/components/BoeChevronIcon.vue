<script setup lang="ts">
withDefaults(defineProps<{ direction?: 'down' | 'up' | 'right' }>(), { direction: 'down' })
</script>

<template>
  <svg
    class="cm-boe-chevron"
    :class="`is-${direction}`"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M4.46 5.54 8 9.08l3.54-3.54.92.92L8 11l-4.46-4.54.92-.92Z"
      fill="currentColor"
      fill-opacity=".9"
      fill-rule="evenodd"
    />
  </svg>
</template>

<style scoped>
.cm-boe-chevron {
  flex: none;
  vertical-align: middle;
}
.cm-boe-chevron.is-up {
  transform: rotate(180deg);
}
.cm-boe-chevron.is-right {
  transform: rotate(-90deg);
}
</style>

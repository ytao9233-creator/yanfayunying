<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string }>()

const normalizedStatus = computed(() => {
  if (props.status === '预警' || props.status === '有风险') return '有风险'
  if (props.status === '异常' || props.status === '延期') return '延期'
  return '正常'
})

const statusClass = computed(() => {
  if (normalizedStatus.value === '有风险') return 'is-risk'
  if (normalizedStatus.value === '延期') return 'is-delayed'
  return 'is-normal'
})
</script>

<template>
  <span class="cm-project-status" :class="statusClass">
    <span class="cm-project-status-dot" aria-hidden="true"></span>
    <span>{{ normalizedStatus }}</span>
  </span>
</template>

<style scoped>
.cm-project-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #303133;
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
}

.cm-project-status-dot {
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  border-radius: 50%;
}

.is-normal .cm-project-status-dot {
  background: var(--color-success-hue-6, #67c23a);
}

.is-risk .cm-project-status-dot {
  background: var(--color-warning-hue-6, #e6a23c);
}

.is-delayed .cm-project-status-dot {
  background: var(--color-danger-hue-6, #f56c6c);
}
</style>

<script setup lang="ts">
defineProps<{
  title: string
  active?: boolean
  last?: boolean
  compact?: boolean
}>()
</script>

<template>
  <button
    type="button"
    class="planning-step"
    :class="{
      'planning-step--active': active,
      'planning-step--last': last,
      'planning-step--compact': compact,
    }"
  >
    <strong class="planning-step-title">{{ title }}</strong>
  </button>
</template>

<style scoped>
.planning-step {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 44px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 4px 4px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: rgba(226, 232, 240, 0.82);
  cursor: pointer;
  text-align: center;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.planning-step:hover {
  border-color: #8ac5ff;
  background: rgba(219, 234, 254, 0.9);
}

.planning-step--last,
.planning-step--last:hover {
  min-height: 44px;
  border-color: transparent;
  border-radius: 10px;
  background: #7895bb;
  color: #ffffff;
}

.planning-step-title {
  display: block;
  max-width: 100%;
  color: #303133;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.15;
  white-space: normal;
  overflow-wrap: break-word;
  text-wrap: balance;
}

.planning-step--last .planning-step-title {
  color: #ffffff;
}

.planning-step--compact,
.planning-step--compact.planning-step--last {
  height: 100%;
  min-height: 40px;
  padding: 5px 10px;
  border-radius: 12px;
}
</style>

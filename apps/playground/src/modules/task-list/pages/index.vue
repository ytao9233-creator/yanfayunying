<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/task-list",
  "name": "TaskList",
  "meta": {
    "requiresAuth": true,
    "title": "任务列表"
  }
}
</route>


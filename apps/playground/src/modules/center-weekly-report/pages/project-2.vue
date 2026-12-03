<script setup lang="ts">
import WeeklyReportPage from './index.vue'
</script>

<template>
  <WeeklyReportPage project-id="2" />
</template>

<route>
{
  "path": "/center-weekly-report-2",
  "name": "CenterWeeklyReportProject2",
  "meta": {
    "requiresAuth": true,
    "title": "中心周报 2"
  }
}
</route>

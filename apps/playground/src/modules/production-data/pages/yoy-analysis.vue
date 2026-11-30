<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/yoy-analysis",
  "name": "YoyAnalysis",
  "meta": {
    "requiresAuth": true,
    "title": "同比指标",
    "layout": "MainLayout"
  }
}
</route>


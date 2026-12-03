<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/qoq-analysis",
  "name": "QoqAnalysis",
  "meta": {
    "requiresAuth": true,
    "title": "环比指标",
    "layout": "MainLayout"
  }
}
</route>


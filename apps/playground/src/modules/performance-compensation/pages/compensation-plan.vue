<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/performance-compensation/plan",
  "name": "CompensationPlan",
  "meta": {
    "requiresAuth": true,
    "title": "业绩补偿计划",
    "layout": "MainLayout"
  }
}
</route>


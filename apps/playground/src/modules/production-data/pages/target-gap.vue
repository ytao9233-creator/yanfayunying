<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/target-gap",
  "name": "TargetGap",
  "meta": {
    "requiresAuth": true,
    "title": "目标GAP审视",
    "layout": "MainLayout"
  }
}
</route>


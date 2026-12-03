<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/capacity-utilization",
  "name": "CapacityUtilization",
  "meta": {
    "requiresAuth": true,
    "title": "稼动率指标"
  }
}
</route>


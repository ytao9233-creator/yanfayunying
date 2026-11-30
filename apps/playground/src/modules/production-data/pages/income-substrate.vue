<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/income-substrate",
  "name": "IncomeSubstrate",
  "meta": {
    "requiresAuth": true,
    "title": "销售收入",
    "layout": "MainLayout"
  }
}
</route>


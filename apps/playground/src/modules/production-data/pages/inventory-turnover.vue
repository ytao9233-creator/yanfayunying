<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/inventory-turnover",
  "name": "InventoryTurnover",
  "meta": {
    "requiresAuth": true,
    "title": "库存周转天数",
    "layout": "MainLayout"
  }
}
</route>


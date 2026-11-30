<script setup lang="ts">
import BlankCardPage from '../../../components/BlankCardPage.vue'
</script>

<template>
  <BlankCardPage />
</template>

<route>
{
  "path": "/production-data/action-plan",
  "name": "ActionPlan",
  "meta": {
    "requiresAuth": true,
    "title": "行动方案"
  }
}
</route>


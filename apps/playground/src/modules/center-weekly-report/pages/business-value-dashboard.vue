<script setup lang="ts">
import BusinessValueView from '../../business-value/components/BusinessValueView.vue'
</script>

<template>
  <BusinessValueView section="dashboard" />
</template>

<route>
{ "path": "/business-value/dashboard", "name": "BusinessValueDashboard", "meta": { "requiresAuth": true, "title": "业务价值看板" } }
</route>

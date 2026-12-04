<script setup lang="ts">
import BusinessValueView from '../../business-value/components/BusinessValueView.vue'
</script>

<template>
  <BusinessValueView section="management" />
</template>

<route>
{ "path": "/business-value/management", "name": "BusinessValueManagement", "meta": { "requiresAuth": true, "title": "业务价值管理" } }
</route>

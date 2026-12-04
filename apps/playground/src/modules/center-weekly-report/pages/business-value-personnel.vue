<script setup lang="ts">
import BusinessValueView from '../../business-value/components/BusinessValueView.vue'
</script>

<template>
  <BusinessValueView section="personnel" />
</template>

<route>
{ "path": "/business-value/personnel", "name": "BusinessValuePersonnel", "meta": { "requiresAuth": true, "title": "人员配置" } }
</route>

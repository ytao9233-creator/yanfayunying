<template>
  <DefaultLayout>
    <slot />
  </DefaultLayout>
</template>

<script setup lang="ts">
import '@boe/plugin-tiny-ui/layout/style.css'
import { DefaultLayout } from '@boe/plugin-tiny-ui/layout'
</script>

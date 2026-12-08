<template>
  <header class="boe-statusbar" :class="{ 'is-presentation-mode': isPresentationMode }">
    <h2 class="sb-sysname boe-ai-title">
      <template v-if="hasAiPrefix">
        <img class="boe-ai-mark ai-mark-light" :src="aiPrefixIcon" alt="AI+" />
        <img class="boe-ai-mark ai-mark-dark" :src="aiPrefixWhiteIcon" alt="" />
      </template>
      {{ displayedTitle }}
      <template v-if="!hasAiPrefix">
        <img class="boe-ai-mark ai-mark-light" :src="aiSuffixIcon" alt="AI+" />
        <img class="boe-ai-mark ai-mark-dark" :src="aiSuffixWhiteIcon" alt="" />
      </template>
    </h2>
    <div class="sb-tabs"><slot name="tabs" /></div>
    <div class="sb-right"><UserHeader /></div>
  </header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import UserHeader from './UserHeader.vue'
import aiPrefixIcon from './boe-assets/prefix-gradient.svg'
import aiSuffixIcon from './boe-assets/suffix-gradient.svg'
import aiPrefixWhiteIcon from './boe-assets/prefix-white.svg'
import aiSuffixWhiteIcon from './boe-assets/suffix-white.svg'
import { pluginConfig } from '../../config'
import './NavBar.css'

const systemTitle = computed(() => pluginConfig.title || pluginConfig.login.title || 'BOE')
const hasAiPrefix = computed(() => systemTitle.value.trim().startsWith('AI'))
const displayedTitle = computed(() => hasAiPrefix.value ? systemTitle.value.trim().slice(2).trimStart() : systemTitle.value)
const isPresentationMode = ref(false)
const onPresentationModeChange = (event: Event) => {
  isPresentationMode.value = Boolean((event as CustomEvent<{ enabled?: boolean }>).detail?.enabled)
}

onMounted(() => window.addEventListener('boe:presentation-mode', onPresentationModeChange))
onBeforeUnmount(() => window.removeEventListener('boe:presentation-mode', onPresentationModeChange))
</script>

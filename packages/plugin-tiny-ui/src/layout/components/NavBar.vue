<template>
  <div
    class="navbar relative flex items-center h-[54px] px-3 z-50"
    :class="{ 'is-presentation-mode': isPresentationMode }"
    :style="{
      height: isPresentationMode ? '40px' : '54px',
      paddingInline: isPresentationMode ? '8px' : '24px',
    }"
  >
    <!-- Left: System Title -->
    <div class="flex items-center gap-3 flex-shrink-0">
      <h2 class="navbar-title text-sm font-semibold whitespace-nowrap">
        {{ systemTitle }}
        <img class="navbar-ai boe-ai-mark" :src="navbarAiIcon" alt="AI+" width="16" height="16" />
      </h2>
    </div>

    <!-- Center: Tabs (Left Aligned) -->
    <div
      class="tabs-wrapper flex-1 flex px-3 min-w-0"
      :style="isPresentationMode ? { height: '32px', paddingInline: '8px' } : undefined"
    >
      <slot name="tabs"></slot>
    </div>

    <!-- Right: User Header -->
    <div class="flex items-center gap-4 flex-shrink-0">
      <UserHeader />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import UserHeader from './UserHeader.vue'
import navbarAiIcon from './boe-assets/suffix-gradient.svg'
import { pluginConfig } from '../../config'
import './NavBar.css'

const systemTitle = computed(() => pluginConfig.title || pluginConfig.login.title || 'BOE')
const isPresentationMode = ref(false)
const onPresentationModeChange = (event: Event) => {
  isPresentationMode.value = Boolean((event as CustomEvent<{ enabled?: boolean }>).detail?.enabled)
}

onMounted(() => window.addEventListener('boe:presentation-mode', onPresentationModeChange))
onBeforeUnmount(() => window.removeEventListener('boe:presentation-mode', onPresentationModeChange))
</script>

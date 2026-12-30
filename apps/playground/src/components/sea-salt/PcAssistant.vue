<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import SeaSaltAssistant from './standalone/SeaSaltAssistant.vue'

const boardOpen = ref(false)
function guardEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && document.querySelector('.ss-whale-layer aside')) {
    event.preventDefault()
  }
}
function syncBoard() {
  boardOpen.value = !!document.querySelector('body > .pb[role="dialog"]')
}
const boardObserver = new MutationObserver(syncBoard)
const theme = ref<'light' | 'dark'>('light')
function syncTheme() {
  theme.value = document.documentElement.getAttribute('theme-mode') === 'dark' ? 'dark' : 'light'
}
const observer = new MutationObserver(syncTheme)
onMounted(() => {
  document.addEventListener('keydown', guardEscape, true)
  syncBoard()
  boardObserver.observe(document.body, { childList: true })
  syncTheme()
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['theme-mode'] })
})
onUnmounted(() => {
  document.removeEventListener('keydown', guardEscape, true)
  observer.disconnect()
  boardObserver.disconnect()
})

const entries = ref<{ id: number; label: string }[]>([])
let targets: HTMLElement[] = []
function indexPage() {
  const root = document.querySelector(boardOpen.value ? 'body > .pb' : '.tpl-content')
  if (!root) {
    entries.value = []
    return
  }
  const seen = new Set<string>()
  targets = []
  const list = []
  for (const el of Array.from(
    root.querySelectorAll<HTMLElement>(
      boardOpen.value
        ? 'h2,h3,.pb-tile-name,th,.pb-risk tbody td:first-child,.pb-decision'
        : 'h1,h2,h3,[role="heading"],section[aria-label],.project-name,.card-title,th,tbody td.anchor > button:first-child,tbody tr > td:nth-child(2):not(.anchor),tbody tr > td:first-child:not(.anchor) > button:first-child'
    )
  )) {
    if (!el.getClientRects().length || el.closest('[aria-hidden="true"]')) continue
    const label = (el.getAttribute('aria-label') || el.innerText).trim().replace(/\s+/g, ' ')
    if (!label || seen.has(label) || label.length > 90) continue
    seen.add(label)
    list.push({ id: targets.length, label })
    targets.push(el)
    if (list.length >= 250) break
  }
  entries.value = list
}
function locate(id: number) {
  const el = targets[id]
  if (!el?.isConnected) return
  el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.animate?.(
      [{ backgroundColor: 'rgba(79,142,255,.32)' }, { backgroundColor: 'transparent' }],
      { duration: 950 }
    )
  }
}
</script>
<template>
  <SeaSaltAssistant
    :key="$route.fullPath + boardOpen"
    :z-index="boardOpen ? 3050 : 950"
    :scroll-root="boardOpen ? '.pb' : '.tpl-content'"
    :items="entries"
    :theme="theme"
    placeholder="查找当前页面的标题、项目或表头"
    @open="indexPage"
    @select="locate"
  />
</template>

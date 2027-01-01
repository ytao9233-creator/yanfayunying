<script setup lang="ts">
import { useId, watch, computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import whale from './sea-salt.png'
const panelId = useId()
const props = withDefaults(
  defineProps<{
    size?: number
    expandedSize?: number
    bottom?: number
    right?: number
    maxTravel?: number
    zIndex?: number
    scrollRoot?: string
    title?: string
    icon?: string
    theme?: 'light' | 'dark'
    items?: { id: number; label: string; favorite?: boolean; terms?: string }[]
    placeholder?: string
  }>(),
  {
    theme: 'light',
    placeholder: '搜索',
    title: '海盐蓝助手',
    size: 36,
    expandedSize: 56,
    bottom: 24,
    right: 0,
    maxTravel: 320,
    zIndex: 950,
  }
)
const geometry = computed(() => {
  const expanded = Math.max(1, props.size, props.expandedSize)
  const hit = Math.max(48, expanded - 8, props.size)
  return {
    '--ss-hit': hit + 'px',
    '--ss-large': expanded + 'px',
    '--ss-scale': Math.max(1, props.size) / expanded,
    '--ss-bottom': Math.max(0, props.bottom) + 'px',
    '--ss-right': Math.max(0, props.right) + 'px',
    '--ss-range': Math.max(0, props.maxTravel) + hit + 'px',
    '--ss-z': props.zIndex,
  }
})
const panel = defineModel<boolean>({ default: false })
const emit = defineEmits<{ select: [id: number]; open: []; reset: [] }>()
const filtered = computed(() => {
  const q = query.value.replace(/\s/g, '').toLowerCase()
  return (props.items ?? []).filter(
    (item) =>
      !q ||
      (item.label + (item.terms ?? '')).replace(/\s/g, '').toLowerCase().includes(q) ||
      (q === '收藏' && item.favorite)
  )
})
function pick(id: number) {
  panel.value = false
  emit('select', id)
}
const field = ref<HTMLInputElement>()
const query = ref('')
const launcher = ref<HTMLButtonElement>()
const area = ref<HTMLElement>()
// Keep both offsets proportional to the available area across rotations.
const rail = ref<HTMLElement>()
const lift = ref(0)
const inset = ref(0)
const resetting = ref(false)
let lastScrollY = 0
let resetTimer: ReturnType<typeof setTimeout> | undefined
function resetOnScroll() {
  if (window.scrollY === lastScrollY) return
  lastScrollY = window.scrollY
  resetPosition()
}
// The desktop shell scrolls in nested page and table containers.
const tops = new WeakMap<Element, number>()
function contentScroll(event: Event) {
  const el = event.target
  if (
    !(el instanceof Element) ||
    area.value?.contains(el) ||
    (props.scrollRoot && !el.closest(props.scrollRoot))
  )
    return
  const previous = tops.get(el) ?? 0
  tops.set(el, el.scrollTop)
  if (el.scrollTop !== previous) resetPosition()
}
function resetPosition() {
  if (
    !origin &&
    !panel.value &&
    !hovering.value &&
    !touching.value &&
    !inset.value &&
    !lift.value &&
    !touchPanel.value
  )
    return
  emit('reset')
  if (origin) {
    suppressClick = true
    const pointerId = origin.id
    origin = undefined
    if (launcher.value?.hasPointerCapture(pointerId))
      launcher.value.releasePointerCapture(pointerId)
  }
  touching.value = hovering.value = dragging.value = touchPanel.value = false
  panel.value = false
  resetting.value = true
  inset.value = lift.value = 0
  clearTimeout(resetTimer)
  resetTimer = setTimeout(() => {
    resetting.value = false
  }, 240)
}
function stopReset() {
  clearTimeout(resetTimer)
  resetting.value = false
}
const dragging = ref(false)
const hovering = ref(false)
const touching = ref(false)
const touchPanel = ref(false)
let tapTimer: ReturnType<typeof setTimeout> | undefined
const magnified = computed(
  () => hovering.value || touching.value || dragging.value || (touchPanel.value && panel.value)
)
let origin:
  | {
      id: number
      x: number
      y: number
      lift: number
      travel: number
      inset: number
      horizontal: number
    }
  | undefined
let suppressClick = false
let touchInput = false

function begin(e: PointerEvent) {
  clearTimeout(tapTimer)
  if (!e.isPrimary || e.button !== 0 || !rail.value) return
  stopReset()
  const button = e.currentTarget as HTMLButtonElement
  origin = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    lift: lift.value,
    inset: inset.value,
    horizontal: Math.max(1, rail.value.clientWidth - button.offsetWidth),
    travel: Math.max(1, rail.value.clientHeight - button.offsetHeight),
  }
  suppressClick = false
  touchInput = e.pointerType !== 'mouse'
  touching.value = touchInput
  hovering.value = !touchInput
  button.setPointerCapture(e.pointerId)
}
function updateLift(next: number) {
  lift.value = Math.max(0, Math.min(1, next))
}
function move(e: PointerEvent) {
  if (!origin && !resetting.value && e.pointerType === 'mouse') hovering.value = true
  if (!origin || origin.id !== e.pointerId) return
  const dy = origin.y - e.clientY
  if (!dragging.value && Math.hypot(e.clientX - origin.x, dy) < 6) return
  dragging.value = true
  suppressClick = true
  panel.value = false
  updateLift(origin.lift + dy / origin.travel)
  inset.value = Math.max(0, Math.min(1, origin.inset + (origin.x - e.clientX) / origin.horizontal))
}
function finish(e: PointerEvent) {
  if (origin?.id !== e.pointerId) return
  if (e.type !== 'pointerup') suppressClick = true
  if (dragging.value || e.type !== 'pointerup') hovering.value = false
  origin = undefined
  touching.value = false
  dragging.value = false
}
function nudge(step: number, left = 0) {
  stopReset()
  inset.value = Math.max(0, Math.min(1, inset.value + left))
  updateLift(lift.value + step)
  if (panel.value) nextTick(placePanel)
}
const popover = ref({ left: '0px', top: '0px' })
function placePanel() {
  const button = launcher.value?.getBoundingClientRect()
  if (!button) return
  const w = Math.min(344, innerWidth - 24)
  const h = Math.min(362, innerHeight - 24)
  // Open beside the icon when there's space, keeping the drag target accessible.
  const beside = button.left >= w + 28
  const top = beside
    ? button.bottom - h
    : button.top >= h + 26
      ? button.top - h - 14
      : button.bottom + 14
  popover.value = {
    left:
      Math.max(12, Math.min((beside ? button.left - 16 : button.right) - w, innerWidth - w - 12)) +
      'px',
    top: Math.max(12, Math.min(top, innerHeight - h - 12)) + 'px',
  }
}
async function openAssistant(event: MouseEvent) {
  if (suppressClick && event.detail !== 0) return
  touchPanel.value = touchInput && event.detail !== 0
  if (!props.items) {
    clearTimeout(tapTimer)
    if (touchPanel.value) {
      touching.value = true
      tapTimer = setTimeout(() => {
        touching.value = touchPanel.value = false
      }, 650)
    }
    emit('open')
    return
  }
  const opening = !panel.value
  panel.value = opening
  if (opening) {
    emit('open')
    placePanel()
    query.value = ''
    // A first tap should not summon the software keyboard and cover the board.
    if (!touchPanel.value) {
      await nextTick()
      field.value?.focus({ preventScroll: true })
    }
  }
}
function resize() {
  if (panel.value) nextTick(placePanel)
}
function outside(e: PointerEvent) {
  if (!area.value?.contains(e.target as Node)) panel.value = false
}
function escape(e: KeyboardEvent) {
  if (e.key === 'Escape' && panel.value) {
    panel.value = false
    launcher.value?.focus()
  }
}
defineExpose({ reset: resetPosition })
watch(panel, resize)
onMounted(() => {
  lastScrollY = window.scrollY
  resize()
  document.addEventListener('scroll', contentScroll, true)
  window.addEventListener('scroll', resetOnScroll, { passive: true })
  window.addEventListener('resize', resize)
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', escape)
})
onUnmounted(() => {
  clearTimeout(tapTimer)
  clearTimeout(resetTimer)
  document.removeEventListener('scroll', contentScroll, true)
  window.removeEventListener('scroll', resetOnScroll)
  window.removeEventListener('resize', resize)
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('keydown', escape)
})
</script>
<template>
  <!-- Keep the floating control outside any constrained dashboard or transformed host. -->
  <Teleport to="body">
    <div ref="area" class="ss-whale-layer" :style="geometry" :data-theme="theme">
      <div
        ref="rail"
        class="ss-whale-rail"
        :class="{ dragging, resetting }"
        :style="{ '--lift': lift, '--inset': inset }"
      >
        <button
          ref="launcher"
          class="ss-whale-button"
          type="button"
          :class="{ magnified }"
          :aria-label="title"
          aria-description="轻触放大并触发助手，可在右下区域拖动或用方向键调整位置，页面滚动时复位"
          :aria-controls="items && panel ? panelId : undefined"
          :aria-expanded="items ? panel : undefined"
          @pointerenter="hovering = !resetting && $event.pointerType === 'mouse'"
          @pointerleave="hovering = false"
          @pointerdown="begin"
          @pointermove="move"
          @pointerup="finish"
          @pointercancel="finish"
          @lostpointercapture="finish"
          @keydown.left.prevent="nudge(0, 0.1)"
          @keydown.right.prevent="nudge(0, -0.1)"
          @keydown.up.prevent="nudge(0.1)"
          @keydown.down.prevent="nudge(-0.1)"
          @click="openAssistant"
        >
          <img :src="icon || whale" draggable="false" alt="" />
        </button>
      </div>
      <aside :id="panelId" v-if="items && panel" :aria-label="title" :style="popover">
        <div>
          <img :src="icon || whale" alt="" /><strong>{{ title }}</strong
          ><button aria-label="关闭助手" @click="panel = false">×</button>
        </div>
        <input
          ref="field"
          v-model="query"
          :aria-label="placeholder"
          :placeholder="placeholder"
          type="search"
          @keydown.enter="filtered.length && pick(filtered[0].id)"
        />
        <section>
          <button v-for="c in filtered" :key="c.id" @click="pick(c.id)">
            <span class="entry-label">{{ c.label }}</span
            ><span>{{ c.favorite ? '★ ' : '' }}↗</span>
          </button>
          <p v-if="!filtered.length">没有匹配的内容</p>
        </section>
      </aside>
    </div>
  </Teleport>
</template>
<style scoped src="./tokens.css"></style>
<style scoped src="./assistant.css"></style>

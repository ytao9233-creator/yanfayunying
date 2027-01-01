<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  title: string
  description: string
  layoutKey: string
  contentKey: string
  linkedWidths?: number[]
  followWeights?: boolean
}>()

const emit = defineEmits<{
  (event: 'widths-change', widths: number[]): void
}>()

const body = ref<HTMLElement | null>(null)
const widths = ref<number[]>([])
const headerHeight = ref(28)
const manual = ref(false)
const dragging = ref(false)
const boundaries = computed(() =>
  widths.value
    .slice(0, -1)
    .map((_, index) => widths.value.slice(0, index + 1).reduce((sum, width) => sum + width, 0))
)
let observer: ResizeObserver | undefined
let drag: { index: number; x: number; tableWidth: number; widths: number[] } | null = null

function table() {
  return body.value?.querySelector('table') ?? null
}

function storageKey() {
  return `performance-planning-columns-v1:${props.layoutKey}`
}

function updateMetricStickyOffset() {
  const element = table()
  if (element && widths.value.length) {
    body.value?.style.setProperty(
      '--planning-metric-column-width',
      `${(element.offsetWidth * widths.value[0]) / 100}px`
    )
  }
}

function applyWidths() {
  const element = table()
  const columns = element?.querySelectorAll<HTMLTableColElement>('colgroup > col')
  columns?.forEach((col, index) => {
    col.style.width = `${widths.value[index]}%`
  })
  updateMetricStickyOffset()
}

function measureContent() {
  const element = table()
  const context = document.createElement('canvas').getContext('2d')
  if (!element || !context) return
  const count = element.querySelectorAll('colgroup > col').length
  const desired = Array.from({ length: count }, () => 88)
  Array.from(element.rows).forEach((row) => {
    Array.from(row.cells).forEach((cell, index) => {
      if (index >= count) return
      const input = cell.querySelector<HTMLInputElement>('input')
      const text = input ? input.value : (cell.textContent ?? '')
      const style = getComputedStyle(input ?? cell)
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const textWidth = Math.max(
        ...text.split('\n').map((line) => context.measureText(line.trim()).width)
      )
      // Keep progress bars and status badges readable alongside their labels.
      const extra = cell.querySelector('.rate') ? 60 : cell.querySelector('.status-chip') ? 28 : 20
      desired[index] = Math.max(desired[index], Math.min(textWidth + extra, 320))
    })
  })
  const total = desired.reduce((sum, width) => sum + width, 0)
  widths.value = desired.map((width) => (width / total) * 100)
}

function applyLinkedOrContentWidths() {
  const columnCount = table()?.querySelectorAll('colgroup > col').length ?? 0
  if (columnCount > 0 && props.linkedWidths?.length === columnCount) {
    widths.value = [...props.linkedWidths]
  } else {
    measureContent()
  }
}

function fitColumns() {
  manual.value = false
  try {
    localStorage.removeItem(storageKey())
  } catch {
    /* Storage is optional. */
  }
  applyLinkedOrContentWidths()
}

function initialize() {
  const count = table()?.querySelectorAll('colgroup > col').length ?? 0
  if (props.followWeights && props.linkedWidths?.length === count && count > 0) {
    manual.value = false
    widths.value = [...props.linkedWidths]
    return
  }
  manual.value = false
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) ?? 'null')
    if (
      Array.isArray(saved) &&
      saved.length === count &&
      count > 0 &&
      saved.every((width) => typeof width === 'number' && Number.isFinite(width) && width > 0)
    ) {
      const total = saved.reduce((sum, width) => sum + width, 0)
      widths.value = saved.map((width) => (width / total) * 100)
      manual.value = true
      return
    }
  } catch {
    /* Fall back to content widths when storage is unavailable. */
  }
  applyLinkedOrContentWidths()
}

function resizePair(index: number, delta: number, initial: number[]) {
  const pair = initial[index] + initial[index + 1]
  const element = table()
  const columns = element?.querySelectorAll('colgroup > col')
  const tableWidth = element?.offsetWidth ?? 0
  const minimumFor = (columnIndex: number) => {
    const declared = columns?.[columnIndex]
      ? Number.parseFloat(getComputedStyle(columns[columnIndex]).minWidth)
      : 0
    return Math.max(6, Number.isFinite(declared) && tableWidth ? (declared / tableWidth) * 100 : 0)
  }
  const minimumLeft = minimumFor(index)
  const minimumRight = minimumFor(index + 1)
  const fallbackMinimum = Math.min(6, pair / 3)
  const leftMinimum = minimumLeft + minimumRight < pair ? minimumLeft : fallbackMinimum
  const rightMinimum = minimumLeft + minimumRight < pair ? minimumRight : fallbackMinimum
  const left = Math.max(leftMinimum, Math.min(pair - rightMinimum, initial[index] + delta))
  const next = [...initial]
  next[index] = left
  next[index + 1] = pair - left
  widths.value = next
}

function saveWidths() {
  manual.value = true
  try {
    localStorage.setItem(storageKey(), JSON.stringify(widths.value))
  } catch {
    /* Storage is optional. */
  }
}

function startResize(event: PointerEvent, index: number) {
  if (event.button !== 0) return
  const tableWidth = table()?.getBoundingClientRect().width ?? 0
  if (!tableWidth) return
  drag = { index, x: event.clientX, tableWidth, widths: [...widths.value] }
  dragging.value = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function moveResize(event: PointerEvent) {
  if (!drag) return
  // clientX and boundingClientRect share the displayed scale, including fullscreen.
  resizePair(drag.index, ((event.clientX - drag.x) / drag.tableWidth) * 100, drag.widths)
}

function finishResize(event: PointerEvent) {
  if (!drag) return
  moveResize(event)
  drag = null
  dragging.value = false
  saveWidths()
}

function cancelResize() {
  if (!drag) return
  widths.value = drag.widths
  drag = null
  dragging.value = false
}

function resizeWithKeyboard(event: KeyboardEvent, index: number) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  event.stopPropagation()
  resizePair(index, event.key === 'ArrowRight' ? 1 : -1, widths.value)
  saveWidths()
}

function handleContentFocusOut() {
  const columnCount = table()?.querySelectorAll('colgroup > col').length ?? 0
  const hasLinkedWidths = columnCount > 0 && props.linkedWidths?.length === columnCount
  if (!manual.value && !dragging.value && !hasLinkedWidths) measureContent()
}

watch(
  widths,
  (nextWidths) => {
    applyWidths()
    emit('widths-change', [...nextWidths])
  },
  { flush: 'post' }
)
watch(() => props.layoutKey, initialize, { flush: 'post' })
watch(
  () => props.linkedWidths,
  (linkedWidths) => {
    const columnCount = table()?.querySelectorAll('colgroup > col').length ?? 0
    if (
      (props.followWeights || (!manual.value && !dragging.value)) &&
      columnCount > 0 &&
      linkedWidths?.length === columnCount
    ) {
      widths.value = [...linkedWidths]
    }
  },
  { deep: true, immediate: true, flush: 'post' }
)
watch(
  () => props.contentKey,
  () => {
    if (!manual.value && !dragging.value) applyLinkedOrContentWidths()
  },
  { flush: 'post' }
)

onMounted(async () => {
  await nextTick()
  initialize()
  const head = table()?.tHead
  const element = table()
  if (head) {
    observer = new ResizeObserver(() => {
      headerHeight.value = head.offsetHeight
      updateMetricStickyOffset()
    })
    observer.observe(head)
    if (element) observer.observe(element)
  }
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="planning-table-card" :class="{ 'is-resizing': dragging }">
    <header class="planning-table-heading">
      <h2>{{ title }}</h2>
      <div class="planning-table-tools">
        <span>{{ description }}</span>
      </div>
    </header>
    <div
      ref="body"
      class="planning-table-content"
      @focusout="handleContentFocusOut"
    >
      <slot />
      <div v-if="!followWeights" class="column-handles" :style="{ height: `${headerHeight}px` }">
        <button
          v-for="(position, index) in boundaries"
          :key="index"
          type="button"
          role="separator"
          aria-orientation="vertical"
          :aria-label="`${title}：调整第${index + 1}列宽度`"
          :aria-valuenow="Math.round(widths[index])"
          aria-valuemin="0"
          aria-valuemax="100"
          class="column-resizer"
          :style="{ left: `${position}%` }"
          title="拖动调整列宽，双击恢复自适应"
          @pointerdown.prevent="startResize($event, index)"
          @pointermove.prevent="moveResize"
          @pointerup="finishResize"
          @pointercancel="cancelResize"
          @lostpointercapture="cancelResize"
          @keydown="resizeWithKeyboard($event, index)"
          @dblclick="fitColumns"
        ></button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.planning-table-card {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  border: 1px solid #e1e4eb;
  border-radius: 0;
  background: #ffffff;
}
.planning-table-card.level-sheet {
  border-radius: 4px;
}
.planning-table-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
  min-height: 28px;
  padding: 3px 8px;
  border-bottom: 1px solid #e1e4eb;
}
.planning-table-heading h2 {
  margin: 0;
  border-left: 3px solid #0081ff;
  padding-left: 8px;
  color: var(--color-black-hue-9);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
}
.planning-table-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.planning-table-tools > span {
  color: #909399;
  font-size: 11px;
}
.planning-table-content {
  position: relative;
  min-width: 0;
}
.column-handles {
  position: absolute;
  inset: 0 0 auto;
  pointer-events: none;
  z-index: 3;
}
.column-resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 10px;
  padding: 0;
  border: 0;
  transform: translateX(-50%);
  background: transparent;
  cursor: col-resize;
  touch-action: none;
  pointer-events: auto;
}
.column-resizer::after {
  position: absolute;
  top: 5px;
  bottom: 5px;
  left: 4px;
  width: 1px;
  background: #d7dae0;
  content: '';
}
.column-resizer:hover::after,
.column-resizer:focus-visible::after {
  width: 2px;
  background: #0081ff;
}
.column-resizer:focus-visible {
  outline: 1px solid #0081ff;
  outline-offset: -1px;
}
.is-resizing {
  cursor: col-resize;
  user-select: none;
}
.planning-table-content :deep(th),
.planning-table-content :deep(td) {
  width: auto;
}
</style>

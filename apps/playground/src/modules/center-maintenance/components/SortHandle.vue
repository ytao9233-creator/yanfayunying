<script setup lang="ts">
import type { SortItem } from '../data/maintenance'
const props = defineProps<{ item: SortItem; label: string }>()
const emit = defineEmits<{ move: [direction: number] }>()
function start(event: DragEvent) {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('application/x-center-sort', JSON.stringify(props.item))
}
</script>

<template>
  <button
    type="button"
    class="cm-sort"
    draggable="true"
    :aria-label="`${label}排序，使用上下方向键移动`"
    title="拖动排序，或使用上下方向键"
    @dragstart.stop="start"
    @click.stop
    @keydown.up.prevent.stop="emit('move', -1)"
    @keydown.down.prevent.stop="emit('move', 1)"
  >
    ⠿
  </button>
</template>

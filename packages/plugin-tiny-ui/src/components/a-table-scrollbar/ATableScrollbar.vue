<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

interface Props {
  tableRef: HTMLElement | null
  visible?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  visible: true,
})

const scrollbarRef = ref<HTMLElement | null>(null)
const scrollbarContentRef = ref<HTMLElement | null>(null)
const showScrollbar = ref(false)

let cleanupFn: (() => void) | null = null

/**
 * 同步横向滚动条
 */
const syncScrollbars = () => {
  if (!props.tableRef || !scrollbarRef.value || !scrollbarContentRef.value) return

  const tableContent = props.tableRef
  const scrollbar = scrollbarRef.value
  const scrollbarContent = scrollbarContentRef.value

  // 设置滚动条内容宽度与表格一致
  const updateScrollbarWidth = () => {
    const tableGrid = tableContent.querySelector('.tiny-grid, .arco-grid, table') as HTMLElement
    if (tableGrid) {
      const needsScroll = tableGrid.scrollWidth > tableContent.clientWidth
      showScrollbar.value = needsScroll && props.visible

      if (needsScroll) {
        scrollbarContent.style.width = `${tableGrid.scrollWidth}px`
      }
    }
  }

  updateScrollbarWidth()

  // 同步滚动位置：表格 -> 滚动条
  const handleTableScroll = () => {
    scrollbar.scrollLeft = tableContent.scrollLeft
  }

  // 同步滚动位置：滚动条 -> 表格
  const handleScrollbarScroll = () => {
    tableContent.scrollLeft = scrollbar.scrollLeft
  }

  tableContent.addEventListener('scroll', handleTableScroll)
  scrollbar.addEventListener('scroll', handleScrollbarScroll)

  // 监听表格宽度变化
  const resizeObserver = new ResizeObserver(updateScrollbarWidth)
  const tableGrid = tableContent.querySelector('.tiny-grid, .arco-grid, table')
  if (tableGrid) {
    resizeObserver.observe(tableGrid)
  }

  // 监听容器宽度变化
  resizeObserver.observe(tableContent)

  // 返回清理函数
  return () => {
    tableContent.removeEventListener('scroll', handleTableScroll)
    scrollbar.removeEventListener('scroll', handleScrollbarScroll)
    resizeObserver.disconnect()
  }
}

// 初始化
onMounted(() => {
  setTimeout(() => {
    cleanupFn = syncScrollbars()
  }, 300)
})

// 监听 tableRef 变化
watch(
  () => props.tableRef,
  () => {
    if (cleanupFn) {
      cleanupFn()
    }
    setTimeout(() => {
      cleanupFn = syncScrollbars()
    }, 100)
  }
)

// 监听 visible 变化
watch(
  () => props.visible,
  () => {
    if (cleanupFn) {
      cleanupFn()
    }
    setTimeout(() => {
      cleanupFn = syncScrollbars()
    }, 100)
  }
)

// 清理
onUnmounted(() => {
  if (cleanupFn) {
    cleanupFn()
  }
})

// 暴露方法供外部调用
defineExpose({
  refresh: () => {
    if (cleanupFn) {
      cleanupFn()
    }
    setTimeout(() => {
      cleanupFn = syncScrollbars()
    }, 100)
  },
})
</script>

<template>
  <div v-show="showScrollbar" ref="scrollbarRef" class="table-scrollbar-sticky">
    <div ref="scrollbarContentRef" class="scrollbar-content"></div>
  </div>
</template>

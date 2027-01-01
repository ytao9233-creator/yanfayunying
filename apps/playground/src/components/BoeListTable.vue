<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watchPostEffect } from 'vue'
import { installTablePreview } from '../vendor/boe/table-module-runtime.js'
import { pagination } from '../vendor/boe/pagination-module-runtime.js'
const props = defineProps<{ total?: number }>()
const page = defineModel<number>('page', { default: 1 })
const size = defineModel<number>('size', { default: 10 })
const table = ref<HTMLElement>()
const footer = ref<HTMLElement>()
let dispose: (() => void) | undefined
onMounted(() => {
  dispose = installTablePreview(table.value)
})
onBeforeUnmount(() => dispose?.())
watchPostEffect(() => {
  if (!footer.value || props.total === undefined) return
  const count = Math.max(1, Math.ceil(props.total / size.value))
  const current = Math.min(count, Math.max(1, page.value))
  if (page.value !== current) page.value = current
  const pages = document.createElement('div')
  pages.className = 'boe-pagination'
  const go = (value: number) => {
    page.value = value
  }
  pagination.renderMini(pages, current, count, go)
  const sizes = pagination.renderSizeSelect([10, 20, 50], size.value, (value: number) => {
    size.value = value
    page.value = 1
  })
  sizes.setAttribute('aria-label', '每页条数')
  const jumper = pagination.renderJumper(current, count, go)
  jumper.querySelector('input').setAttribute('aria-label', '跳至页码')
  footer.value.replaceChildren(pages, sizes, jumper)
})
</script>
<template>
  <div class="boe-list">
    <div ref="table" class="scroll table-module-details" tabindex="0">
      <table class="boe-table" data-boe-table="basic">
        <slot />
      </table>
    </div>
    <nav v-if="total !== undefined" class="pagination-module-details" aria-label="分页">
      <span class="boe-pagination-total">共 {{ total }} 条</span>
      <div ref="footer" class="page-controls"></div>
    </nav>
  </div>
</template>
<style>
.boe-list .scroll {
  overflow: auto;
  min-height: 144px;
}
.boe-list .pagination-module-details,
.boe-list .page-controls {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}
.boe-list .pagination-module-details {
  flex: none;
  padding: 12px 16px;
}
.boe-list .boe-table th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--color-neutral-1);
}
.boe-list .boe-table :is(.anchor, th:last-child, td.action) {
  position: sticky;
  z-index: 1;
}
.boe-list tbody :is(.anchor, td.action) {
  background: var(--color-bg-page);
}
.boe-list .boe-table tbody tr:hover td {
  background: var(--color-primary-bg);
}
.boe-list .boe-table .anchor {
  left: 0;
  border-right: 1px solid var(--color-border-light);
}
.boe-list .boe-table :is(th:last-child, td.action) {
  min-width: 80px;
  right: 0;
  text-align: center;
  border-left: 1px solid var(--color-border-light);
}
.boe-list .boe-table thead tr th:is(.anchor, :last-child) {
  z-index: 3;
}
.boe-list .boe-table button {
  color: var(--color-primary-default, #0075e8);
  cursor: pointer;
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
}
.boe-list .boe-table button:hover {
  text-decoration: underline;
}
.boe-list .boe-table .management-empty {
  text-align: center;
  height: 152px;
  color: var(--color-text-tertiary);
}
.list-view .management-toolbar {
  flex-wrap: wrap;
  flex-shrink: 0;
}
.list-view .management-toolbar__actions {
  flex-wrap: wrap;
}

.boe-list {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
}
.boe-list .boe-pagination {
  flex: none;
}

.list-view .management-toolbar > div:first-child {
  display: flex;
  align-items: center;
  gap: 12px;
}
.list-view .management-summary {
  margin: 0;
  color: var(--color-text-secondary);
}
.list-view .management-filter {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px 20px;
  padding: 20px;
}
.list-view .management-field label {
  width: 84px;
  text-align: right;
  font-size: 13px;
  color: var(--text-hue-2, #505662);
}
.list-view .management-filter-actions {
  justify-content: flex-end;
  grid-column: -2/-1;
}

@container (max-width:980px) {
  .list-view .management-filter {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@container (max-width:780px) {
  .list-view .management-filter {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .list-view .management-toolbar {
    flex-wrap: wrap;
  }
}
@container (max-width:510px) {
  .list-view .management-filter {
    grid-template-columns: 1fr;
  }
  .boe-list .boe-table .anchor {
    position: static;
  }
}
</style>

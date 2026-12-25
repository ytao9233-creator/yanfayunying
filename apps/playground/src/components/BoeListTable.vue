<script setup lang="ts">
import { computed } from 'vue'
import { Select as TinySelect, Option as TinyOption } from '@opentiny/vue'
const props = defineProps<{ total?: number }>()
const page = defineModel<number>('page', { default: 1 })
const size = defineModel<number>('size', { default: 10 })
const count = computed(() => Math.max(1, Math.ceil((props.total ?? 0) / size.value)))
function jump(event: Event) {
  const input = event.target as HTMLInputElement
  page.value = Math.max(1, Math.min(count.value, Math.trunc(input.valueAsNumber) || 1))
  input.value = String(page.value)
}
</script>
<template>
  <div class="boe-list">
    <div class="scroll" tabindex="0">
      <table class="boe-table">
        <slot />
      </table>
    </div>
    <nav v-if="total !== undefined" class="boe-pagination" aria-label="分页">
      <span>共 {{ total }} 条</span>
      <TinySelect v-model="size" size="mini" style="width: 104px" @change="page = 1"
        ><TinyOption v-for="n in [10, 20, 50]" :key="n" :value="n" :label="n + ' 条/页'"
      /></TinySelect>
      <button class="boe-page-btn" aria-label="上一页" :disabled="page <= 1" @click="page--">
        ‹
      </button>
      <template v-for="n in count" :key="n">
        <button
          v-if="n === 1 || n === count || Math.abs(n - page) <= 2"
          class="boe-page-btn"
          :class="{ active: n === page }"
          :aria-current="n === page ? 'page' : undefined"
          @click="page = n"
        >
          {{ n }}
        </button>
        <span v-else-if="Math.abs(n - page) === 3">…</span>
      </template>
      <button class="boe-page-btn" aria-label="下一页" :disabled="page >= count" @click="page++">
        ›
      </button>
      <label
        >前往
        <input
          type="number"
          min="1"
          :max="count"
          :value="page"
          @change="jump"
          @keydown.enter="jump"
        />
        页</label
      >
    </nav>
  </div>
</template>
<style>
/* BOE AI table-module.css / pagination-module.css */
.boe-list .boe-table {
  --boe-table-row-height: 48px;
  --boe-table-cell-padding: 0 16px;
  width: 100%;
  min-width: 760px;
  border-collapse: separate;
  border-spacing: 0;
  color: var(--color-text-primary);
  font-size: 14px;
  line-height: 24px;
}
.boe-list .boe-table--outlined {
  border: 1px solid var(--color-border-base);
}
.boe-list .boe-table th,
.boe-list .boe-table td {
  height: var(--boe-table-row-height);
  padding: var(--boe-table-cell-padding);
  text-align: left;
  vertical-align: middle;
  white-space: nowrap;
}
.boe-list .boe-table th {
  background: var(--color-neutral-1);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  box-shadow: inset 0 -1px 0 var(--color-border-light);
}
.boe-list .boe-table td {
  background: transparent;
  box-shadow: inset 0 -1px 0 var(--color-border-light);
}
.boe-list .boe-table tbody tr:last-child td {
  box-shadow: none;
}
.boe-list .boe-table tbody tr:hover td,
.boe-list .boe-table tbody tr.is-hovered td {
  background: var(--color-primary-bg);
}
.boe-list .boe-pagination {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  user-select: none;
}

/* ── 页码 / 前后翻页按钮 ── */
.boe-list .boe-page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--color-border-base, #e1e4eb);
  border-radius: var(--radius-control, 4px);
  background: var(--color-bg-page, #fff);
  color: var(--color-text-primary, #303133);
  font-size: 14px;
  font-family: var(--font-family-base, inherit);
  cursor: pointer;
  transition:
    border-color 0.15s,
    color 0.15s,
    background 0.15s;
  line-height: 1;
  white-space: nowrap;
}
.boe-list .boe-page-btn:hover:not(:disabled):not(.active) {
  border-color: var(--color-primary-default, #0081ff);
  color: var(--color-primary-default, #0081ff);
}
.boe-list .boe-page-btn.active {
  background: var(--color-primary-default, #0081ff);
  border-color: var(--color-primary-default, #0081ff);
  color: var(--color-text-inverse, #fff);
  cursor: default;
}
.boe-list .boe-page-btn:disabled,
.boe-list .boe-page-btn.disabled {
  color: var(--color-border-light, #d7dae0);
  border-color: var(--color-border-base, #e1e4eb);
  background: var(--color-bg-page, #fff);
  cursor: not-allowed;
}

.boe-list {
  --color-neutral-1: #f5f7fa;
  --color-text-primary: #303133;
  --color-text-secondary: #606266;
  --color-border-light: #e9ecf1;
  --color-primary-bg: #eef6ff;
  --font-weight-medium: 500;
}
.boe-list .scroll {
  overflow: auto;
  max-height: max(320px, calc(100dvh - 388px));
}
.boe-list .boe-table :is(th, td) {
  background: white;
  padding: 8px 10px;
  font-size: 13px;
}
.boe-list .boe-table th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f5f7fa;
}
.boe-list .boe-table :is(.anchor, th:last-child, td.action) {
  position: sticky;
  z-index: 1;
}
.boe-list .boe-table .anchor {
  left: 0;
  border-right: 1px solid #e9ecf1;
}
.boe-list .boe-table :is(th:last-child, td.action) {
  min-width: 80px;
  right: 0;
  text-align: center;
  border-left: 1px solid #e9ecf1;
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
.boe-list .boe-pagination {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  padding: 14px 18px;
  font-size: 13px;
  color: #606266;
  border-top: 1px solid #edf1f6;
}
.boe-list .boe-pagination input[type='number'] {
  width: 54px;
  height: 32px;
  border: 1px solid #d7dae0;
  border-radius: 4px;
  text-align: center;
}
.boe-list .boe-table .management-empty {
  text-align: center;
  height: 152px;
  color: #909399;
}
.management-page.list-view {
  container-type: inline-size;
}
.list-view .management-toolbar > div:first-child {
  display: flex;
  align-items: center;
  gap: 12px;
}
.list-view .management-summary {
  margin: 0;
  color: #808793;
}
.list-view .management-filter {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px 20px;
  padding: 4px 20px 20px;
}
.list-view .management-field label {
  width: 84px;
  text-align: right;
  font-size: 13px;
  color: #505662;
}
.list-view .management-filter-actions {
  justify-content: flex-end;
  grid-column: -2/-1;
}
.list-view .management-toolbar__actions .tiny-button:not(.tiny-button--primary) {
  border-color: #d7dae0;
  color: #303133;
}
.list-view .management-toolbar__actions .tiny-button {
  margin: 0;
  min-width: 68px;
  padding-inline: 16px;
}
@container (max-width:1040px) {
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

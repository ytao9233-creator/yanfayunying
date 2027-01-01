<script setup lang="ts">
import ValueStatusTag from './ValueStatusTag.vue'
import { vStickyShadow } from './sticky-shadow'
import { displayProjectValue, projectValueColumns, type ProjectValueRow } from './project-value-columns'

defineProps<{
  rows: ProjectValueRow[]
  label: string
  emptyText: string
}>()
</script>

<template>
  <div v-sticky-shadow class="project-value-scroll" role="region" :aria-label="label" tabindex="0">
    <table class="project-value-table" :aria-label="label + '，金额单位为万元'">
      <thead>
        <tr>
          <th
            v-for="column in projectValueColumns"
            :key="column.key"
            :class="{ 'project-name': column.key === 'name', 'project-amount': column.amount }"
            :title="column.amount ? column.label + '（万元）' : undefined"
            scope="col"
          >{{ column.label }}</th>
          <th class="project-actions" scope="col">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id + '-' + row.name">
          <td
            v-for="column in projectValueColumns"
            :key="column.key"
            :class="{ 'project-name': column.key === 'name', 'project-amount': column.amount }"
          >
            <template v-if="column.key === 'name'">
              <span class="project-name-text">{{ row.name }}</span>
              <small v-if="row.code">{{ row.code }}</small>
            </template>
            <ValueStatusTag v-else-if="column.key === 'status'" :status="row.status" />
            <template v-else>{{ displayProjectValue(row[column.key]) }}</template>
          </td>
          <td class="project-actions"><slot name="actions" :row="row" /></td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="projectValueColumns.length + 1" class="project-empty-cell">
            <span>{{ emptyText }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.project-value-scroll {
  --table-surface: var(--bg-hue-1, #fff);
  --table-header: var(--bg-card-hue-1, #f5f7fa);
  --sticky-shadow: rgba(15, 23, 42, .10);
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--table-surface);
}
.project-value-scroll:focus-visible {
  outline: 2px solid var(--color-primary-hue-6, #0081ff);
  outline-offset: 2px;
}
.project-value-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
  white-space: nowrap;
  font-size: 13px;
}
.project-value-table th,
.project-value-table td {
  padding: 12px;
  border-bottom: 1px solid var(--divider-hue-1, #f0f2f5);
}
.project-value-table th {
  background: var(--table-header);
  font-weight: 600;
}
.project-value-table tbody tr:last-child td { border-bottom: 0; }
.project-value-table td.project-name,
.project-value-table td.project-actions { background: var(--table-surface); }
/* 固定列用投影区分（同业务价值管理列表），不画分隔线。
   border-collapse: collapse 下 <td> 的 box-shadow 不会画到单元格外面，只能贴渐变伪元素。
   默认隐藏，靠 v-sticky-shadow 的 .can-scroll-left / .can-scroll-right 在真滚动时淡入。 */
.project-name { position: sticky; left: 0; }
.project-actions { position: sticky; right: 0; }
.project-name::after,
.project-actions::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 10px;
  opacity: 0;
  transition: opacity .15s ease;
  pointer-events: none;
}
.project-name::after { left: 100%; background: linear-gradient(to right, var(--sticky-shadow, rgba(15, 23, 42, .10)), transparent); }
.project-actions::before { right: 100%; background: linear-gradient(to left, var(--sticky-shadow, rgba(15, 23, 42, .10)), transparent); }
.project-value-scroll.can-scroll-left .project-name::after { opacity: 1; }
.project-value-scroll.can-scroll-right .project-actions::before { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .project-name::after,
  .project-actions::before { transition: none; }
}
.project-name-text { font-weight: 600; }
.project-name small { display: block; margin-top: 3px; color: var(--text-hue-3, #909399); }
.project-amount { text-align: right; font-variant-numeric: tabular-nums; }
.project-empty-cell { color: var(--text-hue-3, #909399); }
.project-empty-cell span { position: sticky; left: 0; display: inline-block; padding: 24px; }
</style>

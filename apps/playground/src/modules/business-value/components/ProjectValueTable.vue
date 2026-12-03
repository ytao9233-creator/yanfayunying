<script setup lang="ts">
import ValueStatusTag from './ValueStatusTag.vue'
import { displayProjectValue, projectValueColumns, type ProjectValueRow } from './project-value-columns'

defineProps<{
  rows: ProjectValueRow[]
  label: string
  emptyText: string
}>()
</script>

<template>
  <div class="project-value-scroll" role="region" :aria-label="label" tabindex="0">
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
.project-name { position: sticky; left: 0; border-right: 1px solid var(--divider-hue-2, #e1e4eb); }
.project-actions { position: sticky; right: 0; border-left: 1px solid var(--divider-hue-2, #e1e4eb); }
.project-name-text { font-weight: 600; }
.project-name small { display: block; margin-top: 3px; color: var(--text-hue-3, #909399); }
.project-amount { text-align: right; font-variant-numeric: tabular-nums; }
.project-empty-cell { color: var(--text-hue-3, #909399); }
.project-empty-cell span { position: sticky; left: 0; display: inline-block; padding: 24px; }
</style>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { vStickyShadow } from './sticky-shadow'
import {
  costSeries,
  cumulativeValue,
  monthlySeries,
  periodValue,
  systemsOf,
  yearToDateValue,
} from './project-value-data'

const props = defineProps<{
  name: string
  period: string
  start?: string
  reportedRevenue?: number
  reportedSavings?: number
}>()

const months = Array.from({ length: 12 }, (_, index) => index + 1)
const reportingYear = computed(() => Number(props.period.match(/^\d{4}/)?.[0]) || 2026)
const quarter = computed(() => Number(props.period.match(/Q([1-4])$/)?.[1]) || 4)
const quarterLabel = computed(() => ['一', '二', '三', '四'][quarter.value - 1])
const periodLabel = computed(() => `${reportingYear.value}年第${quarterLabel.value}季度`)
const years = computed(() => [reportingYear.value - 2, reportingYear.value - 1, reportingYear.value])

/** true=产生经济价值；false=标记为未产生；undefined=本周期还没填报 */
const hasValue = computed(() => {
  if (props.reportedRevenue === undefined && props.reportedSavings === undefined) return undefined
  return Boolean(props.reportedRevenue || props.reportedSavings)
})

const systems = computed(() => systemsOf(props.start, props.period))

const activeYear = reactive<{ revenue: number; savings: number }>({
  revenue: reportingYear.value,
  savings: reportingYear.value,
})
watch(reportingYear, year => {
  activeYear.revenue = year
  activeYear.savings = year
}, { immediate: true })

const overview = computed(() => {
  const current = periodValue(props.name, props.period, props.start)
  const ytd = yearToDateValue(props.name, props.period, props.start)
  const all = cumulativeValue(props.name, props.period, props.start)
  const endMonth = quarter.value * 3
  const startYear = Number(props.start?.slice(0, 4)) || reportingYear.value
  // 立项当年没有历史归档时，「累计」与「当年」本就相等，用范围文案说明原因
  const cumulativeNote = startYear >= reportingYear.value
    ? `（${startYear}年立项，无历史归档）`
    : `（${startYear}—${reportingYear.value}年）`
  return [
    { title: '本期填报', note: `（${periodLabel.value}）`, current: true, ...current },
    { title: '当年', note: `（${reportingYear.value}年1—${endMonth}月）`, current: false, ...ytd },
    { title: '累计', note: cumulativeNote, current: false, ...all },
  ]
})

const revenueRows = computed(() => [{
  label: '营收支撑',
  months: monthlySeries(props.name, activeYear.revenue, props.start).revenue,
}])

const costRows = computed(() => costSeries(props.name, activeYear.savings, props.start))

const costTotal = computed(() => costRows.value[0].months.map((_, index) => (
  Math.round(costRows.value.reduce((total, row) => total + row.months[index], 0) * 100) / 100
)))

const moneyFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function money(value?: number) {
  return value === undefined ? '—' : moneyFormat.format(value)
}
/** 月度格子：0 表示该月没有数据，显示占位符而不是 0 */
function cell(value: number) {
  if (!value) return '—'
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
function rowTotal(values: number[]) {
  return Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100
}
</script>

<template>
  <div class="economic-content">
    <section class="econ-panel">
      <header class="panel-head">
        <span class="panel-title">系统信息</span>
        <span class="panel-meta">{{ systems.length }} 个系统</span>
      </header>
      <div v-sticky-shadow class="table-wrap">
        <table aria-label="系统信息">
          <thead>
            <tr>
              <th scope="col">系统名称</th>
              <th scope="col">上线时间</th>
              <th scope="col">上线时长</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="system in systems" :key="system.name">
              <th scope="row">{{ system.name }}</th>
              <td>{{ system.start }}</td>
              <td>{{ system.duration }} 个月</td>
              <td class="muted">—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="value-flag" :class="{ 'no-value': hasValue === false }">
      <span class="flag-label">本项目在填报周期是否产生经济价值</span>
      <div class="flag-seg" role="group" aria-label="是否产生经济价值">
        <button type="button" :class="{ on: hasValue === true }" disabled>是</button>
        <button type="button" :class="{ on: hasValue === false }" disabled>否</button>
      </div>
      <span class="flag-note">{{ hasValue === undefined ? '本周期尚未填报' : hasValue ? '已填报经济价值' : '已标记为未产生经济价值' }}</span>
    </div>

    <p v-if="hasValue === false" class="econ-note">
      当前标记为未产生经济价值，经济价值内容不可编辑；审批仅保留统筹推进组审核节点。
    </p>

    <template v-if="hasValue === true">
      <section class="econ-overview">
        <header class="overview-head">
          <span class="overview-title">经济价值</span>
          <span class="overview-unit">单位：万元</span>
        </header>
        <div class="overview-grid">
          <article
            v-for="item in overview"
            :key="item.title"
            class="overview-card"
            :class="{ 'is-current': item.current }"
          >
            <header class="card-head">
              <span class="card-period">{{ item.title }}</span>
              <span class="card-note">{{ item.note }}</span>
            </header>
            <div class="card-metrics">
              <div class="card-block">
                <span class="block-label">营收支撑</span>
                <span class="block-value">{{ money(item.revenue) }}<i>万元</i></span>
              </div>
              <div class="card-block card-cost">
                <span class="block-label">降本增效合计</span>
                <span class="block-value">{{ money(item.savings) }}<i>万元</i></span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section class="mtable-block">
        <header class="mtable-head">
          <div class="mtable-label">
            <span class="mtable-title">营收支撑</span>
            <span class="mtable-sub">按月填报 · 单位 万元</span>
          </div>
          <div class="year-tabs" role="group" aria-label="营收支撑年份">
            <button
              v-for="year in years"
              :key="year"
              type="button"
              :aria-pressed="activeYear.revenue === year"
              @click="activeYear.revenue = year"
            >{{ year }} 年</button>
          </div>
        </header>
        <div v-sticky-shadow class="table-wrap" role="region" aria-label="营收支撑月度表" tabindex="0">
          <table class="monthly-table">
            <thead>
              <tr>
                <th scope="col">维度</th>
                <th v-for="month in months" :key="month" scope="col">{{ month }}月</th>
                <th scope="col">年度合计</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in revenueRows" :key="row.label">
                <th scope="row">{{ row.label }}</th>
                <td v-for="(value, index) in row.months" :key="index" :class="{ muted: !value }">{{ cell(value) }}</td>
                <td class="col-total">{{ money(rowTotal(row.months)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="mtable-block">
        <header class="mtable-head">
          <div class="mtable-label">
            <span class="mtable-title">降本增效</span>
            <span class="mtable-sub">五个维度 · 按月填报 · 单位 万元</span>
          </div>
          <div class="year-tabs" role="group" aria-label="降本增效年份">
            <button
              v-for="year in years"
              :key="year"
              type="button"
              :aria-pressed="activeYear.savings === year"
              @click="activeYear.savings = year"
            >{{ year }} 年</button>
          </div>
        </header>
        <div v-sticky-shadow class="table-wrap" role="region" aria-label="降本增效月度表" tabindex="0">
          <table class="monthly-table">
            <thead>
              <tr>
                <th scope="col">维度</th>
                <th v-for="month in months" :key="month" scope="col">{{ month }}月</th>
                <th scope="col">年度合计</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in costRows" :key="row.key">
                <th scope="row">{{ row.label }}</th>
                <td v-for="(value, index) in row.months" :key="index" :class="{ muted: !value }">{{ cell(value) }}</td>
                <td class="col-total">{{ money(rowTotal(row.months)) }}</td>
              </tr>
              <tr class="total-row">
                <th scope="row">合计</th>
                <td v-for="(value, index) in costTotal" :key="index" :class="{ muted: !value }">{{ cell(value) }}</td>
                <td class="col-total">{{ money(rowTotal(costTotal)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <p v-else-if="hasValue === undefined" class="econ-empty">
      该落地组织在 {{ period }} 尚未填报经济价值，暂无可展示的数据。
    </p>
  </div>
</template>

<style scoped>
.economic-content {
  --sticky-shadow: rgba(15, 23, 42, .10);
  display: grid;
  min-width: 0;
  gap: 12px;
  color: var(--text-hue-1, #303133);
}

/* ---------- 系统信息 ---------- */
.econ-panel {
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
  background: var(--bg-hue-1, #fcfcfc);
}
.panel-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.panel-title { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; }
.panel-title::before {
  content: '';
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: var(--color-primary-hue-6, #0081ff);
}
.panel-meta {
  margin-left: auto;
  height: 22px;
  display: inline-flex;
  align-items: center;
  padding: 0 9px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 11px;
  background: var(--bg-card-hue-1, #f5f7fa);
  color: var(--text-hue-2, #606266);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

/* ---------- 是否产生经济价值 ---------- */
.value-flag {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
  background: var(--bg-hue-1, #fcfcfc);
}
.flag-label { color: var(--text-hue-1, #303133); font-size: 12.5px; font-weight: 500; }
.flag-seg { display: inline-flex; border: 1px solid var(--divider-hue-3, #d7dae0); border-radius: 4px; overflow: hidden; }
.flag-seg button {
  height: 26px;
  padding: 0 13px;
  border: 0;
  background: var(--bg-hue-1, #fcfcfc);
  color: var(--text-hue-2, #606266);
  font: inherit;
  font-size: 12px;
  cursor: default;
}
.flag-seg button + button { border-left: 1px solid var(--divider-hue-3, #d7dae0); }
.flag-seg button.on { background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-6, #0081ff); font-weight: 600; }
.flag-note { color: var(--text-hue-3, #909399); font-size: 11.5px; }
.value-flag.no-value { border-color: var(--color-danger-hue-2, #f5c6c9); background: var(--color-danger-hue-1, #fef0f0); }
.econ-note {
  margin: 0;
  padding: 9px 12px;
  border: 1px solid var(--color-danger-hue-2, #f5c6c9);
  border-radius: 8px;
  background: var(--color-danger-hue-1, #fef0f0);
  color: var(--color-danger-hue-6, #e34d59);
  font-size: 12px;
  line-height: 1.6;
}
.econ-empty {
  margin: 0;
  padding: 28px;
  border: 1px dashed var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
  color: var(--text-hue-3, #909399);
  font-size: 13px;
  text-align: center;
}

/* ---------- 经济价值总计 ---------- */
.econ-overview {
  padding: 12px 14px 14px;
  border: 1px solid var(--color-primary-hue-2, #cce5ff);
  border-radius: 10px;
  background: linear-gradient(180deg, var(--color-primary-hue-1, #e6f2ff) 0%, var(--bg-hue-1, #fcfcfc) 60%);
}
.overview-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.overview-title { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; }
.overview-title::before {
  content: '';
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: var(--color-primary-hue-6, #0081ff);
}
.overview-unit { color: var(--text-hue-3, #909399); font-size: 11px; }
.overview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
.overview-card {
  display: grid;
  gap: 9px;
  min-width: 0;
  padding: 11px 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 9px;
  background: var(--bg-hue-1, #fcfcfc);
}
.overview-card.is-current {
  border-color: var(--color-primary-hue-3, #99ccff);
  background: linear-gradient(180deg, var(--color-primary-hue-1, #e6f2ff) 0%, var(--bg-hue-1, #fcfcfc) 54%);
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 7px;
  border-bottom: 1px dashed var(--divider-hue-2, #e1e4eb);
}
.card-period { color: var(--text-hue-1, #303133); font-size: 13px; font-weight: 700; }
.card-note { color: var(--text-hue-3, #909399); font-size: 10.5px; white-space: nowrap; }
.overview-card.is-current .card-period { color: var(--color-primary-hue-6, #0081ff); }
.card-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.card-block { display: grid; min-width: 0; gap: 3px; }
.card-cost { padding-left: 12px; border-left: 1px dashed var(--divider-hue-2, #e1e4eb); }
.block-label { color: var(--text-hue-2, #606266); font-size: 10.5px; line-height: 1.3; }
.block-value {
  color: var(--text-hue-1, #303133);
  font-size: 21px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.2px;
  font-variant-numeric: tabular-nums;
}
.card-cost .block-value { font-size: 18px; }
.block-value i { margin-left: 4px; color: var(--text-hue-3, #909399); font-size: 10px; font-style: normal; font-weight: 400; }
.overview-card.is-current .block-value { color: var(--color-primary-hue-6, #0081ff); }

/* ---------- 月度表 ---------- */
.mtable-block {
  min-width: 0;
  padding: 12px 14px 14px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
  background: var(--bg-hue-1, #fcfcfc);
}
.mtable-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; margin-bottom: 10px; }
.mtable-label { display: flex; align-items: baseline; gap: 8px; }
.mtable-title { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; }
.mtable-title::before {
  content: '';
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: var(--color-primary-hue-6, #0081ff);
}
.mtable-sub { color: var(--text-hue-3, #909399); font-size: 11px; }
.year-tabs { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; }
.year-tabs button {
  padding: 4px 10px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-hue-2, #606266);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;
}
.year-tabs button:hover { color: var(--color-primary-hue-6, #0081ff); }
.year-tabs button[aria-pressed='true'] {
  background: var(--color-primary-hue-1, #e6f2ff);
  color: var(--color-primary-hue-6, #0081ff);
  font-weight: 600;
}

.table-wrap {
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 6px;
  background: var(--bg-hue-1, #fcfcfc);
}
.economic-content table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  white-space: nowrap;
  text-align: right;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}
.economic-content th,
.economic-content td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--divider-hue-1, #f0f2f5);
}
.economic-content thead th {
  background: var(--bg-card-hue-1, #f5f7fa);
  color: var(--text-hue-2, #606266);
  font-weight: 500;
  text-align: right;
}
.economic-content thead th:first-child { text-align: left; }
.economic-content tbody th { font-weight: 600; text-align: left; }
.economic-content tbody tr:last-child > * { border-bottom: 0; }
.economic-content .muted { color: var(--text-hue-3, #909399); }
.economic-content .col-total { font-weight: 600; }

/* 首列固定在左、合计列固定在右，中间 12 个月横向滚动；两侧都用投影区分，不画分隔线 */
.economic-content thead th:first-child,
.economic-content tbody th:first-child {
  position: sticky;
  left: 0;
  z-index: 2;
  min-width: 78px;
  background: var(--bg-hue-1, #fcfcfc);
}
.economic-content thead th:first-child { z-index: 3; background: var(--bg-card-hue-1, #f5f7fa); }
.economic-content thead th:last-child,
.economic-content td.col-total {
  position: sticky;
  right: 0;
  z-index: 2;
  min-width: 84px;
  background: var(--bg-hue-1, #fcfcfc);
}
.economic-content thead th:last-child { z-index: 3; background: var(--bg-card-hue-1, #f5f7fa); }
/* 系统信息表同样首末列固定 */
.economic-content table[aria-label='系统信息'] thead th:last-child,
.economic-content table[aria-label='系统信息'] td:last-child {
  position: sticky;
  right: 0;
  z-index: 2;
  background: var(--bg-hue-1, #fcfcfc);
}
/* 固定列投影：collapse 表格里 box-shadow 画不到单元格外面，贴一条渐变伪元素。
   默认隐藏，只有内容真滚到固定列下面时才由 v-sticky-shadow 挂上的 can-scroll-* 淡入 */
.economic-content thead th:first-child::after,
.economic-content tbody th:first-child::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 100%;
  width: 10px;
  background: linear-gradient(to right, var(--sticky-shadow, rgba(15, 23, 42, .10)), transparent);
  opacity: 0;
  transition: opacity .15s ease;
  pointer-events: none;
}
.economic-content thead th:last-child::before,
.economic-content td.col-total::before,
.economic-content table[aria-label='系统信息'] thead th:last-child::before,
.economic-content table[aria-label='系统信息'] td:last-child::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 100%;
  width: 10px;
  background: linear-gradient(to left, var(--sticky-shadow, rgba(15, 23, 42, .10)), transparent);
  opacity: 0;
  transition: opacity .15s ease;
  pointer-events: none;
}
.table-wrap.can-scroll-left thead th:first-child::after,
.table-wrap.can-scroll-left tbody th:first-child::after { opacity: 1; }
.table-wrap.can-scroll-right thead th:last-child::before,
.table-wrap.can-scroll-right td.col-total::before,
.table-wrap.can-scroll-right table[aria-label='系统信息'] thead th:last-child::before,
.table-wrap.can-scroll-right table[aria-label='系统信息'] td:last-child::before { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .economic-content thead th:first-child::after,
  .economic-content tbody th:first-child::after,
  .economic-content thead th:last-child::before,
  .economic-content td.col-total::before { transition: none; }
}
.economic-content table[aria-label='系统信息'] thead th:last-child { z-index: 3; background: var(--bg-card-hue-1, #f5f7fa); }
.economic-content table[aria-label='系统信息'] thead th:not(:first-child),
.economic-content table[aria-label='系统信息'] td { text-align: left; }
.economic-content .total-row > * { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; }
</style>

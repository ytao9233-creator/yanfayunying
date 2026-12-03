<script setup lang="ts">
import { computed, reactive, watch } from 'vue'

const props = defineProps<{
  period: string
  prototypeExample: boolean
  reportedRevenue?: number
  reportedSavings?: number
}>()

const reportingYear = computed(() => Number(props.period.match(/^\d{4}/)?.[0]) || null)
const quarter = computed(() => Number(props.period.match(/Q([1-4])$/)?.[1]) || null)
const quarterLabel = computed(() => quarter.value ? ['一', '二', '三', '四'][quarter.value - 1] : '')
const years = computed(() => reportingYear.value ? [reportingYear.value - 2, reportingYear.value - 1, reportingYear.value] : [])
const activeYears = reactive<{ revenue: number | null; savings: number | null }>({ revenue: null, savings: null })
watch(reportingYear, year => {
  activeYears.revenue = year
  activeYears.savings = year
}, { immediate: true })

const systems = computed(() => props.prototypeExample ? [
  { name: '核心业务系统', start: '2026-03', duration: '10 个月' },
  { name: '数据中台', start: '2026-05', duration: '8 个月' },
] : [])
const summaries = computed(() => [
  {
    title: '本期填报',
    range: reportingYear.value && quarterLabel.value ? `${reportingYear.value}年第${quarterLabel.value}季度` : props.period,
    revenue: props.prototypeExample ? 300 : props.reportedRevenue,
    savings: props.prototypeExample ? 1490 : props.reportedSavings,
  },
  {
    title: '当年',
    range: reportingYear.value && quarterLabel.value ? `${reportingYear.value}年前${quarterLabel.value}季度` : '',
    revenue: props.prototypeExample ? 934 : undefined,
    savings: props.prototypeExample ? 4221 : undefined,
  },
  {
    title: '累计',
    range: props.prototypeExample ? '2024年–2026年三季度' : '',
    revenue: props.prototypeExample ? 3436.4 : undefined,
    savings: props.prototypeExample ? 9334.3 : undefined,
  },
])
const metrics = computed(() => {
  const revenue = { key: 'revenue', label: '营收支撑', annualTotal: summaries.value[1].revenue } as const
  if (!props.prototypeExample && props.reportedSavings === undefined) return [revenue]
  return [revenue, { key: 'savings', label: '降本增效', annualTotal: summaries.value[1].savings } as const]
})
const months = Array.from({ length: 12 }, (_, index) => index + 1)
const moneyFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function formatAmount(amount?: number) {
  return amount === undefined ? '—' : moneyFormat.format(amount)
}
</script>

<template>
  <div class="economic-content">
    <section class="economic-section">
      <h3 class="economic-title">系统信息</h3>
      <div class="economic-table-wrap">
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
              <td>{{ system.duration }}</td>
              <td>—</td>
            </tr>
            <tr v-if="!systems.length"><td colspan="4" class="empty-cell">暂无系统信息</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="economic-section economic-summary">
      <header class="economic-heading">
        <h3 class="economic-title">经济价值总计</h3>
        <span class="economic-unit">单位：万元</span>
      </header>
      <div class="economic-cards">
        <article v-for="(summary, index) in summaries" :key="summary.title" class="economic-metric" :class="{ 'economic-metric--current': index === 0 }">
          <header class="metric-title">
            <h4>{{ summary.title }}</h4>
            <span v-if="summary.range">（{{ summary.range }}）</span>
          </header>
          <dl class="metric-values">
            <div>
              <dt>营收支撑</dt>
              <dd>{{ formatAmount(summary.revenue) }} <small v-if="summary.revenue !== undefined">万元</small></dd>
            </div>
            <div>
              <dt>降本增效合计</dt>
              <dd>{{ formatAmount(summary.savings) }} <small v-if="summary.savings !== undefined">万元</small></dd>
            </div>
          </dl>
        </article>
      </div>
    </section>

    <section v-for="metric in metrics" :key="metric.key" class="economic-breakdown">
      <header class="economic-heading">
        <div class="breakdown-label">
          <h3>{{ metric.label }}</h3>
          <label v-if="metric.key === 'revenue' && (prototypeExample || reportedRevenue !== undefined)" class="revenue-status">
            <input type="checkbox" :checked="!prototypeExample && reportedRevenue === 0" disabled />
            填报周期暂未产生价值
          </label>
        </div>
        <div v-if="years.length" class="year-options" role="group" :aria-label="metric.label + '年份'">
          <button
            v-for="year in years"
            :key="year"
            type="button"
            :aria-pressed="activeYears[metric.key] === year"
            @click="activeYears[metric.key] = year"
          >{{ year }} 年</button>
        </div>
      </header>
      <div class="economic-table-wrap" role="region" :aria-label="'月度' + metric.label" tabindex="0">
        <table class="monthly-table" :aria-label="`${activeYears[metric.key] ? activeYears[metric.key] + '年' : ''}月度${metric.label}，单位万元`">
          <thead>
            <tr>
              <th scope="col">维度</th>
              <th v-for="month in months" :key="month" scope="col">{{ month }}月</th>
              <th scope="col">合计</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{{ metric.label }}</th>
              <td v-for="month in months" :key="month">—</td>
              <td>{{ formatAmount(activeYears[metric.key] === reportingYear ? metric.annualTotal : undefined) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.economic-content {
  display: grid;
  min-width: 0;
  gap: 14px;
  color: var(--text-hue-1, #303133);
}
.economic-section {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
}
.economic-heading,
.breakdown-label,
.metric-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.economic-heading,
.metric-title { justify-content: space-between; }
.economic-title,
.breakdown-label h3,
.metric-title h4 {
  margin: 0;
  font-weight: 600;
  font-size: 14px;
  line-height: 20px;
}
.economic-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.economic-title::before {
  content: '';
  width: 3px;
  height: 14px;
  background: var(--color-primary-hue-6, #0081ff);
}
.economic-table-wrap {
  margin-top: 12px;
  overflow-x: auto;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 6px;
}
.economic-content table {
  width: 100%;
  border-spacing: 0;
  white-space: nowrap;
  text-align: left;
  font-size: 13px;
}
.economic-content th,
.economic-content td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--divider-hue-2, #e1e4eb);
}
.economic-content thead th {
  background: var(--bg-card-hue-1, #f5f7fa);
  color: var(--text-hue-2, #606266);
  font-weight: 500;
}
.economic-content tbody th { font-weight: 600; }
.economic-content tbody tr:last-child > * { border-bottom: 0; }
.empty-cell { text-align: center; }
.economic-unit,
.metric-title span,
.metric-values small,
.revenue-status,
.empty-cell { color: var(--text-hue-3, #909399); }
.economic-summary { background: color-mix(in srgb, var(--color-primary-hue-1, #e6f2ff) 38%, var(--bg-hue-1, #fcfcfc)); }
.economic-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}
.economic-metric {
  padding: 14px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
  background: var(--bg-hue-1, #fcfcfc);
}
.economic-metric--current { border-color: var(--color-primary-hue-3, #99cdff); }
.economic-metric--current :is(h4, dd) { color: var(--color-primary-hue-6, #0081ff); }
.metric-title {
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--divider-hue-2, #e1e4eb);
}
.metric-title span,
.metric-values small { font-size: 12px; }
.metric-values {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 10px 0 0;
}
.metric-values div + div {
  padding-left: 10px;
  border-left: 1px dashed var(--divider-hue-2, #e1e4eb);
}
.metric-values dt { color: var(--text-hue-2, #606266); font-size: 12px; }
.metric-values dd {
  margin: 4px 0 0;
  font-size: clamp(16px, 1.55vw, 24px);
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.metric-values small { font-weight: 400; white-space: nowrap; }
.year-options {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 6px;
}
.year-options button {
  padding: 5px 9px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-hue-2, #606266);
  font: inherit;
  cursor: pointer;
}
.year-options button[aria-pressed="true"] {
  background: var(--color-primary-hue-1, #e6f2ff);
  color: var(--color-primary-hue-6, #0081ff);
  font-weight: 600;
}
.revenue-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
}
.monthly-table tr > :not(:first-child) { min-width: 47px; text-align: right; }
.monthly-table tr > :first-child { min-width: 90px; }
@media (max-width: 1050px) {
  .economic-cards { grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); }
}
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ValueStatusTag from './ValueStatusTag.vue'
import type { ProjectValueRow } from './project-value-columns'

/**
 * 审核详情（对齐原型 openAuditDetail）。
 *
 * 这是审核人下结论前看的只读页：先把「数从哪来」讲清楚——信息网格 → 计算说明 →
 * 按月明细（1—10 月确认、11—12 月预测）→ 审批履历，最后才是底部的操作按钮。
 * 所以它和「审核意见」弹窗是两个东西：详情负责看，审核弹窗负责下结论。
 */
const props = defineProps<{
  open: boolean
  row: ProjectValueRow | null
  /** 会签人：非空表示当前条目处于会签中，底部操作要换成「完成会签」 */
  cosigners?: string[]
}>()

const emit = defineEmits<{
  close: []
  audit: []
  cosign: []
  'cosign-review': []
}>()

const histOpen = ref(false)
watch(() => props.open, open => { if (open) histOpen.value = false })

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)
const fmt = (value: number | null | undefined) => (value == null ? '—' : new Intl.NumberFormat('zh-CN').format(Math.round(value)))

/**
 * 按月拆数：报表只给到周期合计，明细要有个稳定的展开规则。
 * 用「月份 × 系数」的确定性分布而不是随机，同一行每次打开看到的明细都一致，
 * 否则开发对照原型时会以为数据每次都在变。
 */
function spread(seed: number, total: number, months: number): number[] {
  const weights = Array.from({ length: months }, (_, index) => 8 + ((seed + index * 7) % 11))
  const sum = weights.reduce((acc, weight) => acc + weight, 0)
  let used = 0
  return weights.map((weight, index) => {
    if (index === months - 1) return Math.max(0, total - used)
    const value = Math.round((total * weight) / sum)
    used += value
    return value
  })
}

const revenueTotal = computed(() => props.row?.reportedRevenue || 0)
const savingsTotal = computed(() => props.row?.reportedSavings || 0)
const allTotal = computed(() => revenueTotal.value + savingsTotal.value)

/** 1—10 月为已确认、11—12 月为预测，与原型「确认价值 / 预测价值」两行的口径一致 */
const confirmedTotal = computed(() => Math.round(allTotal.value * 0.82))
const predictedTotal = computed(() => Math.max(0, allTotal.value - confirmedTotal.value))

const monthly = computed(() => {
  const seed = props.row?.id || 1
  const confirmed = spread(seed, confirmedTotal.value, 10)
  const predicted = spread(seed + 3, predictedTotal.value, 2)
  const actual = MONTHS.map((_, index) => (index < 10 ? confirmed[index] : null))
  const forecast = MONTHS.map((_, index) => (index === 10 ? predicted[0] : index === 11 ? predicted[1] : null))
  const total = MONTHS.map((_, index) => (actual[index] || 0) + (forecast[index] || 0))
  return { actual, forecast, total }
})

/** 2025 历史基线：约为本年的 82%，只读展示，用来对照「今年是不是真的涨了」 */
const history = computed(() => {
  const seed = props.row?.id || 1
  return spread(seed + 11, Math.round(allTotal.value * 0.82), 12)
})

const threeYear = computed(() => Math.round(allTotal.value * 0.82 + allTotal.value + allTotal.value * 1.12))
const rate = computed(() => (allTotal.value ? 100 : 0))

const cosigning = computed(() => (props.cosigners || []).length > 0)
const canAct = computed(() => props.row?.status === '待审核' || props.row?.status === '会签中')

const trace = computed(() => `按 ${props.row?.period || '2026年Q4'} 口径归集，与财务台账一致`)

const chain = computed(() => {
  const row = props.row
  if (!row) return []
  const steps = [
    { title: '提交填报', person: row.reporter || row.pm || '—', time: row.period, state: 'done', note: '填报人提交本期经济价值数据' },
    { title: '开展价值计算', person: row.pm || '—', time: row.period, state: 'done', note: '按系统维度逐项计算，形成营收支撑与降本增效明细' },
    { title: '审核', person: '价值审核人', time: '', state: cosigning.value ? 'pending' : row.status === '待审核' ? 'doing' : 'done', note: cosigning.value ? '会签处理中' : '等待价值审核人给出结论' },
  ]
  if (cosigning.value) {
    steps.push({ title: '会签', person: (props.cosigners || []).join('、'), time: '', state: 'doing', note: '会签人全部通过后返回原节点继续流转' })
  }
  steps.push({ title: '归档 / 阅知', person: '统筹推进组', time: '', state: 'pending', note: '审核通过后纳入价值归档并对相关角色开放阅知' })
  return steps
})
</script>

<template>
  <div v-if="open && row" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal audit-detail" role="dialog" aria-modal="true" aria-labelledby="ad-title">
      <header>
        <div class="ad-head-main">
          <strong id="ad-title">{{ row.name }}</strong>
          <p class="ad-sub">{{ row.code }} · {{ row.field }}　|　{{ row.direction }} / {{ row.detail }}</p>
          <div class="ad-badges">
            <ValueStatusTag :status="row.status" />
            <span class="ad-badge">{{ row.period }}</span>
            <span class="ad-badge">{{ row.organization }}</span>
            <span v-if="cosigning" class="ad-badge is-warn">会签中 · {{ (cosigners || []).join('、') }}</span>
          </div>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <div class="ad-body">
        <!-- 基本信息：一眼看完「谁填的、按什么口径算的、达成多少」 -->
        <div class="ad-grid">
          <div><span>业务领域 / 细分领域</span><b>{{ row.field }} / {{ row.subdivision }}</b></div>
          <div><span>项目状态</span><b>{{ row.lifecycle || '—' }}</b></div>
          <div><span>填报人 / 复核人</span><b>{{ row.reporter || '—' }} / {{ row.pm }}</b></div>
          <div><span>计算口径</span><b>按系统维度逐项计算后汇总</b></div>
          <div><span>填报周期</span><b>{{ row.period }}</b></div>
          <div><span>本期确认 / 全年</span><b>{{ fmt(confirmedTotal) }} / {{ fmt(allTotal) }} 万元</b></div>
          <div><span>达成率</span><b class="is-strong">{{ rate }}%</b></div>
        </div>

        <div class="ad-kv-row">
          <span>三年可追溯价值</span>
          <b>{{ fmt(threeYear) }} 万元</b>
          <em>2024—2026 按同一统计范围累加</em>
        </div>

        <section class="ad-block">
          <h4>计算说明</h4>
          <p>{{ trace }}。营收支撑按当月实际结算金额归集，降本增效按人力与资源节省折算，折算系数以财务台账复核为准。</p>
        </section>

        <section class="ad-block">
          <div class="ad-block-head">
            <h4>月度价值明细<span class="ad-unit">单价：万元</span></h4>
            <button type="button" class="ad-hist-btn" :aria-pressed="histOpen" @click="histOpen = !histOpen">
              历史数据{{ histOpen ? ' · 收起' : '' }}
            </button>
          </div>
          <div class="ad-table-wrap">
            <table class="ad-table">
              <thead>
                <tr><th scope="col">维度</th><th v-for="month in MONTHS" :key="month" scope="col">{{ month }}月</th><th scope="col">合计</th></tr>
              </thead>
              <tbody>
                <tr v-if="histOpen" class="is-hist">
                  <th scope="row">2025 实际（历史）</th>
                  <td v-for="(value, index) in history" :key="index">{{ fmt(value) }}</td>
                  <td class="is-total">{{ fmt(history.reduce((acc, value) => acc + value, 0)) }}</td>
                </tr>
                <tr>
                  <th scope="row">确认价值（1—10 月）</th>
                  <td v-for="(value, index) in monthly.actual" :key="index" :class="{ 'is-empty': value == null }">{{ fmt(value) }}</td>
                  <td class="is-total">{{ fmt(confirmedTotal) }}</td>
                </tr>
                <tr>
                  <th scope="row">预测价值（11—12 月）</th>
                  <td v-for="(value, index) in monthly.forecast" :key="index" :class="{ 'is-empty': value == null }">{{ fmt(value) }}</td>
                  <td class="is-total">{{ fmt(predictedTotal) }}</td>
                </tr>
                <tr class="is-sum">
                  <th scope="row">{{ row.period.slice(0, 4) }} 全年合计</th>
                  <td v-for="(value, index) in monthly.total" :key="index">{{ fmt(value) }}</td>
                  <td class="is-total">{{ fmt(allTotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="ad-hint">口径：确认价值按 1—10 月已结账金额，11—12 月为预测值，合计 {{ fmt(allTotal) }} 万元。</p>
        </section>

        <section class="ad-block">
          <h4>审批履历</h4>
          <ol class="ad-chain">
            <li v-for="(step, index) in chain" :key="index" :class="step.state">
              <span class="ad-dot">{{ step.state === 'done' ? '✓' : index + 1 }}</span>
              <div>
                <b>{{ step.title }}</b>
                <span class="ad-chain-person">{{ step.person }}<template v-if="step.time"> · {{ step.time }}</template></span>
                <p>{{ step.note }}</p>
              </div>
            </li>
          </ol>
        </section>
      </div>

      <footer>
        <span class="ad-foot-hint">
          {{ cosigning ? '该条目有待处理会签，请完成会签后再审核。' : canAct ? '当前节点待您审核，通过后纳入归档；退回需填写理由。' : '该条目已完成当前节点流转。' }}
        </span>
        <button type="button" class="normal" @click="emit('close')">关闭</button>
        <template v-if="cosigning">
          <button type="button" class="primary" disabled title="会签处理中，暂不可审核">审核</button>
          <button type="button" class="primary" @click="emit('cosign-review')">完成会签</button>
        </template>
        <template v-else>
          <button type="button" class="normal" :disabled="!canAct" @click="emit('cosign')">发起会签</button>
          <button type="button" class="primary" :disabled="!canAct" @click="emit('audit')">审核</button>
        </template>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.audit-detail { display: flex; flex-direction: column; width: min(1080px, 100%); max-height: 90vh; padding: 0; overflow: hidden; }
.audit-detail > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.ad-head-main { min-width: 0; }
.ad-head-main strong { font-size: 16px; color: var(--text-hue-1, #303133); }
.ad-sub { margin: 4px 0 0; font-size: 12px; color: var(--text-hue-3, #909399); }
.ad-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ad-badge { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 4px; background: var(--bg-card-hue-2, #eef1f6); color: var(--text-hue-2, #606266); font-size: 12px; }
.ad-badge.is-warn { background: rgba(230, 145, 20, .12); color: #b26a00; }
.close { border: 0; background: none; font-size: 24px; line-height: 1; color: #909399; cursor: pointer; }

.ad-body { display: grid; gap: 16px; padding: 16px 24px; overflow: auto; }
.ad-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 12px; padding: 14px 16px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-card-hue-1, #f7f8fa); }
.ad-grid > div { display: grid; gap: 4px; min-width: 0; }
.ad-grid span { font-size: 12px; color: var(--text-hue-3, #909399); }
.ad-grid b { font-size: 13px; font-weight: 500; color: var(--text-hue-1, #303133); }
.ad-grid b.is-strong { color: var(--color-primary-hue-6, #0081ff); font-size: 15px; font-weight: 600; }

.ad-kv-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; padding: 12px 16px; border: 1px solid var(--color-primary-hue-2, #cfe4ff); border-radius: 6px; background: var(--color-primary-hue-1, #f2f8ff); font-size: 13px; }
.ad-kv-row span { color: var(--text-hue-2, #606266); }
.ad-kv-row b { font-size: 18px; color: var(--color-primary-hue-6, #0081ff); }
.ad-kv-row em { font-style: normal; font-size: 12px; color: var(--text-hue-3, #909399); }

.ad-block { display: grid; gap: 8px; }
.ad-block-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ad-block h4 { display: flex; align-items: baseline; gap: 8px; margin: 0; font-size: 13px; font-weight: 600; color: var(--text-hue-1, #303133); }
.ad-unit { font-size: 12px; font-weight: 400; color: var(--text-hue-3, #909399); }
.ad-block > p { margin: 0; font-size: 12px; line-height: 1.7; color: var(--text-hue-2, #606266); }
.ad-hist-btn { height: 28px; padding: 0 10px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-2, #606266); font: inherit; font-size: 12px; line-height: 1; cursor: pointer; }
.ad-hist-btn[aria-pressed='true'] { border-color: var(--color-primary-hue-6, #0081ff); color: var(--color-primary-hue-6, #0081ff); }

.ad-table-wrap { overflow-x: auto; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; }
.ad-table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.ad-table th, .ad-table td { padding: 8px 10px; border-bottom: 1px solid var(--divider-hue-2, #eef0f4); text-align: right; white-space: nowrap; }
.ad-table thead th { background: var(--bg-card-hue-1, #f7f8fa); color: var(--text-hue-2, #606266); font-weight: 500; text-align: right; }
.ad-table thead th:first-child, .ad-table tbody th { text-align: left; }
.ad-table tbody th { position: sticky; left: 0; background: var(--bg-elevated, #fff); font-weight: 500; color: var(--text-hue-1, #303133); }
.ad-table td { color: var(--text-hue-1, #303133); }
.ad-table td.is-empty { color: var(--text-hue-4, #c0c4cc); }
.ad-table .is-total { font-weight: 600; }
.ad-table .is-hist td, .ad-table .is-hist th { color: var(--text-hue-3, #909399); background: var(--bg-card-hue-1, #f7f8fa); }
.ad-table .is-sum th, .ad-table .is-sum td { border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-card-hue-1, #f7f8fa); font-weight: 600; }
.ad-hint { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }

.ad-chain { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.ad-chain li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 10px; }
.ad-dot { width: 22px; height: 22px; border-radius: 50%; background: var(--bg-card-hue-2, #eef1f6); color: var(--text-hue-3, #909399); font-size: 11px; line-height: 22px; text-align: center; }
.ad-chain li.done .ad-dot { background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-6, #0081ff); }
.ad-chain li.doing .ad-dot { background: var(--color-primary-hue-6, #0081ff); color: #fff; }
.ad-chain b { font-size: 13px; font-weight: 600; color: var(--text-hue-1, #303133); }
.ad-chain-person { margin-left: 8px; font-size: 12px; color: var(--text-hue-3, #909399); }
.ad-chain p { margin: 2px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-hue-2, #606266); }

.audit-detail > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.ad-foot-hint { flex: 1 1 auto; font-size: 12px; color: var(--text-hue-3, #909399); }
</style>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { IconChevronLeft, IconTime } from '@opentiny/vue-icon'
import ValueStatusTag from './ValueStatusTag.vue'
import ValueCalcDialog from './ValueCalcDialog.vue'
import {
  COST_ROWS as COST_ROWS_DATA,
  INNOVATION_ROWS as INNOVATION_ROWS_DATA,
  emptyFillDraft,
  emptyMonths,
  type CostKey,
  type FillDraft,
  type MonthValues,
} from './fill-model'
import type { ProjectValueRow } from './project-value-columns'

const props = defineProps<{
  project: ProjectValueRow
  organizations: string[]
  drafts: Record<string, FillDraft>
  status: string
  taskName?: string
  deadline?: string
  instructions?: string
  notifier?: string
  history: { action: string; actor: string; detail: string }[]
  approvers?: string[]
}>()

const emit = defineEmits<{
  back: []
  save: [payload: { organization: string; draft: FillDraft }]
  submit: [payload: { organization: string; draft: FillDraft; approvers: Record<string, string> }]
  assign: []
  notify: []
}>()

const BackIcon = IconChevronLeft()
const TimeIcon = IconTime()

const categories = ['经济价值', '创新价值', '战略价值', '市场价值', '风控价值'] as const
const category = ref<string>('经济价值')
const organization = ref(props.organizations[0] || '—')
const draft = reactive<FillDraft>(emptyFillDraft())
const savedAt = ref('')
const submitOpen = ref(false)

/** 系统信息：价值计算弹窗按系统分别录入明细，这里只做界面配置 */
const systemOptions = ['核心业务系统', '数据中台', '会员系统', '订单中心', '财务共享']
const systems = ref([
  { name: '核心业务系统', online: '2026-09' },
  { name: '数据中台', online: '2026-11' },
])
function addSystem() {
  const used = new Set(systems.value.map(item => item.name))
  const next = systemOptions.find(name => !used.has(name)) || '核心业务系统'
  systems.value.push({ name: next, online: '2026-12' })
}
function removeSystem(index: number) {
  if (systems.value.length <= 1) return
  systems.value.splice(index, 1)
}
function runtimeOf(online: string) {
  if (!online) return '—'
  const [year, month] = online.split('-').map(Number)
  const diff = (2026 - year) * 12 + (12 - month) + 1
  return diff > 0 ? `${diff} 个月` : '—'
}

/** 价值计算弹窗：现在只服务营收支撑明细，降本增效仍按维度手填 */
const calcOpen = ref(false)
const calcMonth = ref(1)
function openCalc() {
  const first = [...editableMonths.value][0] ?? 0
  calcMonth.value = first + 1
  calcOpen.value = true
}
function onCalcConfirm(payload: { month: number; amount: number }) {
  // 演示：把明细汇总值写回该月填报格
  draft.revenue[payload.month - 1] = Math.round(payload.amount * 100) / 100
  calcOpen.value = false
}

const FLOW_NODES = [
  { key: 'owner', label: '项目负责人填报' },
  { key: 'dept', label: '部门负责人审核' },
  { key: 'pmo', label: 'PMO 复核' },
  { key: 'director', label: '业务总监终审' },
]
const approverForm = reactive<Record<string, string>>({ owner: '', dept: '', pmo: '', director: '' })

const COST_ROWS = COST_ROWS_DATA
const INNOVATION_ROWS = INNOVATION_ROWS_DATA
const TEXT_SECTIONS = [
  { key: 'strategy', label: '战略价值', hint: '说明与公司战略 / 规划的对应关系、长期价值与关键里程碑，1—50 字。' },
  { key: 'market', label: '市场价值', hint: '说明市场拓展、品牌影响与客户口碑等方面的价值，1—50 字。' },
  { key: 'risk', label: '风控价值', hint: '说明风险规避、合规保障与损失防范等方面的价值，1—50 字。' },
] as const
const months = Array.from({ length: 12 }, (_, index) => index + 1)

const quarter = computed(() => Number(props.project.period.match(/Q([1-4])$/)?.[1]) || 4)
const quarterLabel = computed(() => ['一', '二', '三', '四'][quarter.value - 1])
const reportingYear = computed(() => Number(props.project.period.match(/^\d{4}/)?.[0]) || null)
const editableMonths = computed(() => {
  const start = (quarter.value - 1) * 3
  return new Set([start, start + 1, start + 2])
})
const editable = computed(() => ['待填报', '已退回', '审批中'].includes(props.status))

function loadDraft() {
  const source = props.drafts[organization.value]
  const base = emptyFillDraft()
  Object.assign(draft, {
    ...base,
    ...(source || {}),
    revenue: [...(source?.revenue || base.revenue)],
    cost: Object.fromEntries(COST_ROWS.map(row => [row.key, [...(source?.cost?.[row.key] || emptyMonths())]])) as Record<CostKey, MonthValues>,
    innovation: { ...base.innovation, ...(source?.innovation || {}) },
    texts: { ...base.texts, ...(source?.texts || {}) },
  })
  savedAt.value = source?.updatedAt || ''
}
watch(organization, loadDraft, { immediate: true })

function sumOf(values: MonthValues, onlyEditable = false) {
  return values.reduce((total, value, index) => (onlyEditable && !editableMonths.value.has(index) ? total : total + (Number(value) || 0)), 0)
}
const periodRevenue = computed(() => (draft.hasValue ? sumOf(draft.revenue, true) : 0))
const yearRevenue = computed(() => (draft.hasValue ? sumOf(draft.revenue) : 0))
const costRows = computed(() => COST_ROWS.map(row => ({
  ...row,
  values: draft.cost[row.key],
  yearTotal: sumOf(draft.cost[row.key]),
})))
const periodSavings = computed(() => (draft.hasValue ? COST_ROWS.reduce((total, row) => total + sumOf(draft.cost[row.key], true), 0) : 0))
const yearSavings = computed(() => (draft.hasValue ? COST_ROWS.reduce((total, row) => total + sumOf(draft.cost[row.key]), 0) : 0))

const moneyFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function amount(value: number) {
  return value ? moneyFormat.format(value) : '—'
}
function setMonth(values: MonthValues, index: number, raw: string) {
  const parsed = Number(raw)
  values[index] = Number.isFinite(parsed) ? Math.max(0, Math.round(parsed * 100) / 100) : 0
}
function readOnlyMonth(index: number) {
  return !editable.value || !editableMonths.value.has(index)
}
const filledTotal = computed(() => periodRevenue.value + periodSavings.value)
const canSubmit = computed(() => editable.value && (!draft.hasValue || filledTotal.value > 0 || Object.values(draft.innovation).some(value => value > 0)))

function snapshot(): FillDraft {
  return {
    hasValue: draft.hasValue,
    revenue: [...draft.revenue],
    cost: Object.fromEntries(COST_ROWS.map(row => [row.key, [...draft.cost[row.key]]])) as Record<CostKey, MonthValues>,
    innovation: { ...draft.innovation },
    texts: { ...draft.texts },
    updatedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
  }
}
function saveDraft() {
  if (!editable.value) return
  const payload = snapshot()
  savedAt.value = payload.updatedAt || ''
  emit('save', { organization: organization.value, draft: payload })
}
function openSubmit() {
  if (!canSubmit.value) return
  approverForm.owner = props.project.reporter || props.project.pm || props.notifier || (props.approvers?.[0] || '')
  approverForm.dept = approverForm.dept || props.notifier || ''
  approverForm.pmo = approverForm.pmo || (props.approvers?.[1] || '')
  approverForm.director = approverForm.director || (props.approvers?.[2] || '')
  submitOpen.value = true
}
function confirmSubmit() {
  const payload = snapshot()
  emit('submit', { organization: organization.value, draft: payload, approvers: { ...approverForm } })
  submitOpen.value = false
}
function remainingOf(text?: string) {
  return 50 - (text?.length || 0)
}
const activeTextKey = computed(() => (TEXT_SECTIONS.find(item => item.label === category.value)?.key || 'strategy') as 'strategy' | 'market' | 'risk')
const activeTextHint = computed(() => TEXT_SECTIONS.find(item => item.label === category.value)?.hint || '')
const activeText = computed({
  get: () => draft.texts[activeTextKey.value],
  set: (value: string) => { draft.texts[activeTextKey.value] = value },
})
</script>

<template>
  <article class="value-fill" aria-labelledby="fill-title">
    <button class="detail-back-link" type="button" @click="emit('back')">
      <BackIcon aria-hidden="true" /> 返回工作台
    </button>
    <div class="detail-card">
    <header class="fill-heading">
      <div class="fill-heading-main">
      <h1 id="fill-title">
        {{ project.name }}
        <span v-if="project.code" class="project-id">项目编号：{{ project.code }}</span>
      </h1>
      <div class="fill-meta">
        <span>填报人：<strong>{{ project.reporter || project.pm || '—' }}</strong></span>
        <span>默认知会人：<strong>{{ notifier || '—' }}</strong></span>
        <ValueStatusTag :status="status" />
        <span v-if="taskName" class="fill-task">{{ taskName }}</span>
        <!-- 周期并入元信息排，不再单独占一行 -->
        <span class="period-tag">
          <TimeIcon aria-hidden="true" />
          <span>填报周期 {{ project.period }}</span>
          <span v-if="deadline" class="tag-deadline">截止 {{ deadline }}</span>
        </span>
      </div>
      </div>
      <div class="fill-actions">
        <span v-if="savedAt" class="saved-hint">已暂存 {{ savedAt }}</span>
        <button class="fill-button" type="button" @click="emit('assign')">指派</button>
        <button class="fill-button" type="button" @click="emit('notify')">知会</button>
        <button class="fill-button" type="button" :disabled="!editable" @click="saveDraft">暂存</button>
        <button class="fill-button fill-primary" type="button" :disabled="!canSubmit" @click="openSubmit">保存并提交审批</button>
      </div>
    </header>

    <div class="fill-instructions">
      <strong>填报说明</strong>
      <span>{{ instructions || '请按本填报周期实际发生的价值逐项填写：金额统一为万元，数量统一为个；本季度月份可录入，其余月份为历史归档只读。' }}</span>
    </div>

    <div class="fill-workspace">
      <nav class="category-menu" aria-label="价值类别">
        <span class="menu-caption">价值类别</span>
        <button
          v-for="item in categories"
          :key="item"
          type="button"
          :aria-pressed="category === item"
          @click="category = item"
        >{{ item }}</button>
        <div class="menu-divider"></div>
        <button type="button" :aria-pressed="category === '审批记录'" @click="category = '审批记录'">审批记录</button>
      </nav>

      <div class="fill-main">
        <section v-if="organizations.length" class="organization-tabs" role="group" aria-label="选择落地组织">
          <button
            v-for="item in organizations"
            :key="item"
            type="button"
            :aria-pressed="organization === item"
            @click="organization = item"
          >{{ item }}</button>
        </section>

        <section v-if="category === '经济价值'" class="fill-panel" aria-label="经济价值">
          <header class="panel-heading">
            <h2>经济价值</h2>
            <span class="panel-hint">本期填报 {{ reportingYear }} 年第{{ quarterLabel }}季度（{{ editableMonths.size }} 个月可录入）</span>
          </header>

          <section class="system-block" aria-label="系统信息">
            <header class="system-heading">
              <h3>系统信息</h3>
              <span class="panel-hint">经济价值按系统归集，价值计算弹窗以这里配置的系统为准</span>
            </header>
            <table class="system-table">
              <thead>
                <tr><th>系统名称</th><th>上线时间</th><th>上线时长</th><th class="system-act">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="(system, index) in systems" :key="index">
                  <td>
                    <select v-model="system.name" :disabled="!editable" :aria-label="`第 ${index + 1} 个系统名称`">
                      <option v-for="option in systemOptions" :key="option" :value="option">{{ option }}</option>
                    </select>
                  </td>
                  <td><input v-model="system.online" type="month" :disabled="!editable" :aria-label="`第 ${index + 1} 个系统上线时间`" /></td>
                  <td class="system-runtime">{{ runtimeOf(system.online) }}</td>
                  <td class="system-act">
                    <button
                      v-if="systems.length > 1"
                      type="button"
                      class="system-del"
                      :disabled="!editable"
                      :aria-label="`删除 ${system.name}`"
                      @click="removeSystem(index)"
                    >删除</button>
                    <span v-else class="system-lock">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <button type="button" class="system-add" :disabled="!editable" @click="addSystem">＋ 添加系统</button>
          </section>

          <label class="value-flag">
            <span>本项目在填报周期是否产生经济价值</span>
            <div class="value-condition" role="group" aria-label="是否产生经济价值">
              <button type="button" :class="{ selected: draft.hasValue }" :disabled="!editable" @click="draft.hasValue = true">是</button>
              <button type="button" :class="{ selected: !draft.hasValue }" :disabled="!editable" @click="draft.hasValue = false">否</button>
            </div>
          </label>

          <div class="economic-cards">
            <article class="economic-card">
              <h3>本期填报</h3>
              <dl>
                <div><dt>营收支撑</dt><dd>{{ amount(periodRevenue) }}</dd></div>
                <div><dt>降本增效合计</dt><dd>{{ amount(periodSavings) }}</dd></div>
              </dl>
            </article>
            <article class="economic-card">
              <h3>当年累计</h3>
              <dl>
                <div><dt>营收支撑</dt><dd>{{ amount(yearRevenue) }}</dd></div>
                <div><dt>降本增效合计</dt><dd>{{ amount(yearSavings) }}</dd></div>
              </dl>
            </article>
            <article class="economic-card">
              <h3>累计（历史归档）</h3>
              <dl>
                <div><dt>营收支撑</dt><dd>—</dd></div>
                <div><dt>降本增效合计</dt><dd>—</dd></div>
              </dl>
            </article>
          </div>

          <div :class="{ 'fill-disabled': !draft.hasValue }">
            <div class="month-block">
              <header class="month-heading">
                <h3>营收支撑</h3>
                <span class="panel-hint">单位：万元</span>
                <button v-if="editable" type="button" class="calc-entry" @click="openCalc">价值计算</button>
              </header>
              <div class="month-scroll">
                <table class="month-table" aria-label="营收支撑月度填报，单位万元">
                  <thead>
                    <tr><th scope="col">维度</th><th v-for="month in months" :key="month" scope="col">{{ month }}月</th><th scope="col">合计</th></tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">营收支撑</th>
                      <td v-for="(month, index) in months" :key="month">
                        <input
                          v-if="!readOnlyMonth(index)"
                          type="number"
                          min="0"
                          step="0.01"
                          :value="draft.revenue[index] || ''"
                          :aria-label="`营收支撑 ${month} 月`"
                          @input="setMonth(draft.revenue, index, ($event.target as HTMLInputElement).value)"
                        />
                        <span v-else class="readonly-value">{{ draft.revenue[index] ? moneyFormat.format(draft.revenue[index]) : '—' }}</span>
                      </td>
                      <td class="month-total">{{ amount(sumOf(draft.revenue)) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="month-block">
              <header class="month-heading">
                <h3>降本增效</h3>
                <span class="panel-hint">单位：万元</span>
              </header>
              <div class="month-scroll">
                <table class="month-table" aria-label="降本增效月度填报，单位万元">
                  <thead>
                    <tr><th scope="col">维度</th><th v-for="month in months" :key="month" scope="col">{{ month }}月</th><th scope="col">合计</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in costRows" :key="row.key">
                      <th scope="row">{{ row.label }}</th>
                      <td v-for="(month, index) in months" :key="month">
                        <input
                          v-if="!readOnlyMonth(index)"
                          type="number"
                          min="0"
                          step="0.01"
                          :value="draft.cost[row.key][index] || ''"
                          :aria-label="`${row.label} ${month} 月`"
                          @input="setMonth(draft.cost[row.key], index, ($event.target as HTMLInputElement).value)"
                        />
                        <span v-else class="readonly-value">{{ draft.cost[row.key][index] ? moneyFormat.format(draft.cost[row.key][index]) : '—' }}</span>
                      </td>
                      <td class="month-total">{{ amount(row.yearTotal) }}</td>
                    </tr>
                    <tr class="month-summary-row">
                      <th scope="row">合计</th>
                      <td v-for="(month, index) in months" :key="month">{{ amount(costRows.reduce((total, row) => total + (row.values[index] || 0), 0)) }}</td>
                      <td class="month-total">{{ amount(yearSavings) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section v-else-if="category === '创新价值'" class="fill-panel" aria-label="创新价值">
          <header class="panel-heading">
            <h2>创新价值</h2>
            <span class="panel-hint">按本填报周期实际数量填写，单位：个</span>
          </header>
          <div class="innovation-grid">
            <label v-for="row in INNOVATION_ROWS" :key="row.key">
              <span>{{ row.label }}</span>
              <input
                v-model.number="draft.innovation[row.key]"
                type="number"
                min="0"
                step="1"
                :disabled="!editable"
                :aria-label="row.label + '，单位个'"
              />
              <em>个</em>
            </label>
          </div>
        </section>

        <section v-else-if="category === '审批记录'" class="fill-panel" aria-label="审批记录">
          <header class="panel-heading"><h2>审批记录</h2></header>
          <ol v-if="history.length" class="approval-list">
            <li v-for="(entry, index) in history" :key="index">
              <strong>{{ entry.action }}</strong>
              <span>{{ entry.actor }}</span>
              <p>{{ entry.detail }}</p>
            </li>
          </ol>
          <p v-else class="empty-record">暂无审批记录</p>
        </section>

        <section v-else class="fill-panel" :aria-label="category">
          <header class="panel-heading">
            <h2>{{ category }}</h2>
            <span class="panel-hint">{{ activeTextHint }}</span>
          </header>
          <div class="text-block">
            <textarea
              v-model="activeText"
              maxlength="50"
              rows="5"
              :disabled="!editable"
              :placeholder="'请输入' + category + '说明（1—50 字）'"
              :aria-label="category + '说明'"
            ></textarea>
            <span class="text-counter">{{ remainingOf(activeText) }} 字可填</span>
          </div>
        </section>
      </div>

    </div>

    <section class="approval-strip" aria-label="填报审批流">
      <span class="approval-strip-label">审批流</span>
      <ol>
        <li v-for="(node, index) in FLOW_NODES" :key="node.key" :class="{ current: index === 0 }">
          <span class="node-index">{{ index + 1 }}</span>
          <strong>{{ node.label }}</strong>
          <small>{{ index === 0 ? '待提交' : '提交后流转' }}</small>
        </li>
      </ol>
    </section>
    </div>

    <div v-if="submitOpen" class="submit-backdrop" @click.self="submitOpen = false">
      <section class="submit-dialog" role="dialog" aria-modal="true" aria-labelledby="submit-title">
        <header>
          <h3 id="submit-title">配置审批流并提交</h3>
          <button type="button" aria-label="关闭" @click="submitOpen = false">×</button>
        </header>
        <p class="submit-summary">本期填报合计 <strong>{{ amount(filledTotal) }}</strong> 万元，提交后将按以下节点流转。</p>
        <div class="node-config">
          <label v-for="node in FLOW_NODES" :key="node.key">
            <span>{{ node.label }}</span>
            <select v-model="approverForm[node.key]" :disabled="node.key === 'owner'">
              <option v-if="!approverForm[node.key]" value="">请选择审批人</option>
              <option v-for="person in approvers || []" :key="person" :value="person">{{ person }}</option>
            </select>
          </label>
        </div>
        <footer>
          <button class="fill-button" type="button" @click="submitOpen = false">取消</button>
          <button class="fill-button fill-primary" type="button" :disabled="!approverForm.dept" @click="confirmSubmit">确认提交</button>
        </footer>
      </section>
    </div>

    <ValueCalcDialog
      :open="calcOpen"
      dimension="营收支撑"
      :year="String(reportingYear || 2026)"
      :month="calcMonth"
      :systems="systems.map(item => item.name)"
      @close="calcOpen = false"
      @confirm="onCalcConfirm"
    />
  </article>
</template>

<style scoped>
.value-fill {
  --surface: var(--bg-hue-1, #fcfcfc);
  --divider: var(--divider-hue-2, #e1e4eb);
  --primary: var(--color-primary-hue-6, #0081ff);
  --primary-light: var(--color-primary-hue-1, #e6f2ff);
  --secondary: var(--text-hue-2, #606266);
  color: var(--text-hue-1, #303133);
  font-size: 14px;
}
.panel-heading,
/* 系统信息表：经济价值按系统归集，是价值计算的口径来源 */
.system-block { display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px; }
/*
 * 月度录入区的块头是「标题 + 单位 + 右侧操作」三段横排。
 * 原来跟 panel-heading 共用 column 规则，三样东西竖着堆了三行，按钮吊在最右边。
 */
.month-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}
.system-heading { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.system-heading h3 { margin: 0; font-size: 14px; font-weight: 600; color: var(--text-hue-1, #303133); }
.system-table { width: 100%; border-collapse: collapse; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; font-size: 13px; }
.system-table th,
.system-table td { padding: 8px 12px; border-bottom: 1px solid var(--divider-hue-1, #f0f2f5); text-align: left; }
.system-table th { background: var(--bg-card-hue-1, #f5f7fa); font-size: 12px; font-weight: 500; color: var(--text-hue-2, #606266); }
.system-table tbody tr:last-child td { border-bottom: 0; }
.system-table td select { width: 100%; max-width: 220px; min-width: 160px; height: 32px; }
.system-table td input { width: 160px; height: 32px; }
.system-runtime { color: var(--text-hue-2, #606266); }
.system-act { width: 64px; text-align: center; }
/* 行内删除用文字链（原来放了个 ⌫ 字形，字体缺字形会显示成方框） */
.system-del { height: 28px; padding: 0 4px; border: 0; background: transparent; color: var(--color-primary-hue-6, #0081ff); font-size: 12px; line-height: 1; cursor: pointer; }
.system-del:hover:not(:disabled) { border-color: #e6412e; color: #e6412e; }
.system-del:disabled { opacity: .4; cursor: not-allowed; }
.system-lock { color: var(--text-hue-3, #909399); }
.system-add { align-self: flex-start; height: 30px; padding: 0 12px; border: 1px dashed var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: transparent; color: var(--color-primary-hue-6, #0081ff); font-size: 12px; cursor: pointer; }
.system-add:hover:not(:disabled) { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }
.system-add:disabled { opacity: .45; cursor: not-allowed; }
/* 表头的「价值计算」入口：原型是点单元格，这里收到表头，避免和手填冲突 */
.calc-entry { margin-left: auto; height: 26px; padding: 0 10px; border: 1px solid var(--color-primary-hue-4, #5caeff); border-radius: 13px; background: rgba(0, 129, 255, .06); color: var(--color-primary-hue-6, #0081ff); font-size: 12px; cursor: pointer; }
.calc-entry:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .12); }
.value-flag {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.fill-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--primary);
  font: inherit;
  cursor: pointer;
}
.fill-back :deep(svg) { width: 14px; height: 14px; fill: currentColor; }
.period-tag :deep(svg) { flex: none; width: 13px; height: 13px; fill: currentColor; }
/*
 * 标题行：标题块（项目名 + 元信息）与右侧操作并排。
 * 之前 .fill-heading 本身没有 display:flex，而 .fill-actions 又被共用规则设成
 * flex-direction:column，结果操作区整块掉到标题下面另起一行（y 从 133 变 304）。
 */
.fill-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.fill-heading-main { flex: 1 1 520px; min-width: 0; }
.fill-actions { flex: none; display: flex; flex-direction: row; align-items: center; gap: 8px; margin: 2px 0 0; }
.saved-hint { color: var(--secondary); font-size: 12px; }
.fill-button {
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--divider);
  border-radius: 4px;
  background: var(--surface);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.fill-button:disabled { opacity: .45; cursor: not-allowed; }
.fill-primary { border-color: var(--primary); background: var(--primary); color: #fff; }
.fill-primary:disabled { opacity: .45; }
.fill-heading h1 { margin: 0; font-size: 22px; font-weight: 700; line-height: 1.4; }
.project-id { margin-left: 8px; padding: 3px 8px; border: 1px solid var(--divider); border-radius: 4px; color: var(--secondary); font-size: 13px; font-weight: 400; }
/* 元信息横排 + 自动换行：填报人 / 知会人 / 状态 / 周期 都是同权重短标签，竖排会拉高标题区 */
.fill-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-top: 8px;
  margin-bottom: 16px;
  color: var(--secondary);
}
.fill-meta strong { color: var(--text-hue-1, #303133); }
.fill-task { color: var(--tertiary); font-size: 12.5px; }
/* 周期标签压到与元信息同高，才能和信息同排 */
.period-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 9px;
  margin-left: 3px;
  border: 1px solid var(--color-warning-hue-3, #f5d8a6);
  border-radius: 4px;
  background: var(--color-warning-hue-1, #fff8e9);
  color: var(--color-warning-hue-8, #855600);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.tag-deadline { padding-left: 8px; margin-left: 1px; border-left: 1px solid currentColor; }
.fill-instructions {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 16px 0;
  padding: 12px 14px;
  border: 1px solid var(--color-primary-hue-2, #cce5ff);
  border-radius: 6px;
  background: var(--surface);
  color: var(--secondary);
  line-height: 1.6;
}
.fill-instructions strong { flex: none; color: var(--primary); }
.fill-workspace { display: grid; grid-template-columns: 174px minmax(0, 1fr); align-items: start; gap: 16px; }
.category-menu { display: grid; gap: 6px; padding: 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.menu-caption { padding: 0 8px 4px; color: var(--secondary); font-size: 13px; }
.category-menu button {
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid var(--divider);
  border-radius: 4px;
  background: var(--surface);
  color: inherit;
  font: inherit;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.category-menu button[aria-pressed="true"] { border-color: var(--color-primary-hue-3, #99ccff); background: var(--primary-light); color: var(--primary); font-weight: 600; }
.menu-divider { margin: 2px 0; border-top: 1px solid var(--divider); }
.fill-main { min-width: 0; display: grid; gap: 12px; }
.organization-tabs { display: flex; gap: 8px; overflow-x: auto; border-bottom: 1px solid var(--divider); }
.organization-tabs button { padding: 8px 16px; border: 0; border-radius: 6px 6px 0 0; background: transparent; color: var(--secondary); font: inherit; white-space: nowrap; cursor: pointer; }
.organization-tabs button[aria-pressed="true"] { background: var(--surface); color: var(--primary); font-weight: 600; box-shadow: inset 0 -2px var(--primary); }
.fill-panel { padding: 16px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.panel-heading { margin-bottom: 14px; }
.panel-heading h2 { margin: 0; font-size: 16px; font-weight: 600; }
.panel-hint { color: var(--secondary); font-size: 12px; }
.value-flag { margin-bottom: 14px; font-size: 13px; color: var(--secondary); }
.value-condition { display: flex; overflow: hidden; border: 1px solid var(--divider); border-radius: 4px; }
.value-condition button { padding: 4px 14px; border: 0; background: var(--surface); color: var(--secondary); font: inherit; cursor: pointer; }
.value-condition button.selected { background: var(--primary-light); color: var(--primary); font-weight: 600; }
.value-condition button:disabled { cursor: not-allowed; }
.economic-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
.economic-card { padding: 12px 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--bg-hue-1, #fcfcfc); }
.economic-card:first-child { border-color: var(--color-primary-hue-3, #99ccff); box-shadow: inset 0 3px var(--primary); }
.economic-card h3 { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: var(--secondary); }
.economic-card dl { display: grid; gap: 6px; margin: 0; }
.economic-card dl div { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
.economic-card dt { color: var(--secondary); }
.economic-card dd { margin: 0; font-variant-numeric: tabular-nums; font-weight: 600; }
.month-block { border: 1px solid var(--divider); border-radius: 6px; margin-bottom: 14px; overflow: hidden; }
.month-heading { padding: 10px 12px; background: var(--bg-card-hue-1, #f5f7fa); border-bottom: 1px solid var(--divider); }
.month-heading h3 { margin: 0; font-size: 14px; font-weight: 600; }
/* 单位紧贴标题，剩余空间都让给右侧按钮，不要居中吊在半空 */
.month-heading .panel-hint { margin-left: 2px; margin-right: auto; }
.month-scroll { overflow-x: auto; }
.month-table { width: 100%; min-width: 900px; border-collapse: collapse; font-size: 12px; }
.month-table th, .month-table td { padding: 6px 4px; border-bottom: 1px solid var(--divider-hue-1, #f0f2f5); text-align: center; }
.month-table thead th { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; color: var(--secondary); white-space: nowrap; }
.month-table thead th:first-child { position: sticky; left: 0; z-index: 2; }
.month-table tbody th { position: sticky; left: 0; z-index: 1; background: var(--surface); text-align: left; white-space: nowrap; font-weight: 600; }
/* 只留布局：高度/边框/底色/字号跟全站输入框一致，由全局样式提供 */
.month-table input {
  width: 78px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.readonly-value { display: inline-block; min-width: 40px; color: var(--text-hue-3, #909399); font-variant-numeric: tabular-nums; }
.month-total { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; font-variant-numeric: tabular-nums; }
.month-summary-row th, .month-summary-row td { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; color: var(--text-hue-1, #303133); font-variant-numeric: tabular-nums; }
.fill-disabled { opacity: .55; pointer-events: none; }
.innovation-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 16px; }
.innovation-grid label { display: flex; align-items: center; gap: 8px; }
.innovation-grid span { flex: 0 0 68px; text-align: right; color: var(--secondary); font-size: 13px; }
.innovation-grid input { flex: 1 1 0; min-width: 0; }
.innovation-grid em { color: var(--text-hue-3, #909399); font-style: normal; font-size: 12px; }
.text-block textarea { width: 100%; }
.text-counter { display: block; margin-top: 6px; color: var(--text-hue-3, #909399); font-size: 12px; }
.approval-strip { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 16px; padding: 10px 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.approval-strip-label { flex: none; font-size: 12px; color: var(--text-hue-3, #909399); }
.approval-strip ol { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; margin: 0; padding: 0; list-style: none; }
.approval-strip li { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--secondary); }
.approval-strip li.current { color: var(--primary); }
.approval-strip li small { font-size: 11px; color: var(--text-hue-3, #909399); }
.approval-flow { padding: 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.approval-flow h2 { margin: 0 0 12px; font-size: 14px; font-weight: 600; }
.approval-flow ol { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
.approval-flow li { display: flex; align-items: flex-start; gap: 8px; color: var(--secondary); font-size: 13px; }
.approval-flow li.current { color: var(--primary); }
.node-index {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;
  border: 1px solid var(--divider);
  border-radius: 50%;
  font-size: 11px;
}
.approval-flow li.current .node-index { border-color: var(--primary); background: var(--primary-light); font-weight: 600; }
.approval-flow strong { display: block; font-weight: 600; }
.approval-flow small { color: var(--text-hue-3, #909399); font-size: 11px; }
.approval-list { margin: 0; padding-left: 20px; }
.approval-list li { padding: 6px 0; }
.approval-list span { margin-left: 8px; color: var(--secondary); }
.approval-list p { margin: 4px 0; overflow-wrap: anywhere; }
.empty-record { padding: 16px 0; margin: 0; color: var(--secondary); }
.submit-backdrop { position: fixed; inset: 0; z-index: 1100; display: grid; place-items: center; padding: 16px; background: rgba(0, 0, 0, .4); }
.submit-dialog { width: min(560px, 100%); padding: 20px; border-radius: 8px; background: var(--surface); box-shadow: var(--box-shadow-base); }
.submit-dialog header { display: flex; align-items: center; justify-content: space-between; }
.submit-dialog h3 { margin: 0; font-size: 16px; }
.submit-dialog header button { border: 0; background: none; font-size: 22px; cursor: pointer; color: inherit; }
.submit-summary { margin: 12px 0; color: var(--secondary); }
.submit-summary strong { color: var(--text-hue-1, #303133); font-size: 16px; }
.node-config { display: grid; gap: 10px; margin: 16px 0; }
.node-config label { display: flex; align-items: center; gap: 12px; font-size: 13px; }
.node-config label > span { flex: none; width: 120px; color: var(--secondary); text-align: right; }
.node-config select { flex: 1 1 0; min-width: 0; }
.submit-dialog footer { display: flex; justify-content: flex-end; gap: 8px; }
@media (max-width: 1200px) {
  .fill-workspace { grid-template-columns: 174px minmax(0, 1fr); }
  .approval-flow { grid-column: 1 / -1; }
  .approval-flow ol { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .economic-cards { grid-template-columns: 1fr; }
  .innovation-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .fill-workspace { grid-template-columns: minmax(0, 1fr); }
  .category-menu { display: flex; flex-wrap: wrap; align-items: center; }
  .menu-divider { display: none; }
  .approval-flow ol { grid-template-columns: 1fr; }
}
</style>

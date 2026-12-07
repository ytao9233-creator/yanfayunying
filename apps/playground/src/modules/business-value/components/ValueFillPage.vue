<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { IconChevronLeft, IconTime } from '@opentiny/vue-icon'
import ValueStatusTag from './ValueStatusTag.vue'
import ValueCalcDialog from './ValueCalcDialog.vue'
import OrgSystemPanels, { type OrgSystemItem } from './OrgSystemPanels.vue'
import ApprovalFlowConfig from './ApprovalFlowConfig.vue'
import {
  AP_NO_VALUE_NODES,
  approvalConfigured,
  createCustomNode,
  defaultApprovalNodes,
  type ApNode,
  type ApprovedFlow,
} from './approval-model'
import {
  COST_ROWS as COST_ROWS_DATA,
  INNOVATION_ROWS as INNOVATION_ROWS_DATA,
  emptyFillDraft,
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
  submit: [payload: { organization: string; draft: FillDraft; approvers: Record<string, string>; flow: ApprovedFlow[] }]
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
const systems = ref<OrgSystemItem[]>([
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
function renameSystem(index: number, name: string) {
  const row = systems.value[index]
  if (row) row.name = name
}
function changeOnline(index: number, online: string) {
  const row = systems.value[index]
  if (row) row.online = online
}

/*
 * 落地组织：填报页允许改名和增删，所以在本地留一份可改的副本。
 * 改名时同步当前选中的组织，否则草稿会挂到旧名字上读不出来。
 */
const orgNames = ref<string[]>([...props.organizations])
watch(() => props.organizations, list => { orgNames.value = [...list] })
function selectOrg(name: string) {
  organization.value = name
}
function addOrg() {
  const used = new Set(orgNames.value)
  const next = ['B10', 'B11', 'B12', 'B17', 'B18'].find(code => !used.has(code)) || `新组织 ${orgNames.value.length + 1}`
  orgNames.value.push(next)
}
function removeOrg(index: number) {
  if (orgNames.value.length <= 1) return
  const [removed] = orgNames.value.splice(index, 1)
  if (organization.value === removed) organization.value = orgNames.value[0]
}
function renameOrg(index: number, name: string) {
  const next = name.trim()
  if (!next) return
  const previous = orgNames.value[index]
  if (previous === next) return
  orgNames.value[index] = next
  if (organization.value === previous) organization.value = next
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

/* ---------- 审批流配置 ----------
 * 每个落地组织一条独立的审批流：按组织名分桶，切换组织页签时读对应那一份。
 * 节点增删改都作用在当前组织那一份上，改完立刻反映到下方的只读审批条。
 */
const apCfg = reactive<Record<string, ApNode[]>>({})
const apOrg = ref(organization.value)

function cfgOf(org: string): ApNode[] {
  if (!apCfg[org]) {
    const list = defaultApprovalNodes()
    // 项目负责人默认取当前填报人，避免每次都要手填
    const init = list.find(node => node.fixed === 'init')
    const owner = props.project.reporter || props.project.pm || props.notifier || props.approvers?.[0] || ''
    if (init && owner) init.persons = [owner]
    apCfg[org] = list
  }
  return apCfg[org]
}
/** 未产生经济价值时只有一条只读的统筹推进组审核，不走可配置的那套 */
const apNodes = computed<ApNode[]>(() => (draft.hasValue ? cfgOf(apOrg.value) : AP_NO_VALUE_NODES))
const apReady = computed(() => !draft.hasValue || approvalConfigured(apNodes.value))

watch(organization, name => { apOrg.value = name })

function apFind(id: string) {
  return cfgOf(apOrg.value).find(node => node.id === id)
}
function addApNode() {
  const list = cfgOf(apOrg.value)
  const finance = list.findIndex(node => node.fixed === 'finance')
  list.splice(finance < 0 ? list.length : finance, 0, createCustomNode())
}
function removeApNode(id: string) {
  const list = cfgOf(apOrg.value)
  const index = list.findIndex(node => node.id === id)
  if (index < 0 || list[index].fixed) return
  list.splice(index, 1)
}
function moveApNode(id: string, dir: -1 | 1) {
  const list = cfgOf(apOrg.value)
  const index = list.findIndex(node => node.id === id)
  const target = index + dir
  if (index < 0 || target < 0 || target >= list.length) return
  if (list[index].fixed || list[target]?.fixed === 'finance') return
  const [moved] = list.splice(index, 1)
  list.splice(target, 0, moved)
}
function renameApNode(id: string, name: string) {
  const node = apFind(id)
  if (node && !node.fixed) node.name = name
}
function addApPerson(id: string, person: string) {
  const node = apFind(id)
  if (!node || node.fixed === 'finance') return
  if (!node.persons.includes(person)) node.persons.push(person)
}
function removeApPerson(id: string, person: string) {
  const node = apFind(id)
  if (!node || node.fixed === 'finance') return
  node.persons = node.persons.filter(name => name !== person)
}

/** 只读展示用：把当前所有组织的节点拼成「节点名：人1、人2」的流转链 */
const approvedFlows = computed<ApprovedFlow[]>(() => orgNames.value.map(org => ({
  organization: org,
  nodes: (draft.hasValue ? cfgOf(org) : AP_NO_VALUE_NODES).map(node => ({ name: node.name, persons: [...node.persons] })),
})))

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

/**
 * 当前季度之前的月份是历史归档数据，草稿里没有真实值。
 * 但「历史数据说明」这个入口只有在只读月份有数字时才点得出来，
 * 所以首次打开时按固定规则铺一份归档数据——只填季度前的月份，本季度三个月留空等录入。
 */
function seedArchived(base: FillDraft) {
  const start = (quarter.value - 1) * 3
  for (let index = 0; index < start; index += 1) {
    base.revenue[index] = ((index * 7 + 13) % 23) + 4
    COST_ROWS.forEach((row, rowIndex) => {
      base.cost[row.key][index] = ((index * 5 + rowIndex * 3) % 7) + 1
    })
  }
}
function loadDraft() {
  const source = props.drafts[organization.value]
  const base = emptyFillDraft()
  if (!source) seedArchived(base)
  Object.assign(draft, {
    ...base,
    ...(source || {}),
    revenue: [...(source?.revenue || base.revenue)],
    cost: Object.fromEntries(COST_ROWS.map(row => [row.key, [...(source?.cost?.[row.key] || base.cost[row.key])]])) as Record<CostKey, MonthValues>,
    innovation: { ...base.innovation, ...(source?.innovation || {}) },
    texts: { ...base.texts, ...(source?.texts || {}) },
  })
  savedAt.value = source?.updatedAt || ''
}
watch(organization, loadDraft, { immediate: true })

/** 历史归档口径：当前季度之前的月份合计，与经济价值第三张卡对应 */
function sumArchived(values: MonthValues) {
  const start = (quarter.value - 1) * 3
  return values.reduce((total, value, index) => (index < start ? total + (Number(value) || 0) : total), 0)
}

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
const archivedRevenue = computed(() => (draft.hasValue ? sumArchived(draft.revenue) : 0))
const archivedSavings = computed(() => (draft.hasValue ? COST_ROWS.reduce((total, row) => total + sumArchived(draft.cost[row.key]), 0) : 0))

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
  apOrg.value = organization.value
  submitOpen.value = true
}
function confirmSubmit() {
  if (!apReady.value) return
  const payload = snapshot()
  // 兼容列表页原有的「审批人映射」写法：固定节点按 key 摊平，自定义节点用序号占位
  const approvers: Record<string, string> = {}
  approvedFlows.value[0]?.nodes.forEach((node, index) => {
    const key = ['owner', 'dept', 'pmo', 'director'][index] || `node${index + 1}`
    approvers[key] = node.persons.join('、')
  })
  emit('submit', { organization: organization.value, draft: payload, approvers, flow: approvedFlows.value })
  submitOpen.value = false
}
/* ---------- 补充材料（对齐原型 supplementBlockHtml） ----------
 * 附件挂在任务上而不是组织上：财务给的材料是按项目给的，不按落地组织拆。
 * 20MB 上限是原型写死的规则，超限的文件直接跳过并提示数量。
 */
interface Attachment { fid: string; name: string; size: number; time: string }
const attachments = ref<Attachment[]>([])
const UPLOAD_LIMIT = 20 * 1024 * 1024
const UPLOAD_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.png,.jpg,.jpeg,.zip'

function nowText() {
  const date = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
function humanSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}
function onSupplementFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])
  let added = 0
  let skipped = 0
  files.forEach((file, index) => {
    if (file.size > UPLOAD_LIMIT) { skipped += 1; return }
    attachments.value.push({ fid: `SF-${Date.now()}-${index}`, name: file.name, size: file.size, time: nowText() })
    added += 1
  })
  input.value = ''
  if (added) showTip(`已添加 ${added} 个补充材料${skipped ? `，${skipped} 个超过 20MB 未添加` : ''}`)
  else if (skipped) showTip('文件超过 20MB，未添加')
}
function removeAttachment(fid: string) {
  attachments.value = attachments.value.filter(file => file.fid !== fid)
  showTip('已删除补充材料')
}
/** 模板是带表头的 CSV，字段与原型 downloadSuppTemplate 一致 */
function downloadTemplate() {
  const head = ['项目名称', '项目编号', '填报周期', '序号', '材料名称', '涉及系统', '涉及价值维度', '材料说明', '对应文件名']
  const rows = [
    [props.project.name, props.project.code || '', props.project.period || '', '1', '', '', '', '', ''],
    ['', '', '', '2', '', '', '', '', ''],
    ['', '', '', '3', '', '', '', '', ''],
  ]
  const cell = (value: string) => `"${String(value).replace(/"/g, '""')}"`
  const csv = `\ufeff${[head, ...rows].map(row => row.map(cell).join(',')).join('\r\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '经济价值补充材料模板.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  showTip('模板已开始下载')
}

/* ---------- 历史数据说明（对齐原型 hist-note） ----------
 * 只读月份的数字点开是一条说明：统计口径 / 基线取值 / 数据来源 + 当月归档值。
 * 浮层挂 body + fixed，月表容器是 overflow:auto，留在原地会被裁掉。
 */
const histNote = ref<{ label: string; month: number; value: number; year: number } | null>(null)
const histStyle = ref<Record<string, string>>({})
function openHistNote(label: string, month: number, value: number, event: MouseEvent) {
  const cell = event.currentTarget as HTMLElement | null
  if (!cell) return
  const rect = cell.getBoundingClientRect()
  const width = 320
  const height = 208
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
  const below = rect.bottom + 6
  const top = below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 6) : below
  histStyle.value = { left: `${left}px`, top: `${top}px`, width: `${width}px` }
  histNote.value = { label, month, value, year: reportingYear.value || 2026 }
}
function closeHistNote() { histNote.value = null }

/** 轻提示：附件与模板下载都需要即时反馈，这里不引入额外的 toast 组件 */
const tip = ref('')
let tipTimer: ReturnType<typeof setTimeout> | undefined
function showTip(message: string) {
  tip.value = message
  if (tipTimer) clearTimeout(tipTimer)
  tipTimer = setTimeout(() => { tip.value = '' }, 2400)
}
onBeforeUnmount(() => {
  if (tipTimer) clearTimeout(tipTimer)
  document.removeEventListener('scroll', closeHistNote, true)
  document.removeEventListener('mousedown', onDocPointerDown, true)
  document.removeEventListener('keydown', onDocKeydown)
})
onMounted(() => {
  // 历史数据浮层跟着表格滚就偏了，滚动和点空白处都直接收起
  document.addEventListener('scroll', closeHistNote, true)
  document.addEventListener('mousedown', onDocPointerDown, true)
  document.addEventListener('keydown', onDocKeydown)
})
function onDocPointerDown(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (target?.closest('[data-hist-note]') || target?.closest('[data-hist-cell]')) return
  closeHistNote()
}
function onDocKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeHistNote()
}

/** 审批人候选池：列表页传进来的审批人 + 项目相关人，去重后供增删 */
const peoplePool = computed(() => {
  const names = [...(props.approvers || []), props.project.reporter, props.project.pm, props.notifier, '景亚楠', '史文婷', '周远', '林嘉']
  return [...new Set(names.filter((name): name is string => !!name && name.trim() !== ''))]
})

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
        <!-- 落地组织 + 系统信息：与详情页同一组件，左右同排（产品要求横排） -->
        <OrgSystemPanels
          :organizations="orgNames"
          :active-org="organization"
          :org-editable="editable"
          :systems="systems"
          :system-options="systemOptions"
          :system-editable="editable && category === '经济价值'"
          :reference="{ year: reportingYear || 2026, month: 12 }"
          @select-org="selectOrg"
          @add-org="addOrg"
          @remove-org="removeOrg"
          @rename-org="renameOrg"
          @add-system="addSystem"
          @remove-system="removeSystem"
          @rename-system="renameSystem"
          @change-online="changeOnline"
        />

        <section v-if="category === '经济价值'" class="fill-panel" aria-label="经济价值">
          <header class="panel-heading">
            <h2>经济价值</h2>
            <span class="panel-hint">本期填报 {{ reportingYear }} 年第{{ quarterLabel }}季度（{{ editableMonths.size }} 个月可录入）</span>
          </header>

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
                <div><dt>营收支撑</dt><dd>{{ amount(archivedRevenue) }}</dd></div>
                <div><dt>降本增效合计</dt><dd>{{ amount(archivedSavings) }}</dd></div>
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
                        <!-- 历史归档月份：数值可点开看统计口径与来源（原型 hist-note） -->
                        <button
                          v-else-if="draft.revenue[index]"
                          type="button"
                          class="readonly-value is-clickable"
                          data-hist-cell
                          :aria-label="`查看营收支撑 ${month} 月历史数据说明`"
                          @click="openHistNote('营收支撑', month, draft.revenue[index], $event)"
                        >{{ moneyFormat.format(draft.revenue[index]) }}</button>
                        <span v-else class="readonly-value">—</span>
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
                        <button
                          v-else-if="draft.cost[row.key][index]"
                          type="button"
                          class="readonly-value is-clickable"
                          data-hist-cell
                          :aria-label="`查看${row.label} ${month} 月历史数据说明`"
                          @click="openHistNote(row.label, month, draft.cost[row.key][index], $event)"
                        >{{ moneyFormat.format(draft.cost[row.key][index]) }}</button>
                        <span v-else class="readonly-value">—</span>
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

          <!-- 补充材料：挂在经济价值末尾，未产生价值时也可上传 -->
          <section class="supp-block" aria-label="补充材料">
            <header class="supp-head">
              <div class="supp-head-main">
                <h3>
                  补充材料
                  <span class="supp-badge">{{ attachments.length ? `${attachments.length} 个附件` : '可选' }}</span>
                </h3>
                <p>上传财务提供的经济价值补充材料，下载模板后进行填写；同时支持上传其他补充材料，包含 PDF / Excel / 图片，单个文件不超过 20MB。</p>
              </div>
              <div class="supp-actions">
                <button type="button" class="supp-btn" @click="downloadTemplate">下载模板</button>
                <label v-if="editable" class="supp-btn supp-btn-primary">
                  上传附件
                  <input
                    type="file"
                    class="supp-file-input"
                    multiple
                    :accept="UPLOAD_ACCEPT"
                    aria-label="上传补充材料"
                    @change="onSupplementFiles"
                  />
                </label>
                <span v-else class="supp-readonly">编辑后可上传附件</span>
              </div>
            </header>
            <div v-if="attachments.length" class="supp-list">
              <div v-for="file in attachments" :key="file.fid" class="supp-item">
                <span class="supp-file-icon" aria-hidden="true">▤</span>
                <div class="supp-file-main">
                  <div class="supp-file-name">{{ file.name }}</div>
                  <div class="supp-file-meta">{{ humanSize(file.size) }} · {{ file.time }}</div>
                </div>
                <div class="supp-item-ops">
                  <button type="button" class="supp-link" @click="showTip(`已开始下载 ${file.name}`)">下载</button>
                  <button v-if="editable" type="button" class="supp-link is-danger" @click="removeAttachment(file.fid)">删除</button>
                </div>
              </div>
            </div>
            <p v-else class="supp-empty">{{ editable ? '暂无补充材料，可点击右上角「上传附件」添加' : '暂无补充材料' }}</p>
          </section>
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
      <span class="approval-strip-label">审批流<span v-if="approvedFlows.length > 1" class="approval-strip-count">{{ approvedFlows.length }} 条</span></span>
      <ol>
        <li v-for="(node, index) in apNodes" :key="node.id" :class="{ current: index === 0 && !node.persons.length }">
          <span class="node-index">{{ index + 1 }}</span>
          <strong>{{ node.name }}</strong>
          <small>{{ node.persons.length ? node.persons.join('、') : (index === 0 ? '待提交' : '提交后流转') }}</small>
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
        <p class="submit-summary">
          本期填报合计 <strong>{{ amount(filledTotal) }}</strong> 万元，提交后将按以下节点流转。
          <span class="submit-summary-hint">{{ draft.hasValue ? '固定 4 个节点 · 节点 2 含 2 个审核节点 · 审批人支持多选' : '未产生经济价值 · 无需配置审批流' }}</span>
        </p>
        <ApprovalFlowConfig
          :nodes="apNodes"
          :people="peoplePool"
          :orgs="orgNames"
          :active-org="apOrg"
          :no-value="!draft.hasValue"
          :editing="true"
          @select-org="apOrg = $event"
          @add-node="addApNode"
          @remove-node="removeApNode"
          @move-node="moveApNode"
          @rename-node="renameApNode"
          @add-person="addApPerson"
          @remove-person="removeApPerson"
        />
        <footer>
          <button class="fill-button" type="button" @click="submitOpen = false">取消</button>
          <button class="fill-button fill-primary" type="button" :disabled="!apReady" @click="confirmSubmit">确认提交</button>
        </footer>
      </section>
    </div>

    <!-- 历史数据说明：fixed 挂 body，月表容器 overflow 会裁掉原位浮层 -->
    <Teleport to="body">
      <div v-if="histNote" class="hist-note" data-hist-note role="dialog" :aria-label="`${histNote.label} 历史数据说明`" :style="histStyle">
        <header class="hist-note-head">
          <span>{{ histNote.year }}年 {{ histNote.month }}月 · 历史数据说明</span>
          <span class="hist-note-badge">已归档 · 只读</span>
          <button type="button" aria-label="关闭" @click="closeHistNote">×</button>
        </header>
        <p class="hist-note-tip">该数据为历史归档值，统计口径与年度价值计算保持一致。</p>
        <div class="hist-note-grid">
          <div><span>统计口径</span><b>按当月实际归集，以财务确认口径为准</b></div>
          <div><span>基线取值</span><b>{{ histNote.year }} 年同月归档值</b></div>
          <div><span>数据来源</span><b>项目验收材料 + 财务台账</b></div>
        </div>
        <p class="hist-note-line">
          {{ histNote.label }} · 历史归档
          <b>{{ moneyFormat.format(histNote.value) }}</b> 万元，与年度价值计算使用同一统计范围与计量单位。
        </p>
      </div>
    </Teleport>

    <div v-if="tip" class="fill-tip" role="status">{{ tip }}</div>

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
.panel-heading { display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px; }
/*
 * 月度录入区的块头是「标题 + 单位 + 右侧操作」三段横排。
 * 原来跟 panel-heading 共用 column 规则，三样东西竖着堆了三行，按钮吊在最右边。
 */
.month-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}
/* 表头的「价值计算」入口：原型是点单元格，这里收到表头，避免和手填冲突 */
/* 走规范次要按钮：4px 圆角 + 1px 实线边。原来是 13px 圆角的胶囊，和全站按钮不是一套 */
.calc-entry { margin-left: auto; height: 28px; padding: 0 12px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--color-primary-hue-6, #0081ff); font: inherit; font-size: 13px; line-height: 1; cursor: pointer; }
.calc-entry:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .04); }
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
/*
 * 主内容列既是容器也是栅格。
 * 子项必须 min-width:0：栅格项的默认 min-width 是 auto，内部表格的最小内容宽度
 * 会把整条轨道顶宽（1280 下落地组织 + 系统信息两栏把面板顶出容器 128px 就是这个原因）。
 */
.fill-main { min-width: 0; display: grid; gap: 12px; container: fill-main / inline-size; }
.fill-main > * { min-width: 0; }
.fill-panel { padding: 16px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.panel-heading { margin-bottom: 14px; }
.panel-heading h2 { margin: 0; font-size: 16px; font-weight: 600; }
.panel-hint { color: var(--secondary); font-size: 12px; }
.value-flag { margin-bottom: 14px; font-size: 13px; color: var(--secondary); }
.value-condition { display: flex; overflow: hidden; border: 1px solid var(--divider); border-radius: 4px; }
.value-condition button { padding: 4px 14px; border: 0; background: var(--surface); color: var(--secondary); font: inherit; cursor: pointer; }
.value-condition button.selected { background: var(--primary-light); color: var(--primary); font-weight: 600; }
.value-condition button:disabled { cursor: not-allowed; }
/*
 * 三张汇总卡：放得下三列就三列，容器变窄自动落成两列 / 一列。
 * 用 auto-fit + minmax(min(232px,100%),1fr)，232 是「标签 + 六位金额」的最小可读宽度；
 * min(…,100%) 保证容器比 232 还窄时卡片自己不被顶出面板。
 */
.economic-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(232px, 100%), 1fr)); gap: 12px; margin-bottom: 18px; }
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
/* 历史归档值可点开说明：视觉上保持只读灰，但补一条虚下划线提示「这里能点」 */
.readonly-value.is-clickable { padding: 0; border: 0; border-bottom: 1px dashed var(--divider-hue-2, #c8cdd6); background: transparent; font: inherit; font-variant-numeric: tabular-nums; color: var(--text-hue-2, #606266); cursor: pointer; }
.readonly-value.is-clickable:hover { border-bottom-color: var(--color-primary-hue-6, #0081ff); color: var(--color-primary-hue-6, #0081ff); }
.month-total { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; font-variant-numeric: tabular-nums; }
.month-summary-row th, .month-summary-row td { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; color: var(--text-hue-1, #303133); font-variant-numeric: tabular-nums; }
.fill-disabled { opacity: .55; pointer-events: none; }
.innovation-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 16px; }
/* 创新价值 8 项固定三列，容器变窄才逐级减列（auto-fit 在这里会变成 4 列，不合适） */
@container fill-main (max-width: 760px) {
  .innovation-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container fill-main (max-width: 460px) {
  .innovation-grid { grid-template-columns: minmax(0, 1fr); }
}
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
.submit-dialog { width: min(720px, 100%); max-height: 88vh; overflow: auto; padding: 20px; border-radius: 8px; background: var(--surface); box-shadow: var(--box-shadow-base); }
.submit-dialog header { display: flex; align-items: center; justify-content: space-between; }
.submit-dialog h3 { margin: 0; font-size: 16px; }
.submit-dialog header button { border: 0; background: none; font-size: 22px; cursor: pointer; color: inherit; }
.submit-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin: 12px 0; color: var(--secondary); }
.submit-summary strong { color: var(--text-hue-1, #303133); font-size: 16px; }
.submit-summary-hint { font-size: 12px; color: var(--text-hue-3, #909399); }
.submit-dialog footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.approval-strip-count { margin-left: 6px; padding: 0 5px; border-radius: 8px; background: var(--bg-card-hue-2, #eef1f6); color: var(--text-hue-2, #606266); font-size: 11px; }

/* 补充材料 */
.supp-block { margin-top: 18px; padding: 14px 16px; border: 1px solid var(--divider); border-radius: 6px; background: var(--input-bg-hue-1, #fff); }
.supp-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.supp-head-main { min-width: 0; flex: 1 1 320px; }
.supp-head h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: 14px; font-weight: 600; }
.supp-badge { padding: 0 6px; border-radius: 8px; background: var(--bg-card-hue-2, #eef1f6); color: var(--text-hue-3, #909399); font-size: 11px; font-weight: 400; line-height: 18px; }
.supp-head p { margin: 0; font-size: 12px; line-height: 1.6; color: var(--text-hue-3, #909399); }
.supp-actions { display: flex; flex: none; align-items: center; gap: 8px; }
.supp-btn { position: relative; height: 32px; padding: 0 12px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-1, #303133); font: inherit; font-size: 13px; line-height: 30px; cursor: pointer; }
.supp-btn:hover { border-color: var(--color-primary-hue-6, #0081ff); color: var(--color-primary-hue-6, #0081ff); }
.supp-btn-primary { border-color: var(--color-primary-hue-6, #0081ff); background: var(--color-primary-hue-6, #0081ff); color: #fff; text-align: center; }
.supp-btn-primary:hover { color: #fff; opacity: .9; }
/* 原生 file input 无法定制样式，盖在按钮上做成整块可点 */
.supp-file-input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.supp-readonly { font-size: 12px; color: var(--text-hue-3, #909399); }
.supp-list { display: grid; gap: 8px; margin-top: 12px; }
.supp-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--bg-card-hue-1, #f7f8fa); }
.supp-file-icon { flex: none; width: 26px; height: 26px; border-radius: 4px; background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-6, #0081ff); font-size: 13px; line-height: 26px; text-align: center; }
.supp-file-main { min-width: 0; flex: 1 1 auto; }
.supp-file-name { overflow: hidden; font-size: 13px; color: var(--text-hue-1, #303133); text-overflow: ellipsis; white-space: nowrap; }
.supp-file-meta { font-size: 12px; color: var(--text-hue-3, #909399); }
.supp-item-ops { display: flex; flex: none; gap: 12px; }
.supp-link { padding: 0; border: 0; background: none; color: var(--color-primary-hue-6, #0081ff); font: inherit; font-size: 13px; cursor: pointer; }
.supp-link.is-danger { color: var(--status-danger-hue-1, #b23a3a); }
.supp-empty { margin: 12px 0 0; padding: 18px; border: 1px dashed var(--divider-hue-2, #e1e4eb); border-radius: 4px; color: var(--text-hue-3, #909399); font-size: 13px; text-align: center; }

/* 历史数据说明浮层 */
.hist-note { position: fixed; z-index: 2200; display: grid; gap: 10px; padding: 12px 14px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-elevated, #fff); box-shadow: 0 12px 30px rgba(28, 49, 88, .16); }
.hist-note-head { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-hue-1, #303133); }
.hist-note-head button { margin-left: auto; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 2px; background: transparent; color: var(--text-hue-3, #909399); font-size: 15px; line-height: 16px; cursor: pointer; }
.hist-note-badge { padding: 0 6px; border-radius: 8px; background: var(--bg-card-hue-2, #eef1f6); color: var(--text-hue-3, #909399); font-size: 11px; font-weight: 400; line-height: 18px; }
.hist-note-tip { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }
.hist-note-grid { display: grid; gap: 6px; }
.hist-note-grid > div { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 8px; font-size: 12px; }
.hist-note-grid span { color: var(--text-hue-3, #909399); }
.hist-note-grid b { font-weight: 400; color: var(--text-hue-1, #303133); }
.hist-note-line { margin: 0; padding-top: 8px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); font-size: 12px; line-height: 1.6; color: var(--text-hue-2, #606266); }
.hist-note-line b { color: var(--color-primary-hue-6, #0081ff); }

/* 轻提示 */
.fill-tip { position: fixed; left: 50%; bottom: 36px; z-index: 2300; padding: 8px 16px; border-radius: 4px; background: rgba(24, 34, 52, .9); color: #fff; font-size: 13px; transform: translateX(-50%); }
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

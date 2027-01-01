<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { IconChevronLeft, IconTime } from '@opentiny/vue-icon'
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

/** 填报说明：原型这句是写死的统计口径说明，任务自己的要求另起一段附在后面 */
const INSTRUCTION_TEXT = '请按本填报周期实际发生的价值逐项填写：金额统一为万元，数量统一为个；经济价值需先选择系统名称，再按维度填写公式参数；数据须与财务、业务台账及验收材料一致。提交后直接配置审批流。'

/* ---------- 查看态 / 编辑态（对齐原型：进来先看，点「编辑」才可改） ----------
 * 原型头部在查看态是「指派 / 编辑 / 知会」，进编辑态换成「取消 / 暂存 / 保存并配置审批流」。
 * 只有待填报、已退回、审批中三种状态允许进编辑态，其余状态「编辑」按钮置灰。
 */
const editable = computed(() => ['待填报', '已退回', '审批中'].includes(props.status))
const editMode = ref(false)

function startEdit() {
  if (!editable.value) return
  editMode.value = true
}

/** 取消编辑：丢弃本次未暂存的改动，重新读一遍草稿 */
function cancelEdit() {
  loadDraft()
  editMode.value = false
}

/* ---------- 左侧价值类别：原型把六个类别平铺在同一张长页上，导航只负责跳转 ---------- */
const NAV_SECTIONS = [
  { key: 'economic', label: '经济价值' },
  { key: 'innovation', label: '创新价值' },
  { key: 'strategy', label: '战略价值' },
  { key: 'market', label: '市场价值' },
  { key: 'risk', label: '风控价值' },
  { key: 'approval', label: '审批记录' },
] as const
/** 编辑态不展示「审批记录」（原型编辑态导航只有五个价值类别） */
const navSections = computed(() => (editMode.value ? NAV_SECTIONS.filter(item => item.key !== 'approval') : NAV_SECTIONS))
const activeSection = ref('economic')

function jumpTo(key: string) {
  activeSection.value = key
  const section = document.getElementById(`fill-sec-${key}`)
  if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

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

/* ---------- 价值计算弹窗 ----------
 * 对齐原型：编辑态下本期月份不直接给输入框，而是每格一个「点击计算」，
 * 弹窗里按系统录明细，合计写回对应月份。营收与降本增效各行都走这套。
 */
const calcOpen = ref(false)
const calcMonth = ref(1)
type CalcTarget = { kind: 'revenue' } | { kind: 'cost'; key: CostKey; label: string }
const calcTarget = ref<CalcTarget>({ kind: 'revenue' })
const calcDimension = computed(() => (calcTarget.value.kind === 'cost' ? calcTarget.value.label : '营收支撑'))
/** 计算弹窗的维度键：营收走明细表，降本按原型维度键（「其他」对应原型的 oerev） */
const calcDimKey = computed(() => {
  if (calcTarget.value.kind === 'revenue') return 'revenue'
  return calcTarget.value.key === 'other' ? 'oerev' : calcTarget.value.key
})

function openCalc(kind: 'revenue' | 'cost', monthIndex: number, key?: CostKey, label?: string) {
  calcTarget.value = kind === 'revenue' ? { kind: 'revenue' } : { kind: 'cost', key: key as CostKey, label: label || '降本增效' }
  calcMonth.value = monthIndex + 1
  calcOpen.value = true
}
function onCalcConfirm(payload: { month: number; amount: number }) {
  const value = Math.round(payload.amount * 100) / 100
  if (calcTarget.value.kind === 'cost') draft.cost[calcTarget.value.key][payload.month - 1] = value
  else draft.revenue[payload.month - 1] = value
  calcOpen.value = false
  showTip(`已写入 ${payload.month} 月 ${calcDimension.value} ${cellFormat.format(value)} 万元`)
}

/* ---------- 审批流配置 ----------
 * 每个落地组织一条独立的审批流：按组织名分桶，切换组织页签时读对应那一份。
 * 节点增删改都作用在当前组织那一份上，改完立刻反映到最后的审批记录里。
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

/** 提交时回传给列表页的审批链摘要：按组织各一条 */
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
const currentYear = computed(() => reportingYear.value || 2026)
const yearTabs = computed(() => [currentYear.value - 2, currentYear.value - 1, currentYear.value])
const startMonth = computed(() => (quarter.value - 1) * 3)
const editableMonths = computed(() => new Set([startMonth.value, startMonth.value + 1, startMonth.value + 2]))

/* ---------- 卡片标题里的时间口径 ---------- */
const rangeText = computed(() => `${currentYear.value}年第${quarterLabel.value}季度`)
const periodRangeLabel = computed(() => rangeText.value)
const priorRangeLabel = computed(() => {
  if (quarter.value === 4) return `${currentYear.value}年前三季度`
  if (quarter.value === 1) return `${currentYear.value}年无前置季度`
  return `${currentYear.value}年前 ${quarter.value - 1} 个季度`
})
const cumulativeRangeLabel = computed(() => {
  const from = currentYear.value - 2
  if (quarter.value === 4) return `${from}年-${currentYear.value}年三季度`
  if (quarter.value === 1) return `${from}年-${currentYear.value - 1}年`
  return `${from}年-${currentYear.value}年${quarter.value - 1}季度`
})

/* ---------- 归档基线 ----------
 * 演示口径：本季度之前的月份是历史归档值，草稿里没有真实数据，
 * 首次打开按原型那份数铺一遍（应收 1—9 月 934 / 降本 4,221），
 * 「当年 / 累计」两张卡才对得上；本季度三个月留空等录入。
 * 创新价值同理给一份初始值，原型也是带数的。
 */
const ARCHIVED_REVENUE = [120, 131, 76, 127, 120, 60, 109, 69, 122]
const ARCHIVED_COST: Record<CostKey, number[]> = {
  eff: [59, 126, 108, 57, 112, 86, 76, 76, 134],
  qual: [90, 71, 93, 67, 80, 92, 87, 116, 75],
  down: [129, 88, 122, 80, 122, 90, 67, 96, 117],
  hro: [66, 114, 76, 76, 56, 89, 100, 131, 83],
  other: [99, 82, 114, 133, 93, 61, 128, 131, 73],
}
const INNOVATION_SEED: Record<string, number> = { patNum: 55, patQual: 54, soft: 52, paper: 56, std: 52, award: 54 }

function seedArchived(base: FillDraft) {
  const start = startMonth.value
  for (let index = 0; index < Math.min(start, ARCHIVED_REVENUE.length); index += 1) {
    base.revenue[index] = ARCHIVED_REVENUE[index]
  }
  COST_ROWS.forEach(row => {
    const source = ARCHIVED_COST[row.key] || []
    for (let index = 0; index < Math.min(start, source.length); index += 1) {
      base.cost[row.key][index] = source[index]
    }
  })
  INNOVATION_ROWS.forEach(row => { base.innovation[row.key] = INNOVATION_SEED[row.key] ?? 0 })
}

/** 往年前两个自然年：按年份算一份稳定的整年数据，页签切过去才有东西看 */
const historyYears = new Map<number, { revenue: MonthValues; cost: Record<CostKey, MonthValues> }>()
function historyOf(year: number) {
  const cached = historyYears.get(year)
  if (cached) return cached
  const build = (salt: number) => Array.from({ length: 12 }, (_, index) => Math.round((((year * 31 + index * 17 + salt * 13) % 90) + 10) * 10) / 10)
  const result = {
    revenue: build(7),
    cost: Object.fromEntries(COST_ROWS.map((row, index) => [row.key, build(index + 1)])) as Record<CostKey, MonthValues>,
  }
  historyYears.set(year, result)
  return result
}

function loadDraft() {
  const source = props.drafts[organization.value]
  const base = emptyFillDraft()
  if (!source) seedArchived(base)
  Object.assign(draft, {
    ...base,
    ...(source || {}),
    revenueEmpty: source?.revenueEmpty ?? base.revenueEmpty,
    costEmpty: source?.costEmpty ?? base.costEmpty,
    revenue: [...(source?.revenue || base.revenue)],
    cost: Object.fromEntries(COST_ROWS.map(row => [row.key, [...(source?.cost?.[row.key] || base.cost[row.key])]])) as Record<CostKey, MonthValues>,
    innovation: { ...base.innovation, ...(source?.innovation || {}) },
    texts: { ...base.texts, ...(source?.texts || {}) },
  })
  savedAt.value = source?.updatedAt || ''
}
watch(organization, loadDraft, { immediate: true })

/** 前几个季度（本季度之前）的合计 */
function sumBeforeQuarter(values: MonthValues) {
  return values.reduce((total, value, index) => (index < startMonth.value ? total + (Number(value) || 0) : total), 0)
}
/** 本季度可录入月份的合计 */
function sumQuarter(values: MonthValues) {
  return values.reduce((total, value, index) => (editableMonths.value.has(index) ? total + (Number(value) || 0) : total), 0)
}
function rowTotal(values: MonthValues) {
  return values.reduce((total, value) => total + (Number(value) || 0), 0)
}

const periodRevenue = computed(() => (draft.hasValue && !draft.revenueEmpty ? sumQuarter(draft.revenue) : 0))
const priorRevenue = computed(() => (draft.hasValue ? sumBeforeQuarter(draft.revenue) : 0))
const cumulativeRevenue = computed(() => (draft.hasValue
  ? priorRevenue.value + yearTabs.value.slice(0, 2).reduce((total, year) => total + rowTotal(historyOf(year).revenue), 0)
  : 0))

const periodSavings = computed(() => (draft.hasValue && !draft.costEmpty
  ? COST_ROWS.reduce((total, row) => total + sumQuarter(draft.cost[row.key]), 0)
  : 0))
const priorSavings = computed(() => (draft.hasValue
  ? COST_ROWS.reduce((total, row) => total + sumBeforeQuarter(draft.cost[row.key]), 0)
  : 0))
const cumulativeSavings = computed(() => (draft.hasValue
  ? priorSavings.value + yearTabs.value.slice(0, 2).reduce((total, year) => total
    + COST_ROWS.reduce((sum, row) => sum + rowTotal(historyOf(year).cost[row.key]), 0), 0)
  : 0))

const moneyFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const cellFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
/** 汇总卡固定两位小数（原型 0.00 也照样显示） */
function cardAmount(value: number) {
  return moneyFormat.format(value || 0)
}
/** 月表单元格：0 显示破折号，其余按千分位 */
function cellValue(value: number) {
  return value ? cellFormat.format(value) : '—'
}
/** 合计行 / 总计行：0 也显示成 0 */
function totalValue(value: number) {
  return cellFormat.format(value || 0)
}
/** 编辑态的月格：还没录就提示「点击计算」，录过就直接显示金额（仍然可点开改） */
function calcCellText(value: number) {
  return value ? cellFormat.format(value) : '点击计算'
}

/* ---------- 年份页签：营收与降本各自独立 ---------- */
const revenueYear = ref(currentYear.value)
const costYear = ref(currentYear.value)
function revenueOfYear(year: number): MonthValues {
  return year === currentYear.value ? draft.revenue : historyOf(year).revenue
}
function costOfYear(key: CostKey, year: number): MonthValues {
  return year === currentYear.value ? draft.cost[key] : historyOf(year).cost[key]
}
function costColumnTotal(year: number, index: number) {
  return COST_ROWS.reduce((total, row) => total + (costOfYear(row.key, year)[index] || 0), 0)
}
function costYearTotal(year: number) {
  return COST_ROWS.reduce((total, row) => total + rowTotal(costOfYear(row.key, year)), 0)
}
/** 只有编辑态、本年度、本季度且未勾「本期暂未产生价值」的格子才给「点击计算」 */
function isCalcCell(year: number, index: number, empty: boolean) {
  return editMode.value && draft.hasValue && !empty && year === currentYear.value && editableMonths.value.has(index)
}

/** 勾选「填报周期暂未产生价值」：本期月份清零并退出录入 */
function toggleEmpty(kind: 'revenue' | 'cost', checked: boolean) {
  if (kind === 'revenue') {
    draft.revenueEmpty = checked
    if (checked) editableMonths.value.forEach(index => { draft.revenue[index] = 0 })
    return
  }
  draft.costEmpty = checked
  if (checked) COST_ROWS.forEach(row => editableMonths.value.forEach(index => { draft.cost[row.key][index] = 0 }))
}

const filledTotal = computed(() => periodRevenue.value + periodSavings.value)
const canSubmit = computed(() => editable.value
  && (!draft.hasValue || filledTotal.value > 0 || Object.values(draft.innovation).some(value => value > 0)))

function snapshot(): FillDraft {
  return {
    hasValue: draft.hasValue,
    revenueEmpty: draft.revenueEmpty,
    costEmpty: draft.costEmpty,
    revenue: [...draft.revenue],
    cost: Object.fromEntries(COST_ROWS.map(row => [row.key, [...draft.cost[row.key]]])) as Record<CostKey, MonthValues>,
    innovation: { ...draft.innovation },
    texts: { ...draft.texts },
    updatedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
  }
}
function saveDraft() {
  if (!editMode.value) return
  const payload = snapshot()
  savedAt.value = payload.updatedAt || ''
  emit('save', { organization: organization.value, draft: payload })
  showTip('已暂存')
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
  editMode.value = false
}

/* ---------- 审批记录（对齐原型 fill2 时间线） ----------
 * 节点取当前组织的审批流，状态从任务状态反推：
 * 第一环节必然是填报人已提交，已退回时第二环节标红并带审核意见，其余待处理。
 */
const ROLE_LABEL: Record<string, string> = {
  init: '填报人',
  dept: '部门负责人',
  pmo: 'PMO',
  final: '业务总监',
  finance: '中心财务',
}
const lastReject = computed(() => [...props.history].reverse().find(entry => /退回|驳回/.test(entry.action)))

const approvalTimeline = computed(() => {
  const nodes = draft.hasValue ? cfgOf(apOrg.value) : AP_NO_VALUE_NODES
  const rejected = props.status === '已退回'
  return nodes.map((node, index) => {
    const state = index === 0 ? 'done' : rejected && index === 1 ? 'rejected' : 'pending'
    const who = node.persons.length ? `${node.persons.join('、')}（${ROLE_LABEL[node.fixed] || '审批人'}）` : ''
    return {
      index: index + 1,
      name: node.name,
      who,
      time: index === 0 ? savedAt.value || draft.updatedAt || '' : '',
      note: state === 'rejected' ? lastReject.value?.detail || '请按审核意见修改后重新提交' : '',
      state,
    }
  })
})
/** 已退回时把审核人补在意见上方，原型就是这么一块浅红提示 */
const rejectMeta = computed(() => {
  const node = approvalTimeline.value.find(item => item.state === 'rejected')
  if (!node) return ''
  return [node.who, lastReject.value?.actor].filter(Boolean).join(' · ') || '审核人'
})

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

/** 轻提示：附件、模板下载、暂存都需要即时反馈，这里不引入额外的 toast 组件 */
const tip = ref('')
let tipTimer: ReturnType<typeof setTimeout> | undefined
function showTip(message: string) {
  tip.value = message
  if (tipTimer) clearTimeout(tipTimer)
  tipTimer = setTimeout(() => { tip.value = '' }, 2400)
}
onBeforeUnmount(() => {
  if (tipTimer) clearTimeout(tipTimer)
})

/** 审批人候选池：列表页传进来的审批人 + 项目相关人，去重后供增删 */
const peoplePool = computed(() => {
  const names = [...(props.approvers || []), props.project.reporter, props.project.pm, props.notifier, '景亚楠', '史文婷', '周远', '林嘉']
  return [...new Set(names.filter((name): name is string => !!name && name.trim() !== ''))]
})
</script>

<template>
  <article class="value-fill" aria-labelledby="fill-title">
    <button class="detail-back-link" type="button" @click="emit('back')">
      <BackIcon aria-hidden="true" /> 返回工作台
    </button>

    <div class="detail-card">
      <header class="fill-head">
        <div class="fill-head-main">
          <h1 id="fill-title">
            <span v-if="editMode" class="fill-mode">业务价值填报 · </span>{{ project.name }}
            <span v-if="project.code" class="project-id">项目编号：{{ project.code }}</span>
          </h1>
          <p class="fill-meta">
            <span>填报人：<strong>{{ project.reporter || project.pm || '—' }}</strong></span>
            <i class="meta-sep" aria-hidden="true">｜</i>
            <span>默认知会人：<strong>{{ notifier || '—' }}</strong></span>
          </p>
          <div class="fill-task-row">
            <span v-if="taskName" class="fill-task">{{ taskName }}</span>
            <span class="period-tag">
              <TimeIcon aria-hidden="true" />
              <span>填报周期 {{ project.period }}</span>
              <span v-if="deadline" class="tag-deadline">截止 {{ deadline }}</span>
            </span>
          </div>
        </div>

        <!-- 头部操作照原型：查看态「指派 / 编辑 / 知会」，编辑态「取消 / 暂存 / 保存并配置审批流」 -->
        <div class="fill-actions">
          <template v-if="!editMode">
            <button class="fill-button" type="button" @click="emit('assign')">指派</button>
            <button class="fill-button fill-primary" type="button" :disabled="!editable" @click="startEdit">编辑</button>
            <button class="fill-button" type="button" @click="emit('notify')">知会</button>
          </template>
          <template v-else>
            <button class="fill-button" type="button" @click="cancelEdit">取消</button>
            <button class="fill-button" type="button" @click="saveDraft">暂存</button>
            <button class="fill-button fill-primary" type="button" :disabled="!canSubmit" @click="openSubmit">保存并配置审批流</button>
          </template>
        </div>
      </header>

      <div class="fill-instructions">
        <strong>填报说明</strong>
        <span>{{ INSTRUCTION_TEXT }}</span>
        <span v-if="instructions && instructions !== INSTRUCTION_TEXT" class="ins-task">任务要求：{{ instructions }}</span>
      </div>

      <div class="fill-workspace">
        <nav class="category-menu" aria-label="价值类别">
          <span class="menu-caption">价值类别</span>
          <button
            v-for="item in navSections"
            :key="item.key"
            type="button"
            :aria-pressed="activeSection === item.key"
            @click="jumpTo(item.key)"
          >{{ item.label }}</button>
        </nav>

        <div class="fill-main">
          <!-- 落地组织 + 系统信息：与详情页同一组件，左右同排 -->
          <OrgSystemPanels
            :organizations="orgNames"
            :active-org="organization"
            :org-editable="editMode"
            :systems="systems"
            :system-options="systemOptions"
            :system-editable="editMode"
            :reference="{ year: currentYear, month: 12 }"
            @select-org="selectOrg"
            @add-org="addOrg"
            @remove-org="removeOrg"
            @rename-org="renameOrg"
            @add-system="addSystem"
            @remove-system="removeSystem"
            @rename-system="renameSystem"
            @change-online="changeOnline"
          />

          <!-- 经济价值 -->
          <section id="fill-sec-economic" class="fill-sec" aria-label="经济价值">
            <header class="sec-head">
              <h2>经济价值</h2>
              <span class="sec-flag">本项目在填报周期是否产生经济价值</span>
              <div class="value-condition" role="group" aria-label="是否产生经济价值">
                <button type="button" :class="{ selected: draft.hasValue }" :disabled="!editMode" @click="draft.hasValue = true">是</button>
                <button type="button" :class="{ selected: !draft.hasValue }" :disabled="!editMode" @click="draft.hasValue = false">否</button>
              </div>
              <span class="sec-unit">单位：万元</span>
            </header>

            <div class="econ-grid">
              <article class="econ-card is-current">
                <h3>本期填报<span>（{{ periodRangeLabel }}）</span></h3>
                <dl>
                  <div><dt>营收支撑</dt><dd>{{ cardAmount(periodRevenue) }}<em>万元</em></dd></div>
                  <div><dt>降本增效合计</dt><dd>{{ cardAmount(periodSavings) }}<em>万元</em></dd></div>
                </dl>
              </article>
              <article class="econ-card">
                <h3>当年<span>（{{ priorRangeLabel }}）</span></h3>
                <dl>
                  <div><dt>营收支撑</dt><dd>{{ cardAmount(priorRevenue) }}<em>万元</em></dd></div>
                  <div><dt>降本增效合计</dt><dd>{{ cardAmount(priorSavings) }}<em>万元</em></dd></div>
                </dl>
              </article>
              <article class="econ-card">
                <h3>累计<span>（{{ cumulativeRangeLabel }}）</span></h3>
                <dl>
                  <div><dt>营收支撑</dt><dd>{{ cardAmount(cumulativeRevenue) }}<em>万元</em></dd></div>
                  <div><dt>降本增效合计</dt><dd>{{ cardAmount(cumulativeSavings) }}<em>万元</em></dd></div>
                </dl>
              </article>
            </div>

            <div :class="{ 'is-muted': !draft.hasValue }">
              <!-- 营收支撑 -->
              <div class="month-block">
                <header class="month-head">
                  <h3>营收支撑</h3>
                  <label class="no-value">
                    <input
                      type="checkbox"
                      :checked="draft.revenueEmpty"
                      :disabled="!editMode"
                      @change="toggleEmpty('revenue', ($event.target as HTMLInputElement).checked)"
                    />
                    填报周期暂未产生价值
                  </label>
                  <div class="year-tabs" role="group" aria-label="营收支撑年份">
                    <button
                      v-for="year in yearTabs"
                      :key="year"
                      type="button"
                      :class="{ on: revenueYear === year }"
                      :aria-pressed="revenueYear === year"
                      @click="revenueYear = year"
                    >{{ year }} 年</button>
                  </div>
                </header>
                <div class="month-scroll">
                  <table class="month-table" aria-label="营收支撑月度金额，单位万元">
                    <thead>
                      <tr><th scope="col">维度</th><th v-for="month in months" :key="month" scope="col">{{ month }}月</th><th scope="col">年度合计</th></tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">营收支撑</th>
                        <td v-for="(month, index) in months" :key="month">
                          <button
                            v-if="isCalcCell(revenueYear, index, draft.revenueEmpty)"
                            type="button"
                            class="cell-calc"
                            :class="{ 'has-value': revenueOfYear(revenueYear)[index] }"
                            :aria-label="`营收支撑 ${month} 月价值计算`"
                            @click="openCalc('revenue', index)"
                          >{{ calcCellText(revenueOfYear(revenueYear)[index]) }}</button>
                          <span v-else class="cell-num">{{ cellValue(revenueOfYear(revenueYear)[index]) }}</span>
                        </td>
                        <td class="month-total">{{ totalValue(rowTotal(revenueOfYear(revenueYear))) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- 降本增效 -->
              <div class="month-block">
                <header class="month-head">
                  <h3>降本增效</h3>
                  <label class="no-value">
                    <input
                      type="checkbox"
                      :checked="draft.costEmpty"
                      :disabled="!editMode"
                      @change="toggleEmpty('cost', ($event.target as HTMLInputElement).checked)"
                    />
                    填报周期暂未产生价值
                  </label>
                  <div class="year-tabs" role="group" aria-label="降本增效年份">
                    <button
                      v-for="year in yearTabs"
                      :key="year"
                      type="button"
                      :class="{ on: costYear === year }"
                      :aria-pressed="costYear === year"
                      @click="costYear = year"
                    >{{ year }} 年</button>
                  </div>
                </header>
                <div class="month-scroll">
                  <table class="month-table" aria-label="降本增效月度金额，单位万元">
                    <thead>
                      <tr><th scope="col">维度</th><th v-for="month in months" :key="month" scope="col">{{ month }}月</th><th scope="col">年度合计</th></tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in COST_ROWS" :key="row.key">
                        <th scope="row">{{ row.label }}</th>
                        <td v-for="(month, index) in months" :key="month">
                          <button
                            v-if="isCalcCell(costYear, index, draft.costEmpty)"
                            type="button"
                            class="cell-calc"
                            :class="{ 'has-value': costOfYear(row.key, costYear)[index] }"
                            :aria-label="`${row.label} ${month} 月价值计算`"
                            @click="openCalc('cost', index, row.key, row.label)"
                          >{{ calcCellText(costOfYear(row.key, costYear)[index]) }}</button>
                          <span v-else class="cell-num">{{ cellValue(costOfYear(row.key, costYear)[index]) }}</span>
                        </td>
                        <td class="month-total">{{ totalValue(rowTotal(costOfYear(row.key, costYear))) }}</td>
                      </tr>
                      <tr class="month-summary-row">
                        <th scope="row">总计</th>
                        <td v-for="(month, index) in months" :key="month">{{ totalValue(costColumnTotal(costYear, index)) }}</td>
                        <td class="month-total">{{ totalValue(costYearTotal(costYear)) }}</td>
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
                  <label v-if="editMode" class="supp-btn supp-btn-primary">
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
                    <button v-if="editMode" type="button" class="supp-link is-danger" @click="removeAttachment(file.fid)">删除</button>
                  </div>
                </div>
              </div>
              <p v-else class="supp-empty">{{ editMode ? '暂无补充材料，可点击右上角「上传附件」添加' : '暂无补充材料' }}</p>
            </section>
          </section>

          <!-- 创新价值 -->
          <section id="fill-sec-innovation" class="fill-sec" aria-label="创新价值">
            <header class="sec-head">
              <h2>创新价值</h2>
              <span class="sec-range">（填写时间范围：项目立项-{{ rangeText }}）</span>
            </header>
            <div class="innov-grid">
              <div v-for="row in INNOVATION_ROWS" :key="row.key" class="innov-cell">
                <span class="innov-label">{{ row.label }}</span>
                <div class="innov-field">
                  <input
                    v-if="editMode"
                    v-model.number="draft.innovation[row.key]"
                    type="number"
                    min="0"
                    step="1"
                    :aria-label="`${row.label}，单位个`"
                  />
                  <span v-else class="innov-value">{{ draft.innovation[row.key] || 0 }}</span>
                  <em>个</em>
                </div>
              </div>
            </div>
          </section>

          <!-- 战略 / 市场 / 风控：未填时原型显示「尚未填写。」 -->
          <section v-for="block in TEXT_SECTIONS" :id="`fill-sec-${block.key}`" :key="block.key" class="fill-sec" :aria-label="block.label">
            <header class="sec-head">
              <h2>{{ block.label }}</h2>
              <span class="sec-range">（填写时间范围：项目立项-{{ rangeText }}）</span>
            </header>
            <div class="sec-body">
              <textarea
                v-if="editMode"
                v-model="draft.texts[block.key]"
                maxlength="50"
                rows="4"
                :placeholder="block.hint"
                :aria-label="`${block.label}说明`"
              ></textarea>
              <p v-else class="sec-empty">{{ draft.texts[block.key] || '尚未填写。' }}</p>
            </div>
            <span v-if="editMode" class="sec-counter">{{ 50 - (draft.texts[block.key]?.length || 0) }} 字可填</span>
          </section>

          <!-- 审批记录：编辑态不展示（原型编辑态导航里没有这一项） -->
          <section v-if="!editMode" id="fill-sec-approval" class="fill-sec" aria-label="审批记录">
            <header class="sec-head">
              <h2>审批记录</h2>
            </header>
            <ol class="fill-track">
              <li v-for="item in approvalTimeline" :key="item.index" :class="`is-${item.state}`">
                <span class="track-dot" aria-hidden="true">{{ item.state === 'done' ? '✓' : item.index }}</span>
                <div class="track-main">
                  <div class="track-title">{{ item.name }}</div>
                  <div class="track-meta">
                    <span>{{ item.who || '待指定审批人' }}</span>
                    <template v-if="item.time"> · {{ item.time }}</template>
                    <template v-else-if="item.state === 'pending'"> · 待处理</template>
                  </div>
                  <div v-if="item.note" class="track-note">
                    <span>{{ rejectMeta }}</span>
                    <p>{{ item.note }}</p>
                  </div>
                </div>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </div>

    <div v-if="submitOpen" class="submit-backdrop" @click.self="submitOpen = false">
      <section class="submit-dialog" role="dialog" aria-modal="true" aria-labelledby="submit-title">
        <header>
          <h3 id="submit-title">配置审批流并提交</h3>
          <button type="button" aria-label="关闭" @click="submitOpen = false">×</button>
        </header>
        <p class="submit-summary">
          本期填报合计 <strong>{{ cardAmount(filledTotal) }}</strong> 万元，提交后将按以下节点流转。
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

    <div v-if="tip" class="fill-tip" role="status">{{ tip }}</div>

    <ValueCalcDialog
      :open="calcOpen"
      :dim-key="calcDimKey"
      :dimension="calcDimension"
      :year="String(currentYear)"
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
  /* 窄屏断点按「可用宽度」算而不是视口：外面还有应用侧边栏，1280 的窗口里面只有 800 出头 */
  container: fill-page / inline-size;
}

/* ---------- 头部：标题三行 + 右侧操作 ---------- */
.fill-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.fill-head-main { flex: 1 1 520px; min-width: 0; }
.fill-head h1 { margin: 0; font-size: 22px; font-weight: 700; line-height: 1.4; }
.fill-mode { color: var(--text-hue-1, #303133); }
.project-id { margin-left: 8px; padding: 3px 8px; border: 1px solid var(--divider); border-radius: 4px; color: var(--secondary); font-size: 13px; font-weight: 400; }
.fill-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 8px 0 0; color: var(--secondary); }
.fill-meta strong { color: var(--text-hue-1, #303133); font-weight: 600; }
.meta-sep { color: var(--divider-hue-2, #c8cdd6); font-style: normal; }
.fill-task-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 10px; }
.fill-task { color: var(--text-hue-2, #606266); font-size: 13px; }
.period-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 9px;
  border: 1px solid var(--color-warning-hue-3, #f5d8a6);
  border-radius: 4px;
  background: var(--color-warning-hue-1, #fff8e9);
  color: var(--color-warning-hue-8, #855600);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.period-tag :deep(svg) { flex: none; width: 13px; height: 13px; fill: currentColor; }
.tag-deadline { padding-left: 8px; border-left: 1px solid currentColor; }

.fill-actions { flex: none; display: flex; align-items: center; gap: 8px; margin-top: 2px; }
.fill-button {
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--divider);
  border-radius: 4px;
  background: var(--surface);
  color: inherit;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: border-color .15s ease, background .15s ease;
}
.fill-button:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.fill-button:disabled { opacity: .45; cursor: not-allowed; }
.fill-primary { border-color: var(--primary); background: var(--primary); color: #fff; }
.fill-primary:hover:not(:disabled) { background: var(--color-primary-hue-7, #0072e0); color: #fff; }

/* ---------- 填报说明 ---------- */
.fill-instructions {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 16px 0;
  padding: 10px 14px;
  border: 1px solid var(--color-primary-hue-2, #cce5ff);
  border-radius: 6px;
  background: var(--color-primary-hue-0, #f2f8ff);
  color: var(--secondary);
  font-size: 13px;
  line-height: 1.7;
}
.fill-instructions strong { flex: none; color: var(--primary); }
.ins-task { flex: 1 1 100%; color: var(--text-hue-3, #909399); }

/* ---------- 左导航 + 主内容 ---------- */
.fill-workspace { display: grid; grid-template-columns: 174px minmax(0, 1fr); align-items: start; gap: 16px; }
.category-menu { position: sticky; top: 8px; display: grid; gap: 6px; padding: 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.menu-caption { padding: 0 4px 4px; color: var(--secondary); font-size: 13px; }
.category-menu button {
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--text-hue-2, #606266);
  font: inherit;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.category-menu button:hover { background: var(--bg-card-hue-1, #f5f7fa); }
.category-menu button[aria-pressed="true"] { background: var(--primary-light); color: var(--primary); font-weight: 600; }

/*
 * 主内容列既是容器也是栅格；子项必须 min-width:0，否则内部表格的最小宽度会把轨道顶宽。
 * 列定义写死 minmax(0,1fr)：隐式 auto 列在 min-content 大于容器时会直接溢出，
 * 小屏下 900px 的月表就是这么把「单位：万元 / 三张卡」顶到视口外的。
 */
.fill-main { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; container: fill-main / inline-size; }
.fill-main > * { min-width: 0; }
.fill-sec { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 14px 16px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); scroll-margin-top: 12px; }
.sec-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
.sec-head h2 { margin: 0; font-size: 15px; font-weight: 600; }
.sec-flag { color: var(--secondary); font-size: 13px; }
.sec-unit { margin-left: auto; color: var(--text-hue-3, #909399); font-size: 12px; }
.sec-range { color: var(--text-hue-3, #909399); font-size: 12.5px; }

/* 是 / 否 分段按钮 */
.value-condition { display: flex; overflow: hidden; border: 1px solid var(--divider); border-radius: 4px; }
.value-condition button { min-width: 44px; padding: 3px 12px; border: 0; background: var(--surface); color: var(--secondary); font: inherit; font-size: 13px; cursor: pointer; }
.value-condition button.selected { background: var(--primary-light); color: var(--primary); font-weight: 600; }
.value-condition button:disabled { cursor: default; }

/* ---------- 三张汇总卡 ---------- */
.econ-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; }
.econ-card { padding: 12px 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--bg-hue-1, #fcfcfc); }
.econ-card.is-current { border-color: var(--color-primary-hue-3, #99ccff); box-shadow: inset 3px 0 var(--primary); background: var(--color-primary-hue-0, #f7fbff); }
.econ-card h3 { display: flex; align-items: baseline; gap: 6px; margin: 0 0 10px; font-size: 13px; font-weight: 600; }
.econ-card h3 span { color: var(--text-hue-3, #909399); font-size: 11.5px; font-weight: 400; }
.econ-card dl { display: grid; gap: 8px; margin: 0; }
.econ-card dl > div { display: grid; gap: 2px; }
.econ-card dt { color: var(--text-hue-3, #909399); font-size: 12px; }
.econ-card dd { display: flex; align-items: baseline; gap: 4px; margin: 0; font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.econ-card dd em { color: var(--text-hue-3, #909399); font-size: 11.5px; font-style: normal; font-weight: 400; }

/* ---------- 月度表 ---------- */
.month-block { border: 1px solid var(--divider); border-radius: 6px; overflow: hidden; }
.month-block + .month-block { margin-top: 12px; }
.month-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; padding: 9px 12px; border-bottom: 1px solid var(--divider); background: var(--bg-card-hue-1, #f5f7fa); }
.month-head h3 { margin: 0; font-size: 13.5px; font-weight: 600; }
.no-value { display: inline-flex; align-items: center; gap: 6px; color: var(--text-hue-3, #909399); font-size: 12.5px; cursor: pointer; }
.no-value input { width: 14px; height: 14px; accent-color: var(--primary); cursor: pointer; }
.no-value input:disabled { cursor: default; }
.year-tabs { display: flex; gap: 4px; margin-left: auto; }
.year-tabs button { height: 26px; padding: 0 10px; border: 1px solid transparent; border-radius: 4px; background: transparent; color: var(--text-hue-2, #606266); font: inherit; font-size: 12px; cursor: pointer; }
.year-tabs button:hover { background: var(--surface); }
.year-tabs button.on { border-color: var(--color-primary-hue-3, #99ccff); background: var(--surface); color: var(--primary); font-weight: 600; }
.month-scroll { overflow-x: auto; }
/* 13 列（维度 + 12 月 + 合计）的实际最小可读宽度约 750，原来写 900 撑出了多余的横向滚动 */
.month-table { width: 100%; min-width: 750px; border-collapse: collapse; font-size: 12px; }
.month-table th, .month-table td { padding: 7px 4px; border-bottom: 1px solid var(--divider-hue-1, #f0f2f5); text-align: center; }
.month-table tbody tr:last-child th, .month-table tbody tr:last-child td { border-bottom: 0; }
.month-table thead th { background: var(--bg-card-hue-1, #f5f7fa); color: var(--secondary); font-weight: 600; white-space: nowrap; }
.month-table thead th:first-child { position: sticky; left: 0; z-index: 2; text-align: left; padding-left: 12px; }
.month-table tbody th { position: sticky; left: 0; z-index: 1; background: var(--surface); text-align: left; padding-left: 12px; white-space: nowrap; font-weight: 600; }
.cell-num { display: inline-block; min-width: 34px; color: var(--text-hue-2, #606266); font-variant-numeric: tabular-nums; }
/* 「点击计算」：原型里本期可录月份就是这条文字按钮 */
/*
 * 「点击计算」：表格里的行内操作，走规范的文字链接样式（主色文字、无底色），
 * 和列表页的「详情 / 编辑」一致。原来做成浅蓝底小按钮，一屏十几个格子全是色块，太重了。
 */
.cell-calc { padding: 2px 4px; border: 0; border-radius: 4px; background: transparent; color: var(--primary); font: inherit; font-size: 12px; line-height: 16px; cursor: pointer; }
.cell-calc:hover { text-decoration: underline; }
.cell-calc:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--color-primary-hue-1, #e6f2ff); }
/* 已经录过金额的格子：数字比「点击计算」更需要被一眼看到，悬浮再回到主色提示可点 */
.cell-calc.has-value { color: var(--text-hue-1, #303133); font-weight: 600; font-variant-numeric: tabular-nums; }
.cell-calc.has-value:hover { color: var(--primary); }
.month-total { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; font-variant-numeric: tabular-nums; }
.month-summary-row th, .month-summary-row td { background: var(--bg-card-hue-1, #f5f7fa); font-weight: 600; color: var(--text-hue-1, #303133); font-variant-numeric: tabular-nums; }
.is-muted { opacity: .55; }

/* ---------- 补充材料 ---------- */
.supp-block { margin-top: 4px; padding: 14px 16px; border: 1px solid var(--divider); border-radius: 6px; background: var(--input-bg-hue-1, #fff); }
.supp-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.supp-head-main { min-width: 0; flex: 1 1 320px; }
.supp-head h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: 14px; font-weight: 600; }
.supp-badge { padding: 0 6px; border-radius: 8px; background: var(--bg-card-hue-2, #eef1f6); color: var(--text-hue-3, #909399); font-size: 11px; font-weight: 400; line-height: 18px; }
.supp-head p { margin: 0; font-size: 12px; line-height: 1.6; color: var(--text-hue-3, #909399); }
.supp-actions { display: flex; flex: none; align-items: center; gap: 8px; }
.supp-btn { position: relative; display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-1, #303133); font: inherit; font-size: 13px; cursor: pointer; }
.supp-btn:hover { border-color: var(--color-primary-hue-6, #0081ff); color: var(--color-primary-hue-6, #0081ff); }
.supp-btn-primary { border-color: var(--color-primary-hue-6, #0081ff); background: var(--color-primary-hue-6, #0081ff); color: #fff; }
.supp-btn-primary:hover { color: #fff; opacity: .9; }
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

/* ---------- 创新价值：三列六格，标签在上、数值在下 ---------- */
.innov-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 12px; }
@container fill-main (max-width: 760px) {
  .innov-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container fill-main (max-width: 460px) {
  .innov-grid { grid-template-columns: minmax(0, 1fr); }
}
.innov-cell { display: grid; gap: 6px; padding: 10px 12px; border: 1px solid var(--divider-hue-1, #eceff5); border-radius: 6px; background: var(--bg-hue-1, #fcfcfc); min-width: 0; }
.innov-label { color: var(--text-hue-3, #909399); font-size: 12px; }
.innov-field { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.innov-field input { flex: 1 1 0; min-width: 0; height: 30px; }
.innov-value { flex: none; font-size: 19px; font-weight: 700; line-height: 1.3; font-variant-numeric: tabular-nums; }
.innov-field em { flex: none; color: var(--text-hue-3, #909399); font-size: 11.5px; font-style: normal; }

/* ---------- 战略 / 市场 / 风控 ---------- */
.sec-body { min-width: 0; }
.sec-body textarea { width: 100%; min-height: 84px; }
.sec-empty { margin: 0; padding: 12px 14px; border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); color: var(--text-hue-3, #909399); font-size: 13px; line-height: 1.7; }
.sec-counter { margin-top: -4px; color: var(--text-hue-3, #909399); font-size: 12px; }

/* ---------- 审批记录时间线 ---------- */
.fill-track { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; margin: 0; padding: 0; list-style: none; }
.fill-track li { position: relative; display: flex; align-items: flex-start; gap: 10px; padding: 8px 0 8px 2px; }
/* 竖线：从圆点下方连到下一项，最后一项不画 */
.fill-track li:not(:last-child)::before { position: absolute; top: 30px; bottom: -4px; left: 12px; width: 1px; background: var(--divider-hue-2, #e1e4eb); content: ''; }
.track-dot { display: grid; place-items: center; flex: none; width: 22px; height: 22px; border: 1px solid var(--divider); border-radius: 50%; background: var(--surface); color: var(--text-hue-3, #909399); font-size: 11px; font-weight: 600; }
.fill-track li.is-done .track-dot { border-color: var(--color-success-hue-3, #8fd6a8); background: var(--color-success-hue-1, #eef9f1); color: var(--color-success-hue-7, #2e8b57); }
.fill-track li.is-rejected .track-dot { border-color: var(--color-warning-hue-3, #f5d8a6); background: var(--color-warning-hue-1, #fff8e9); color: var(--color-warning-hue-8, #855600); }
.track-main { min-width: 0; display: grid; gap: 3px; }
.track-title { font-size: 13.5px; font-weight: 600; color: var(--text-hue-1, #303133); }
.fill-track li.is-pending .track-title { color: var(--text-hue-2, #606266); font-weight: 500; }
.track-meta { color: var(--text-hue-3, #909399); font-size: 12px; }
.track-note { margin: 4px 0 0; padding: 8px 10px; border-radius: 4px; background: var(--color-danger-hue-0, #fdf3f3); border-left: 3px solid var(--color-danger-hue-3, #f0b4b4); }
.track-note span { display: block; margin-bottom: 3px; color: var(--status-danger-hue-1, #b23a3a); font-size: 11.5px; }
.track-note p { margin: 0; color: var(--text-hue-1, #303133); font-size: 12.5px; line-height: 1.6; }

/* ---------- 提交配置弹窗 ---------- */
.submit-backdrop { position: fixed; inset: 0; z-index: 1100; display: grid; place-items: center; padding: 16px; background: rgba(0, 0, 0, .4); }
.submit-dialog { width: min(720px, 100%); max-height: 88vh; overflow: auto; padding: 20px; border-radius: 8px; background: var(--surface); box-shadow: var(--box-shadow-base); }
.submit-dialog header { display: flex; align-items: center; justify-content: space-between; }
.submit-dialog h3 { margin: 0; font-size: 16px; }
.submit-dialog header button { border: 0; background: none; font-size: 22px; cursor: pointer; color: inherit; }
.submit-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin: 12px 0; color: var(--secondary); }
.submit-summary strong { color: var(--text-hue-1, #303133); font-size: 16px; }
.submit-summary-hint { font-size: 12px; color: var(--text-hue-3, #909399); }
.submit-dialog footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }

/* 轻提示 */
.fill-tip { position: fixed; left: 50%; bottom: 36px; z-index: 2300; padding: 8px 16px; border-radius: 4px; background: rgba(24, 34, 52, .9); color: #fff; font-size: 13px; transform: translateX(-50%); }

@media (max-width: 900px) {
  .econ-grid { grid-template-columns: 1fr; }
  .innov-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
/* 可用宽度不够时左导航改横排铺在上方，主内容占满整行（860 是「导航 174 + 表格可读宽度」的下限） */
@container fill-page (max-width: 860px) {
  .fill-workspace { grid-template-columns: minmax(0, 1fr); }
  .category-menu { position: static; display: flex; flex-wrap: wrap; align-items: center; }
  .sec-unit { margin-left: 0; }
}
</style>

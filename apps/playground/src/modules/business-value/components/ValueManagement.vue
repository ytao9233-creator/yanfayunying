<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import ProjectValueDetail from './ProjectValueDetail.vue'
import ProjectValueTable from './ProjectValueTable.vue'
import ValueFillPage from './ValueFillPage.vue'
import type { FillDraft } from './fill-model'
import SpecSelect from '#/components/SpecSelect.vue'
import ValueStatusTag from './ValueStatusTag.vue'
import TaskWizard, { type WizardPayload, type WizardProject } from './TaskWizard.vue'
import DistributeDialog, { type DistRow } from './DistributeDialog.vue'
import AuditDialog, { type AuditMode, type AuditResult } from './AuditDialog.vue'
import AuditDetailDialog from './AuditDetailDialog.vue'
import RejectDialog from './RejectDialog.vue'
import CosignReviewDialog from './CosignReviewDialog.vue'
import ActionDialog, { type ActionMode, type ActionPayload } from './ActionDialog.vue'
import { defaultContact, personnelContacts } from './personnel-rules'
import { peopleNames, personLabel } from './people'
import { approvedValue, innovationValue, periodValue } from './project-value-data'
import { projectValueColumns, type ProjectValueRow } from './project-value-columns'
import { vStickyShadow } from './sticky-shadow'

type Task = { id: number; name: string; period: string; count: number; done: number; start: string; end: string; status: string; description: string; projects: string[]; categories?: string[]; owner?: string; flow?: string[]; importFile?: string; importTime?: string }
type HistoryEntry = { action: string; actor: string; detail: string }
type Project = { id: number; name: string; direction: string; detail: string; field: string; organization: string; pm: string; value: string; status: string; read: boolean; reportPeriod?: string; history?: HistoryEntry[]; distributedTo?: string[] }
const sections = ['价值收集', '价值填报', '价值审核', '价值阅知']
/*
 * 角色切换（对齐原型 hubTabsForRole）。
 * 功能入口默认都收在「统筹推进组」底下——它是唯一能看到全部四个页签的角色；
 * 只有真正按角色互斥的部分（收集页签的可见性、审核页的默认落点）才用切换兜住。
 *
 * 这是个「看同一份页面在不同角色下长什么样」的演示脚手架，不是业务功能，
 * 所以不放在页签行里（会让人以为系统真有切换身份的入口），收成右下角的悬浮控件。
 */
const ROLE_OPTIONS = [
  { label: '统筹推进组', short: '统筹推进组', value: 'pm', desc: '四个页签全部可见' },
  { label: '项目经理A（直接填报人）', short: '项目经理A', value: 'pmA', desc: '不参与收集，落到价值填报' },
  { label: '价值审核人', short: '价值审核人', value: 'auditor', desc: '不参与收集，落到价值审核' },
]
const role = ref<'pm' | 'pmA' | 'auditor'>('pm')
const activeRole = computed(() => ROLE_OPTIONS.find(item => item.value === role.value) || ROLE_OPTIONS[0])
/** 非统筹推进组看不到「价值收集」：收集是发起任务的动作，填报人和审核人不参与 */
const visibleSections = computed(() => (role.value === 'pm' ? sections : sections.filter(item => item !== '价值收集')))

/* 悬浮角色面板的状态先声明：switchRole 选完要顺手把面板收起来 */
const rolePicker = ref(false)
const rolePickerStyle = ref<Record<string, string>>({})
function closeRolePicker() {
  rolePicker.value = false
}
function toggleRolePicker(event: MouseEvent) {
  if (rolePicker.value) {
    closeRolePicker()
    return
  }
  const button = event.currentTarget as HTMLElement | null
  if (!button) return
  const rect = button.getBoundingClientRect()
  /* 控件贴在右下角，面板一律向上展开，所以只算 right / bottom */
  rolePickerStyle.value = {
    right: `${Math.max(8, window.innerWidth - rect.right)}px`,
    bottom: `${Math.max(8, window.innerHeight - rect.top + 8)}px`,
  }
  rolePicker.value = true
}

function switchRole(next: string) {
  role.value = (next as 'pm' | 'pmA' | 'auditor') || 'pm'
  closeRolePicker()
  if (!visibleSections.value.includes(section.value)) {
    switchSection(role.value === 'auditor' ? '价值审核' : '价值填报')
  }
}
const section = ref('价值收集')
const filter = ref('全部')
const keyword = ref('')
const period = ref('全部')
const direction = ref('全部')
const detailFilter = ref('全部')
const fieldFilter = ref('全部')
const organizationFilter = ref('全部')
const businessSubfieldFilter = ref('全部')
const statusFilter = ref('全部')
const detailSearch = ref('')
const taskDirection = ref('全部')
const taskSubdivision = ref('全部')
const taskField = ref('全部')
const taskBusinessSubdivision = ref('全部')
const taskStatus = ref('全部')
const taskDetail = ref<Task | null>(null)
const projectDetail = ref<{ project: Project; task?: Task; fromTask: boolean } | null>(null)
const management = ref<HTMLElement | null>(null)
let detailOrigin: { trigger: HTMLElement | null; scrollTop: number } | undefined
const emit = defineEmits<{ (e: 'detail-change', open: boolean): void }>()
const dialog = ref('')
const selectedTask = ref<Task | null>(null)
const selectedIds = ref<number[]>([])

/* 三个成套弹窗的状态：向导、分发、审核/会签 */
const wizardOpen = ref(false)
const editingTask = ref<Task | null>(null)
const distOpen = ref(false)
const auditOpen = ref(false)
const auditMode = ref<AuditMode>('audit')
const auditRows = ref<ProjectValueRow[]>([])
const auditTargets = ref<Project[]>([])
/** 每个项目已发起的会签人，完成会签时要展示「谁在会签」 */
const cosigners = reactive<Record<number, string[]>>({})
/* 指派 / 知会 / 催办 / 修订 / 追加组织 / 流程导入：一个弹窗六种形态 */
const actionOpen = ref(false)
const actionMode = ref<ActionMode>('notify')
const actionTargets = ref<string[]>([])
const actionProjects = ref<Project[]>([])
const actionTask = ref<Task | null>(null)
const tasks = ref<Task[]>([
  { id: 1, name: '2026 年 Q4 业务价值专项收集', period: '2026年Q4', count: 8, done: 5, start: '2026-11-10', end: '2026-11-25', status: '进行中', description: '请按 Q4 实际交付进度填报。', projects: ['智慧园区能耗管理平台','产线质检 AI 升级','城市交通信号优化','医院智慧后勤平台','零售会员数据中台','园区安防视觉中枢','能源预测算法服务','供应链协同门户'] },
  { id: 2, name: '城市交通信号优化 · 价值补充收集', period: '2026年Q4', count: 1, done: 1, start: '2026-11-08', end: '2026-11-18', status: '进行中', description: '', projects: ['城市交通信号优化'] },
  { id: 3, name: '2026 年 Q3 业务价值复盘收集', period: '2026年Q3', count: 8, done: 8, start: '2026-08-05', end: '2026-08-28', status: '已完成', description: '', projects: ['智慧园区能耗管理平台','产线质检 AI 升级','城市交通信号优化','医院智慧后勤平台','零售会员数据中台','园区安防视觉中枢','能源预测算法服务','供应链协同门户'] },
  { id: 4, name: '2027 年度重点项目价值基线采集', period: '2027年Q1', count: 5, done: 0, start: '2026-12-15', end: '2027-01-10', status: '草稿', description: '', projects: ['智慧园区能耗管理平台','产线质检 AI 升级','城市交通信号优化','医院智慧后勤平台','零售会员数据中台'] },
])
const allProjects = ['智慧园区能耗管理平台','产线质检 AI 升级','城市交通信号优化','医院智慧后勤平台','零售会员数据中台','园区安防视觉中枢','能源预测算法服务','供应链协同门户']
const projectSchedule: Partial<Record<string, { start: string; end: string; lifecycle: string }>> = {
  智慧园区能耗管理平台: { start: '2026-03-12', end: '2026-12-30', lifecycle: '交付验收' },
  '产线质检 AI 升级': { start: '2026-02-20', end: '2026-11-20', lifecycle: '实施中' },
  城市交通信号优化: { start: '2025-11-08', end: '2026-10-31', lifecycle: '运营中' },
  医院智慧后勤平台: { start: '2026-04-01', end: '2026-12-15', lifecycle: '实施中' },
  零售会员数据中台: { start: '2026-01-15', end: '2026-09-30', lifecycle: '交付验收' },
  产线排程优化APS: { start: '2026-01-08', end: '2026-11-30', lifecycle: '实施中' },
  '产线排程优化 APS': { start: '2026-01-08', end: '2026-11-30', lifecycle: '实施中' },
  反欺诈实时决策: { start: '2025-09-15', end: '2026-12-31', lifecycle: '运营中' },
  小微企业信用评分: { start: '2026-02-10', end: '2026-10-20', lifecycle: '交付验收' },
  客户健康度预警: { start: '2026-03-01', end: '2026-12-10', lifecycle: '实施中' },
  'CI/CD 流水线统一': { start: '2026-01-20', end: '2026-08-31', lifecycle: '运营中' },
  全渠道履约调度引擎: { start: '2025-12-01', end: '2026-11-15', lifecycle: '运营中' },
  交付知识库智能化: { start: '2026-02-25', end: '2026-09-30', lifecycle: '交付验收' },
  支付路由成本优化: { start: '2026-03-18', end: '2026-12-25', lifecycle: '实施中' },
  仓储机器人集群调度: { start: '2026-01-12', end: '2026-12-20', lifecycle: '实施中' },
  门店智能补货与库存共享: { start: '2025-11-20', end: '2026-10-30', lifecycle: '运营中' },
  采购价格智能比对: { start: '2026-04-02', end: '2027-01-15', lifecycle: '实施中' },
  视觉质检缺陷识别: { start: '2026-02-16', end: '2026-11-28', lifecycle: '交付验收' },
  贷后智能催收: { start: '2026-05-06', end: '2027-02-28', lifecycle: '立项' },
  供应商协同门户: { start: '2025-10-08', end: '2026-09-25', lifecycle: '运营中' },
  数据资产目录与治理: { start: '2026-06-01', end: '2027-03-31', lifecycle: '立项' },
  门店数字孪生巡检: { start: '2026-03-10', end: '2026-12-05', lifecycle: '实施中' },
  即时零售前置仓网络: { start: '2026-07-01', end: '2027-04-30', lifecycle: '立项' },
}
const taskProjectStates = reactive<Record<number, Record<string, string>>>({
  1: Object.fromEntries(allProjects.map((name, index) => [name, ['已通过','已通过','已通过','待审核','待填报','待审核','待修改','待填报'][index]])),
  2: { '城市交通信号优化': '已通过' },
  3: Object.fromEntries(allProjects.map(name => [name, '已通过'])),
  4: Object.fromEntries(allProjects.slice(0, 5).map(name => [name, '待发送'])),
})
function projectState(task: Task, name: string) { return taskProjectStates[task.id]?.[name] || '待填报' }
function updateTaskProject(task: Task, name: string, status: string) {
  if (!taskProjectStates[task.id]) taskProjectStates[task.id] = {}
  taskProjectStates[task.id][name] = status
  task.done = task.projects.filter(p => ['待审核','审核中','已通过'].includes(projectState(task,p))).length
}
/* ---------- 价值项目：填报 / 审核 / 阅知共用同一份数据 ----------
 * 以前填报区读 readProjects 的前 12 条、审核区读另一份 auditProjects，两边互不可见：
 * 填报区提交完，审核区查不到；审核区通过，填报区也不知道。
 * 现在一个项目一条记录、一个状态字段，一维流转：
 *   待分发 → 待填报 → 已填报 → 待审核 → 会签中 → 已审核（已通过）
 * 分发出去给别人填的记 已分发；被退回的记 已退回，可回到待填报重填。
 */
const valueProjects = ref<Project[]>([
  /*
   * 多组织项目：填报页会出现多个落地组织页签，提交审批时要按组织分别配一条流。
   * 单独列一条是因为上面那批种子数据都是一个项目一个组织，演示不到多审批流。
   */
  { id: 100, name: '智慧园区能耗管理平台', direction: 'AI+园区', detail: '智慧城市', field: '智慧城市中心', organization: '多组织', pm: '陈默', value: '—', status: '待填报', read: false },
  {id:1,name:'产线排程优化 APS',direction:'AI+制造',detail:'生产排程',field:'智能制造',organization:'B10',pm:'陈默',value:'1,274',status:'待审核',read:false},
  {id:2,name:'反欺诈实时决策',direction:'AI+金融',detail:'交易反欺诈',field:'智能风控',organization:'B11',pm:'李蔓',value:'—',status:'待审核',read:false},
  {id:3,name:'小微企业信用评分',direction:'AI+金融',detail:'信用评分',field:'智能风控',organization:'B12',pm:'周颂',value:'2,478',status:'待审核',read:false},
  {id:4,name:'客户健康度预警',direction:'AI+服务',detail:'客户健康度',field:'客户成功',organization:'B13',pm:'宋知远',value:'1,121',status:'待审核',read:false},
  {id:5,name:'CI/CD 流水线统一',direction:'AI+服务',detail:'研发流水线',field:'研发效能',organization:'B14',pm:'何清',value:'1,883',status:'会签中',read:false},
  {id:6,name:'全渠道履约调度引擎',direction:'AI+零售',detail:'履约调度',field:'全渠道增长',organization:'B10',pm:'陈默',value:'1,671',status:'已审核',read:false},
  {id:7,name:'交付知识库智能化',direction:'AI+服务',detail:'交付知识库',field:'客户成功',organization:'B15',pm:'林一舟',value:'998',status:'已审核',read:true},
  {id:8,name:'支付路由成本优化',direction:'AI+金融',detail:'支付路由',field:'支付与信贷',organization:'B16',pm:'韩雪',value:'1,598',status:'已审核',read:false},
  ...[
    ['仓储机器人集群调度','AI+制造','仓储调度','智能制造','B10','陈默','2,948'],
    ['门店智能补货与库存共享','AI+零售','门店补货','零售数字化','B11','何清','2,818'],
    ['采购价格智能比对','AI+供应链','采购比价','供应链协同','B12','韩雪','2,070'],
    ['视觉质检缺陷识别','AI+制造','视觉质检','智能制造','B13','李蔓','1,779'],
    ['贷后智能催收','AI+金融','贷后催收','支付与信贷','B14','周倩','973'],
    ['供应商协同门户','AI+供应链','供应商协同','供应链协同','B15','韩雪','680'],
    ['数据资产目录与治理','AI+服务','数据治理','研发效能','B16','秦朗','559'],
    ['门店数字孪生巡检','AI+零售','门店巡检','零售数字化','B10','陈默','1,655'],
    ['即时零售前置仓网络','AI+零售','即时零售','全渠道增长','B11','何清','272'],
  ].map((v,i)=>({id:i+9,name:v[0],direction:v[1],detail:v[2],field:v[3],organization:v[4],pm:v[5],value:v[6],status: i<4 ? '待填报' : i<7 ? '待分发' : i<8 ? '已填报' : '已分发',read:false})),
])
const readProjects = ref<Project[]>([
  ...[
    ['智慧园区能耗管理平台','AI+园区','智慧城市','智慧城市中心','B10','陈默','—'],
    ['园区安防视觉中枢','AI+园区','智慧城市','智慧城市中心','B10','陈默','50'],
    ['产线质检 AI 升级','AI+制造','智能制造','智能制造中心','B10','李蔓','—'],
    ['医院智慧后勤平台','AI+医疗','智慧医疗','医疗业务中心','B10','宋知远','—'],
    ['能源预测算法服务','AI+能源','技术平台','技术平台中心','B10','林一舟','—'],
    ['供应链协同门户','AI+供应链','供应链','供应链中心','B10','韩雪','—'],
    ['智慧园区能耗管理平台','AI+园区','智慧城市','智慧城市中心','多组织','陈默','—'],
    ['零售会员数据中台','AI+零售','智慧零售','零售数字化中心','智慧零售事业部','何清','—'],
    ['医院智慧后勤平台','AI+医疗','智慧医疗','医疗业务中心','多组织','宋知远','—'],
    ['城市交通信号优化','AI+交通','智慧交通','交通业务中心','交通业务部','周颂','—'],
    ['能源预测算法服务','AI+能源','技术平台','技术平台中心','技术中心','林一舟','—'],
    ['支付路由成本优化','AI+金融','智慧金融','金融科技中心','B10','周倩','—'],
    ['交付知识库智能化','AI+服务','智慧服务','企业服务中心','B10','秦朗','—'],
    ['智慧园区能耗管理平台','AI+园区','智慧城市','智慧城市中心','集团总部','陈默','—'],
    ['零售会员数据中台','AI+零售','智慧零售','零售数字化中心','智慧零售事业部','何清','—'],
    ['城市交通信号优化','AI+交通','智慧交通','交通业务中心','交通业务部','周颂','—'],
    ['能源预测算法服务','AI+能源','技术平台','技术平台中心','技术中心','林一舟','—'],
    ['产线质检 AI 升级','AI+制造','智能制造','智能制造中心','智能制造事业部','李蔓','—'],
    ['供应链协同门户','AI+供应链','供应链','供应链中心','B10','韩雪','680'],
    ['城市交通信号优化','AI+交通','智慧交通','交通业务中心','B10','周颂','205'],
  ].map((v,i)=>({id:i+1,name:v[0],direction:v[1],detail:v[2],field:v[3],organization:v[4],pm:v[5],value:v[6],status:'已提交',read:i>=18})),
])
/** 三个分区共用同一份数据，只是按状态过滤；分区只决定 tab 与列，不决定数据源 */
const projects = computed(() => valueProjects.value)
/** 发起任务时可勾选的填写模块，也决定详情页的价值类别导航 */
const categories = ['经济价值', '创新价值', '战略价值', '市场价值', '风控价值']
function filingStatusOf(project: Project) {
  return project.status
}
const detailOrganizations = computed(() => {
  const project = projectDetail.value?.project
  if (!project || project.organization === '—') return []
  if (project.organization !== '多组织') return [project.organization]
  return [...new Set(readProjects.value
    .filter(row => row.name === project.name && row.organization !== '多组织')
    .map(row => row.organization))]
})
/**
 * 详情页用的行数据：列结构与列表同源，避免列表显示一套、详情页又算一套。
 * 从任务详情进来时状态取任务内的项目状态；从审核 / 阅知列表进来时用项目自身状态。
 */
const detailProjectRow = computed(() => {
  const detail = projectDetail.value
  if (!detail) return undefined
  const period = detail.task?.period || detail.project.reportPeriod || '2026年Q4'
  const status = detail.fromTask && detail.task
    ? projectState(detail.task, detail.project.name)
    : detail.project.status
  return toProjectValueRow(detail.project, period, status)
})
/** 详情页头部的「填报价值」：沿用既有总额，缺失时用本期派生值兜底 */
const detailReportedTotal = computed(() => {
  const detail = projectDetail.value
  const row = detailProjectRow.value
  if (!detail || !row) return undefined
  if (detail.project.value && detail.project.value !== '—') return detail.project.value
  if (row.reportedRevenue === undefined) return undefined
  const total = row.reportedRevenue + (row.reportedSavings || 0)
  return total.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
})
const tabs = computed(() => section.value === '价值收集' ? ['全部','进行中','已完成'] : section.value === '价值填报' ? ['全部','待分发','待填报','已填报','已分发'] : section.value === '价值审核' ? ['全部','待审核','已审核'] : ['待阅','已阅','全部'])
const taskList = computed(() => tasks.value.filter(t => (filter.value === '全部' || t.status === filter.value) && (period.value === '全部' || t.period === period.value) && t.name.toLowerCase().includes(keyword.value.toLowerCase())))

function matchesStatusTab(project: Project, tab: string) {
  if (tab === '全部') return true
  const status = project.status
  if (section.value === '价值阅知') return tab === (project.read ? '已阅' : '待阅')
  if (section.value === '价值填报') {
    if (tab === '待分发') return status === '待分发'
    // 被退回的项目回到填报人的待办里，用同一套动作重新填
    if (tab === '待填报') return ['待填报', '已退回'].includes(status)
    // 已提交过的一律归到「已填报」，审核走到哪一步用状态标签区分
    if (tab === '已填报') return ['已填报', '待审核', '会签中', '已审核', '已通过'].includes(status)
    if (tab === '已分发') return status === '已分发'
    return status === tab
  }
  if (section.value === '价值审核') {
    if (tab === '待审核') return ['待审核', '会签中'].includes(status)
    if (tab === '已审核') return ['已审核', '已通过', '已退回'].includes(status)
  }
  return status === tab
}

const projectList = computed(() => projects.value.filter(p => {
  const currentStatus = section.value === '价值阅知' ? (p.read ? '已阅' : '待阅') : p.status
  const searchable = `${p.name} ${projectCode(p)}`.toLowerCase()
  return matchesStatusTab(p, filter.value)
    && (section.value !== '价值填报' || period.value === '全部' || p.reportPeriod === period.value)
    && (direction.value === '全部' || p.direction === direction.value)
    && (detailFilter.value === '全部' || p.detail === detailFilter.value)
    && (fieldFilter.value === '全部' || p.field === fieldFilter.value)
    && (organizationFilter.value === '全部' || p.organization === organizationFilter.value)
    && (businessSubfieldFilter.value === '全部' || businessSubdivision(p) === businessSubfieldFilter.value)
    && (statusFilter.value === '全部' || currentStatus === statusFilter.value)
    && searchable.includes(keyword.value.trim().toLowerCase())
}))

/* ---------- 分页 ----------
 * 一页放得下就不出分页器（只有「共 N 条」没有任何操作意义）；
 * 真的翻页时分页器 sticky 在卡片底部，滚到哪一行都能翻页。
 */
const PAGE_SIZE = 20
const page = ref(1)
const rowTotal = computed(() => (section.value === '价值收集' ? taskList.value.length : projectList.value.length))
const pageCount = computed(() => Math.max(1, Math.ceil(rowTotal.value / PAGE_SIZE)))
/** 数据变少时（筛选、审核通过等）把页码夹回合法范围，避免停在空页 */
const currentPage = computed(() => Math.min(page.value, pageCount.value))
const showPager = computed(() => pageCount.value > 1)
function pageSlice<T>(rows: T[]) {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return rows.slice(start, start + PAGE_SIZE)
}
const pagedTasks = computed(() => pageSlice(taskList.value))
const pagedProjects = computed(() => pageSlice(projectList.value))
const pagedAuditable = computed(() => pagedProjects.value.filter(project => project.status === '待审核'))
function goPage(next: number) {
  page.value = Math.min(Math.max(1, next), pageCount.value)
}

const taskProjectRows = computed(() => taskDetail.value?.projects.map(taskProjectData) || [])
const filteredTaskProjects = computed(() => taskProjectRows.value.filter(project => {
  const searchable = `${project.name} ${projectCode(project)}`.toLowerCase()
  return searchable.includes(detailSearch.value.trim().toLowerCase())
    && (taskDirection.value === '全部' || project.direction === taskDirection.value)
    && (taskSubdivision.value === '全部' || project.detail === taskSubdivision.value)
    && (taskField.value === '全部' || project.field === taskField.value)
    && (taskBusinessSubdivision.value === '全部' || businessSubdivision(project) === taskBusinessSubdivision.value)
    && (taskStatus.value === '全部' || projectLifecycle(project) === taskStatus.value)
}))
const taskValueRows = computed(() => {
  const task = taskDetail.value
  if (!task) return []
  return filteredTaskProjects.value.map(project => toProjectValueRow(project, task.period, projectState(task, project.name)))
})
const fillTarget = ref<{ project: Project; task?: Task } | null>(null)
// 任务详情、项目详情、填报页都属于"详情态"：此时外层卡片让位，
// 由详情页自己画卡片，返回按钮才能落在卡框之外。
watch(
  () => Boolean(taskDetail.value || projectDetail.value || fillTarget.value),
  open => emit('detail-change', open),
  { immediate: true },
)
const fillDrafts = reactive<Record<string, FillDraft>>({})
const selectedFills = ref<number[]>([])
const filtersExpanded = ref(false)
const hasMoreFilters = computed(() => section.value !== '价值收集')
// 当前可见的筛选项数量：少于等于 2 项时没有重置意义，不显示重置按钮
// 收起态固定 3 项，正好占一排；展开后 填报 8 项、审核 / 阅知 7 项
const visibleFilterCount = computed(() => {
  if (section.value === '价值收集') return 2
  if (!filtersExpanded.value) return 3
  return section.value === '价值填报' ? 8 : 7
})
const showReset = computed(() => visibleFilterCount.value > 2)
const distTargets = ref<Project[]>([])
const toastMsg = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined
const approverOptions = personnelContacts
const fillStatus = computed(() => (fillTarget.value ? filingStatusOf(fillTarget.value.project) : ''))
const fillProjectRow = computed(() => (fillTarget.value
  ? toProjectValueRow(fillTarget.value.project, fillTarget.value.project.reportPeriod || '2026年Q4', fillStatus.value)
  : null))
const fillOrganizations = computed(() => (fillTarget.value ? organizationsOf(fillTarget.value.project) : []))
const fillNotifier = computed(() => (fillTarget.value ? notifierOf(fillTarget.value.project) : ''))
const fillDraftMap = computed(() => {
  const target = fillTarget.value
  if (!target) return {}
  const prefix = `${target.project.id}-`
  return Object.fromEntries(
    Object.entries(fillDrafts)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, value]) => [key.slice(prefix.length), value]),
  )
})
const selectableFills = computed(() => pagedProjects.value.filter(project => project.status === '待分发'))
const distributionOptions = computed(() => [...new Set(valueProjects.value
  .map(project => project.organization)
  .filter(organization => organization && organization !== '多组织' && organization !== '—'))])
const businessSubfieldOptions = computed(() => [...new Set(projects.value.map(businessSubdivision))])
const projectFilterStatusOptions = computed(() => {
  if (section.value === '价值阅知') return ['待阅', '已阅']
  return [...new Set(projects.value.map(project => project.status))]
})
watch([section, filter, keyword, period, direction, detailFilter, fieldFilter, organizationFilter, businessSubfieldFilter, statusFilter], () => { selectedIds.value = []; selectedFills.value = []; page.value = 1 })

/**
 * 展开态才需要统一样式：算出当前筛选区里最长标题的文字宽度，写进 --filter-label-w
 * 让两排输入框左端对齐成列。未展开时标签是按自己字数的自然宽度（见 CSS），
 * 这里算出来的值不会被用到，但仍要算：点开「更多筛选」时能立刻用上，不用等一帧。
 */
let labelCanvas: HTMLCanvasElement | null = null

function refreshFilterLabelWidths() {
  const root = management.value
  if (!root) return
  if (!labelCanvas) labelCanvas = document.createElement('canvas')
  const context = labelCanvas.getContext('2d')
  if (!context) return
  for (const bar of root.querySelectorAll<HTMLElement>('.filter-bar')) {
    let max = 0
    for (const span of bar.querySelectorAll<HTMLElement>('.filter-grid label > span')) {
      const style = getComputedStyle(span)
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const width = context.measureText((span.textContent || '').trim()).width
      if (width > max) max = width
    }
    if (max > 0) bar.style.setProperty('--filter-label-w', `${Math.ceil(max) + 1}px`)
    else bar.style.removeProperty('--filter-label-w')
  }
}

/**
 * 固定列会让横向滚动在任意位置停下，把中间列切成半截。
 * 这里把操作列的宽度写进 --sticky-action，配合 scroll-snap 让滚动站点
 * 以「列右缘对齐操作列左缘」的方式吸附。对齐右缘而不是左缘，是因为单元格
 * 内容左对齐、列尾一般是空白 padding，被切掉也看不出来；反过来就会切掉半个字。
 */
function syncTableStickyOffset() {
  const root = management.value
  if (!root) return
  for (const wrap of root.querySelectorAll<HTMLElement>('.table-wrap')) {
    const action = wrap.querySelector<HTMLElement>('thead th.col-actions')
    if (!action) continue
    wrap.style.setProperty('--sticky-action', `${Math.round(action.getBoundingClientRect().width)}px`)
  }
}

function refreshLayoutMetrics() {
  refreshFilterLabelWidths()
  syncTableStickyOffset()
}

onMounted(() => {
  refreshLayoutMetrics()
  window.addEventListener('resize', syncTableStickyOffset)
  // 行内菜单：点空白处 / 滚动表格 / 改窗口都要收起
  document.addEventListener('mousedown', onDocumentPointerDown, true)
  document.addEventListener('click', onDocumentPointerDown, true)
  document.addEventListener('scroll', closeRowMore, true)
  document.addEventListener('keydown', onDocumentKeydown)
  window.addEventListener('resize', closeRowMore)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', syncTableStickyOffset)
  document.removeEventListener('mousedown', onDocumentPointerDown, true)
  document.removeEventListener('click', onDocumentPointerDown, true)
  document.removeEventListener('scroll', closeRowMore, true)
  document.removeEventListener('keydown', onDocumentKeydown)
  window.removeEventListener('resize', closeRowMore)
})
watch([section, filtersExpanded, taskDetail, filter], () => {
  refreshLayoutMetrics()
  // 表格换行/换列后宽度要等一次布局重排才稳定，下一帧再量一次兜底。
  requestAnimationFrame(syncTableStickyOffset)
}, { flush: 'post' })

const count = (tab: string) => section.value === '价值收集'
  ? tasks.value.filter(task => tab === '全部' || task.status === tab).length
  : projects.value.filter(project => matchesStatusTab(project, tab)).length
function businessSubdivision(project: Project) {
  const mapping: Record<string, string> = {
    '智慧城市中心':'智慧城市事业部', '交通业务中心':'交通业务部', '智能制造中心':'智能制造事业部',
    '医疗业务中心':'医疗事业部', '零售数字化中心':'智慧零售事业部', '技术平台中心':'技术平台事业部',
    '供应链中心':'供应链事业部', '金融科技中心':'金融科技事业部', '企业服务中心':'企业服务事业部',
    '智能风控':'金融科技事业部', '客户成功':'企业服务事业部', '研发效能':'企业服务事业部',
  }
  return mapping[project.field] || project.organization
}
function resetFilters() {
  filter.value = section.value === '价值阅知' ? '待阅' : '全部'
  keyword.value = ''
  period.value = '全部'
  direction.value = '全部'
  detailFilter.value = '全部'
  fieldFilter.value = '全部'
  organizationFilter.value = '全部'
  businessSubfieldFilter.value = '全部'
  statusFilter.value = '全部'
  selectedIds.value = []
  selectedFills.value = []
}
function switchSection(s: string) { section.value = s; filtersExpanded.value = false; resetFilters(); taskDetail.value = null }
function openTaskDetail(task: Task) {
  taskDetail.value = task
  detailSearch.value = ''
  taskDirection.value = '全部'
  taskSubdivision.value = '全部'
  taskField.value = '全部'
  taskBusinessSubdivision.value = '全部'
  taskStatus.value = '全部'
}
function taskDateRange(task: Task) {
  const format = (date: string) => `${date.slice(0, 4)}/${date.slice(5, 7)}.${date.slice(8, 10)}`
  return `${format(task.start)}-${format(task.end)}`
}
function taskProjectData(name: string): Project {
  const project = readProjects.value.find(row => row.name === name) || valueProjects.value.find(row => row.name === name)
  return project || { id: 0, name, direction: '—', detail: '—', field: '—', organization: '—', pm: '—', value: '—', status: '未提交', read: false }
}
function projectCode(project: Project) { return `A${String(10000000000 + project.id).padStart(11, '0')}` }
function projectLifecycle(project: Project) { return projectSchedule[project.name]?.lifecycle || '—' }
function toProjectValueRow(project: Project, period: string, status: string): ProjectValueRow {
  const schedule = projectSchedule[project.name]
  const unreported = ['草稿', '待发送', '待分发', '待填报', '未提交', '已分发'].includes(status)
  // 未提交的周期不展示金额；已提交的按派生数据源取该周期的填报值与审核值
  const reported = unreported ? undefined : periodValue(project.name, period, schedule?.start)
  const approved = status === '已通过' ? approvedValue(project.name, period, schedule?.start) : undefined
  return {
    id: project.id,
    name: project.name,
    code: project.id ? projectCode(project) : '',
    organization: project.organization,
    direction: project.direction,
    detail: project.detail,
    field: project.field,
    subdivision: businessSubdivision(project),
    pm: project.pm,
    start: schedule?.start,
    end: schedule?.end,
    lifecycle: schedule?.lifecycle,
    period,
    reporter: unreported ? undefined : project.pm,
    reportedRevenue: reported?.revenue,
    reportedSavings: reported?.savings,
    approvedRevenue: approved?.revenue,
    approvedSavings: approved?.savings,
    status,
  }
}
function organizationsOf(project: Project) {
  /*
   * 落地组织有两个来源：清单里登记的组织（多组织项目按同名行聚合），
   * 以及已经分发出去的组织。两者取并集——分发后新增的组织同样要出现在
   * 填报页和组织页签里，否则审批流就只配得到原来那一条。
   */
  const registered = project.organization === '—'
    ? []
    : project.organization !== '多组织'
      ? [project.organization]
      : readProjects.value
          .filter(row => row.name === project.name && row.organization !== '多组织' && row.organization !== '—')
          .map(row => row.organization)
  return [...new Set([...registered, ...(project.distributedTo || [])].filter(Boolean))]
}
function notifierOf(project: Project) {
  return defaultContact({ direction: project.direction, subdivision: project.detail, domain: project.field })
}
/** 列表的「填报价值」与详情页同源：已提交的周期直接取派生值，避免列表是「—」而详情页一堆数 */
function reportedTotalOf(project: Project) {
  const status = filingStatusOf(project)
  if (['待分发', '待填报', '草稿', '待发送', '未提交'].includes(status)) return undefined
  const value = periodValue(project.name, project.reportPeriod || '2026年Q4', projectSchedule[project.name]?.start)
  const total = value.revenue + value.savings
  return total ? total.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : undefined
}
function draftTotal(project: Project) {
  const key = Object.keys(fillDrafts).find(item => item.startsWith(`${project.id}-`))
  const draft = key ? fillDrafts[key] : undefined
  if (!draft) {
    if (project.value && project.value !== '—') return project.value
    return reportedTotalOf(project) || '—'
  }
  const start = (Number((project.reportPeriod || '2026年Q4').match(/Q([1-4])$/)?.[1] || 4) - 1) * 3
  const months = new Set([start, start + 1, start + 2])
  const sum = (values: number[], onlyPeriod: boolean) => values.reduce(
    (total, value, index) => (!onlyPeriod || months.has(index) ? total + (Number(value) || 0) : total),
    0,
  )
  const periodTotal = sum(draft.revenue, true) + Object.values(draft.cost).reduce((acc, values) => acc + sum(values, true), 0)
  const yearTotal = sum(draft.revenue, false) + Object.values(draft.cost).reduce((acc, values) => acc + sum(values, false), 0)
  const total = periodTotal || yearTotal
  return total ? total.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—'
}
/** 列表里的金额列：原型把「填报价值」拆成营收支撑 / 降本增效两列，这里按同一份派生数据拆开 */
function periodAmounts(project: Project) {
  const status = filingStatusOf(project)
  if (['待分发', '待填报', '草稿', '待发送', '未提交', '已退回'].includes(status)) {
    return { revenue: undefined, savings: undefined }
  }
  const value = periodValue(project.name, project.reportPeriod || '2026年Q4', projectSchedule[project.name]?.start)
  return { revenue: value.revenue, savings: value.savings }
}
function approvedAmounts(project: Project) {
  if (!['已通过', '已审核'].includes(project.status)) return { revenue: undefined, savings: undefined }
  const value = approvedValue(project.name, project.reportPeriod || '2026年Q4', projectSchedule[project.name]?.start)
  return { revenue: value.revenue, savings: value.savings }
}
function projectReporter(project: Project) {
  const status = filingStatusOf(project)
  if (['待分发', '待填报', '草稿', '待发送', '未提交', '已退回'].includes(status)) return '—'
  return project.pm
}
function amountText(value?: number) {
  return value === undefined ? '—' : value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

/** 阅知 / 审核列表的「填报价值」：既有总额优先，缺失时与详情页取同一份派生值 */
function projectTotal(project: Project) {
  if (project.value && project.value !== '—') return project.value
  return reportedTotalOf(project) || '—'
}
function showToast(message: string) {
  toastMsg.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMsg.value = '' }, 2400)
}
function openFill(project: Project) {
  const task = tasks.value.find(item => item.period === (project.reportPeriod || '2026年Q4') && item.projects.includes(project.name))
  fillTarget.value = { project, task }
  selectedFills.value = []
}
function onFillSave(payload: { organization: string; draft: FillDraft }) {
  const target = fillTarget.value
  if (!target) return
  fillDrafts[`${target.project.id}-${payload.organization}`] = payload.draft
  showToast('已暂存填报内容')
}
function onFillSubmit(payload: { organization: string; draft: FillDraft; approvers: Record<string, string>; flow?: { organization: string; nodes: { name: string; persons: string[] }[] }[] }) {
  const target = fillTarget.value
  if (!target) return
  const { project } = target
  fillDrafts[`${project.id}-${payload.organization}`] = payload.draft
  project.status = '待审核'
  /*
   * 审批流按落地组织拆成多条，一条流一条记录：详情页的时间轴要能看出
   * 「哪个组织走到了哪一环」，合并成一行就丢了这层信息。
   */
  const flows = payload.flow || []
  const chain = flows.length
    ? flows
        .map(item => `【${item.organization}】${item.nodes.map(node => `${node.name}：${node.persons.join('、') || '待指派'}`).join(' → ')}`)
        .join('；')
    : Object.entries(payload.approvers)
        .filter(([, person]) => person)
        .map(([node, person]) => `${node === 'owner' ? '填报' : node === 'dept' ? '部门审核' : node === 'pmo' ? 'PMO 复核' : '终审'}：${person}`)
        .join(' → ')
  ;(project.history ||= []).push({ action: '提交审批', actor: '周远', detail: chain || '未配置审批人' })
  fillTarget.value = null
  showToast(flows.length > 1 ? `已提交审批，${flows.length} 条审批流并行流转` : '已提交审批，等待部门负责人审核')
}
/* ---------- 发起新任务：三步向导 ----------
 * 收集范围直接复用项目清单；同一个项目在多组织下会出现多行，
 * 向导里按项目名去重，避免一个项目在穿梭框里出现两次。
 */
const wizardPool = computed<WizardProject[]>(() => {
  const seen = new Set<string>()
  return readProjects.value
    .filter(project => {
      if (seen.has(project.name)) return false
      seen.add(project.name)
      return true
    })
    .map(project => ({
      id: project.id,
      name: project.name,
      code: projectCode(project),
      direction: project.direction,
      detail: project.detail,
      field: project.field,
      subdivision: businessSubdivision(project),
      organization: project.organization,
      pm: project.pm,
      start: projectSchedule[project.name]?.start,
      end: projectSchedule[project.name]?.end,
      lifecycle: projectLifecycle(project),
    }))
})

function openWizard(task?: Task) {
  editingTask.value = task || null
  wizardOpen.value = true
}

function createTask(payload: WizardPayload, status: string) {
  const period = `${payload.year}年${payload.quarter}`
  const names = payload.scope.map(item => item.name)
  const value = {
    name: payload.name,
    period,
    count: names.length,
    done: 0,
    start: payload.start,
    end: payload.end,
    status,
    description: payload.description,
    projects: names,
    categories: payload.categories,
  }
  const editing = editingTask.value
  const id = editing ? editing.id : Date.now()
  if (editing) Object.assign(editing, value)
  else tasks.value.unshift({ id, ...value })
  taskProjectStates[id] = Object.fromEntries(names.map(name => [name, status === '草稿' ? '待发送' : '待填报']))
  editingTask.value = null
}

function onWizardSave(payload: WizardPayload) {
  createTask(payload, '草稿')
  wizardOpen.value = false
  showToast('已暂存任务草稿')
}

function onWizardSubmit(payload: WizardPayload) {
  createTask(payload, '进行中')
  wizardOpen.value = false
  showToast(`已发起「${payload.name}」，共 ${payload.scope.length} 个项目进入待填报`)
}

/* ---------- 分发：按落地组织 + 填报人拆单 ---------- */
function openDistribute(targets: Project[]) {
  if (!targets.length) return
  distTargets.value = targets
  distOpen.value = true
}

function onDistributeConfirm(rows: DistRow[]) {
  const orgs = rows.map(row => row.org)
  const fillers = [...new Set(rows.map(row => row.person))]
  distTargets.value.forEach(project => {
    project.status = '已分发'
    project.distributedTo = [...orgs]
    ;(project.history ||= []).push({
      action: '分发填报任务',
      actor: '周远',
      detail: rows.map(row => `${row.org} → ${row.person}`).join('；'),
    })
  })
  showToast(`已生成 ${distTargets.value.length * rows.length} 条填报待办，分发给 ${fillers.join('、')}`)
  distOpen.value = false
  distTargets.value = []
  selectedFills.value = []
}

function withdrawDistribute(project: Project) {
  const restore = project.distributedTo?.length ? '待分发' : '待填报'
  project.status = restore
  project.distributedTo = []
  ;(project.history ||= []).push({ action: '撤回分发', actor: '周远', detail: '已撤回该项目的填报分发' })
  showToast('已撤回分发')
}

/*
 * 行内「更多 ▾」菜单（对齐原型 row-more-pop）。
 * 表格容器是 overflow:auto，菜单留在原地会被裁掉，所以用 fixed 定位挂到 body 上，
 * 坐标按触发按钮的 rect 现算；滚动或改窗口时直接关掉——跟着表格滚会飘。
 */
const rowMoreId = ref<number | null>(null)
const rowMoreStyle = ref<Record<string, string>>({})
const rowMoreOpen = computed(() => rowMoreId.value !== null)
const rowMoreProject = computed(() => valueProjects.value.find(item => item.id === rowMoreId.value) || null)

function closeRowMore() {
  rowMoreId.value = null
}

function toggleRowMore(project: Project, event: MouseEvent) {
  const same = rowMoreId.value === project.id
  closeRowMore()
  if (same) return
  const button = event.currentTarget as HTMLElement | null
  if (!button) return
  const rect = button.getBoundingClientRect()
  const width = 146
  const height = 42
  const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
  const below = rect.bottom + 6
  const top = below + height > window.innerHeight - 8 ? rect.top - height - 6 : below
  rowMoreStyle.value = { left: `${left}px`, top: `${Math.max(8, top)}px` }
  rowMoreId.value = project.id
}

function onDocumentPointerDown(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  // 悬浮角色面板：点面板外收起（面板和按钮自己带 data-role-float）
  if (!target?.closest('[data-role-float]')) closeRolePicker()
  if (target?.closest('[data-row-more], [data-row-more-pop]')) return
  closeRowMore()
}
function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  closeRowMore()
  closeRolePicker()
}

/** 原型的「添加落地组织」：已分发过的走再次分发，否则按追加处理 */
function openRowAddOrg(project: Project) {
  closeRowMore()
  openAction('append-org', [project.name], [project])
}

function toggleFillAll(checked: boolean) {
  selectedFills.value = checked ? selectableFills.value.map(project => project.id) : []
}

function distributeSelected() {
  const targets = valueProjects.value.filter(project => selectedFills.value.includes(project.id))
  openDistribute(targets)
}

/* ---------- 指派 / 知会 / 催办 / 修订 / 追加落地组织 / 流程导入 ----------
 * 六个动作共用 ActionDialog：都是「选人 / 选范围 + 写说明」的形状，
 * 拆成六个组件会让入口散落在各处，这里统一从列表行或详情页头部调起。
 */
/** 催办只针对还没走完的项目，已通过的不该再被催 */
const actionPending = computed(() => {
  const task = actionTask.value
  if (!task) return []
  return task.projects.filter(name => !['已通过', '已审核', '已终止'].includes(projectState(task, name)))
})
/** 追加组织时把已经分发过的组织剔掉，避免同一个组织收到两份待办 */
const actionOrgOptions = computed(() => {
  const used = new Set(actionProjects.value.flatMap(project => project.distributedTo || []))
  return distributionOptions.value.filter(org => !used.has(org))
})

function openAction(mode: ActionMode, names: string[], projects: Project[] = [], task: Task | null = null) {
  actionMode.value = mode
  actionTargets.value = names
  actionProjects.value = projects
  actionTask.value = task
  actionOpen.value = true
}

function onActionConfirm(payload: ActionPayload) {
  const mode = actionMode.value
  const projects = actionProjects.value
  const task = actionTask.value
  if (mode === 'assign' && task) {
    task.owner = payload.people[0]
    showToast(`已将「${task.name}」指派给 ${payload.people[0]}${payload.people.length > 1 ? `，协同 ${payload.people.slice(1).join('、')}` : ''}`)
  } else if (mode === 'notify') {
    showToast(`已向 ${payload.people.join('、')} 发送知会`)
  } else if (mode === 'urge') {
    showToast(`已向 ${payload.items.length} 个待办发送催办提醒`)
  } else if (mode === 'revise') {
    projects.forEach(project => {
      project.status = '待填报'
      ;(project.history ||= []).push({
        action: '发起修订',
        actor: '周远',
        detail: `${payload.scope === 'amount' ? '仅修订价值金额' : payload.scope === 'evidence' ? '仅补充佐证材料' : '全部内容退回重填'}：${payload.remark}`,
      })
    })
    showToast(`已发起修订，${projects.length} 个项目退回填报环节`)
  } else if (mode === 'append-org') {
    const orgs = payload.orgs.map(row => row.org)
    projects.forEach(project => {
      project.distributedTo = [...new Set([...(project.distributedTo || []), ...orgs])]
      project.status = '已分发'
      ;(project.history ||= []).push({
        action: '添加落地组织',
        actor: '周远',
        detail: payload.orgs.map(row => `${row.org} → ${row.person}`).join('；'),
      })
    })
    showToast(`已追加 ${orgs.length} 个落地组织的填报待办`)
  } else if (mode === 'flow' && task) {
    // 界面演示：导入后按三层链路展示，不解析真实 Excel
    const nodes = ['填报人提交', '部门负责人审核', '业务价值评审']
    task.flow = [...nodes]
    showToast(`已导入审批流程，共 ${nodes.length} 个节点，覆盖本任务全部项目`)
  }
  actionOpen.value = false
  actionProjects.value = []
  actionTask.value = null
}

/* ---------- 审核 / 会签 ---------- */
function rowsOf(targets: Project[]) {
  return targets.map(project => toProjectValueRow(project, project.reportPeriod || '2026年Q4', project.status))
}

function openAuditDialog(mode: AuditMode, targets: Project[]) {
  if (!targets.length) return
  auditMode.value = mode
  auditTargets.value = targets
  auditRows.value = rowsOf(targets)
  auditOpen.value = true
}

function batchAudit() {
  const targets = valueProjects.value.filter(project => selectedIds.value.includes(project.id) && project.status === '待审核')
  if (!targets.length) {
    showToast('请先勾选待审核的条目')
    return
  }
  openAuditDialog('batch', targets)
}

/* ---------- 审核详情 / 退回填报 / 完成会签 ----------
 * 三个都是审核链路上的独立形态：详情负责看，退回要选退回节点，
 * 会签要先写意见再确认下一环节。合成一个弹窗会让三种语义互相打岔。
 */
/** 只有进过审核流程的条目才有「审核详情」可看，待填报/待分发那些还没东西可审 */
const AUDITABLE_STATUS = ['待审核', '会签中', '已审核', '已通过', '已退回']

const auditDetailRow = ref<ProjectValueRow | null>(null)
const auditDetailProject = ref<Project | null>(null)

function openAuditDetail(project: Project) {
  auditDetailProject.value = project
  auditDetailRow.value = rowsOf([project])[0] || null
}

const rejectOpen = ref(false)
const rejectTargets = ref<Project[]>([])

function openReject(targets: Project[]) {
  if (!targets.length) {
    showToast('请先勾选需退回的条目')
    return
  }
  rejectTargets.value = targets
  rejectOpen.value = true
}

function batchReject() {
  openReject(valueProjects.value.filter(project => selectedIds.value.includes(project.id) && project.status === '待审核'))
}

function onRejectConfirm(payload: { node: string; reason: string }) {
  const nodeLabel = payload.node === 'dept' ? '部门负责人审核' : '项目负责人填报'
  rejectTargets.value.forEach(project => {
    project.status = '已退回'
    ;(project.history ||= []).push({ action: `退回至${nodeLabel}`, actor: '周远', detail: payload.reason })
  })
  showToast(`已退回 ${rejectTargets.value.length} 条至${nodeLabel}，理由已写入审批履历`)
  rejectOpen.value = false
  selectedIds.value = []
}

const cosignReviewRow = ref<ProjectValueRow | null>(null)
const cosignReviewProject = ref<Project | null>(null)
function openCosignReview(project: Project) {
  cosignReviewProject.value = project
  cosignReviewRow.value = rowsOf([project])[0] || null
}

/** 从审核详情直接跳到完成会签：详情弹层先关掉，否则两个遮罩会叠在一起 */
function fromDetailCosignReview() {
  const project = auditDetailProject.value
  auditDetailRow.value = null
  auditDetailProject.value = null
  if (project) openCosignReview(project)
}

function onCosignReviewConfirm(payload: { remark: string; nextNode: string; nextApprover: string }) {
  const project = cosignReviewProject.value
  if (!project) return
  project.status = '已审核'
  ;(project.history ||= []).push({
    action: '完成会签',
    actor: '周远',
    detail: `${payload.remark}；下一环节：${payload.nextNode}（${payload.nextApprover}）`,
  })
  showToast(`会签已完成，已提交下一环节：${payload.nextNode}`)
  cosignReviewRow.value = null
  cosignReviewProject.value = null
}

/* ---------- 任务数据导入（对齐原型 openTaskImportLayer） ----------
 * 只对草稿任务开放：导入的是项目清单（编号 / 名称 / 项目经理B / 落地组织），
 * 任务一旦进入「进行中」就有待办了，再改清单会和已生成的分发记录打架。
 */
const taskImportFile = ref<{ name: string; size: number } | null>(null)

function humanFileSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

function onTaskImportPick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  taskImportFile.value = { name: file.name, size: file.size }
  input.value = ''
}

function confirmTaskImport() {
  const task = taskDetail.value
  const file = taskImportFile.value
  if (!task || !file) return
  task.importFile = file.name
  task.importTime = new Date().toLocaleString('zh-CN', { hour12: false })
  taskImportFile.value = null
  showToast(`已导入「${file.name}」，草稿任务数据已更新`)
}

function onAuditSubmit(payload: AuditResult) {
  const targets = auditTargets.value
  if (auditMode.value === 'cosign') {
    const list = payload.cosigners || []
    targets.forEach(project => {
      project.status = '会签中'
      cosigners[project.id] = [...list]
      ;(project.history ||= []).push({
        action: '发起会签',
        actor: '周远',
        detail: `会签人：${list.join('、')}${payload.remark ? `；留言：${payload.remark}` : ''}`,
      })
    })
    showToast(`已为 ${targets.length} 条条目追加会签节点，会签人：${list.join('、')}`)
  } else if (auditMode.value === 'cosign-review') {
    targets.forEach(project => {
      project.status = '已审核'
      ;(project.history ||= []).push({ action: '完成会签', actor: '周远', detail: payload.remark || '会签完成，同意通过' })
    })
    showToast('会签已完成，审批单已流转至下一环节')
  } else if (payload.result === 'reject') {
    targets.forEach(project => {
      project.status = '已退回'
      ;(project.history ||= []).push({ action: '退回修改', actor: '周远', detail: payload.remark || '未填写退回理由' })
    })
    showToast(`已退回 ${targets.length} 条，理由已写入审批履历`)
  } else {
    targets.forEach(project => {
      project.status = '已审核'
      ;(project.history ||= []).push({
        action: '审核通过',
        actor: '周远',
        detail: payload.remark || `同意，提交至「${payload.nextNode || '业务价值评审'}」`,
      })
    })
    showToast(`已完成 ${targets.length} 条审核，提交至「${payload.nextNode || '业务价值评审'}」`)
  }
  auditOpen.value = false
  auditTargets.value = []
  auditRows.value = []
  selectedIds.value = []
}

/* ---------- 列表行展开：审核表点 ▸ 展开价值概览，不跳详情页也能快速扫 ---------- */
const isExpandable = computed(() => section.value === '价值审核')
const expandedIds = ref<number[]>([])
function toggleExpand(id: number) {
  expandedIds.value = expandedIds.value.includes(id)
    ? expandedIds.value.filter(item => item !== id)
    : [...expandedIds.value, id]
}
/** 概览文案按项目属性拼，指标取自与列表同源的金额，避免两处数字打架 */
function expandInfo(project: Project) {
  const amounts = periodAmounts(project)
  const period = project.reportPeriod || '2026年Q4'
  const innovation = innovationValue(project.name, period).reduce((sum, item) => sum + item.count, 0)
  const schedule = projectSchedule[project.name]
  return {
    overview: `对齐${project.direction}主线，围绕「${project.detail}」在${project.organization}形成可交付能力，${project.field}方向的重复投入与人工核对明显减少。`,
    metrics: [
      { k: '营收支撑', v: amounts.revenue === undefined ? '—' : `${amounts.revenue} 万元` },
      { k: '降本增效', v: amounts.savings === undefined ? '—' : `${amounts.savings} 万元` },
      { k: '创新成果', v: `${innovation} 个` },
    ],
    voice: '业务方反馈：上线后人工核对环节减少，月度关账提前 2 天完成，异常单据可当天定位。',
    evidence: `验收报告 · 财务台账 · 立项材料（${schedule?.start || '—'}）`,
    note: '营收支撑与财务确认收入口径一致；降本增效按人力工时与物料节省测算，未经财务复核前按预估口径列示。',
  }
}

function openProjectDetails(project: Project, event: MouseEvent, fromTask = false) {
  const page = management.value?.closest('.value-content')
  const trigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  detailOrigin = { trigger, scrollTop: page?.scrollTop || 0 }
  const task = fromTask ? taskDetail.value ?? undefined : tasks.value.find(item => (
    item.period === (project.reportPeriod || '2026年Q4') && item.projects.includes(project.name)
  ))
  if (!fromTask && section.value === '价值阅知') project.read = true
  projectDetail.value = { project, task, fromTask }
  if (page) page.scrollTop = 0
}

async function closeProjectDetails() {
  const origin = detailOrigin
  projectDetail.value = null
  revisingId.value = null
  detailOrigin = undefined
  await nextTick()
  const page = management.value?.closest('.value-content')
  if (page && origin) page.scrollTop = origin.scrollTop
  origin?.trigger?.focus({ preventScroll: true })
}

/*
 * 审核详情的「修订」：原型 auditStartRevise 是直接切进修订态（不弹窗），
 * 完成后由 auditFinishRevise 往审批记录里补一条，审核状态保持已审核。
 */
const revisingId = ref<number | null>(null)
function startRevise() {
  const project = projectDetail.value?.project
  if (!project) return
  revisingId.value = project.id
  showToast('已进入修订状态')
}
function finishRevise() {
  const project = projectDetail.value?.project
  revisingId.value = null
  if (!project) return
  project.history = [...(project.history || []), {
    action: '完成修订',
    actor: '财务中心',
    detail: '完成价值数据修订并提交，审核状态保持已审核。',
  }]
  showToast('修订完成，已写入审批记录')
}
function removeTask(t: Task) { selectedTask.value=t; dialog.value='delete' }
function exportTask() {
  if (!taskDetail.value) return
  const task = taskDetail.value
  const rows = [
    projectValueColumns.map(column => column.label + (column.amount ? '（万元）' : '')),
    ...task.projects.map(name => {
      const row = toProjectValueRow(taskProjectData(name), task.period, projectState(task, name))
      return projectValueColumns.map(column => row[column.key] ?? '')
    }),
  ]
  downloadCsv(task.name + '-明细.csv', rows)
}

function exportAudit() {
  const rows = projectList.value.map(project => [
    project.name,
    project.organization,
    project.direction,
    project.detail,
    project.field,
    businessSubdivision(project),
    project.pm,
    project.reportPeriod || '2026年Q4',
    project.value,
    project.status,
  ])
  downloadCsv('价值审核.csv', [
    ['项目名称', '落地组织', 'AI+方向', 'AI+细分方向', '业务领域', '业务细分领域', 'PM', '填报周期', '填报价值（万元）', '状态'],
    ...rows,
  ])
}

function downloadCsv(fileName: string, rows: (string | number)[][]) {
  const csv = '\ufeff' + rows.map(row => row.map(value => {
    const cell = String(value)
    const escaped = typeof value === 'string' && /^[\s]*[=+\-@]/.test(cell) ? "'" + cell : cell
    return '"' + escaped.replace(/"/g, '""') + '"'
  }).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div ref="management" class="value-management">
    <ValueFillPage
      v-if="fillTarget && fillProjectRow"
      :project="fillProjectRow"
      :organizations="fillOrganizations"
      :drafts="fillDraftMap"
      :status="fillStatus"
      :task-name="fillTarget.task?.name"
      :deadline="fillTarget.task?.end"
      :instructions="fillTarget.task?.description"
      :notifier="fillNotifier"
      :history="fillTarget.project.history || []"
      :approvers="approverOptions"
      @back="fillTarget = null"
      @assign="openAction('assign', [fillTarget!.project.name], [fillTarget!.project])"
      @notify="openAction('notify', [fillTarget!.project.name], [fillTarget!.project])"
      @save="onFillSave"
      @submit="onFillSubmit"
    />
    <ProjectValueDetail
      v-else-if="projectDetail && detailProjectRow"
      :project="detailProjectRow"
      :organizations="detailOrganizations"
      :back-label="projectDetail.fromTask ? '返回任务详情' : '返回' + section"
      :task-name="projectDetail.task?.name"
      :deadline="projectDetail.task?.id === 3 ? projectDetail.task.end + ' 18:00' : projectDetail.task?.end"
      :instructions="projectDetail.task?.description"
      :reported-total="detailReportedTotal"
      :categories="projectDetail.task?.categories || categories"
      :history="projectDetail.project.history || []"
      :auditable="section === '价值审核'"
      :revising="revisingId === projectDetail.project.id"
      @back="closeProjectDetails"
      @notify="openAction('notify', [projectDetail.project.name], [projectDetail.project])"
      @audit="openAuditDialog('audit', [projectDetail.project])"
      @cosign="openAuditDialog(projectDetail.project.status === '会签中' ? 'cosign-review' : 'cosign', [projectDetail.project])"
      @revise="startRevise"
      @finish-revise="finishRevise"
    />
    <div v-show="!projectDetail && !fillTarget">
    <div v-if="!taskDetail" class="subnav" role="tablist" aria-label="业务价值管理">
      <button v-for="s in visibleSections" :key="s" role="tab" :aria-selected="section===s" :class="{ active: section===s }" @click="switchSection(s)">{{ s }}</button>
    </div>
    <template v-if="taskDetail">
      <button class="detail-back-link" type="button" @click="taskDetail=null">‹ 返回价值收集</button>
      <div class="detail-card">
      <header class="task-detail-heading">
        <div class="task-detail-title">
          <h1>{{ taskDetail.name }}</h1>
          <ValueStatusTag :status="taskDetail.status" />
          <span class="date-range">{{ taskDateRange(taskDetail) }}</span>
          <span v-if="taskDetail.owner" class="task-meta">负责人 {{ taskDetail.owner }}</span>
        </div>
        <div class="detail-actions">
          <button class="normal" @click="exportTask">导出明细</button>
          <button class="normal" @click="openAction('assign', [taskDetail.name], [], taskDetail)">指派</button>
          <button class="normal" @click="openAction('urge', [taskDetail.name], [], taskDetail)">催办</button>
          <button class="normal" @click="openAction('notify', [taskDetail.name], [], taskDetail)">知会</button>
          <button class="normal" @click="openAction('flow', [taskDetail.name], [], taskDetail)">流程导入</button>
          <template v-if="taskDetail.status==='草稿'">
            <label class="normal file-trigger">
              导入数据
              <input type="file" accept=".xlsx,.xls,.csv" aria-label="选择要导入的任务数据文件" @change="onTaskImportPick" />
            </label>
            <button class="normal" @click="openWizard(taskDetail)">编辑</button>
            <button class="normal" @click="removeTask(taskDetail)">删除</button>
          </template>
          <span v-if="taskDetail.importFile" class="import-badge" :title="taskDetail.importFile">已导入数据</span>
          <button v-if="taskDetail.status==='进行中'" class="normal" @click="dialog='stop'">终止任务</button>
        </div>
      </header>
      <div class="value-summary"><section v-for="(group,index) in ['已填报','已审核（通过）','待审核']" :key="group" :class="'summary-group summary-group-'+index"><h3>{{ group }}</h3><div v-for="directionName in ['AI+制造','AI+显示','AI+创新','AI+运营']" :key="directionName" class="summary-row"><b>{{ directionName }}</b><span>营收支撑 <strong>150</strong>万元</span><span>降本增效 <strong>80</strong>万元</span></div></section></div>
      <div v-if="taskDetail.flow && taskDetail.flow.length" class="flow-strip">
        <span class="flow-strip-label">审批流程</span>
        <template v-for="(node, index) in taskDetail.flow" :key="node">
          <span class="flow-node">{{ node }}</span>
          <i v-if="index < taskDetail.flow.length - 1" class="flow-arrow" aria-hidden="true">→</i>
        </template>
        <button class="link" type="button" @click="openAction('flow', [taskDetail.name], [], taskDetail)">重新导入</button>
      </div>
      <h3 class="detail-section-title">任务包含项目 <small>覆盖{{ taskDetail.count }}个项目（已填报{{ taskDetail.done }}个、待填报{{ Math.max(0, taskDetail.count-taskDetail.done) }}个）</small></h3>
      <div class="filter-bar">
        <div class="filters filter-grid" role="group" aria-label="筛选任务包含项目">
          <label>
            <span>项目搜索</span>
            <input v-model="detailSearch" type="search" placeholder="项目名称 / 项目编号" />
          </label>
          <label>
            <span>AI+方向</span>
            <SpecSelect v-model="taskDirection" all-label="全部 AI+方向" :values="[...new Set(readProjects.map(p=>p.direction))]" />
          </label>
          <label>
            <span>AI+细分方向</span>
            <SpecSelect v-model="taskSubdivision" all-label="全部 AI+细分方向" :values="[...new Set(readProjects.map(p=>p.detail))]" />
          </label>
          <label>
            <span>业务领域</span>
            <SpecSelect v-model="taskField" all-label="全部业务领域" :values="[...new Set(readProjects.map(p=>p.field))]" />
          </label>
          <label>
            <span>业务细分领域</span>
            <SpecSelect v-model="taskBusinessSubdivision" all-label="全部业务细分领域" :values="[...new Set(taskProjectRows.map(businessSubdivision))]" />
          </label>
          <label>
            <span>项目状态</span>
            <SpecSelect v-model="taskStatus" all-label="全部项目状态" :values="[...new Set(taskProjectRows.map(projectLifecycle))]" />
          </label>
        </div>
      </div>
      <ProjectValueTable :rows="taskValueRows" label="任务包含项目" empty-text="当前任务没有匹配的项目">
        <template #actions="{ row }">
          <button class="link" @click="openProjectDetails(taskProjectData(row.name), $event, true)">查看详情</button>
          <template v-if="taskDetail && taskDetail.status === '进行中'">
            <button
              v-if="['待填报', '待审核'].includes(row.status)"
              class="link"
              @click="updateTaskProject(taskDetail, row.name, '已终止')"
            >终止</button>
            <button
              v-if="row.status === '待修改'"
              class="link"
              @click="updateTaskProject(taskDetail, row.name, '待填报')"
            >重新发送</button>
          </template>
        </template>
      </ProjectValueTable>
      </div>
    </template>
    <template v-else>
      <div class="status-bar">
        <div class="status-tabs" role="group" aria-label="按状态切换">
          <button v-for="t in tabs" :key="t" :class="{ active: filter === t }" :aria-pressed="filter === t" @click="filter = t">
            {{ t }} <span>({{ count(t) }})</span>
          </button>
        </div>
        <div v-if="section === '价值审核'" class="status-actions">
          <button class="normal" :disabled="!projectList.length" @click="exportAudit">导出</button>
          <button class="normal" :disabled="!selectedIds.length" @click="batchReject">退回填报（{{ selectedIds.length }}）</button>
          <button
            class="primary"
            :disabled="!selectedIds.length"
            @click="batchAudit()"
          >批量审核（{{ selectedIds.length }}）</button>
        </div>
      </div>
      <div class="filter-bar">
        <div
          class="filters filter-grid"
          :class="{ 'filter-grid--collection': section === '价值收集', 'filter-grid--collapsed': !filtersExpanded }"
          role="group"
          :aria-label="section + '筛选'"
        >
          <label>
            <span>{{ section === '价值收集' ? '任务搜索' : '项目搜索' }}</span>
            <input v-model="keyword" type="search" :placeholder="section === '价值收集' ? '搜索任务名称' : '项目名称 / 项目编号'" />
          </label>
          <label v-if="section==='价值收集'||section==='价值填报'">
            <span>填报周期</span>
            <SpecSelect v-model="period" all-label="全部填报周期" :values="['2026年Q4', '2026年Q3', '2027年Q1']" />
          </label>
          <label v-if="section==='价值审核'||section==='价值阅知'">
            <span>落地组织</span>
            <SpecSelect v-model="organizationFilter" all-label="全部落地组织" :values="[...new Set(projects.map(p=>p.organization))]" />
          </label>
          <template v-if="section==='价值填报'||section==='价值审核'||section==='价值阅知'">
            <label>
              <span>AI+方向</span>
              <SpecSelect v-model="direction" all-label="全部 AI+方向" :values="[...new Set(projects.map(p=>p.direction))]" />
            </label>
          </template>
          <!--
            收起态只留一排（3 项）：第 4 项在窄屏会单独掉到第二行，反而更乱。
            这里用 v-show 而不是 v-if：标签列宽度是按「当前渲染的最长标题」量出来的
            （--filter-label-w），收起时若把这几项从 DOM 里摘掉，量到的最长标题只剩
            「AI+方向」，点「更多筛选」的瞬间整排输入框会横移一段。留在 DOM 里只是
            display:none——不进栅格、但仍参与测量，宽度就稳定了。
          -->
          <template v-if="hasMoreFilters">
            <label v-show="filtersExpanded">
              <span>AI+细分方向</span>
              <SpecSelect v-model="detailFilter" all-label="全部 AI+细分方向" :values="[...new Set(projects.map(p=>p.detail))]" />
            </label>
            <label v-show="filtersExpanded">
              <span>业务领域</span>
              <SpecSelect v-model="fieldFilter" all-label="全部业务领域" :values="[...new Set(projects.map(p=>p.field))]" />
            </label>
            <label v-show="filtersExpanded">
              <span>业务细分领域</span>
              <SpecSelect v-model="businessSubfieldFilter" all-label="全部业务细分领域" :values="businessSubfieldOptions" />
            </label>
            <template v-if="section==='价值填报'">
              <label v-show="filtersExpanded">
                <span>落地组织</span>
                <SpecSelect v-model="organizationFilter" all-label="全部落地组织" :values="[...new Set(projects.map(p=>p.organization))]" />
              </label>
            </template>
            <label v-show="filtersExpanded">
              <span>状态</span>
              <SpecSelect v-model="statusFilter" all-label="全部状态" :values="projectFilterStatusOptions" />
            </label>
          </template>
        </div>
        <!--
          操作区从字段栅格里拿出来：留在栅格里会占掉一个字段位，
          第一行少一个字段、后面几行的字段又会落进 auto 宽度的操作列，
          列宽和列内容都对不齐（这就是之前「落地组织」那格偏窄的原因）。
          现在按钮组贴在最后一行的右端，和 AntD 折叠表单的位置一致。
        -->
        <div class="filter-actions">
          <button
            v-if="hasMoreFilters"
            type="button"
            class="link filter-toggle"
            :aria-expanded="filtersExpanded"
            @click="filtersExpanded = !filtersExpanded"
          >{{ filtersExpanded ? '收起筛选' : '更多筛选' }}<span class="caret" :class="{ up: filtersExpanded }" aria-hidden="true">
            <svg viewBox="0 0 16 16"><path d="M4 6 8 10l4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </span></button>
          <button v-if="showReset" type="button" class="normal" @click="resetFilters">重置</button>
          <button v-if="section === '价值收集'" type="button" class="primary" @click="openWizard()">＋ 发起新任务</button>
        </div>
      </div>
      <div class="table-wrap" v-sticky-shadow v-if="section==='价值收集'"><table><thead><tr><th class="col-name">任务名称</th><th>填报周期</th><th>项目</th><th>填报进度</th><th>开始时间</th><th>结束时间</th><th>状态</th><th class="col-actions">操作</th></tr></thead><tbody><tr v-for="t in pagedTasks" :key="t.id"><td class="col-name">{{ t.name }}</td><td>{{ t.period }}</td><td>{{ t.count }}</td><td>{{ t.done }}/{{ t.count }}</td><td>{{ t.start }}</td><td>{{ t.end }}</td><td><ValueStatusTag :status="t.status" /></td><td class="col-actions"><button class="link" @click="openTaskDetail(t)">详情</button><button v-if="t.status==='进行中'" class="link" @click="openAction('assign', [t.name], [], t)">指派</button><button v-if="t.status==='草稿'" class="link" @click="openWizard(t)">编辑</button><button v-if="t.status==='草稿'" class="link" @click="removeTask(t)">删除</button></td></tr><tr v-if="!pagedTasks.length"><td colspan="8" class="empty">没有匹配的任务</td></tr></tbody></table></div>
      <template v-else-if="section === '价值填报'">
        <div v-if="filter === '待分发'" class="fill-toolbar">
          <span class="fill-selected">已选 <b>{{ selectedFills.length }}</b> 个项目</span>
          <button class="primary" :disabled="!selectedFills.length" @click="distributeSelected">批量分发（{{ selectedFills.length }}）</button>
        </div>
        <div class="table-wrap" v-sticky-shadow>
          <table>
            <thead>
              <tr>
                <th v-if="filter === '待分发'" class="col-select"><input type="checkbox" aria-label="全选本页可分发项目" :checked="selectableFills.length > 0 && selectableFills.every(p => selectedFills.includes(p.id))" @change="toggleFillAll(($event.target as HTMLInputElement).checked)" /></th>
                <th class="col-name">项目名称</th><th>落地组织</th><th>AI+方向</th><th>AI+细分方向</th><th>业务领域</th><th>业务细分领域</th><th>PM</th><th>立项时间</th><th>结项时间</th><th>项目状态</th><th>填报周期</th><th>填报状态</th><th class="col-amount">营收支撑</th><th class="col-amount">降本增效</th><th class="col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pagedProjects" :key="p.id">
                <td v-if="filter === '待分发'" class="col-select">
                  <input v-if="p.status === '待分发'" v-model="selectedFills" type="checkbox" :value="p.id" :aria-label="'选择 ' + p.name" />
                </td>
                <td class="col-name"><strong>{{ p.name }}</strong><small class="project-code">{{ projectCode(p) }}</small></td>
                <td class="col-org"><template v-if="p.organization === '多组织'"><span v-for="org in organizationsOf(p)" :key="org" class="org-chip">{{ org }}</span></template><span v-else>{{ p.organization }}</span></td>
                <td>{{ p.direction }}</td>
                <td>{{ p.detail }}</td>
                <td>{{ p.field }}</td>
                <td>{{ businessSubdivision(p) }}</td>
                <td>{{ p.pm }}</td>
                <td>{{ projectSchedule[p.name]?.start || '—' }}</td>
                <td>{{ projectSchedule[p.name]?.end || '—' }}</td>
                <td>{{ projectLifecycle(p) }}</td>
                <td>{{ p.reportPeriod || '2026年Q4' }}</td>
                <td><ValueStatusTag :status="p.status" /></td>
                <td class="col-amount">{{ amountText(periodAmounts(p).revenue) }}</td><td class="col-amount">{{ amountText(periodAmounts(p).savings) }}</td>
                <td class="col-actions fill-actions-cell">
                  <!-- 查看详情每行都有，固定放第一格，其余状态动作跟在后面，保证同名操作上下对齐 -->
                  <button class="link" @click="openProjectDetails(p, $event)">查看详情</button>
                  <button v-if="p.status === '待分发'" class="link" @click="openDistribute([p])">分发</button>
                  <template v-else-if="p.status === '待填报' || p.status === '已退回'">
                    <button class="link" @click="openFill(p)">{{ p.status === '已退回' ? '重新填报' : '去填报' }}</button>
                    <button class="link" @click="openDistribute([p])">去分发</button>
                  </template>
                  <template v-else-if="p.status === '已分发'">
                    <button class="link" @click="withdrawDistribute(p)">撤回分发</button>
                    <button
                      type="button"
                      class="link row-more-trigger"
                      data-row-more
                      aria-haspopup="menu"
                      :aria-expanded="rowMoreId === p.id"
                      @click="toggleRowMore(p, $event)"
                    >更多<span class="row-more-caret" aria-hidden="true">▾</span></button>
                  </template>
                  <button v-else-if="p.status === '待审核' || p.status === '会签中'" class="link" @click="openAuditDialog(p.status === '会签中' ? 'cosign-review' : 'audit', [p])">{{ p.status === '会签中' ? '完成会签' : '审核' }}</button>
                </td>
              </tr>
              <tr v-if="!pagedProjects.length"><td :colspan="filter === '待分发' ? 16 : 15" class="empty">暂无匹配数据</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <div v-else class="table-wrap" v-sticky-shadow>
<table>
<thead>
<tr>
<th v-if="section==='价值审核'" class="col-select">
<input type="checkbox" aria-label="全选本页可审核项目" :checked="pagedAuditable.length > 0 && pagedAuditable.every(p=>selectedIds.includes(p.id))" @change="selectedIds = ($event.target as HTMLInputElement).checked ? pagedAuditable.map(p=>p.id) : []" />
</th>
<th class="col-name">项目名称</th>
<th>落地组织</th>
<th>AI+方向</th>
<th>AI+细分方向</th>
<th>业务领域</th>
<th>业务细分领域</th>
<th>PM</th>
<th>立项时间</th>
<th>结项时间</th>
<th>项目状态</th>
<th>填报周期</th>
<th>填报人</th>
<th class="col-amount">营收支撑</th>
<th class="col-amount">降本增效</th>
<th>状态</th>
<th class="col-actions">操作</th>
</tr>
</thead>
<tbody>
<template v-for="p in pagedProjects" :key="p.id">
<tr>
<td v-if="section==='价值审核'" class="col-select">
<input v-model="selectedIds" type="checkbox" :value="p.id" :disabled="p.status!=='待审核'" :aria-label="'选择 '+p.name" />
</td>
<td class="col-name">
<button v-if="isExpandable" type="button" class="row-expand" :class="{ on: expandedIds.includes(p.id) }" :aria-expanded="expandedIds.includes(p.id)" :aria-label="`${expandedIds.includes(p.id) ? '收起' : '展开'} ${p.name} 的价值概览`" @click="toggleExpand(p.id)">▸</button>
<span class="col-name-text">{{ p.name }}</span>
</td>
<td class="col-org">
<template v-if="p.organization === '多组织'">
<span v-for="org in organizationsOf(p)" :key="org" class="org-chip">{{ org }}</span>
</template>
<span v-else>{{ p.organization }}</span>
</td>
<td>{{ p.direction }}</td>
<td>{{ p.detail }}</td>
<td>{{ p.field }}</td>
<td>{{ businessSubdivision(p) }}</td>
<td>{{ p.pm }}</td>
<td>{{ projectSchedule[p.name]?.start || '—' }}</td>
<td>{{ projectSchedule[p.name]?.end || '—' }}</td>
<td>{{ projectLifecycle(p) }}</td>
<td>{{ p.reportPeriod || '2026年Q4' }}</td>
<td>{{ projectReporter(p) }}</td>
<td class="col-amount">{{ amountText(periodAmounts(p).revenue) }}</td>
<td class="col-amount">{{ amountText(periodAmounts(p).savings) }}</td>
<td>
<ValueStatusTag :status="section==='价值阅知'?(p.read?'已阅':'待阅'):p.status" />
</td>
<td class="col-actions">
<button class="link" @click="openProjectDetails(p, $event)">查看详情</button>
<template v-if="section==='价值审核'">
<button v-if="AUDITABLE_STATUS.includes(p.status)" class="link" @click="openAuditDetail(p)">审核详情</button>
<button v-if="p.status==='待审核'" class="link" @click="openAuditDialog('audit', [p])">审核</button>
<button v-if="p.status==='待审核'" class="link" @click="openAuditDialog('cosign', [p])">发起会签</button>
<button v-if="p.status==='待审核'" class="link" @click="openReject([p])">退回填报</button>
<template v-if="p.status==='会签中'">
<button class="link is-disabled" disabled title="会签处理中，暂不可审核">审核</button>
<button class="link" @click="openCosignReview(p)">完成会签</button>
</template>
<button v-if="p.status==='已审核'||p.status==='已通过'" class="link" @click="openAction('revise', [p.name], [p])">发起修订</button>
</template>
</td>
</tr>
<!-- 行展开：不离开列表就能看价值概述、指标、佐证与口径，和原型 toggleAuditRow 一个意思 -->
<tr v-if="isExpandable && expandedIds.includes(p.id)" class="expand-row">
<td :colspan="section==='价值审核'?17:16">
<div class="expand-grid">
<div class="expand-block">
<span class="expand-k">价值概述</span>
<p class="expand-v">{{ expandInfo(p).overview }}</p>
</div>
<div class="expand-block">
<span class="expand-k">核心量化指标</span>
<div class="expand-metrics">
<span v-for="metric in expandInfo(p).metrics" :key="metric.k" class="expand-metric">{{ metric.k }}<b>{{ metric.v }}</b></span>
</div>
</div>
<div class="expand-block">
<span class="expand-k">客户 / 用户反馈</span>
<p class="expand-v">{{ expandInfo(p).voice }}</p>
</div>
<div class="expand-block">
<span class="expand-k">佐证材料</span>
<p class="expand-v">{{ expandInfo(p).evidence }}</p>
</div>
<div class="expand-block expand-full">
<span class="expand-k">口径与备注</span>
<p class="expand-v">{{ expandInfo(p).note }}</p>
</div>
</div>
</td>
</tr>
</template>
<tr v-if="!pagedProjects.length">
<td :colspan="section==='价值审核'?17:16" class="empty">暂无匹配数据</td>
</tr>
</tbody>
</table>
</div>
      <div v-if="showPager" class="pager">
        <span class="pager-info">共 {{ rowTotal }} 条 · 每页 {{ PAGE_SIZE }} 项</span>
        <button type="button" :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">上一页</button>
        <button
          v-for="n in pageCount"
          :key="n"
          type="button"
          :class="{ 'page-active': n === currentPage }"
          :aria-current="n === currentPage ? 'page' : undefined"
          @click="goPage(n)"
        >{{ n }}</button>
        <button type="button" :disabled="currentPage >= pageCount" @click="goPage(currentPage + 1)">下一页</button>
      </div>
    </template>
    </div>
    <!-- 发起新任务：基本信息 / 收集范围 / 发送预览 -->
    <TaskWizard
      :open="wizardOpen"
      :projects="wizardPool"
      :categories="categories"
      :people="peopleNames"
      :editing="!!editingTask"
      @close="wizardOpen = false"
      @save="onWizardSave"
      @submit="onWizardSubmit"
    />

    <!-- 行内「更多」菜单：挂到 body 上，避免被表格 overflow 裁切 -->
    <Teleport to="body">
      <div
        v-if="rowMoreOpen && rowMoreProject"
        class="row-more-pop"
        data-row-more-pop
        role="menu"
        :style="rowMoreStyle"
      >
        <button
          type="button"
          class="row-more-item"
          role="menuitem"
          @click="openRowAddOrg(rowMoreProject)"
        ><span class="row-more-plus" aria-hidden="true">＋</span>添加落地组织</button>
      </div>
    </Teleport>

    <!-- 分发：按落地组织 + 填报人拆单 -->
    <DistributeDialog
      :open="distOpen"
      :targets="distTargets.map(p => ({ id: p.id, name: p.name, organization: p.organization, period: p.reportPeriod || '2026年Q4' }))"
      :org-options="distributionOptions"
      :people="peopleNames"
      @close="distOpen = false"
      @confirm="onDistributeConfirm"
    />

    <!-- 审核 / 批量审核 / 发起会签 / 完成会签共用一个弹窗 -->
    <AuditDialog      :open="auditOpen"
      :mode="auditMode"
      :rows="auditRows"
      :people="peopleNames"
      :cosigners="auditTargets[0] ? cosigners[auditTargets[0].id] : []"
      @close="auditOpen = false"
      @submit="onAuditSubmit"
    />

    <!-- 审核详情：只读，底部可以继续发起会签 / 审核 / 完成会签 -->
    <AuditDetailDialog
      :open="!!auditDetailRow"
      :row="auditDetailRow"
      :cosigners="auditDetailProject ? cosigners[auditDetailProject.id] : []"
      @close="auditDetailRow = null; auditDetailProject = null"
      @audit="openAuditDialog('audit', auditDetailProject ? [auditDetailProject] : []); auditDetailRow = null"
      @cosign="openAuditDialog('cosign', auditDetailProject ? [auditDetailProject] : []); auditDetailRow = null"
      @cosign-review="fromDetailCosignReview"
    />

    <!-- 退回填报：要选退回节点，所以独立成型 -->
    <RejectDialog
      :open="rejectOpen"
      :targets="rejectTargets.map(project => project.name)"
      @close="rejectOpen = false"
      @confirm="onRejectConfirm"
    />

    <!-- 完成会签：先写会签意见，再确认下一环节 -->
    <CosignReviewDialog
      :open="!!cosignReviewRow"
      :name="cosignReviewRow?.name || ''"
      :code="cosignReviewRow?.code"
      :field="cosignReviewRow?.field"
      :cosigners="cosignReviewProject ? (cosigners[cosignReviewProject.id] || []) : []"
      @close="cosignReviewRow = null; cosignReviewProject = null"
      @confirm="onCosignReviewConfirm"
    />

    <!-- 指派 / 知会 / 催办 / 修订 / 追加落地组织 / 流程导入 -->
    <ActionDialog
      :open="actionOpen"
      :mode="actionMode"
      :targets="actionTargets"
      :people="peopleNames"
      :org-options="actionOrgOptions"
      :pending="actionPending"
      @close="actionOpen = false"
      @confirm="onActionConfirm"
    />

    <!-- 任务数据导入：确认文件名与范围后再落库 -->
    <div v-if="taskImportFile" class="modal-backdrop" @click.self="taskImportFile = null">
      <section class="modal import-modal" role="dialog" aria-modal="true" aria-labelledby="import-title">
        <header>
          <strong id="import-title">导入数据</strong>
          <button class="close" aria-label="关闭" @click="taskImportFile = null">×</button>
        </header>
        <div class="import-body">
          <p class="import-callout">支持 Excel（.xlsx / .xls）与 CSV 文件，导入后用于当前草稿任务的项目清单与填报范围校验。</p>
          <div class="import-file">
            <span class="import-file-icon" aria-hidden="true">▤</span>
            <div class="import-file-main">
              <strong>{{ taskImportFile.name }}</strong>
              <small>{{ humanFileSize(taskImportFile.size) }} · 本地文件已选择</small>
            </div>
            <span class="import-file-badge">待导入</span>
          </div>
          <p class="import-hint">导入范围：项目编号、项目名称、项目经理B、落地组织。项目编号重复时按最新一行合并。</p>
        </div>
        <footer>
          <span class="import-hint">导入后可在任务详情中核对项目清单</span>
          <button type="button" class="normal" @click="taskImportFile = null">取消</button>
          <button type="button" class="primary" @click="confirmTaskImport">确认导入</button>
        </footer>
      </section>
    </div>

    <!-- 轻量确认类弹窗：删除草稿 / 终止任务 -->
    <div v-if="dialog" class="modal-backdrop" @click.self="dialog=''">
      <section class="modal" role="dialog" aria-modal="true">
        <header>
          <strong>{{ dialog==='delete'?'删除草稿':'终止任务' }}</strong>
          <button class="close" aria-label="关闭" @click="dialog=''">×</button>
        </header>
        <p>{{ dialog==='delete' ? '删除后任务下所有待办同步失效，已填报的内容仍保留在项目履历中。' : '终止后填报人无法再提交，已提交的内容按现状进入审核。' }}</p>
        <footer>
          <button class="normal" @click="dialog=''">取消</button>
          <button class="primary" @click="dialog==='delete' ? (tasks=tasks.filter(t=>t.id!==selectedTask?.id),dialog='') : (taskDetail && (taskDetail.status='已终止'),dialog='')">确定</button>
        </footer>
      </section>
    </div>
    <!--
      演示用的角色切换：不进页签行、不进导航，摆在右下角当悬浮控件。
      它是「看同一份页面在不同角色下长什么样」的脚手架而不是业务功能，
      放在页面上会让人误以为系统里真有一个「切换身份」的入口；
      所以样式也刻意用虚线边 + 「演示」角标，和业务控件区分开。
    -->
    <div v-if="!taskDetail && !projectDetail && !fillTarget" class="role-float" data-role-float>
      <div v-if="rolePicker" class="role-float-panel" :style="rolePickerStyle" data-role-float role="menu" aria-label="切换查看视角">
        <p class="role-float-title">切换查看视角</p>
        <button
          v-for="option in ROLE_OPTIONS"
          :key="option.value"
          type="button"
          class="role-float-option"
          :class="{ 'is-active': option.value === role }"
          role="menuitemradio"
          :aria-checked="option.value === role"
          @click="switchRole(option.value)"
        >
          <span class="role-float-option-label">{{ option.label }}</span>
          <small>{{ option.desc }}</small>
          <span v-if="option.value === role" class="role-float-check" aria-hidden="true">✓</span>
        </button>
        <p class="role-float-note">仅用于对照原型，切换后该角色看不到的入口会被隐藏。</p>
      </div>
      <button
        type="button"
        class="role-float-trigger"
        :aria-expanded="rolePicker"
        aria-haspopup="menu"
        title="演示用：切换查看视角"
        @click="toggleRolePicker"
      >
        <span class="role-float-badge">演示</span>
        <span class="role-float-current">{{ activeRole.short }}</span>
        <svg class="role-float-caret" :class="{ 'is-open': rolePicker }" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 10 4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
    <div v-if="toastMsg" class="value-toast" role="status">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
.value-management{color:var(--text-hue-1,#303133);font-size:14px}.subnav{display:flex;gap:24px;border-bottom:1px solid var(--divider-hue-2,#e1e4eb);overflow:auto}.subnav button{border:0;background:none;padding:12px 2px;color:var(--text-hue-2,#606266);white-space:nowrap;cursor:pointer}.subnav button.active{color:var(--color-primary-hue-6,#0081ff);font-weight:600;box-shadow:inset 0 -2px var(--color-primary-hue-6,#0081ff)}.toolbar,.filters{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:16px 0}.spacer{flex:1}.normal,.primary,.pager button{height:32px;border:1px solid var(--input-border-hue-1,#d7dae0);border-radius:4px;padding:0 14px;background:var(--input-bg-hue-1,#fff);color:var(--text-hue-1,#303133);cursor:pointer}.primary{background:var(--color-primary-hue-6,#0081ff);border-color:var(--color-primary-hue-6,#0081ff);color:white}.normal:disabled,.primary:disabled,.pager button:disabled{opacity:.45;cursor:not-allowed}.link{border:0;background:transparent;color:var(--color-primary-hue-6,#0081ff);cursor:pointer;padding:4px 6px;white-space:nowrap}.link.is-disabled,.link:disabled{color:var(--text-hue-3,#909399);cursor:not-allowed}/* 表单控件外观统一定义在 pages/business-value.vue 的全局样式里，这里只保留筛选/弹窗的布局 */.filters label{display:flex;align-items:center;gap:8px;color:var(--text-hue-2,#606266)}.table-wrap{width:100%;overflow:auto;border:1px solid var(--divider-hue-2,#e1e4eb);border-radius:4px;background:var(--bg-elevated,#fff)}table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}th,td{padding:12px;border-bottom:1px solid var(--divider-hue-1,#f0f2f5);font-size:13px}th{background:var(--bg-card-hue-1,#f5f7fa);font-weight:600}tr:last-child td{border-bottom:0}.empty{text-align:center;padding:40px;color:var(--text-hue-3,#909399)}.pager{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;justify-content:flex-end;gap:6px;margin:16px -20px -20px;padding:10px 20px;border-top:1px solid var(--divider-hue-2,#e1e4eb);background:var(--bg-hue-1,#fcfcfc);color:var(--text-hue-2,#606266);font-size:12px}
/* sticky 只吸附到内容盒底部，卡片 20px 内边距会留一条空白，用同色块补齐到卡片边缘 */
.pager::after{content:'';position:absolute;left:0;right:0;top:100%;height:20px;background:var(--bg-hue-1,#fcfcfc)}.pager-info{margin-right:4px;color:var(--text-hue-3,#909399)}.pager button{min-width:28px;height:28px;padding:0 8px}.pager .page-active{color:var(--color-primary-hue-6,#0081ff);border-color:var(--color-primary-hue-6,#0081ff);font-weight:600}.muted{color:var(--text-hue-3,#909399)}.summary{display:flex;gap:16px;margin:20px 0}.summary div{flex:1;padding:16px;background:var(--bg-card-hue-1,#f5f7fa);border-radius:4px}.summary b{display:block;font-size:24px;color:var(--color-primary-hue-6,#0081ff);margin-top:8px}.modal-backdrop{position:fixed;inset:0;background:#0007;display:flex;align-items:center;justify-content:center;z-index:1000;padding:20px}.modal{width:min(720px,100%);max-height:90vh;overflow:auto;background:var(--bg-elevated,#fff);color:var(--text-hue-1,#303133);border-radius:8px;padding:20px 24px;box-shadow:var(--box-shadow-base,0 4px 16px #0002)}.modal header{display:flex;align-items:center;justify-content:space-between;font-size:16px;border-bottom:1px solid var(--divider-hue-2,#e1e4eb);padding-bottom:14px}.close{border:0;background:none;font-size:24px;cursor:pointer;color:#909399}.steps{padding:18px 0;color:var(--color-primary-hue-6,#0081ff);font-weight:600}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.form-grid label,.modal>label{display:flex;flex-direction:column;gap:6px}.wide{grid-column:1/-1}.choices,.project-options{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}.choices label,.project-options label{display:flex;flex-direction:row;align-items:center;gap:4px}.project-options{display:grid;grid-template-columns:1fr 1fr;max-height:300px;overflow:auto}textarea{height:80px;resize:vertical;padding:8px}.modal footer{display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--divider-hue-2,#e1e4eb);margin-top:24px;padding-top:16px}@media(max-width:700px){.form-grid,.project-options{grid-template-columns:1fr}.wide{grid-column:auto}.summary{flex-wrap:wrap}.summary div{min-width:120px}}

.value-summary { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; padding:16px; margin:24px 0; background:var(--bg-hue-1,#fcfcfc); border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:8px; }
.summary-group { border:1px solid var(--divider-hue-2,#e1e4eb); border-top:4px solid var(--color-primary-hue-6,#0081ff); border-radius:6px; padding:16px; }
.summary-group-1 { border-top-color:var(--color-success-hue-7,#009c49); }.summary-group-2 { border-top-color:var(--color-warning-hue-7,#d99100); }
.summary-group h3 { margin:0 0 12px; }.summary-row { display:flex; justify-content:space-between; gap:8px; padding:8px 0; border-bottom:1px dashed var(--divider-hue-2,#e1e4eb); font-size:12px; }.summary-row:last-child { border:0; }.summary-row span,.detail-section-title small { color:var(--text-hue-2,#606266); }.summary-row strong { color:var(--text-hue-1,#303133); }.detail-section-title small { font-size:12px; font-weight:400; margin-left:8px; }
@media(max-width:900px) { .value-summary { grid-template-columns:1fr; } }
/* 悬浮/聚焦/禁用态同样由全局样式统一 */
.detail-actions,.task-detail-heading,.task-detail-title { display:flex; align-items:center; }
.detail-toolbar { margin:0 0 12px; }
.detail-actions { flex:none; flex-wrap:wrap; justify-content:flex-end; gap:8px; max-width:100%; margin-left:auto; }
.detail-actions button { white-space:nowrap; }
.task-detail-heading { gap:16px; justify-content:space-between; flex-wrap:wrap; margin:0 0 20px; }
.task-detail-title { min-width:0; flex-wrap:wrap; gap:12px; }
.task-detail-heading h1 { margin:0; color:var(--text-hue-1,#303133); font-size:22px; line-height:1.4; font-weight:600; }
.date-range { color:var(--text-hue-2,#606266); white-space:nowrap; }
.col-amount { text-align: right; font-variant-numeric: tabular-nums; }
/* 多组织项目在列表里铺成一排小标签，和原型的 B10 / B11 一致 */
.col-org { white-space: normal; }
.org-chip { display: inline-block; margin: 0 4px 2px 0; padding: 0 6px; height: 20px; line-height: 20px; border-radius: 3px; background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-7, #0072e0); font-size: 11px; }
/*
 * 行展开：三角放在项目名左侧，和不展开时的文字起点对齐 —— 固定列宽不变，
 * 展开与否列表都不会横向抖动。旋转靠 transform，不用换字符。
 */
.row-expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-right: 4px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--text-hue-3, #909399);
  font-size: 11px;
  line-height: 1;
  vertical-align: 1px;
  cursor: pointer;
  transition: transform .15s ease, color .15s ease;
}
.row-expand:hover { color: var(--color-primary-hue-6, #0081ff); background: var(--color-primary-hue-1, #e6f2ff); }
.row-expand.on { transform: rotate(90deg); }
td.col-name .col-name-text { vertical-align: 1px; }
.expand-row > td { padding: 0; background: var(--bg-hue-1, #fcfcfc); }
.expand-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 24px;
  padding: 14px 18px 16px 22px;
  border-left: 2px solid var(--color-primary-hue-4, #5caeff);
}
.expand-block { min-width: 0; }
.expand-full { grid-column: 1 / -1; }
.expand-k { display: block; margin-bottom: 4px; color: var(--text-hue-3, #909399); font-size: 11px; }
.expand-v { margin: 0; color: var(--text-hue-2, #606266); font-size: 12.5px; line-height: 1.6; white-space: normal; }
.expand-metrics { display: flex; flex-wrap: wrap; gap: 6px; }
.expand-metric { display: inline-flex; align-items: baseline; gap: 6px; height: 22px; padding: 0 8px; border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); color: var(--text-hue-2, #606266); font-size: 11.5px; line-height: 22px; }
.expand-metric b { color: var(--text-hue-1, #303133); font-variant-numeric: tabular-nums; }
.task-meta { padding:2px 8px; border-radius:10px; background:var(--bg-card-hue-1,#f5f7fa); color:var(--text-hue-2,#606266); font-size:12px; white-space:nowrap; }
/* 任务级审批流程：入口只出现一次，导入后一直挂在详情页顶部 */
.flow-strip { display:flex; align-items:center; flex-wrap:wrap; gap:8px; padding:10px 14px; border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:6px; background:var(--bg-hue-1,#fcfcfc); font-size:12px; }
.flow-strip-label { color:var(--text-hue-3,#909399); }
.flow-node { padding:2px 10px; border:1px solid var(--color-primary-hue-4,#5caeff); border-radius:11px; background:rgba(0,129,255,.06); color:var(--color-primary-hue-6,#0081ff); }
.flow-arrow { color:var(--text-hue-3,#909399); font-style:normal; }
.status-bar {
  display: flex;
  align-items: center;
  gap: 8px 16px;
  flex-wrap: wrap;
  padding-top: 14px;
}
/*
 * 二级状态切换用「按钮式标签/组合」而不是下划线页签：
 * 一级（价值收集/填报/审核/阅知）已经是下划线，两层长得一样就没有主次。
 * 尺寸走 Pixso 的小尺寸（28px 高 / 12px 字），比下面的 32px 筛选控件更退一层。
 */
.status-tabs {
  --seg-h: 28px;
  --seg-px: 12px;
  --seg-fs: 12px;
  --seg-radius: 4px;
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  gap: 0;
  overflow: visible;
  border-bottom: 0;
}
.status-tabs button {
  height: var(--seg-h);
  margin: 0 0 0 -1px;
  padding: 0 var(--seg-px);
  border: 1px solid var(--divider-hue-3, #d7dae0);
  border-radius: 0;
  background: var(--bg-hue-1, #fcfcfc);
  color: var(--text-hue-2, #606266);
  font-size: var(--seg-fs);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: color .15s ease, border-color .15s ease, background .15s ease;
}
.status-tabs button:first-child { margin-left: 0; border-radius: var(--seg-radius) 0 0 var(--seg-radius); }
.status-tabs button:last-child { border-radius: 0 var(--seg-radius) var(--seg-radius) 0; }
.status-tabs button:hover {
  position: relative;
  z-index: 1;
  color: var(--color-primary-hue-6, #0081ff);
  border-color: var(--color-primary-hue-6, #0081ff);
}
.status-tabs button.active {
  position: relative;
  z-index: 2;
  color: var(--color-primary-hue-6, #0081ff);
  border-color: var(--color-primary-hue-6, #0081ff);
  background: var(--color-primary-hue-1, #e6f2ff);
  font-weight: 600;
}
.status-tabs button span { color: inherit; font-variant-numeric: tabular-nums; }
.status-actions { display: flex; flex: none; gap: 8px; margin-left: auto; }
.status-actions button { white-space: nowrap; }
/*
 * 筛选区：字段栅格 + 右侧操作区，两者是 flex 兄弟而不是同一张栅格。
 * 主流 B 端的做法（AntD 折叠查询表单、云控制台列表页）都是这一套：
 *   1. 字段等宽铺满，列数固定，不因按钮占位而少一格；
 *   2. 标签固定一列宽度、右对齐，所有输入框左端对齐成一条竖线；
 *   3. 操作区贴在最后一行右端（align-items: flex-end），字段末行不满时正好补上。
 */
.filter-bar {
  container: value-filters / inline-size;
  display: flex;
  align-items: flex-end;
  gap: 12px 16px;
  margin: 16px 0;
}
.filters.filter-grid {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  gap: 12px 16px;
  margin: 0;
}
/* 收起态只有 3 项：用 3 列让字段铺满整行，不然第 4 列空着，看起来像少了东西。
 * 选择器带上两个类，是为了压过下面容器查询里 2 列的断点——收起态不该再拆行。 */
.filters.filter-grid.filter-grid--collapsed:not(.filter-grid--collection) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
/* 价值收集只有两个字段，给固定宽度而不是均分，免得搜索框被拉成一整行 */
.filters.filter-grid--collection {
  grid-template-columns: minmax(0, 280px) minmax(0, 260px);
}
.filter-grid label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
}
/* 标签统一宽度（由脚本量出最长标题写进 --filter-label-w）+ 右对齐：
 * 这样同一列里上下两行的输入框左端严格对齐，视觉上才成「列」。 */
.filter-grid label span {
  flex: 0 0 var(--filter-label-w, 84px);
  text-align: right;
  white-space: nowrap;
}
.filter-grid :is(input, select, .spec-select) {
  box-sizing: border-box;
  flex: 1 1 0;
  min-width: 0;
  line-height: normal;
  font-size: 14px;
  color: var(--text-hue-1, #303133);
  text-overflow: ellipsis;
}

.filter-grid input[type="search"] {
  appearance: none;
}
.filter-actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
}
.filter-actions .normal,
.filter-actions .primary { flex: none; white-space: nowrap; }
.filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  white-space: nowrap;
}
.filter-toggle .caret {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  /* 用 SVG 而不是 ⌄ 字符：字符基线随字体浮动，和文字对不齐 */
  transition: transform .15s ease;
}
.filter-toggle .caret svg { display: block; width: 14px; height: 14px; }
.filter-toggle .caret.up { transform: rotate(180deg); }
/* 容器变窄时逐级减少列数；字段始终保持等宽，操作区跟着栅格一起退 */
@container value-filters (max-width: 1079px) {
  .filters.filter-grid:not(.filter-grid--collection) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@container value-filters (max-width: 719px) {
  .filters.filter-grid:not(.filter-grid--collection) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filters.filter-grid--collection { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container value-filters (max-width: 479px) {
  .filters.filter-grid:not(.filter-grid--collection),
  .filters.filter-grid--collection { grid-template-columns: minmax(0, 1fr); }
}
/* 容器本身不能在自己触发的容器查询里改样式，所以换行用媒体查询兜底：
 * 窄到「字段 + 按钮」挤在一行会把控件压到 120px 以下（下拉文案都要截断）时，
 * 按钮组掉到下一行右对齐，把整行宽度让给字段。 */
@media (max-width: 1180px) {
  .filter-bar { flex-wrap: wrap; }
  .filter-actions { width: 100%; justify-content: flex-end; }
}
@media(max-width:900px) { .date-range { flex-basis:100%; } }

/* 固定列投影色：取规范 semantic.shadow.sm 的中性黑，深色模式加重才看得出层次 */
.value-management { --sticky-shadow: rgba(15, 23, 42, .10); }
:global([theme-mode='dark']) .value-management { --sticky-shadow: rgba(0, 0, 0, .6); }

/* 首列（勾选 + 名称）与末列（操作）固定在两侧，中间列横向滚动 */
.table-wrap {
  /* 吸附时把列右缘对齐到操作列左缘，切口落在列尾留白里 */
  scroll-padding-right: var(--sticky-action, 0px);
  scroll-snap-type: x proximity;
}
.table-wrap thead th { scroll-snap-align: end; }
.table-wrap thead th.col-select,
.table-wrap thead th.col-name,
.table-wrap thead th.col-actions { scroll-snap-align: none; }
.table-wrap table { width: max-content; min-width: 100%; }
.table-wrap th.col-select,
.table-wrap td.col-select {
  position: sticky;
  left: 0;
  z-index: 2;
  box-sizing: border-box;
  width: 48px;
  min-width: 48px;
  padding-left: 12px;
  padding-right: 8px;
}
.table-wrap th.col-name,
.table-wrap td.col-name {
  position: sticky;
  left: 0;
  z-index: 2;
}
.table-wrap table:has(> thead > tr > th.col-select) th.col-name,
.table-wrap table:has(> thead > tr > th.col-select) td.col-name { left: 48px; }
.table-wrap th.col-actions,
.table-wrap td.col-actions {
  position: sticky;
  right: 0;
  z-index: 2;
}
/*
 * 固定列用投影区分而不是画分隔线。注意 border-collapse: collapse 下 <td> 的 box-shadow
 * 不会画到单元格外面（Chrome 直接不渲染），所以阴影只能用一个贴在列边上的伪元素渐变。
 * 默认不显示：只有内容真的被滚到固定列下面时才淡入，靠 v-sticky-shadow 挂上的
 * .can-scroll-left / .can-scroll-right 切换——整张表放得下、或已经滚到端点时都不该有阴影。
 */
.table-wrap th.col-name::after,
.table-wrap td.col-name::after {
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
.table-wrap.can-scroll-left th.col-name::after,
.table-wrap.can-scroll-left td.col-name::after { opacity: 1; }
.table-wrap th.col-actions::before,
.table-wrap td.col-actions::before {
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
.table-wrap.can-scroll-right th.col-actions::before,
.table-wrap.can-scroll-right td.col-actions::before { opacity: 1; }

/* 行内「更多 ▾」：挂在 body 上，坐标由 toggleRowMore 现算 */
.row-more-caret { display: inline-block; margin-left: 2px; font-size: 10px; line-height: 1; transform: translateY(-1px); }
.row-more-pop {
  position: fixed;
  z-index: 2200;
  min-width: 146px;
  padding: 4px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--bg-elevated, #fff);
  box-shadow: 0 12px 30px rgba(28, 49, 88, .18);
}
.row-more-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-hue-1, #303133);
  font: inherit;
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.row-more-item:hover { background: var(--color-primary-hue-1, #eff5ff); color: var(--color-primary-hue-6, #0081ff); }
.row-more-plus { font-size: 13px; line-height: 1; color: var(--color-primary-hue-6, #0081ff); }
@media (prefers-reduced-motion: reduce) {
  .table-wrap th.col-name::after,
  .table-wrap td.col-name::after,
  .table-wrap th.col-actions::before,
  .table-wrap td.col-actions::before { transition: none; }
}
/* 固定列必须有底色，否则横向滚动时内容会从列底下穿过去；
   底色跟表格面走（深色下是 #212938），写死 #fff 会让整列在深色里发白 */
.table-wrap td.col-select,
.table-wrap td.col-name,
.table-wrap td.col-actions { background: var(--bg-elevated, #fff); }
.table-wrap th.col-select,
.table-wrap th.col-name,
.table-wrap th.col-actions { z-index: 3; background: var(--bg-card-hue-1, #f5f7fa); }


.fill-toolbar { display:flex; align-items:center; justify-content:flex-end; gap:12px; margin:12px 0; }
.fill-selected { color:var(--text-hue-2,#606266); font-size:13px; }
.fill-selected b { color:var(--color-primary-hue-6,#0081ff); }
.project-code { display:block; margin-top:3px; color:var(--text-hue-3,#909399); font-weight:400; }
/* td 不能设 flex：脱离 table-cell 后高度撑不满整行，背景和边框会在行间断开 */
.fill-actions-cell { white-space: nowrap; }
.dist-modal { width:min(560px,100%); }
.dist-list { display:grid; gap:6px; max-height:150px; overflow:auto; margin:8px 0 16px; padding:0; list-style:none; }
.dist-list li { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:4px; font-size:13px; }
.dist-list small { flex:none; color:var(--text-hue-3,#909399); }
.dist-orgs { display:flex; flex-wrap:wrap; gap:8px 16px; margin-bottom:14px; }
.dist-label { width:100%; color:var(--text-hue-2,#606266); font-size:13px; }
.dist-orgs label { display:flex; align-items:center; gap:6px; font-size:13px; }
.dist-field { display:grid; gap:6px; margin-bottom:14px; color:var(--text-hue-2,#606266); font-size:13px; }
.dist-field .spec-select { width: 100%; }
.dist-field textarea { padding:8px 10px; border:1px solid var(--divider-hue-3,#d7dae0); border-radius:4px; background:var(--input-bg-hue-1,#fff); color:inherit; font:inherit; resize:vertical; }
.value-toast { position:fixed; left:50%; bottom:40px; z-index:1200; transform:translateX(-50%); padding:10px 20px; border-radius:6px; background:rgba(48,49,51,.92); color:#fff; font-size:13px; box-shadow:0 6px 16px rgba(0,0,0,.18); }

/* 角色切换：跟页签同一行靠右，切走「价值收集」后页签变少，靠 margin-left:auto 保持右侧不动 */
/*
 * 演示脚手架：右下角悬浮的角色切换。
 * 视觉上故意和业务控件拉开距离——虚线边、小号字、加「演示」角标，
 * 一眼能看出它不是页面功能；z-index 压在所有弹窗（1000 起）之下，开弹窗时自动被盖住。
 */
/*
 * 位置：贴着视口右下角、落在页面 24px 内边距那条空白带上，
 * 只压到卡片底边的圆角处，尽量不去盖表格最后一行的操作列。
 */
.role-float { position:fixed; right:16px; bottom:6px; z-index:900; display:flex; flex-direction:column; align-items:flex-end; gap:8px; }
.role-float-trigger { display:flex; align-items:center; gap:8px; height:30px; padding:0 10px 0 6px; border:1px dashed var(--color-primary-hue-3,#99caff); border-radius:999px; background:var(--bg-elevated,#fff); box-shadow:0 6px 18px rgba(15,23,42,.12); color:var(--text-hue-2,#606266); font-size:12px; cursor:pointer; transition:border-color .15s ease, box-shadow .15s ease; }
.role-float-trigger:hover { border-color:var(--color-primary-hue-6,#0081ff); box-shadow:0 8px 22px rgba(15,23,42,.16); }
.role-float-trigger:focus-visible { outline:none; border-color:var(--color-primary-hue-6,#0081ff); box-shadow:0 0 0 2px var(--input-focus-shadow-color,var(--color-primary-hue-1,#e6f2ff)); }
.role-float-badge { padding:2px 6px; border-radius:999px; background:var(--color-primary-hue-1,#e6f2ff); color:var(--color-primary-hue-6,#0081ff); font-size:11px; font-weight:600; line-height:1.5; }
.role-float-current { color:var(--text-hue-1,#303133); font-weight:600; }
.role-float-caret { width:14px; height:14px; color:var(--text-hue-3,#909399); transition:transform .15s ease; }
.role-float-caret.is-open { transform:rotate(180deg); }
.role-float-panel { position:fixed; z-index:901; width:236px; padding:6px; border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:8px; background:var(--bg-elevated,#fff); box-shadow:0 12px 28px rgba(15,23,42,.16); }
.role-float-title { margin:4px 8px 6px; color:var(--text-hue-3,#909399); font-size:11px; letter-spacing:.04em; }
.role-float-option { position:relative; display:grid; gap:2px; width:100%; padding:8px 26px 8px 10px; border:0; border-radius:6px; background:transparent; color:var(--text-hue-1,#303133); text-align:left; cursor:pointer; }
.role-float-option:hover { background:var(--bg-card-hue-1,#f5f7fa); }
/*
 * 选中态用半透明主色叠上去，而不是直接铺 --color-primary-hue-1：
 * 那个 token 在深色下仍是浅蓝（#e6f2ff），配上深色模式的浅色文字就看不清了。
 * 半透明叠色在深浅两套底色上都能读。
 */
.role-float-option.is-active { background:rgba(0,129,255,.12); }
.role-float-option.is-active .role-float-option-label { color:var(--color-primary-hue-6,#0081ff); }
.role-float-option-label { font-size:13px; font-weight:600; }
.role-float-option small { color:var(--text-hue-3,#909399); font-size:11px; }
.role-float-check { position:absolute; top:9px; right:10px; color:var(--color-primary-hue-6,#0081ff); font-size:12px; }
.role-float-note { margin:6px 8px 2px; padding-top:6px; border-top:1px dashed var(--divider-hue-2,#e1e4eb); color:var(--text-hue-3,#909399); font-size:11px; line-height:1.5; }
@media (max-width:700px){ .role-float{right:12px; bottom:6px;} .role-float-panel{width:min(236px,calc(100vw - 24px));} }
/* 任务数据导入：原生 file input 没法定制，盖在按钮上做成整块可点 */
.file-trigger { position:relative; display:inline-flex; align-items:center; }
.file-trigger input { position:absolute; inset:0; width:100%; opacity:0; cursor:pointer; }
.import-badge { display:inline-flex; align-items:center; height:24px; padding:0 8px; border-radius:4px; background:rgba(38,158,86,.12); color:#1f7a43; font-size:12px; }
.import-modal { display:flex; flex-direction:column; width:min(560px,100%); padding:0; overflow:hidden; }
.import-modal > header { display:flex; align-items:center; justify-content:space-between; padding:16px 22px; border-bottom:1px solid var(--divider-hue-2,#e1e4eb); }
.import-modal > header strong { font-size:15px; }
.import-modal > header .close { border:0; background:none; color:var(--text-hue-3,#909399); font-size:22px; line-height:1; cursor:pointer; }
.import-body { display:grid; gap:12px; padding:16px 22px; }
.import-callout { margin:0; padding:10px 12px; border-radius:4px; background:var(--color-primary-hue-1,#eef5ff); color:var(--text-hue-2,#606266); font-size:12px; line-height:1.7; }
.import-file { display:flex; align-items:center; gap:12px; padding:14px 16px; border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:6px; }
.import-file-icon { flex:0 0 36px; width:36px; height:36px; border-radius:8px; background:var(--color-primary-hue-1,#e6f2ff); color:var(--color-primary-hue-6,#0081ff); font-size:15px; line-height:36px; text-align:center; }
.import-file-main { min-width:0; display:grid; gap:2px; }
.import-file-main strong { font-size:13px; word-break:break-all; }
.import-file-main small { color:var(--text-hue-3,#909399); font-size:12px; }
.import-file-badge { margin-left:auto; padding:0 8px; border-radius:4px; background:rgba(38,158,86,.12); color:#1f7a43; font-size:12px; line-height:22px; }
.import-hint { margin:0; color:var(--text-hue-3,#909399); font-size:12px; line-height:1.7; }
.import-modal > footer { display:flex; align-items:center; gap:8px; padding:14px 22px; border-top:1px solid var(--divider-hue-2,#e1e4eb); background:var(--bg-hue-1,#fcfcfc); }
.import-modal > footer .import-hint { flex:1 1 auto; }
</style>

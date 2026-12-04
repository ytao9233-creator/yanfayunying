<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import ProjectValueDetail from './ProjectValueDetail.vue'
import ProjectValueTable from './ProjectValueTable.vue'
import ValueFillPage, { type FillDraft } from './ValueFillPage.vue'
import ValueStatusTag from './ValueStatusTag.vue'
import { defaultContact, personnelContacts } from './personnel-rules'
import { approvedValue, periodValue } from './project-value-data'
import { projectValueColumns, type ProjectValueRow } from './project-value-columns'
import { vStickyShadow } from './sticky-shadow'

type Task = { id: number; name: string; period: string; count: number; done: number; start: string; end: string; status: string; description: string; projects: string[]; categories?: string[] }
type HistoryEntry = { action: string; actor: string; detail: string }
type Project = { id: number; name: string; direction: string; detail: string; field: string; organization: string; pm: string; value: string; status: string; read: boolean; reportPeriod?: string; history?: HistoryEntry[]; distributedTo?: string[] }
const sections = ['价值收集', '价值填报', '价值审核', '价值阅知']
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
const scopeSearch = ref('')
const taskDetail = ref<Task | null>(null)
const projectDetail = ref<{ project: Project; task?: Task; fromTask: boolean } | null>(null)
const management = ref<HTMLElement | null>(null)
let detailOrigin: { trigger: HTMLElement | null; scrollTop: number } | undefined
const emit = defineEmits<{ (e: 'detail-change', open: boolean): void }>()
const dialog = ref('')
const wizardStep = ref(1)
const selectedTask = ref<Task | null>(null)
const selectedProject = ref<Project | null>(null)
const selectedIds = ref<number[]>([])
const note = ref('')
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
const auditProjects = ref<Project[]>([
  {id:1,name:'产线排程优化 APS',direction:'AI+制造',detail:'生产排程',field:'智能制造',organization:'B10',pm:'陈默',value:'1,274',status:'待审核',read:false},
  {id:2,name:'反欺诈实时决策',direction:'AI+金融',detail:'交易反欺诈',field:'智能风控',organization:'B11',pm:'李蔓',value:'—',status:'待审核',read:false},
  {id:3,name:'小微企业信用评分',direction:'AI+金融',detail:'信用评分',field:'智能风控',organization:'B12',pm:'周颂',value:'2,478',status:'待审核',read:false},
  {id:4,name:'客户健康度预警',direction:'AI+服务',detail:'客户健康度',field:'客户成功',organization:'B13',pm:'宋知远',value:'1,121',status:'待审核',read:false},
  {id:5,name:'CI/CD 流水线统一',direction:'AI+服务',detail:'研发流水线',field:'研发效能',organization:'B14',pm:'何清',value:'1,883',status:'待审核',read:false},
  {id:6,name:'全渠道履约调度引擎',direction:'AI+零售',detail:'履约调度',field:'全渠道增长',organization:'B10',pm:'陈默',value:'1,671',status:'审核中',read:false},
  {id:7,name:'交付知识库智能化',direction:'AI+服务',detail:'交付知识库',field:'客户成功',organization:'B15',pm:'林一舟',value:'998',status:'审核中',read:true},
  {id:8,name:'支付路由成本优化',direction:'AI+金融',detail:'支付路由',field:'支付与信贷',organization:'B16',pm:'韩雪',value:'1,598',status:'审核中',read:false},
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
  ].map((v,i)=>({id:i+9,name:v[0],direction:v[1],detail:v[2],field:v[3],organization:v[4],pm:v[5],value:v[6],status:'已审核',read:false})),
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
const FILING_DEFAULT_STATUS = ['待填报', '待分发', '已填报', '已分发', '待填报', '已填报', '审批中', '已通过', '待分发', '已分发', '待填报', '已退回']
const filingStates = reactive<Record<number, string>>({})
const filingBase = computed(() => readProjects.value.slice(0, 12).map((project, index) => ({
  ...project,
  status: FILING_DEFAULT_STATUS[index] || '待填报',
  reportPeriod: index < 4 ? '2026年Q4' : index < 8 ? '2026年Q3' : '2027年Q1',
})))
const filingProjects = computed(() => filingBase.value.map(project => ({
  ...project,
  status: filingStates[project.id] || project.status,
})))
function filingStatusOf(project: Project) {
  return filingStates[project.id] || project.status
}
const projects = computed(() => section.value === '价值阅知' ? readProjects.value : section.value === '价值填报' ? filingProjects.value : auditProjects.value)
const form = reactive({ name:'', year:'2026', quarter:'Q4', start:'2026-11-16', end:'2026-11-30', description:'', projects: [] as string[], categories: ['经济价值','创新价值','战略价值','市场价值','风控价值'] })
const categories = ['经济价值','创新价值','战略价值','市场价值','风控价值']
const detailProjectRow = computed(() => {
  const detail = projectDetail.value
  if (!detail) return null
  const { project, task, fromTask } = detail
  const status = fromTask && task ? projectState(task, project.name) : project.status
  return toProjectValueRow(project, task?.period || project.reportPeriod || '2026年Q4', status)
})
const detailOrganizations = computed(() => {
  const project = projectDetail.value?.project
  if (!project || project.organization === '—') return []
  if (project.organization !== '多组织') return [project.organization]
  return [...new Set(readProjects.value
    .filter(row => row.name === project.name && row.organization !== '多组织')
    .map(row => row.organization))]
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
  if (section.value === '价值阅知') return tab === (project.read ? '已阅' : '待阅')
  if (section.value === '价值审核' && tab === '待审核') {
    return ['待审核', '审核中'].includes(project.status)
  }
  if (section.value === '价值审核' && tab === '已审核') {
    return ['已审核', '已退回'].includes(project.status)
  }
  if (section.value === '价值填报' && tab === '已填报') {
    return ['已填报', '审批中', '已通过', '已退回'].includes(project.status)
  }
  return project.status === tab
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
// 填报 / 审核 / 阅知 都固定放满一排 4 项；填报多一个「落地组织」在展开区，所以展开后是 8 项
const visibleFilterCount = computed(() => {
  if (section.value === '价值收集') return 2
  const extra = section.value === '价值填报' ? 4 : 3
  return filtersExpanded.value ? 4 + extra : 4
})
const showReset = computed(() => visibleFilterCount.value > 2)
const distDialog = ref<'' | 'single' | 'batch'>('')
const distTargets = ref<Project[]>([])
const distOrgs = ref<string[]>([])
const distOwner = ref('')
const distNote = ref('')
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
const distributionOptions = computed(() => [...new Set(readProjects.value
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
})
onBeforeUnmount(() => window.removeEventListener('resize', syncTableStickyOffset))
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
  const project = readProjects.value.find(row => row.name === name) || auditProjects.value.find(row => row.name === name)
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
  if (project.organization === '—') return []
  if (project.organization !== '多组织') return [project.organization]
  return [...new Set(readProjects.value
    .filter(row => row.name === project.name && row.organization !== '多组织')
    .map(row => row.organization))]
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
function onFillSubmit(payload: { organization: string; draft: FillDraft; approvers: Record<string, string> }) {
  const target = fillTarget.value
  if (!target) return
  const { project } = target
  fillDrafts[`${project.id}-${payload.organization}`] = payload.draft
  filingStates[project.id] = '审批中'
  const chain = Object.entries(payload.approvers)
    .filter(([, person]) => person)
    .map(([node, person]) => `${node === 'owner' ? '填报' : node === 'dept' ? '部门审核' : node === 'pmo' ? 'PMO 复核' : '终审'}：${person}`)
    .join(' → ')
  ;(project.history ||= []).push({ action: '提交审批', actor: '周远', detail: chain || '未配置审批人' })
  fillTarget.value = null
  showToast('已提交审批，等待部门负责人审核')
}
function openDistribute(targets: Project[]) {
  if (!targets.length) return
  distTargets.value = targets
  distOrgs.value = []
  distOwner.value = ''
  distNote.value = ''
  distDialog.value = targets.length > 1 ? 'batch' : 'single'
}
function toggleDistOrg(organization: string, checked: boolean) {
  distOrgs.value = checked
    ? [...new Set([...distOrgs.value, organization])]
    : distOrgs.value.filter(item => item !== organization)
}
function confirmDistribute() {
  if (!distOrgs.value.length) return
  distTargets.value.forEach(project => {
    filingStates[project.id] = '已分发'
    project.distributedTo = [...distOrgs.value]
    ;(project.history ||= []).push({ action: '分发填报任务', actor: '周远', detail: `分发至 ${distOrgs.value.join('、')}${distOwner.value ? `，负责人 ${distOwner.value}` : ''}${distNote.value ? `；说明：${distNote.value}` : ''}` })
  })
  showToast(`已分发 ${distTargets.value.length} 个项目至 ${distOrgs.value.join('、')}`)
  distDialog.value = ''
  distTargets.value = []
  selectedFills.value = []
}
function withdrawDistribute(project: Project) {
  filingStates[project.id] = '待分发'
  project.distributedTo = []
  ;(project.history ||= []).push({ action: '撤回分发', actor: '周远', detail: '已撤回该项目的填报分发' })
  showToast('已撤回分发')
}
function toggleFillAll(checked: boolean) {
  selectedFills.value = checked ? selectableFills.value.map(project => project.id) : []
}
function distributeSelected() {
  const targets = filingProjects.value.filter(project => selectedFills.value.includes(project.id))
  openDistribute(targets)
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
  detailOrigin = undefined
  await nextTick()
  const page = management.value?.closest('.value-content')
  if (page && origin) page.scrollTop = origin.scrollTop
  origin?.trigger?.focus({ preventScroll: true })
}
function newTask(task?: Task) { selectedTask.value=task || null; scopeSearch.value=''; Object.assign(form,{ name:task?.name||'', year:task?.period.slice(0,4)||'2026', quarter:task?.period.slice(-2)||'Q4', start:task?.start||'2026-11-16', end:task?.end||'2026-11-30', description:task?.description||'', projects:task ? [...task.projects] : [], categories:task?.categories ? [...task.categories] : [...categories] }); wizardStep.value=1; dialog.value='task' }
function saveTask(status: string) { if (!form.name.trim() || !form.start || !form.end || form.start>form.end || !form.categories.length || (status==='进行中' && !form.projects.length)) return; const value={ name:form.name.trim(),period:form.year+'年'+form.quarter,count:form.projects.length,done:0,start:form.start,end:form.end,status,description:form.description,projects:[...form.projects],categories:[...form.categories] }; const id=selectedTask.value?.id ?? Date.now(); if(selectedTask.value) Object.assign(selectedTask.value,value); else tasks.value.unshift({id,...value}); taskProjectStates[id]=Object.fromEntries(form.projects.map(p=>[p,status==='草稿'?'待发送':'待填报'])); dialog.value='' }
function openProject(p: Project, mode: string) { selectedProject.value=p; note.value=''; dialog.value=mode; if(section.value==='价值阅知') p.read=true }
function audit(status: string) { const ids=selectedProject.value?[selectedProject.value.id]:selectedIds.value; auditProjects.value.forEach(p=>{if(ids.includes(p.id)&&p.status==='待审核'){p.status=status; (p.history ||= []).push({action:status==='已审核'?'审核通过':'退回修改',actor:'周远',detail:note.value.trim() || '无审核意见'})}}); selectedIds.value=[]; dialog.value='' }
function countersign() { if (!selectedProject.value || !note.value.trim()) return; selectedProject.value.status='审核中'; (selectedProject.value.history ||= []).push({action:'发起会签',actor:'周远',detail:'会签人：'+note.value.trim()}); dialog.value='' }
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
      @back="closeProjectDetails"
      @notify="note = ''; dialog = 'notify'"
    />
    <div v-show="!projectDetail && !fillTarget">
    <div v-if="!taskDetail" class="subnav" role="tablist" aria-label="业务价值管理">
      <button v-for="s in sections" :key="s" role="tab" :aria-selected="section===s" :class="{ active: section===s }" @click="switchSection(s)">{{ s }}</button>
    </div>
    <template v-if="taskDetail">
      <button class="detail-back-link" type="button" @click="taskDetail=null">‹ 返回价值收集</button>
      <div class="detail-card">
      <header class="task-detail-heading">
        <div class="task-detail-title">
          <h1>{{ taskDetail.name }}</h1>
          <ValueStatusTag :status="taskDetail.status" />
          <span class="date-range">{{ taskDateRange(taskDetail) }}</span>
        </div>
        <div class="detail-actions">
          <button class="normal" @click="exportTask">导出明细</button>
          <button class="normal" @click="dialog='notice'">催办</button>
          <button class="normal" @click="dialog='notify'">知会</button>
          <button v-if="taskDetail.status==='进行中'" class="normal" @click="dialog='stop'">终止任务</button>
        </div>
      </header>
      <div class="value-summary"><section v-for="(group,index) in ['已填报','已审核（通过）','待审核']" :key="group" :class="'summary-group summary-group-'+index"><h3>{{ group }}</h3><div v-for="directionName in ['AI+制造','AI+显示','AI+创新','AI+运营']" :key="directionName" class="summary-row"><b>{{ directionName }}</b><span>营收支撑 <strong>150</strong>万元</span><span>降本增效 <strong>80</strong>万元</span></div></section></div>
      <h3 class="detail-section-title">任务包含项目 <small>覆盖{{ taskDetail.count }}个项目（已填报{{ taskDetail.done }}个、待填报{{ Math.max(0, taskDetail.count-taskDetail.done) }}个）</small></h3>
      <div class="filter-bar">
        <div class="filters filter-grid" role="group" aria-label="筛选任务包含项目">
          <label>
            <span>项目搜索</span>
            <input v-model="detailSearch" type="search" placeholder="项目名称 / 项目编号" />
          </label>
          <label>
            <span>AI+方向</span>
            <select v-model="taskDirection">
              <option value="全部">全部 AI+方向</option>
              <option v-for="d in [...new Set(readProjects.map(p=>p.direction))]" :key="d">{{ d }}</option>
            </select>
          </label>
          <label>
            <span>AI+细分方向</span>
            <select v-model="taskSubdivision">
              <option value="全部">全部 AI+细分方向</option>
              <option v-for="d in [...new Set(readProjects.map(p=>p.detail))]" :key="d">{{ d }}</option>
            </select>
          </label>
          <label>
            <span>业务领域</span>
            <select v-model="taskField">
              <option value="全部">全部业务领域</option>
              <option v-for="d in [...new Set(readProjects.map(p=>p.field))]" :key="d">{{ d }}</option>
            </select>
          </label>
          <label>
            <span>业务细分领域</span>
            <select v-model="taskBusinessSubdivision">
              <option value="全部">全部业务细分领域</option>
              <option v-for="d in [...new Set(taskProjectRows.map(businessSubdivision))]" :key="d">{{ d }}</option>
            </select>
          </label>
          <label>
            <span>项目状态</span>
            <select v-model="taskStatus">
              <option value="全部">全部项目状态</option>
              <option v-for="s in [...new Set(taskProjectRows.map(projectLifecycle))]" :key="s">{{ s }}</option>
            </select>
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
          <button
            class="primary"
            :disabled="!selectedIds.length"
            @click="selectedProject = null; note = ''; dialog = 'audit'"
          >批量审核（{{ selectedIds.length }}）</button>
        </div>
      </div>
      <div class="filter-bar">
        <div
          class="filters filter-grid has-actions"
          :class="{ 'filter-grid--collection': section === '价值收集', 'is-expanded': filtersExpanded && hasMoreFilters }"
          role="group"
          :aria-label="section + '筛选'"
        >
          <label>
            <span>{{ section === '价值收集' ? '任务搜索' : '项目搜索' }}</span>
            <input v-model="keyword" type="search" :placeholder="section === '价值收集' ? '搜索任务名称' : '项目名称 / 项目编号'" />
          </label>
          <label v-if="section==='价值收集'||section==='价值填报'">
            <span>填报周期</span>
            <select v-model="period">
              <option value="全部">全部填报周期</option>
              <option>2026年Q4</option>
              <option>2026年Q3</option>
              <option>2027年Q1</option>
            </select>
          </label>
          <label v-if="section==='价值审核'||section==='价值阅知'">
            <span>落地组织</span>
            <select v-model="organizationFilter">
              <option value="全部">全部落地组织</option>
              <option v-for="v in [...new Set(projects.map(p=>p.organization))]" :key="v">{{ v }}</option>
            </select>
          </label>
          <template v-if="section==='价值填报'||section==='价值审核'||section==='价值阅知'">
            <label>
              <span>AI+方向</span>
              <select v-model="direction">
                <option value="全部">全部 AI+方向</option>
                <option v-for="d in [...new Set(projects.map(p=>p.direction))]" :key="d">{{ d }}</option>
              </select>
            </label>
            <label>
              <span>AI+细分方向</span>
              <select v-model="detailFilter">
                <option value="全部">全部 AI+细分方向</option>
                <option v-for="v in [...new Set(projects.map(p=>p.detail))]" :key="v">{{ v }}</option>
              </select>
            </label>
          </template>
          <template v-if="hasMoreFilters && filtersExpanded">
            <label>
              <span>业务领域</span>
              <select v-model="fieldFilter">
                <option value="全部">全部业务领域</option>
                <option v-for="v in [...new Set(projects.map(p=>p.field))]" :key="v">{{ v }}</option>
              </select>
            </label>
            <label>
              <span>业务细分领域</span>
              <select v-model="businessSubfieldFilter">
                <option value="全部">全部业务细分领域</option>
                <option v-for="v in businessSubfieldOptions" :key="v">{{ v }}</option>
              </select>
            </label>
            <label v-if="section==='价值填报'">
              <span>落地组织</span>
              <select v-model="organizationFilter">
                <option value="全部">全部落地组织</option>
                <option v-for="v in [...new Set(projects.map(p=>p.organization))]" :key="v">{{ v }}</option>
              </select>
            </label>
            <label>
              <span>状态</span>
              <select v-model="statusFilter">
                <option value="全部">全部状态</option>
                <option v-for="v in projectFilterStatusOptions" :key="v">{{ v }}</option>
              </select>
            </label>
          </template>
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
            <button v-if="section === '价值收集'" type="button" class="primary" @click="newTask()">＋ 发起新任务</button>
            <button v-if="showReset" type="button" class="normal" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>
      <div class="table-wrap" v-sticky-shadow v-if="section==='价值收集'"><table><thead><tr><th class="col-name">任务名称</th><th>填报周期</th><th>项目</th><th>填报进度</th><th>开始时间</th><th>结束时间</th><th>状态</th><th class="col-actions">操作</th></tr></thead><tbody><tr v-for="t in pagedTasks" :key="t.id"><td class="col-name">{{ t.name }}</td><td>{{ t.period }}</td><td>{{ t.count }}</td><td>{{ t.done }}/{{ t.count }}</td><td>{{ t.start }}</td><td>{{ t.end }}</td><td><ValueStatusTag :status="t.status" /></td><td class="col-actions"><button class="link" @click="openTaskDetail(t)">详情</button><button v-if="t.status==='草稿'" class="link" @click="newTask(t)">编辑</button><button v-if="t.status==='草稿'" class="link" @click="removeTask(t)">删除</button></td></tr><tr v-if="!pagedTasks.length"><td colspan="8" class="empty">没有匹配的任务</td></tr></tbody></table></div>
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
                <th class="col-name">项目名称</th><th>落地组织</th><th>AI+方向</th><th>AI+细分方向</th><th>业务领域</th><th>业务细分领域</th><th>PM</th><th>立项时间</th><th>结项时间</th><th>项目状态</th><th>填报周期</th><th>填报状态</th><th>填报价值（万元）</th><th class="col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pagedProjects" :key="p.id">
                <td v-if="filter === '待分发'" class="col-select">
                  <input v-if="p.status === '待分发'" v-model="selectedFills" type="checkbox" :value="p.id" :aria-label="'选择 ' + p.name" />
                </td>
                <td class="col-name"><strong>{{ p.name }}</strong><small class="project-code">{{ projectCode(p) }}</small></td>
                <td>{{ p.organization }}</td>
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
                <td>{{ draftTotal(p) }}</td>
                <td class="col-actions fill-actions-cell">
                  <!-- 查看详情每行都有，固定放第一格，其余状态动作跟在后面，保证同名操作上下对齐 -->
                  <button class="link" @click="openProjectDetails(p, $event)">查看详情</button>
                  <button v-if="p.status === '待分发'" class="link" @click="openDistribute([p])">分发</button>
                  <button v-else-if="p.status === '待填报' || p.status === '已退回'" class="link" @click="openFill(p)">{{ p.status === '已退回' ? '重新填报' : '去填报' }}</button>
                  <button v-else-if="p.status === '已分发'" class="link" @click="withdrawDistribute(p)">撤回分发</button>
                </td>
              </tr>
              <tr v-if="!pagedProjects.length"><td :colspan="filter === '待分发' ? 15 : 14" class="empty">暂无匹配数据</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <div v-else class="table-wrap" v-sticky-shadow><table><thead><tr><th v-if="section==='价值审核'" class="col-select"><input type="checkbox" aria-label="全选本页可审核项目" :checked="pagedAuditable.length > 0 && pagedAuditable.every(p=>selectedIds.includes(p.id))" @change="selectedIds = ($event.target as HTMLInputElement).checked ? pagedAuditable.map(p=>p.id) : []" /></th><th class="col-name">项目名称</th><th>落地组织</th><th>AI+方向</th><th>AI+细分方向</th><th>业务领域</th><th>业务细分领域</th><th>PM</th><th>填报周期</th><th>填报价值（万元）</th><th>状态</th><th class="col-actions">操作</th></tr></thead><tbody><tr v-for="p in pagedProjects" :key="p.id"><td v-if="section==='价值审核'" class="col-select"><input v-model="selectedIds" type="checkbox" :value="p.id" :disabled="p.status!=='待审核'" :aria-label="'选择 '+p.name" /></td><td class="col-name">{{ p.name }}</td><td>{{ p.organization }}</td><td>{{ p.direction }}</td><td>{{ p.detail }}</td><td>{{ p.field }}</td><td>{{ businessSubdivision(p) }}</td><td>{{ p.pm }}</td><td>{{ p.reportPeriod || '2026年Q4' }}</td><td>{{ projectTotal(p) }}</td><td><ValueStatusTag :status="section==='价值阅知'?(p.read?'已阅':'待阅'):p.status" /></td><td class="col-actions"><button class="link" @click="openProjectDetails(p, $event)">查看详情</button><button v-if="section==='价值审核' && p.status==='待审核'" class="link" @click="openProject(p,'audit')">审核</button><button v-if="section==='价值审核' && p.status==='待审核'" class="link" @click="openProject(p,'countersign')">发起会签</button></td></tr><tr v-if="!pagedProjects.length"><td :colspan="section==='价值审核'?12:11" class="empty">暂无匹配数据</td></tr></tbody></table></div>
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
    <div v-if="dialog" class="modal-backdrop" @click.self="dialog=''"><section class="modal" role="dialog" aria-modal="true"><header><strong>{{ dialog==='task'?(selectedTask?'编辑任务':'发起新任务'):dialog==='audit'?'价值审核':dialog==='countersign'?'发起会签':dialog==='delete'?'删除草稿':dialog==='stop'?'终止任务':dialog==='notify'?'知会':'催办' }}</strong><button class="close" aria-label="关闭" @click="dialog=''">×</button></header>
      <template v-if="dialog==='task'"><div class="steps">第 {{ wizardStep }} 步 · {{ ['基本信息','收集范围','发送预览'][wizardStep-1] }}</div><div v-if="wizardStep===1" class="form-grid"><label>任务名称 <em>*</em><input v-model="form.name" placeholder="请输入任务名称" /></label><label>填报年份 <em>*</em><select v-model="form.year"><option v-for="y in ['2024','2025','2026','2027','2028']" :key="y">{{ y }}</option></select></label><label>填报季度 <em>*</em><select v-model="form.quarter"><option v-for="q in ['Q1','Q2','Q3','Q4']" :key="q">{{ q }}</option></select></label><label>开始时间 <em>*</em><input v-model="form.start" type="date" /></label><label>结束时间 <em>*</em><input v-model="form.end" type="date" /></label><div class="wide"><span>填写内容设置</span><div class="choices"><label v-for="c in categories" :key="c"><input v-model="form.categories" type="checkbox" :value="c" /> {{ c }}</label></div></div><label class="wide">填报说明<textarea v-model="form.description" placeholder="请输入填报说明"></textarea></label></div><div v-else-if="wizardStep===2"><p>选择需要收集业务价值的项目（已选 {{ form.projects.length }} 个）</p><input v-model="scopeSearch" placeholder="搜索项目名称" aria-label="搜索项目范围" /><div class="project-options"><label v-for="p in allProjects.filter(p=>p.includes(scopeSearch))" :key="p"><input v-model="form.projects" type="checkbox" :value="p" /> {{ p }}</label></div></div><div v-else><p><b>任务名称：</b>{{ form.name }}</p><p><b>填报周期：</b>{{ form.year }}年{{ form.quarter }}</p><p><b>填报时间：</b>{{ form.start }} 至 {{ form.end }}</p><p><b>填写内容：</b>{{ form.categories.join('、') }}</p><p><b>收集项目：</b>{{ form.projects.join('、') || '未选择' }}</p></div><footer><button class="normal" @click="dialog=''">取消</button><button class="normal" :disabled="!form.name.trim() || !form.start || !form.end || form.start>form.end || !form.categories.length" @click="saveTask('草稿')">暂存</button><button v-if="wizardStep>1" class="normal" @click="wizardStep--">上一步</button><button v-if="wizardStep<3" class="primary" :disabled="wizardStep===1?(!form.name.trim()||!form.start||!form.end||form.start>form.end||!form.categories.length):!form.projects.length" @click="wizardStep++">下一步</button><button v-else class="primary" @click="saveTask('进行中')">确认发起</button></footer></template>
      <template v-else-if="dialog==='audit'"><p>审核 {{ selectedProject?.name || '所选 '+selectedIds.length+' 个项目' }} 的业务价值</p><label>审核意见<textarea v-model="note" placeholder="请输入审核意见"></textarea></label><footer><button class="normal" @click="dialog=''">取消</button><button class="normal" :disabled="!note.trim()" @click="audit('已退回')">退回</button><button class="primary" @click="audit('已审核')">审核通过</button></footer></template>
      <template v-else-if="dialog==='delete'||dialog==='stop'"><p>确定{{ dialog==='delete'?'删除该草稿':'终止该任务' }}？</p><footer><button class="normal" @click="dialog=''">取消</button><button class="primary" @click="dialog==='delete' ? (tasks=tasks.filter(t=>t.id!==selectedTask?.id),dialog='') : (taskDetail && (taskDetail.status='已终止'),dialog='')">确定</button></footer></template>
      <template v-else><p v-if="dialog==='notice'||dialog==='notify'" class="muted">此操作为本地演示，不会向他人发送消息。</p><p>{{ dialog==='countersign'?'选择会签人并填写说明':dialog==='notify'?'填写知会说明':'填写催办说明' }}</p><label v-if="dialog==='countersign'">会签人<input v-model="note" placeholder="请输入会签人" /></label><label v-else>说明<textarea v-model="note" placeholder="请输入说明"></textarea></label><footer><button class="normal" @click="dialog=''">取消</button><button class="primary" :disabled="dialog==='countersign' && !note.trim()" @click="dialog==='countersign' ? countersign() : dialog=''">确定</button></footer></template>
    </section></div>
    <div v-if="distDialog" class="modal-backdrop" @click.self="distDialog = ''">
      <section class="modal dist-modal" role="dialog" aria-modal="true" aria-labelledby="dist-title">
        <header>
          <strong id="dist-title">{{ distDialog === 'batch' ? '批量分发' : '分发填报任务' }}</strong>
          <button class="close" aria-label="关闭" @click="distDialog = ''">×</button>
        </header>
        <p class="muted">将 {{ distTargets.length }} 个项目的价值填报任务分发给落地组织负责人填写。</p>
        <ul class="dist-list">
          <li v-for="p in distTargets" :key="p.id">{{ p.name }}<small>{{ p.reportPeriod || '2026年Q4' }}</small></li>
        </ul>
        <div class="dist-orgs">
          <span class="dist-label">落地组织 <em>*</em></span>
          <label v-for="org in distributionOptions" :key="org">
            <input type="checkbox" :checked="distOrgs.includes(org)" @change="toggleDistOrg(org, ($event.target as HTMLInputElement).checked)" />
            {{ org }}
          </label>
        </div>
        <label class="dist-field">负责人
          <select v-model="distOwner">
            <option value="">跟随落地组织负责人</option>
            <option v-for="person in approverOptions" :key="person">{{ person }}</option>
          </select>
        </label>
        <label class="dist-field">分发说明
          <textarea v-model="distNote" rows="3" placeholder="请按本期实际交付进度填报"></textarea>
        </label>
        <footer>
          <button class="normal" @click="distDialog = ''">取消</button>
          <button class="primary" :disabled="!distOrgs.length" @click="confirmDistribute">确认分发</button>
        </footer>
      </section>
    </div>
    <div v-if="toastMsg" class="value-toast" role="status">{{ toastMsg }}</div>
  </div>
</template>

<style scoped>
.value-management{color:var(--text-hue-1,#303133);font-size:14px}.subnav{display:flex;gap:24px;border-bottom:1px solid var(--divider-hue-2,#e1e4eb);overflow:auto}.subnav button{border:0;background:none;padding:12px 2px;color:var(--text-hue-2,#606266);white-space:nowrap;cursor:pointer}.subnav button.active{color:var(--color-primary-hue-6,#0081ff);font-weight:600;box-shadow:inset 0 -2px var(--color-primary-hue-6,#0081ff)}.toolbar,.filters{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:16px 0}.spacer{flex:1}.normal,.primary,.pager button{height:32px;border:1px solid var(--input-border-hue-1,#d7dae0);border-radius:4px;padding:0 14px;background:var(--input-bg-hue-1,#fff);color:var(--text-hue-1,#303133);cursor:pointer}.primary{background:var(--color-primary-hue-6,#0081ff);border-color:var(--color-primary-hue-6,#0081ff);color:white}.normal:disabled,.primary:disabled,.pager button:disabled{opacity:.45;cursor:not-allowed}.link{border:0;background:transparent;color:var(--color-primary-hue-6,#0081ff);cursor:pointer;padding:4px 6px;white-space:nowrap}/* 表单控件外观统一定义在 pages/business-value.vue 的全局样式里，这里只保留筛选/弹窗的布局 */.filters label{display:flex;align-items:center;gap:8px;color:var(--text-hue-2,#606266)}.table-wrap{width:100%;overflow:auto;border:1px solid var(--divider-hue-2,#e1e4eb);border-radius:4px;background:white}table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}th,td{padding:12px;border-bottom:1px solid var(--divider-hue-1,#f0f2f5);font-size:13px}th{background:var(--bg-card-hue-1,#f5f7fa);font-weight:600}tr:last-child td{border-bottom:0}.empty{text-align:center;padding:40px;color:var(--text-hue-3,#909399)}.pager{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;justify-content:flex-end;gap:6px;margin:16px -20px -20px;padding:10px 20px;border-top:1px solid var(--divider-hue-2,#e1e4eb);background:var(--bg-hue-1,#fcfcfc);color:var(--text-hue-2,#606266);font-size:12px}
/* sticky 只吸附到内容盒底部，卡片 20px 内边距会留一条空白，用同色块补齐到卡片边缘 */
.pager::after{content:'';position:absolute;left:0;right:0;top:100%;height:20px;background:var(--bg-hue-1,#fcfcfc)}.pager-info{margin-right:4px;color:var(--text-hue-3,#909399)}.pager button{min-width:28px;height:28px;padding:0 8px}.pager .page-active{color:var(--color-primary-hue-6,#0081ff);border-color:var(--color-primary-hue-6,#0081ff);font-weight:600}.muted{color:var(--text-hue-3,#909399)}.summary{display:flex;gap:16px;margin:20px 0}.summary div{flex:1;padding:16px;background:var(--bg-card-hue-1,#f5f7fa);border-radius:4px}.summary b{display:block;font-size:24px;color:var(--color-primary-hue-6,#0081ff);margin-top:8px}.modal-backdrop{position:fixed;inset:0;background:#0007;display:flex;align-items:center;justify-content:center;z-index:1000;padding:20px}.modal{width:min(720px,100%);max-height:90vh;overflow:auto;background:var(--bg-elevated,#fff);color:var(--text-hue-1,#303133);border-radius:8px;padding:20px 24px;box-shadow:var(--box-shadow-base,0 4px 16px #0002)}.modal header{display:flex;align-items:center;justify-content:space-between;font-size:16px;border-bottom:1px solid var(--divider-hue-2,#e1e4eb);padding-bottom:14px}.close{border:0;background:none;font-size:24px;cursor:pointer;color:#909399}.steps{padding:18px 0;color:var(--color-primary-hue-6,#0081ff);font-weight:600}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.form-grid label,.modal>label{display:flex;flex-direction:column;gap:6px}.wide{grid-column:1/-1}.choices,.project-options{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}.choices label,.project-options label{display:flex;flex-direction:row;align-items:center;gap:4px}.project-options{display:grid;grid-template-columns:1fr 1fr;max-height:300px;overflow:auto}textarea{height:80px;resize:vertical;padding:8px}.modal footer{display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--divider-hue-2,#e1e4eb);margin-top:24px;padding-top:16px}em{color:#bf2d1d;font-style:normal}@media(max-width:700px){.form-grid,.project-options{grid-template-columns:1fr}.wide{grid-column:auto}.summary{flex-wrap:wrap}.summary div{min-width:120px}}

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
.filter-bar {
  container: value-filters / inline-size;
  margin: 16px 0;
}
.filters.filter-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  gap: 12px 16px;
  margin: 0;
}
.filters.filter-grid--collection {
  grid-template-columns: minmax(0, 280px) minmax(0, 260px) minmax(max-content, 1fr);
}
.filters.filter-grid.has-actions {
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
}
.filters.filter-grid--collection.has-actions {
  grid-template-columns: minmax(0, 280px) minmax(0, 260px) minmax(0, 1fr) auto;
}
.filter-grid label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
}
/* 未展开时标签只占自己标题的宽度，输入框紧跟其后，不为对齐而留空 */
.filter-grid label span { flex: 0 0 auto; text-align: right; white-space: nowrap; }
/* 展开后才统一取当前页面最长标题的宽度，让两排输入框左端对齐成列 */
.filter-grid.is-expanded label span { flex: 0 0 var(--filter-label-w, 88px); }
.filter-grid :is(input, select) {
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
  display: flex;
  grid-column: -2 / -1;
  grid-row: 1;
  align-items: center;
  align-self: center;
  justify-content: flex-end;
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
@container value-filters (max-width: 1079px) {
  .filters.filter-grid:not(.filter-grid--collection) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .filters.filter-grid.has-actions:not(.filter-grid--collection) { grid-template-columns: repeat(3, minmax(0, 1fr)) auto; }
}
@container value-filters (max-width: 799px) {
  .filters.filter-grid:not(.filter-grid--collection) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filters.filter-grid.has-actions:not(.filter-grid--collection) { grid-template-columns: repeat(2, minmax(0, 1fr)) auto; }
}
@container value-filters (max-width: 639px) {
  .filters.filter-grid--collection { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filters.filter-grid--collection.has-actions { grid-template-columns: repeat(2, minmax(0, 1fr)) auto; }
}
@container value-filters (max-width: 519px) {
  .filters.filter-grid:not(.filter-grid--collection),
  .filters.filter-grid--collection { grid-template-columns: minmax(0, 1fr); }
  .filter-actions { grid-column: 1 / -1; grid-row: auto; }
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
@media (prefers-reduced-motion: reduce) {
  .table-wrap th.col-name::after,
  .table-wrap td.col-name::after,
  .table-wrap th.col-actions::before,
  .table-wrap td.col-actions::before { transition: none; }
}
.table-wrap td.col-select,
.table-wrap td.col-name,
.table-wrap td.col-actions { background: #fff; }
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
.dist-field select { height:32px; padding:0 10px; border:1px solid var(--divider-hue-3,#d7dae0); border-radius:4px; background:#fff; color:inherit; font:inherit; }
.dist-field textarea { padding:8px 10px; border:1px solid var(--divider-hue-3,#d7dae0); border-radius:4px; background:#fff; color:inherit; font:inherit; resize:vertical; }
.value-toast { position:fixed; left:50%; bottom:40px; z-index:1200; transform:translateX(-50%); padding:10px 20px; border-radius:6px; background:rgba(48,49,51,.92); color:#fff; font-size:13px; box-shadow:0 6px 16px rgba(0,0,0,.18); }
</style>

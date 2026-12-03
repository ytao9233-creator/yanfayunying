<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import ProjectValueDetail from './ProjectValueDetail.vue'
import ProjectValueTable from './ProjectValueTable.vue'
import ValueStatusTag from './ValueStatusTag.vue'
import { projectValueColumns, type ProjectValueRow } from './project-value-columns'

type Task = { id: number; name: string; period: string; count: number; done: number; start: string; end: string; status: string; description: string; projects: string[]; categories?: string[] }
type HistoryEntry = { action: string; actor: string; detail: string }
type Project = { id: number; name: string; direction: string; detail: string; field: string; organization: string; pm: string; value: string; status: string; read: boolean; reportPeriod?: string; history?: HistoryEntry[] }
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
watch(
  () => Boolean(taskDetail.value || projectDetail.value),
  open => emit('detail-change', open),
)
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
const q3PrototypeValues: Partial<Record<string, Pick<ProjectValueRow, 'reportedRevenue' | 'reportedSavings' | 'approvedRevenue' | 'approvedSavings'>>> = {
  智慧园区能耗管理平台: { reportedRevenue: 128, reportedSavings: 79, approvedRevenue: 120, approvedSavings: 74 },
  '产线质检 AI 升级': { reportedRevenue: 86, reportedSavings: 53, approvedRevenue: 81, approvedSavings: 50 },
  城市交通信号优化: { reportedRevenue: 205, reportedSavings: 127, approvedRevenue: 193, approvedSavings: 119 },
  医院智慧后勤平台: { reportedRevenue: 74, reportedSavings: 46, approvedRevenue: 70, approvedSavings: 43 },
  零售会员数据中台: { reportedRevenue: 56, reportedSavings: 35, approvedRevenue: 53, approvedSavings: 33 },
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
const filingProjects = computed(() => readProjects.value.slice(0, 12).map((project, index) => ({
  ...project,
  status: ['待填报','需我审核','审核中','已通过','未提交','已退回','已提交','待复核','已通过','审核中','待填报','需我审核'][index],
  reportPeriod: index < 4 ? '2026年Q4' : index < 8 ? '2026年Q3' : '2027年Q1',
})))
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
    return ['需我审核', '待复核', '审核中', '已通过', '已提交', '已审核'].includes(project.status)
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
const filingValueRows = computed(() => projectList.value.map(project => (
  toProjectValueRow(project, project.reportPeriod || '2026年Q4', project.status)
)))
const businessSubfieldOptions = computed(() => [...new Set(projects.value.map(businessSubdivision))])
const projectFilterStatusOptions = computed(() => {
  if (section.value === '价值阅知') return ['待阅', '已阅']
  return [...new Set(projects.value.map(project => project.status))]
})
watch([section, filter, keyword, period, direction, detailFilter, fieldFilter, organizationFilter, businessSubfieldFilter, statusFilter], () => { selectedIds.value = [] })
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
function switchSection(s: string) { section.value=s; filter.value=s==='价值阅知'?'待阅':'全部'; keyword.value=''; period.value='全部'; direction.value='全部'; detailFilter.value='全部'; fieldFilter.value='全部'; organizationFilter.value='全部'; businessSubfieldFilter.value='全部'; statusFilter.value='全部'; selectedIds.value=[]; taskDetail.value=null }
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
  const values = period === '2026年Q3' ? q3PrototypeValues[project.name] : undefined
  const unreported = ['草稿', '待发送', '待分发', '待填报', '未提交'].includes(status)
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
    reportedRevenue: unreported ? undefined : values?.reportedRevenue,
    reportedSavings: unreported ? undefined : values?.reportedSavings,
    approvedRevenue: status === '已通过' ? values?.approvedRevenue : undefined,
    approvedSavings: status === '已通过' ? values?.approvedSavings : undefined,
    status,
  }
}
function openFilingProject(id: number, event: MouseEvent) {
  const project = filingProjects.value.find(item => item.id === id)
  if (project) openProjectDetails(project, event)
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
    <ProjectValueDetail
      v-if="projectDetail && detailProjectRow"
      :project="detailProjectRow"
      :organizations="detailOrganizations"
      :back-label="projectDetail.fromTask ? '返回任务详情' : '返回' + section"
      :task-name="projectDetail.task?.name"
      :deadline="projectDetail.task?.id === 3 ? projectDetail.task.end + ' 18:00' : projectDetail.task?.end"
      :instructions="projectDetail.task?.description"
      :reported-total="!projectDetail.fromTask && projectDetail.project.value !== '—' ? projectDetail.project.value : undefined"
      :categories="projectDetail.task?.categories || categories"
      :history="projectDetail.project.history || []"
      @back="closeProjectDetails"
      @notify="note = ''; dialog = 'notify'"
    />
    <div v-show="!projectDetail">
    <div v-if="!taskDetail" class="subnav" role="tablist" aria-label="业务价值管理">
      <button v-for="s in sections" :key="s" role="tab" :aria-selected="section===s" :class="{ active: section===s }" @click="switchSection(s)">{{ s }}</button>
    </div>
    <template v-if="taskDetail">
      <div class="detail-toolbar">
        <button class="link" @click="taskDetail=null">‹ 返回价值收集</button>
      </div>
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
          class="filters filter-grid"
          :class="{ 'filter-grid--collection': section === '价值收集' }"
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
            <label>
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
          <button v-if="section === '价值收集'" class="primary filter-action" @click="newTask()">＋ 发起新任务</button>
        </div>
      </div>
      <div class="table-wrap" v-if="section==='价值收集'"><table><thead><tr><th>任务名称</th><th>填报周期</th><th>项目</th><th>填报进度</th><th>开始时间</th><th>结束时间</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="t in taskList" :key="t.id"><td>{{ t.name }}</td><td>{{ t.period }}</td><td>{{ t.count }}</td><td>{{ t.done }}/{{ t.count }}</td><td>{{ t.start }}</td><td>{{ t.end }}</td><td><ValueStatusTag :status="t.status" /></td><td><button class="link" @click="openTaskDetail(t)">详情</button><button v-if="t.status==='草稿'" class="link" @click="newTask(t)">编辑</button><button v-if="t.status==='草稿'" class="link" @click="removeTask(t)">删除</button></td></tr><tr v-if="!taskList.length"><td colspan="8" class="empty">没有匹配的任务</td></tr></tbody></table></div>
      <ProjectValueTable v-else-if="section === '价值填报'" :rows="filingValueRows" label="价值填报项目" empty-text="暂无匹配数据">
        <template #actions="{ row }">
          <button class="link" @click="openFilingProject(row.id, $event)">查看详情</button>
        </template>
      </ProjectValueTable>
      <div v-else class="table-wrap"><table><thead><tr><th v-if="section==='价值审核'"><input type="checkbox" aria-label="全选可审核项目" :checked="projectList.some(p=>p.status==='待审核') && projectList.filter(p=>p.status==='待审核').every(p=>selectedIds.includes(p.id))" @change="selectedIds = ($event.target as HTMLInputElement).checked ? projectList.filter(p=>p.status==='待审核').map(p=>p.id) : []" /></th><th>项目名称</th><th>落地组织</th><th>AI+方向</th><th>AI+细分方向</th><th>业务领域</th><th>业务细分领域</th><th>PM</th><th>填报周期</th><th>填报价值（万元）</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="p in projectList" :key="p.id"><td v-if="section==='价值审核'"><input v-model="selectedIds" type="checkbox" :value="p.id" :disabled="p.status!=='待审核'" :aria-label="'选择 '+p.name" /></td><td>{{ p.name }}</td><td>{{ p.organization }}</td><td>{{ p.direction }}</td><td>{{ p.detail }}</td><td>{{ p.field }}</td><td>{{ businessSubdivision(p) }}</td><td>{{ p.pm }}</td><td>{{ p.reportPeriod || '2026年Q4' }}</td><td>{{ p.value }}</td><td><ValueStatusTag :status="section==='价值阅知'?(p.read?'已阅':'待阅'):p.status" /></td><td><button class="link" @click="openProjectDetails(p, $event)">查看详情</button><button v-if="section==='价值审核' && p.status==='待审核'" class="link" @click="openProject(p,'audit')">审核</button><button v-if="section==='价值审核' && p.status==='待审核'" class="link" @click="openProject(p,'countersign')">发起会签</button></td></tr><tr v-if="!projectList.length"><td :colspan="section==='价值审核'?12:11" class="empty">暂无匹配数据</td></tr></tbody></table></div>
      <div class="pager">共 {{ section==='价值收集'?taskList.length:projectList.length }} 条 · 每页 20 项 <button disabled>上一页</button><button class="page-active">1</button><button disabled>下一页</button></div>
    </template>
    </div>
    <div v-if="dialog" class="modal-backdrop" @click.self="dialog=''"><section class="modal" role="dialog" aria-modal="true"><header><strong>{{ dialog==='task'?(selectedTask?'编辑任务':'发起新任务'):dialog==='audit'?'价值审核':dialog==='countersign'?'发起会签':dialog==='delete'?'删除草稿':dialog==='stop'?'终止任务':dialog==='notify'?'知会':'催办' }}</strong><button class="close" aria-label="关闭" @click="dialog=''">×</button></header>
      <template v-if="dialog==='task'"><div class="steps">第 {{ wizardStep }} 步 · {{ ['基本信息','收集范围','发送预览'][wizardStep-1] }}</div><div v-if="wizardStep===1" class="form-grid"><label>任务名称 <em>*</em><input v-model="form.name" placeholder="请输入任务名称" /></label><label>填报年份 <em>*</em><select v-model="form.year"><option v-for="y in ['2024','2025','2026','2027','2028']" :key="y">{{ y }}</option></select></label><label>填报季度 <em>*</em><select v-model="form.quarter"><option v-for="q in ['Q1','Q2','Q3','Q4']" :key="q">{{ q }}</option></select></label><label>开始时间 <em>*</em><input v-model="form.start" type="date" /></label><label>结束时间 <em>*</em><input v-model="form.end" type="date" /></label><div class="wide"><span>填写内容设置</span><div class="choices"><label v-for="c in categories" :key="c"><input v-model="form.categories" type="checkbox" :value="c" /> {{ c }}</label></div></div><label class="wide">填报说明<textarea v-model="form.description" placeholder="请输入填报说明"></textarea></label></div><div v-else-if="wizardStep===2"><p>选择需要收集业务价值的项目（已选 {{ form.projects.length }} 个）</p><input v-model="scopeSearch" placeholder="搜索项目名称" aria-label="搜索项目范围" /><div class="project-options"><label v-for="p in allProjects.filter(p=>p.includes(scopeSearch))" :key="p"><input v-model="form.projects" type="checkbox" :value="p" /> {{ p }}</label></div></div><div v-else><p><b>任务名称：</b>{{ form.name }}</p><p><b>填报周期：</b>{{ form.year }}年{{ form.quarter }}</p><p><b>填报时间：</b>{{ form.start }} 至 {{ form.end }}</p><p><b>填写内容：</b>{{ form.categories.join('、') }}</p><p><b>收集项目：</b>{{ form.projects.join('、') || '未选择' }}</p></div><footer><button class="normal" @click="dialog=''">取消</button><button class="normal" :disabled="!form.name.trim() || !form.start || !form.end || form.start>form.end || !form.categories.length" @click="saveTask('草稿')">暂存</button><button v-if="wizardStep>1" class="normal" @click="wizardStep--">上一步</button><button v-if="wizardStep<3" class="primary" :disabled="wizardStep===1?(!form.name.trim()||!form.start||!form.end||form.start>form.end||!form.categories.length):!form.projects.length" @click="wizardStep++">下一步</button><button v-else class="primary" @click="saveTask('进行中')">确认发起</button></footer></template>
      <template v-else-if="dialog==='audit'"><p>审核 {{ selectedProject?.name || '所选 '+selectedIds.length+' 个项目' }} 的业务价值</p><label>审核意见<textarea v-model="note" placeholder="请输入审核意见"></textarea></label><footer><button class="normal" @click="dialog=''">取消</button><button class="normal" :disabled="!note.trim()" @click="audit('已退回')">退回</button><button class="primary" @click="audit('已审核')">审核通过</button></footer></template>
      <template v-else-if="dialog==='delete'||dialog==='stop'"><p>确定{{ dialog==='delete'?'删除该草稿':'终止该任务' }}？</p><footer><button class="normal" @click="dialog=''">取消</button><button class="primary" @click="dialog==='delete' ? (tasks=tasks.filter(t=>t.id!==selectedTask?.id),dialog='') : (taskDetail && (taskDetail.status='已终止'),dialog='')">确定</button></footer></template>
      <template v-else><p v-if="dialog==='notice'||dialog==='notify'" class="muted">此操作为本地演示，不会向他人发送消息。</p><p>{{ dialog==='countersign'?'选择会签人并填写说明':dialog==='notify'?'填写知会说明':'填写催办说明' }}</p><label v-if="dialog==='countersign'">会签人<input v-model="note" placeholder="请输入会签人" /></label><label v-else>说明<textarea v-model="note" placeholder="请输入说明"></textarea></label><footer><button class="normal" @click="dialog=''">取消</button><button class="primary" :disabled="dialog==='countersign' && !note.trim()" @click="dialog==='countersign' ? countersign() : dialog=''">确定</button></footer></template>
    </section></div>
  </div>
</template>

<style scoped>
.value-management{color:var(--text-hue-1,#303133);font-size:14px}.subnav,.status-tabs{display:flex;gap:24px;border-bottom:1px solid var(--divider-hue-2,#e1e4eb);overflow:auto}.subnav button,.status-tabs button{border:0;background:none;padding:12px 2px;color:var(--text-hue-2,#606266);white-space:nowrap;cursor:pointer}.subnav button.active,.status-tabs button.active{color:var(--color-primary-hue-6,#0081ff);font-weight:600;box-shadow:inset 0 -2px var(--color-primary-hue-6,#0081ff)}.toolbar,.filters{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:16px 0}.spacer{flex:1}.normal,.primary,.pager button{height:32px;border:1px solid var(--divider-hue-3,#d7dae0);border-radius:4px;padding:0 14px;background:#fff;cursor:pointer}.primary{background:var(--color-primary-hue-6,#0081ff);border-color:var(--color-primary-hue-6,#0081ff);color:white}.normal:disabled,.primary:disabled,.pager button:disabled{opacity:.45;cursor:not-allowed}.link{border:0;background:transparent;color:var(--color-primary-hue-6,#0081ff);cursor:pointer;padding:4px 6px;white-space:nowrap}.filters input,.filters select,.form-grid input,.form-grid select,textarea,.modal input:not([type=checkbox]){border:1px solid var(--divider-hue-3,#d7dae0);background:white;border-radius:4px;height:32px;padding:0 10px;color:inherit}.filters label{display:flex;align-items:center;gap:8px;color:var(--text-hue-2,#606266)}.table-wrap{width:100%;overflow:auto;border:1px solid var(--divider-hue-2,#e1e4eb);border-radius:4px;background:white}table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}th,td{padding:12px;border-bottom:1px solid var(--divider-hue-1,#f0f2f5);font-size:13px}th{background:var(--bg-card-hue-1,#f5f7fa);font-weight:600}tr:last-child td{border-bottom:0}.empty{text-align:center;padding:40px;color:var(--text-hue-3,#909399)}.pager{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:16px 0;color:var(--text-hue-2,#606266);font-size:12px}.pager .page-active{color:var(--color-primary-hue-6,#0081ff);border-color:var(--color-primary-hue-6,#0081ff)}.muted{color:var(--text-hue-3,#909399)}.summary{display:flex;gap:16px;margin:20px 0}.summary div{flex:1;padding:16px;background:var(--bg-card-hue-1,#f5f7fa);border-radius:4px}.summary b{display:block;font-size:24px;color:var(--color-primary-hue-6,#0081ff);margin-top:8px}.modal-backdrop{position:fixed;inset:0;background:#0007;display:flex;align-items:center;justify-content:center;z-index:1000;padding:20px}.modal{width:min(720px,100%);max-height:90vh;overflow:auto;background:white;border-radius:8px;padding:20px 24px;box-shadow:var(--box-shadow-base,0 4px 16px #0002)}.modal header{display:flex;align-items:center;justify-content:space-between;font-size:16px;border-bottom:1px solid #eee;padding-bottom:14px}.close{border:0;background:none;font-size:24px;cursor:pointer;color:#909399}.steps{padding:18px 0;color:var(--color-primary-hue-6,#0081ff);font-weight:600}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.form-grid label,.modal>label{display:flex;flex-direction:column;gap:6px}.wide{grid-column:1/-1}.choices,.project-options{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}.choices label,.project-options label{display:flex;flex-direction:row;align-items:center;gap:4px}.project-options{display:grid;grid-template-columns:1fr 1fr;max-height:300px;overflow:auto}textarea{height:80px;resize:vertical;padding:8px}.modal footer{display:flex;justify-content:flex-end;gap:8px;border-top:1px solid #eee;margin-top:24px;padding-top:16px}em{color:#bf2d1d;font-style:normal}@media(max-width:700px){.form-grid,.project-options{grid-template-columns:1fr}.wide{grid-column:auto}.summary{flex-wrap:wrap}.summary div{min-width:120px}}

.value-summary { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; padding:16px; margin:24px 0; background:var(--bg-hue-1,#fcfcfc); border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:8px; }
.summary-group { border:1px solid var(--divider-hue-2,#e1e4eb); border-top:4px solid var(--color-primary-hue-6,#0081ff); border-radius:6px; padding:16px; }
.summary-group-1 { border-top-color:var(--color-success-hue-7,#009c49); }.summary-group-2 { border-top-color:var(--color-warning-hue-7,#d99100); }
.summary-group h3 { margin:0 0 12px; }.summary-row { display:flex; justify-content:space-between; gap:8px; padding:8px 0; border-bottom:1px dashed var(--divider-hue-2,#e1e4eb); font-size:12px; }.summary-row:last-child { border:0; }.summary-row span,.detail-section-title small { color:var(--text-hue-2,#606266); }.summary-row strong { color:var(--text-hue-1,#303133); }.detail-section-title small { font-size:12px; font-weight:400; margin-left:8px; }
@media(max-width:900px) { .value-summary { grid-template-columns:1fr; } }
.value-management .filters input:focus,.value-management .filters select:focus,.form-grid input:not([type="checkbox"]):focus,.form-grid select:focus,.modal input:not([type="checkbox"]):focus,.modal select:focus,.modal textarea:focus { border-color:var(--color-primary-hue-6,#0081ff); outline:1px solid var(--color-primary-hue-6,#0081ff); outline-offset:0; }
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
  border-bottom: 1px solid var(--divider-hue-2, #e1e4eb);
}
.status-bar .status-tabs { flex: 1 1 auto; border-bottom: 0; }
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
.filter-grid label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
}
.filter-grid label span { flex: none; white-space: nowrap; }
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
.filter-action {
  grid-column: -2 / -1;
  justify-self: end;
  white-space: nowrap;
}
@container value-filters (max-width: 1079px) {
  .filters.filter-grid:not(.filter-grid--collection) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@container value-filters (max-width: 799px) {
  .filters.filter-grid:not(.filter-grid--collection) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container value-filters (max-width: 639px) {
  .filters.filter-grid--collection { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container value-filters (max-width: 519px) {
  .filters.filter-grid:not(.filter-grid--collection),
  .filters.filter-grid--collection { grid-template-columns: minmax(0, 1fr); }
}
@media(max-width:900px) { .date-range { flex-basis:100%; } }
</style>

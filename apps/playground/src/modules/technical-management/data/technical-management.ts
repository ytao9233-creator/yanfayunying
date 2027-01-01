import { reactive, watch } from 'vue'

export type ProjectStatus = '在研' | '企划' | '结题' | '取消'
export type TechnicalStatus = '开发' | '试用' | '交付'
export type HealthStatus = '正常' | '预警' | '异常'

export interface ProjectIndicator {
  name: string
  target: string
  current: string
  unit: string
}

export interface Project {
  id: string
  code: string
  name: string
  direction: string
  subDirection: string
  businessDomain: string
  businessSubDomain: string
  year: string
  start: string
  end: string
  status: ProjectStatus
  organization: string
  center: string
  pm: string
  pmo: string
  goal: string
  progress: number
  modules: string[]
  indicators: ProjectIndicator[]
}

export interface TechnicalIndicator {
  name: string
  target: string
  current: string
  previous: string
  unit: string
}

export interface CoreTechnology {
  id: string
  projectId: string
  name: string
  center: string
  department: string
  owner: string
  duty: string
  status: TechnicalStatus
  health: HealthStatus
  category: string
  principle: string
  algorithm: string
  data: string
  trainingCompute: string
  inferenceCompute: string
  indicators: TechnicalIndicator[]
  risk: string
}

const projectsSeed: Project[] = [
  {
    id: 'PRJ-2026-014',
    code: 'A0703260827008',
    name: 'ADM-06 CaV MDR缺陷智能检测',
    direction: 'AI+制造',
    subDirection: 'OLED 制造',
    businessDomain: '生产制造',
    businessSubDomain: 'AI 搬送调度',
    year: '2026',
    start: '2026-10-01',
    end: '2026-12-31',
    status: '在研',
    organization: 'AIoT CTO组织',
    center: 'AI中心',
    pm: '王磊',
    pmo: '赵敏',
    goal: '搭建 CaV MDR 缺陷智能检测系统，覆盖 AOI 检测与缺陷自动分级复判场景。',
    progress: 78,
    modules: ['缺陷检测', '缺陷分级', '复判管理'],
    indicators: [
      { name: '识别准确率', target: '≥99.5', current: '99.2', unit: '%' },
      { name: '误判率', target: '≤0.3', current: '0.4', unit: '%' },
    ],
  },
  {
    id: 'PRJ-2026-011',
    code: 'A0703260907003',
    name: 'B5-Cell 边缘检测项目',
    direction: 'AI+制造',
    subDirection: '边缘智能',
    businessDomain: '品质管理',
    businessSubDomain: '在线检测',
    year: '2026',
    start: '2026-09-01',
    end: '2027-03-31',
    status: '在研',
    organization: 'AIoT CTO组织',
    center: '工厂中心',
    pm: '李静',
    pmo: '周凯',
    goal: '将轻量模型部署到边缘设备，缩短缺陷识别链路。',
    progress: 52,
    modules: ['边缘推理', '模型压缩'],
    indicators: [{ name: '端侧时延', target: '≤120', current: '115', unit: 'ms' }],
  },
  {
    id: 'PRJ-2026-008',
    code: 'A0703260820005',
    name: '工艺问答知识库项目',
    direction: 'AI+运营',
    subDirection: '知识工程',
    businessDomain: '研发运营',
    businessSubDomain: '工艺知识服务',
    year: '2026',
    start: '2026-08-15',
    end: '2026-12-15',
    status: '企划',
    organization: '组织技术与产品中台',
    center: 'AI中心',
    pm: '陈晓东',
    pmo: '孙倩',
    goal: '沉淀工艺知识和问答能力，支持研发人员快速定位工艺信息。',
    progress: 24,
    modules: ['知识库', '问答服务'],
    indicators: [{ name: '问答命中率', target: '≥90', current: '—', unit: '%' }],
  },
  {
    id: 'PRJ-2025-032',
    code: 'A01-P2608060151',
    name: 'AOI 视觉检测升级项目',
    direction: 'AI+制造',
    subDirection: '视觉检测',
    businessDomain: '生产制造',
    businessSubDomain: 'AOI 检测',
    year: '2025',
    start: '2025-08-01',
    end: '2026-06-30',
    status: '结题',
    organization: 'AI+制造应用中心',
    center: '工厂中心',
    pm: '赵敏',
    pmo: '周凯',
    goal: '完成 AOI 视觉检测能力升级和产线部署。',
    progress: 100,
    modules: ['字符识别', '缺陷分类'],
    indicators: [{ name: '产线覆盖率', target: '100', current: '100', unit: '%' }],
  },
]

const technologiesSeed: CoreTechnology[] = [
  {
    id: 'TEC-001',
    projectId: 'PRJ-2026-014',
    name: '缺陷分割',
    center: 'AI中心',
    department: '质量技术部',
    owner: '史宝玉',
    duty: '张三',
    status: '交付',
    health: '正常',
    category: '智能算法',
    principle: '通过频域增强和像素级分割定位缺陷区域。',
    algorithm: 'YOLOv8-seg',
    data: '已标注缺陷样本 2.4 万条',
    trainingCompute: 'H20 × 5',
    inferenceCompute: 'A800 × 2',
    indicators: [
      { name: '分割召回率', target: '≥98', current: '97.6', previous: '96.8', unit: '%' },
    ],
    risk: '边缘样本仍需补充。',
  },
  {
    id: 'TEC-002',
    projectId: 'PRJ-2026-014',
    name: '字符识别',
    center: '工厂中心',
    department: '检测技术部',
    owner: '陈硕',
    duty: '李四',
    status: '交付',
    health: '正常',
    category: '小模型',
    principle: '轻量 OCR 识别字符并结合规则校验。',
    algorithm: 'PP-OCRv4',
    data: '字符样本 8,600 条',
    trainingCompute: 'H20 × 3',
    inferenceCompute: '边缘设备 × 4',
    indicators: [
      { name: '识别准确率', target: '≥99', current: '99.1', previous: '98.7', unit: '%' },
    ],
    risk: '暂无重点风险。',
  },
  {
    id: 'TEC-003',
    projectId: 'PRJ-2026-014',
    name: '归因算法',
    center: 'AI中心',
    department: '人工智能技术1部',
    owner: '陈硕',
    duty: '王五',
    status: '开发',
    health: '预警',
    category: '大模型',
    principle: '结合工艺参数和缺陷特征输出原因排序。',
    algorithm: 'Qwen2.5 + RAG',
    data: '工艺记录 1.2 万条',
    trainingCompute: 'A800 × 7',
    inferenceCompute: 'H20 × 2',
    indicators: [{ name: 'Top3 命中率', target: '≥85', current: '78', previous: '74', unit: '%' }],
    risk: '需补齐工艺语料和反馈闭环。',
  },
  {
    id: 'TEC-004',
    projectId: 'PRJ-2026-011',
    name: '边缘检测',
    center: '工厂中心',
    department: '检测技术部',
    owner: '王峣',
    duty: '赵六',
    status: '开发',
    health: '预警',
    category: '小模型',
    principle: '通过模型剪枝和量化降低端侧推理开销。',
    algorithm: 'YOLOv8n',
    data: '边缘缺陷样本 1.1 万条',
    trainingCompute: 'H20 × 2',
    inferenceCompute: '边缘设备 × 6',
    indicators: [{ name: '端侧时延', target: '≤120', current: '142', previous: '160', unit: 'ms' }],
    risk: '当前端侧时延仍超过目标。',
  },
  {
    id: 'TEC-005',
    projectId: 'PRJ-2026-008',
    name: '工艺问答',
    center: 'AI中心',
    department: '大数据技术2部',
    owner: '刘瀚文',
    duty: '孙七',
    status: '试用',
    health: '正常',
    category: '大模型',
    principle: '通过检索增强生成回答工艺问题。',
    algorithm: 'Qwen2.5 + RAG',
    data: '工艺文档 3,200 份',
    trainingCompute: 'A800 × 2',
    inferenceCompute: 'H20 × 1',
    indicators: [{ name: '问答命中率', target: '≥90', current: '88', previous: '83', unit: '%' }],
    risk: '需完善低频工艺文档。',
  },
  {
    id: 'TEC-006',
    projectId: 'PRJ-2025-032',
    name: '缺陷分类',
    center: '工厂中心',
    department: '检测技术部',
    owner: '陈硕',
    duty: '吴九',
    status: '交付',
    health: '正常',
    category: '智能算法',
    principle: '多标签分类头识别缺陷类型并输出置信度。',
    algorithm: 'ResNet50',
    data: '历史缺陷样本 4.8 万条',
    trainingCompute: 'H20 × 3',
    inferenceCompute: 'A800 × 2',
    indicators: [
      { name: '分类准确率', target: '≥98', current: '98.4', previous: '97.9', unit: '%' },
    ],
    risk: '暂无重点风险。',
  },
]

const PROJECTS_STORAGE_KEY = 'rd.technical-management.projects.v1'

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false
  const project = value as Partial<Project>
  return (
    typeof project.id === 'string' &&
    typeof project.name === 'string' &&
    typeof project.code === 'string' &&
    typeof project.status === 'string'
  )
}

function loadProjects(): Project[] {
  const fallback = projectsSeed.map((project) => ({
    ...project,
    modules: [...project.modules],
    indicators: project.indicators.map((indicator) => ({ ...indicator })),
  }))

  if (typeof window === 'undefined') return fallback

  try {
    const saved = window.localStorage.getItem(PROJECTS_STORAGE_KEY)
    if (!saved) return fallback
    const parsed: unknown = JSON.parse(saved)
    return Array.isArray(parsed) && parsed.every(isProject) ? parsed : fallback
  } catch {
    return fallback
  }
}

export const managementState = reactive({
  projects: loadProjects(),
  technologies: technologiesSeed,
})

watch(
  () => managementState.projects,
  (projects) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects))
    } catch {
      // Keep the in-memory mock usable if browser storage is unavailable.
    }
  },
  { deep: true }
)

export function projectById(id?: string) {
  return managementState.projects.find((item) => item.id === id)
}

export function technologyById(id?: string) {
  return managementState.technologies.find((item) => item.id === id)
}

export function projectTechnologies(projectId: string) {
  return managementState.technologies.filter((item) => item.projectId === projectId)
}

export function addProject(input: Pick<Project, 'name' | 'code' | 'organization' | 'status'>) {
  const id = `PRJ-${Date.now()}`
  const project: Project = {
    id,
    code: input.code || id,
    name: input.name,
    direction: 'AI+制造',
    subDirection: '待补充',
    businessDomain: '待补充',
    businessSubDomain: '待补充',
    year: String(new Date().getFullYear()),
    start: new Date().toISOString().slice(0, 10),
    end: '待定',
    status: input.status,
    organization: input.organization || '待补充',
    center: '待补充',
    pm: '待分配',
    pmo: '待分配',
    goal: '待补充项目目标',
    progress: 0,
    modules: [],
    indicators: [],
  }
  managementState.projects.unshift(project)
  return project
}

export function addTechnology(
  input: Pick<CoreTechnology, 'projectId' | 'name' | 'owner' | 'duty'>
) {
  const technology: CoreTechnology = {
    id: `TEC-${Date.now()}`,
    projectId: input.projectId,
    name: input.name,
    center: '待补充',
    department: '待补充',
    owner: input.owner || '待分配',
    duty: input.duty || '待分配',
    status: '开发',
    health: '正常',
    category: '待补充',
    principle: '待补充技术原理。',
    algorithm: '待补充',
    data: '待补充',
    trainingCompute: '待补充',
    inferenceCompute: '待补充',
    indicators: [],
    risk: '暂无风险信息。',
  }
  managementState.technologies.unshift(technology)
  return technology
}

import seed from './seed.json'

export interface AnnualGoal {
  id: string
  detail: string
  level: string
}
export interface TaskDescription {
  id: string
  name: string
  years: AnnualGoal[]
}
export interface LinkedProject {
  id: string
  name: string
  code: string
  status: string
  tag: string
}
export interface CenterTask {
  id: string
  name: string
  subtasks: TaskDescription[]
  projects: LinkedProject[]
}
export interface CenterGoal {
  id: string
  name: string
  level: string
  desc: string
  tasks: CenterTask[]
}
export interface MaintenanceData {
  goals: CenterGoal[]
}
export interface SortItem {
  kind: 'goal' | 'task' | 'subtask' | 'year'
  parent: string
  id: string
}

export const newId = () => crypto.randomUUID()
export const cloneData = (data: MaintenanceData): MaintenanceData =>
  JSON.parse(JSON.stringify(data))
export const currentYear = new Date().getFullYear()
const storageKey = (year: number) => `rd-operations:center-maintenance:ai-product:${year}:v1`

function record(value: unknown, location: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`${location}格式不正确`)
  return value as Record<string, unknown>
}
function list(value: unknown, location: string): unknown[] {
  if (!Array.isArray(value) || value.length > 500)
    throw new Error(`${location}必须是数组，且不能超过 500 项`)
  return value
}
function text(value: unknown, location: string): string {
  if (typeof value !== 'string' || value.length > 10000)
    throw new Error(`${location}必须是文本且不超过 10000 字`)
  return value
}
function level(value: unknown, values: string[], location: string) {
  const result = text(value, location)
  if (!values.includes(result)) throw new Error(`${location}仅支持${values.join('、')}`)
  return result
}

/** Accept the prototype's JSON format; regenerate IDs so imports cannot create duplicate Vue keys. */
export function parseMaintenance(value: unknown): MaintenanceData {
  const root = record(value, '文件')
  return {
    goals: list(root.goals, 'goals').map((item) => {
      const goal = record(item, '目标')
      return {
        id: newId(),
        name: text(goal.name, '目标名称'),
        desc: text(goal.desc, '目标描述'),
        level: level(goal.level, ['CTO级', '非CTO级'], '目标等级'),
        tasks: list(goal.tasks, 'tasks').map((item) => {
          const task = record(item, '任务')
          const subtasks = list(task.subtasks, 'subtasks')
          if (!subtasks.length) throw new Error('每个任务至少保留一条任务名称')
          return {
            id: newId(),
            name: text(task.name, '任务名称'),
            subtasks: subtasks.map((item) => {
              const sub = record(item, '任务描述')
              return {
                id: newId(),
                name: text(sub.name, '任务名称'),
                years: list(sub.years, 'years').map((item) => {
                  const year = record(item, '年度目标')
                  return {
                    id: newId(),
                    detail: text(year.detail, '年度目标详情'),
                    level: level(year.level, ['CTO级', '中心级', 'PM级'], '年度目标级别'),
                  }
                }),
              }
            }),
            projects: list(task.projects, 'projects').map((item) => {
              const project = record(item, '关联项目')
              return {
                id: newId(),
                name: text(project.name, '项目名称'),
                code: text(project.code, '项目编号'),
                status: text(project.status, '项目状态'),
                tag: text(project.tag, '项目阶段'),
              }
            }),
          }
        }),
      }
    }),
  }
}

export function loadData(year: number): { data: MaintenanceData; error?: string } {
  try {
    const saved = localStorage.getItem(storageKey(year))
    return {
      data: saved
        ? parseMaintenance(JSON.parse(saved))
        : year === currentYear
          ? parseMaintenance(seed)
          : { goals: [] },
    }
  } catch {
    return {
      data: year === currentYear ? parseMaintenance(seed) : { goals: [] },
      error: '本地数据暂时无法读取，已载入示例数据。请先导出备份后再保存。',
    }
  }
}
export function persistData(year: number, data: MaintenanceData) {
  localStorage.setItem(storageKey(year), JSON.stringify(data))
}
export const newDescription = (): TaskDescription => ({
  id: newId(),
  name: '任务描述1',
  years: [{ id: newId(), detail: '', level: 'PM级' }],
})
export const newTask = (): CenterTask => ({
  id: newId(),
  name: '新增任务',
  subtasks: [newDescription()],
  projects: [],
})
export const newGoal = (): CenterGoal => ({
  id: newId(),
  name: '新增目标',
  level: '非CTO级',
  desc: '',
  tasks: [],
})

export function reorder<T extends { id: string }>(items: T[], from: string, to: string) {
  const start = items.findIndex((item) => item.id === from)
  const end = items.findIndex((item) => item.id === to)
  if (start < 0 || end < 0 || start === end) return
  items.splice(end, 0, items.splice(start, 1)[0])
}
export function templateData(): MaintenanceData {
  const goal = newGoal()
  goal.name = '目标名称'
  goal.desc = '目标描述'
  const task = newTask()
  task.subtasks[0].name = '任务名称'
  task.subtasks[0].years[0].detail = '年度目标详情'
  goal.tasks.push(task)
  return { goals: [goal] }
}
export function downloadData(data: MaintenanceData, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

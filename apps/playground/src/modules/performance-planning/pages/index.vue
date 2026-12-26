<script setup lang="ts">
import SpecSelect from '#/components/SpecSelect.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Tag as TinyTag } from '@opentiny/vue'
import { IconChevronDown } from '@opentiny/vue-icon'
import PlanningTable from '../components/PlanningTable.vue'
import {
  ATTACHMENT_HINT,
  createPlanningData,
  cumulativeRate,
  cumulativeText,
  displayMonths,
  MANAGEMENT_CATEGORIES,
  MANAGEMENT_DECISIONS,
  MANAGEMENT_MAJORS,
  MANAGEMENT_NOTE,
  METRICS,
  MONTHS,
  monthRate,
  nextMeetingMonth,
  QUARTER_MONTHS,
  QUARTERS,
  quarterOfForward,
  type ManagementMajor,
  type Metric,
  type PlanningData,
  type PlanningFile,
  type PlanningTask,
  type Quarter,
} from '../data/goals'

const YEAR = 2026
const DESIGN_CANVAS_WIDTH = 1280
const MANAGEMENT_TASK = '管理事项'
const MANAGEMENT_STORAGE_KEY = 'performance-planning-management-v2'
const GOALS_STORAGE_KEY = 'performance-planning-goals-v3'
const SYNC_CHANNEL = 'performance-planning-sync'
const MAX_FILE_BYTES = 4 * 1024 * 1024
const FILE_ALERT = '未持久化保存（文件较大），仅本次会话内存中可用。'
const ChevronDownIcon = IconChevronDown()

type ManagementRow = {
  majorCategory: ManagementMajor
  category: string
  decision: string
  name: string
  description: string
}

type ManagementMeta = {
  note: string
  files: PlanningFile[]
  hidePage: boolean
}

type TargetSection = 'quarter' | 'month'

const data = reactive<PlanningData>(createPlanningData())
const centers = Object.keys(data)
function seedManagementRow(major: ManagementMajor, category: string, decision: string): ManagementRow {
  return { majorCategory: major, category, decision, name: '', description: '' }
}

const managementRows = reactive<Record<string, ManagementRow[]>>(
  Object.fromEntries(
    centers.map((center) => [
      center,
      [
        seedManagementRow('阶段任务', 'CXO交办', '知悉'),
        seedManagementRow('业务规划', '业务联动', '知悉'),
        seedManagementRow('业务规划', '业务提案', '决策'),
      ],
    ])
  ) as Record<string, ManagementRow[]>
)
const managementMeta = reactive<Record<string, ManagementMeta>>(
  Object.fromEntries(centers.map((center) => [center, { note: '', files: [], hidePage: false }])) as Record<
    string,
    ManagementMeta
  >
)

const centerIndex = ref(0)
const taskIndex = ref(0)
const initialMonth = new Date().getMonth() + 1
const month = ref(initialMonth)
const quarterColumnWidths = ref<number[]>([])
const showPeriodDialog = ref(true)
const showCoverPage = ref(false)
const showDepartmentTransition = ref(false)
const pendingTransitionDirection = ref<'left' | 'right' | 'up' | 'down' | null>(null)
const selectedYear = ref(YEAR)
const selectedMonth = ref(month.value)
const openPeriodMenu = ref<'year' | 'month' | null>(null)
const isEditing = ref(false)
const isAnnualCollapsed = ref(false)
const isDecisionCollapsed = ref(false)
const isAttachCollapsed = ref(false)
const isFullscreen = ref(false)
const savedHint = ref(false)
const transitionVisible = ref(false)
const transitionTitle = ref('')
const transitionSubtitle = ref('')
const pageRoot = ref<HTMLElement | null>(null)
const pageCanvas = ref<HTMLElement | null>(null)
const canvasScaleX = ref(1)
const canvasScaleY = ref(1)
const presentationScale = ref(1)

let snapshot: {
  data: PlanningData
  managementRows: Record<string, ManagementRow[]>
  managementMeta: Record<string, ManagementMeta>
} | null = null
let transitionTimer: ReturnType<typeof setTimeout> | undefined
let canvasObserver: ResizeObserver | undefined
let fullscreenCollapseSnapshot: { annual: boolean; decision: boolean } | null = null

const featureSettingsOpen = ref(false)
const pinnedTask = ref('任务一')
const selectedQuarter = ref<Quarter>(quarterOfForward(nextMeetingMonth(initialMonth)))
const achieveMonth = ref(initialMonth)
const openSwitch = ref<'center' | 'task' | null>(null)
const splashCenter = ref('')
const noteDialogOpen = ref(false)
const noteMode = ref<'quarter' | 'mgt' | null>(null)
const noteBody = ref<HTMLElement | null>(null)
const targetDialogOpen = ref(false)
const targetTitle = ref('')
const targetSum = ref<HTMLElement | null>(null)
const targetMore = ref<HTMLElement | null>(null)
const targetDraft = ref<{ section: TargetSection; metric: Metric; month: number | null; col: number } | null>(null)
const morePop = ref<{ html: string; left: number; top: number } | null>(null)
const bubble = ref<{ text: string; left: number; top: number; below: boolean } | null>(null)
const attachmentError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const pendingFileCtx = ref<'task' | 'mgt' | null>(null)
let syncChannel: BroadcastChannel | null = null

const currentCenter = computed(() => centers[centerIndex.value])

function taskIsVisible(task: PlanningTask) {
  if (isEditing.value) return true
  if (task.hidePage) return false
  return true
}

function visibleNames(center: string) {
  return Object.keys(data[center]).filter((name) => taskIsVisible(data[center][name]))
}

const taskNames = computed(() => [...visibleNames(currentCenter.value), ...(isEditing.value || !managementMeta[currentCenter.value].hidePage ? [MANAGEMENT_TASK] : [])])
const isManagementTask = computed(() => taskNames.value[taskIndex.value] === MANAGEMENT_TASK)
const currentManagementRows = computed(() => managementRows[currentCenter.value])
const currentMeta = computed(() => managementMeta[currentCenter.value])
const currentTask = computed(() => {
  const visible = visibleNames(currentCenter.value)
  const fallback = Object.keys(data[currentCenter.value])[0]
  const name = visible[Math.min(taskIndex.value, Math.max(visible.length - 1, 0))] ?? fallback
  return data[currentCenter.value][name]
})
const barTitle = computed(() => (!taskNames.value.length ? '暂无显示页面' : isManagementTask.value ? MANAGEMENT_TASK : currentTask.value.title))
const focusMonth = computed(() => nextMeetingMonth(month.value))
const months = computed(() => displayMonths(selectedQuarter.value, month.value))
const globalTasks = computed(() => {
  const list: { center: string; task: string }[] = []
  centers.forEach((center) => {
    visibleNames(center).forEach((task) => list.push({ center, task }))
    if (isEditing.value || !managementMeta[center].hidePage) list.push({ center, task: MANAGEMENT_TASK })
  })
  return list
})
const globalTaskPosition = computed(() => {
  const name = isManagementTask.value ? MANAGEMENT_TASK : currentTask.value.name
  const index = globalTasks.value.findIndex((item) => item.center === currentCenter.value && item.task === name)
  return index < 0 ? 1 : index + 1
})
const showManagementEmpty = computed(
  () => !isEditing.value && currentManagementRows.value.length === 0 && isFullscreen.value
)
const splashTaskCount = computed(() => Object.keys(data[splashCenter.value || currentCenter.value] ?? {}).length)
const visibleQuarterMetrics = computed(() =>
  METRICS.map((metric, index) => ({ metric, index })).filter(
    (item) => isEditing.value || !currentTask.value.hideRows[item.index]
  )
)

function toPercent(text: string) {
  const value = Number.parseInt(text, 10)
  return Number.isNaN(value) ? null : value
}

/** 达成率两档：未到 100% 橙黄，达到 100% 蓝色 */
function rateLevel(value: number | null) {
  if (value == null) return ''
  if (value >= 100) return 'is-reached'
  return 'is-behind'
}

const achieveRows = computed(() =>
  METRICS.map((metric) => {
    const task = currentTask.value
    const rate = monthRate(task, metric, achieveMonth.value)
    const cumRate = cumulativeRate(task, metric, achieveMonth.value)
    return {
      metric,
      rate,
      rateValue: toPercent(rate),
      cum: cumulativeText(task, metric, achieveMonth.value),
      cumRate,
      cumRateValue: toPercent(cumRate),
    }
  })
)

const showAnnualColumn = ref(true)

function periodWidths(count: number, selectedIndex: number, includeAnnual: boolean) {
  const weights = Array.from({ length: count }, (_, index) => (index === selectedIndex ? 2.8 : 1))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  const periodShare = includeAnnual ? 64 : 82
  const head = includeAnnual ? [18, 18] : [18]
  return [...head, ...weights.map((weight) => (weight / total) * periodShare)]
}

const quarterColumnWeights = computed(() =>
  periodWidths(QUARTERS.length, QUARTERS.indexOf(selectedQuarter.value), showAnnualColumn.value)
)
const monthColumnWeights = computed(() => {
  const periodShare = showAnnualColumn.value ? 64 : 82
  const head = showAnnualColumn.value ? [18, 18] : [18]
  return [...head, ...months.value.map(() => periodShare / months.value.length)]
})

function quarterColumnClass(quarter: Quarter) {
  return quarter === selectedQuarter.value ? { 'is-selected': true } : {}
}

function monthColumnClass(itemMonth: number) {
  return {
    'is-selected': itemMonth === achieveMonth.value,
    'is-emphasis': itemMonth === focusMonth.value,
  }
}

watch(taskNames, (names) => {
  const index = names.indexOf(pinnedTask.value)
  taskIndex.value = index < 0 ? 0 : index
  pinnedTask.value = names[taskIndex.value] ?? pinnedTask.value
})

const yearOptions = [YEAR - 1, YEAR, YEAR + 1]
const formatDate = (date: Date) => {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}
const coverDate = ref(formatDate(new Date()))

function applyMeetingDefault() {
  achieveMonth.value = month.value
  selectedQuarter.value = quarterOfForward(focusMonth.value)
}

function confirmPeriod() {
  month.value = selectedMonth.value
  applyMeetingDefault()
  openPeriodMenu.value = null
  showPeriodDialog.value = false
  showCoverPage.value = true
}

function enterPlanning() {
  showCoverPage.value = false
  showDepartmentTransition.value = false
  openPeriodMenu.value = null
}

function togglePeriodMenu(menu: 'year' | 'month') {
  openPeriodMenu.value = openPeriodMenu.value === menu ? null : menu
}

function selectPeriod(menu: 'year' | 'month', value: number) {
  if (menu === 'year') selectedYear.value = value
  else selectedMonth.value = value
  openPeriodMenu.value = null
}

function showSplash(center: string) {
  splashCenter.value = center
  showDepartmentTransition.value = true
}

function dismissSplash() {
  showDepartmentTransition.value = false
}

function selectCenter(center: string) {
  openSwitch.value = null
  if (center === currentCenter.value) return
  centerIndex.value = centers.indexOf(center)
  pinnedTask.value = visibleNames(center)[0] ?? MANAGEMENT_TASK
  taskIndex.value = 0
  applyMeetingDefault()
  showSplash(center)
}

function selectTask(name: string) {
  openSwitch.value = null
  if (name === pinnedTask.value && taskNames.value[taskIndex.value] === name) return
  pinnedTask.value = name
  taskIndex.value = Math.max(0, taskNames.value.indexOf(name))
  applyMeetingDefault()
}

function goCenter(delta: number) {
  const next = centers[(centerIndex.value + delta + centers.length) % centers.length]
  selectCenter(next)
}

function goTask(delta: number) {
  const list = globalTasks.value
  if (!list.length) return
  const current = Math.max(0, globalTaskPosition.value - 1)
  const item = list[(current + delta + list.length) % list.length]
  const centerChanged = item.center !== currentCenter.value
  centerIndex.value = centers.indexOf(item.center)
  pinnedTask.value = item.task
  taskIndex.value = Math.max(0, taskNames.value.indexOf(item.task))
  applyMeetingDefault()
  if (centerChanged) showSplash(item.center)
}

function setQuarter(quarter: Quarter) {
  selectedQuarter.value = quarter
  if (!QUARTER_MONTHS[quarter].includes(achieveMonth.value)) {
    achieveMonth.value = QUARTER_MONTHS[quarter][0]
  }
}

function setAchieveMonth(value: number) {
  achieveMonth.value = value
}

function addManagementRow() {
  if (!isEditing.value) return
  currentManagementRows.value.push(seedManagementRow('阶段任务', 'CXO交办', '知悉'))
}

function removeManagementRow(index: number) {
  if (!isEditing.value) return
  currentManagementRows.value.splice(index, 1)
}

function categoryOptions(major: ManagementMajor) {
  return MANAGEMENT_CATEGORIES[major] ?? MANAGEMENT_CATEGORIES['阶段任务']
}

function onMajorChange(row: ManagementRow) {
  const options = categoryOptions(row.majorCategory)
  if (!options.includes(row.category as (typeof options)[number])) row.category = options[0]
}

function normalizeMajor(value: string): ManagementMajor {
  if (value === '业务规划' || value === '其他' || value === '阶段任务') return value
  if (value === '阶段性任务') return '阶段任务'
  return '阶段任务'
}

function loadManagementRows() {
  const saved = readStorage<{
    rows: Record<string, ManagementRow[]>
    meta: Record<string, ManagementMeta>
  }>(MANAGEMENT_STORAGE_KEY)
  if (!saved?.rows) return
  centers.forEach((center) => {
    const rows = saved.rows[center]
    if (!Array.isArray(rows)) return
    managementRows[center].splice(
      0,
      managementRows[center].length,
      ...rows.map((row) => {
        const major = normalizeMajor(row.majorCategory)
        const options = categoryOptions(major)
        const category = options.includes(row.category as (typeof options)[number]) ? row.category : options[0]
        const decision = MANAGEMENT_DECISIONS.includes(row.decision as (typeof MANAGEMENT_DECISIONS)[number])
          ? row.decision
          : '知悉'
        return {
          majorCategory: major,
          category,
          decision,
          name: row.name ?? '',
          description: row.description ?? '',
        }
      })
    )
    const meta = saved.meta?.[center]
    managementMeta[center].note = meta?.note ?? ''
    managementMeta[center].files = Array.isArray(meta?.files) ? meta.files : []
    managementMeta[center].hidePage = Boolean(meta?.hidePage)
  })
}

function saveManagementRows() {
  writeStorage(MANAGEMENT_STORAGE_KEY, {
    rows: managementRows,
    meta: managementMeta,
  })
}

function startEdit() {
  snapshot = {
    data: JSON.parse(JSON.stringify(data)),
    managementRows: JSON.parse(JSON.stringify(managementRows)),
    managementMeta: JSON.parse(JSON.stringify(managementMeta)),
  }
  savedHint.value = false
  isAnnualCollapsed.value = false
  isDecisionCollapsed.value = false
  isEditing.value = true
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

function toggleAttachSection() {
  isAttachCollapsed.value = !isAttachCollapsed.value
}

function updateManagementCell(row: ManagementRow, field: 'name' | 'description', event: Event) {
  row[field] = (event.currentTarget as HTMLElement).innerHTML
}

function cancelEdit() {
  if (snapshot) {
    Object.assign(data, JSON.parse(JSON.stringify(snapshot.data)))
    centers.forEach((center) => {
      managementRows[center].splice(
        0,
        managementRows[center].length,
        ...snapshot!.managementRows[center].map((row) => ({ ...row }))
      )
      managementMeta[center].note = snapshot!.managementMeta[center].note
      managementMeta[center].files = snapshot!.managementMeta[center].files.map((file) => ({ ...file }))
      managementMeta[center].hidePage = snapshot!.managementMeta[center].hidePage
    })
  }
  snapshot = null
  isEditing.value = false
}

function saveEdit() {
  saveGoals()
  saveManagementRows()
  snapshot = null
  isEditing.value = false
  savedHint.value = true
  broadcastSync('goals')
  broadcastSync('management')
  window.setTimeout(() => {
    savedHint.value = false
  }, 1200)
}

function restoreSample() {
  if (!isEditing.value) return
  const fresh = createPlanningData()
  centers.forEach((center) => {
    Object.keys(data[center]).forEach((name) => {
      Object.assign(data[center][name], JSON.parse(JSON.stringify(fresh[center][name])))
    })
    managementRows[center].splice(
      0,
      managementRows[center].length,
      seedManagementRow('阶段任务', 'CXO交办', '知悉'),
      seedManagementRow('业务规划', '业务联动', '知悉'),
      seedManagementRow('业务规划', '业务提案', '决策')
    )
    managementMeta[center].note = ''
    managementMeta[center].files = []
    managementMeta[center].hidePage = false
  })
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else if (isFullscreen.value) {
      syncFullscreen()
      return
    } else {
      await document.documentElement.requestFullscreen()
    }
  } catch {
    /* 浏览器拒绝全屏时保持当前状态 */
  }
  syncFullscreen()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (noteDialogOpen.value) noteDialogOpen.value = false
    if (targetDialogOpen.value) targetDialogOpen.value = false
    morePop.value = null
    bubble.value = null
    openSwitch.value = null
  }
  const target = event.target as HTMLElement | null
  if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
  if (showDepartmentTransition.value) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      dismissSplash()
    }
    return
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goCenter(-1)
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    goCenter(1)
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    goTask(-1)
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    goTask(1)
  }
}

function syncFullscreen() {
  const enabled = Boolean(document.fullscreenElement)
  if (enabled && !isFullscreen.value) {
    fullscreenCollapseSnapshot = {
      annual: isAnnualCollapsed.value,
      decision: isDecisionCollapsed.value,
    }
    isAnnualCollapsed.value = true
    isDecisionCollapsed.value = true
  } else if (!enabled && isFullscreen.value && fullscreenCollapseSnapshot) {
    isAnnualCollapsed.value = fullscreenCollapseSnapshot.annual
    isDecisionCollapsed.value = fullscreenCollapseSnapshot.decision
    fullscreenCollapseSnapshot = null
  }
  isFullscreen.value = enabled
  window.dispatchEvent(
    new CustomEvent('boe:presentation-mode', { detail: { enabled } })
  )
  void nextTick(syncCanvasScale)
}

function syncCanvasScale() {
  const root = pageRoot.value
  const canvas = pageCanvas.value
  if (!root || !canvas || root.clientWidth <= 0 || root.clientHeight <= 0) return

  if (!isFullscreen.value) {
    canvas.style.minHeight = ''
    canvas.style.height = ''
    canvasScaleX.value = 1
    canvasScaleY.value = 1
    presentationScale.value = 1
    return
  }

  const sideMargin = 16
  const availableWidth = Math.max(0, root.clientWidth - sideMargin * 2)
  const availableHeight = Math.max(0, root.clientHeight - sideMargin * 2)
  const scale = availableWidth / DESIGN_CANVAS_WIDTH
  const designHeight = availableHeight / scale
  canvas.style.minHeight = '0px'
  canvas.style.height = `${designHeight}px`
  canvasScaleX.value = scale
  canvasScaleY.value = scale
  presentationScale.value = scale
}

function readStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 浏览器禁用本地存储时不影响当前页面使用 */
  }
}

function broadcastSync(kind: 'goals' | 'management') {
  syncChannel?.postMessage({ kind })
}

function loadGoals() {
  const saved = readStorage<PlanningData>(GOALS_STORAGE_KEY)
  if (!saved) return
  centers.forEach((center) => {
    Object.keys(data[center]).forEach((name) => {
      const next = saved[center]?.[name]
      if (!next?.annual || !next.quarter || !next.target || !next.real) return
      const task = data[center][name]
      task.focus = next.focus || task.focus
      task.cto = next.cto === '非CTO级' || next.cto === 'CTO级' ? next.cto : 'CTO级'
      task.hidePage = Boolean(next.hidePage)
      task.hideRows = Array.isArray(next.hideRows) ? next.hideRows.slice(0, 3) : [false, false, false]
      while (task.hideRows.length < 3) task.hideRows.push(false)
      task.qNote = next.qNote ?? ''
      task.files = Array.isArray(next.files) ? next.files : []
      task.detail = next.detail ?? task.detail
      task.annual = next.annual
      task.quarter = next.quarter
      task.target = next.target
      task.real = next.real
      task.gap = next.gap ?? task.gap
      task.plan = next.plan ?? task.plan
      task.decision = next.decision ?? ''
    })
  })
}

function saveGoals() {
  const write = () => {
    window.localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(data))
    window.localStorage.setItem(
      MANAGEMENT_STORAGE_KEY,
      JSON.stringify({ rows: managementRows, meta: managementMeta })
    )
  }
  try {
    write()
  } catch {
    centers.forEach((center) => {
      Object.values(data[center]).forEach((task) => task.files.forEach((file) => { file.dataUrl = '' }))
      managementMeta[center].files.forEach((file) => { file.dataUrl = '' })
    })
    try { write() } catch { /* 超出本地存储上限时只保留当前页数据 */ }
  }
}

function cleanHtml(value: string) {
  return value.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').trim()
}

function formatRich(command: string, value?: string) {
  document.execCommand(command, false, value ?? undefined)
}

function openNote(mode: 'quarter' | 'mgt') {
  if (!isEditing.value) return
  noteMode.value = mode
  noteDialogOpen.value = true
  morePop.value = null
  bubble.value = null
  const html = mode === 'mgt' ? currentMeta.value.note : currentTask.value.qNote
  void nextTick(() => {
    if (noteBody.value) noteBody.value.innerHTML = html
  })
}

function saveNoteDialog() {
  const html = cleanHtml(noteBody.value?.innerHTML ?? '')
  if (noteMode.value === 'mgt') currentMeta.value.note = html
  else if (!isManagementTask.value) currentTask.value.qNote = html
  noteDialogOpen.value = false
}

function plainText(value: string) {
  return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim()
}

function hasTargetInfo(section: TargetSection, metric: Metric, itemMonth: number | null, col: number) {
  const task = currentTask.value
  const summary = section === 'quarter'
    ? task.quarter[metric][col]
    : task.target[metric][itemMonth ?? 1]
  const detail = section === 'quarter'
    ? task.detail.quarter[metric][col]
    : task.detail.month[metric][itemMonth ?? 1]
  return Boolean(plainText(summary) || plainText(detail))
}

function placeNear(anchor: HTMLElement, width: number, height: number, preferBelow: boolean) {
  const rect = anchor.getBoundingClientRect()
  let top = preferBelow ? rect.bottom + 8 : rect.top - height - 8
  let below = false
  if (top < 8) {
    top = rect.bottom + 8
    below = true
  }
  if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 8)
  const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))
  return { left, top, below }
}

function openTarget(event: MouseEvent, section: TargetSection, metric: Metric, itemMonth: number | null, col: number) {
  const anchor = event.currentTarget as HTMLElement
  const task = currentTask.value
  const summary = section === 'quarter' ? task.quarter[metric][col] : task.target[metric][itemMonth ?? 1]
  const detail = section === 'quarter' ? task.detail.quarter[metric][col] : task.detail.month[metric][itemMonth ?? 1]
  if (isEditing.value) {
    targetDraft.value = { section, metric, month: itemMonth, col }
    targetTitle.value = section === 'quarter'
      ? `编辑季度目标 · ${metric} · ${QUARTERS[col]}`
      : `编辑${MONTHS[(itemMonth ?? 1) - 1]}目标 · ${metric}`
    targetDialogOpen.value = true
    morePop.value = null
    bubble.value = null
    void nextTick(() => {
      if (targetSum.value) targetSum.value.innerHTML = summary || ''
      if (targetMore.value) targetMore.value.innerHTML = detail || ''
    })
    return
  }
  if (section === 'quarter') {
    const place = placeNear(anchor, 280, 140, true)
    morePop.value = {
      html: detail || '<span class="is-empty">（无更多信息）</span>',
      left: place.left,
      top: place.top,
    }
    bubble.value = null
    return
  }
  const text = plainText(detail || '')
  const place = placeNear(anchor, 260, 72, false)
  bubble.value = { text: text || '（无更多信息）', left: place.left, top: place.top, below: place.below }
  morePop.value = null
}

function saveTargetDialog() {
  const draft = targetDraft.value
  if (!draft) {
    targetDialogOpen.value = false
    return
  }
  const summary = cleanHtml(targetSum.value?.innerHTML ?? '')
  const detail = cleanHtml(targetMore.value?.innerHTML ?? '')
  const task = currentTask.value
  if (draft.section === 'quarter') {
    task.quarter[draft.metric][draft.col] = summary
    task.detail.quarter[draft.metric][draft.col] = detail
  } else if (draft.month) {
    task.target[draft.metric][draft.month] = summary
    task.detail.month[draft.metric][draft.month] = detail
  }
  targetDialogOpen.value = false
}

function readPlanningFile(file: File) {
  return new Promise<PlanningFile>((resolve) => {
    const record: PlanningFile = {
      name: file.name,
      type: file.type,
      size: file.size,
      lastModified: file.lastModified,
      dataUrl: '',
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      resolve(record)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      record.dataUrl = String(reader.result || '')
      resolve(record)
    }
    reader.onerror = () => resolve(record)
    reader.readAsDataURL(file)
  })
}

function openFilePicker(ctx: 'task' | 'mgt') {
  if (ctx === 'mgt' && !isEditing.value) return
  pendingFileCtx.value = ctx
  attachmentError.value = ''
  fileInput.value?.click()
}

async function addAttachments(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  const ctx = pendingFileCtx.value
  input.value = ''
  if (!ctx || !files.length) return
  const bucket = ctx === 'mgt' ? currentMeta.value.files : currentTask.value.files
  for (const file of files) bucket.push(await readPlanningFile(file))
  if (!isEditing.value) {
    saveGoals()
    broadcastSync(ctx === 'mgt' ? 'management' : 'goals')
  }
}

function removeStoredFile(ctx: 'task' | 'mgt', index: number) {
  const bucket = ctx === 'mgt' ? currentMeta.value.files : currentTask.value.files
  bucket.splice(index, 1)
  if (!isEditing.value) {
    saveGoals()
    broadcastSync(ctx === 'mgt' ? 'management' : 'goals')
  }
}

function openStoredFile(file: PlanningFile) {
  if (file.dataUrl) {
    attachmentError.value = ''
    const opened = window.open(file.dataUrl, '_blank')
    if (!opened) window.location.href = file.dataUrl
    return
  }
  attachmentError.value = `附件「${file.name}」${FILE_ALERT}`
}

function onDocumentClick(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  if (!target.closest('.feature-settings')) featureSettingsOpen.value = false
  if (!target.closest('.switch-wrap')) openSwitch.value = null
  if (!target.closest('.more-pop') && !target.closest('.target-summary')) morePop.value = null
  if (!target.closest('.goal-bubble') && !target.closest('.target-summary')) bubble.value = null
}

onMounted(() => {
  loadGoals()
  loadManagementRows()
  syncChannel = new BroadcastChannel(SYNC_CHANNEL)
  syncChannel.onmessage = (event: MessageEvent<{ kind?: string }>) => {
    const kind = event.data?.kind
    if (kind === 'goals') loadGoals()
    if (kind === 'management') loadManagementRows()
  }
  window.addEventListener('keydown', handleKeydown)
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('fullscreenchange', syncFullscreen)
  syncFullscreen()
  canvasObserver = new ResizeObserver(() => {
    syncCanvasScale()
  })
  if (pageRoot.value) canvasObserver.observe(pageRoot.value)
  if (pageCanvas.value) canvasObserver.observe(pageCanvas.value)
  syncCanvasScale()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.dispatchEvent(new CustomEvent('boe:presentation-mode', { detail: { enabled: false } }))
  canvasObserver?.disconnect()
  syncChannel?.close()
  if (transitionTimer) clearTimeout(transitionTimer)
})
</script>

<template>
  <div
    ref="pageRoot"
    class="performance-planning-page"
    :class="{ 'is-presentation-mode': isFullscreen }"
  >
  <div
    v-if="showPeriodDialog"
    class="period-mask"
    role="dialog"
    aria-modal="true"
    @click="openPeriodMenu = null"
  >
    <section class="period-dialog" @click.stop>
      <h2>请选择要查看的年月</h2>
      <div class="period-fields">
        <label class="period-field">
          <span>年份</span>
          <div class="period-select-wrap">
            <button
              type="button"
              class="period-select"
              :aria-expanded="openPeriodMenu === 'year'"
              @click="togglePeriodMenu('year')"
            >
              <span>{{ selectedYear }}年</span>
              <span class="period-select-arrow" aria-hidden="true"></span>
            </button>
            <div v-if="openPeriodMenu === 'year'" class="period-options">
              <button
                v-for="year in yearOptions"
                :key="year"
                type="button"
                class="period-option"
                :class="{ 'period-option--selected': selectedYear === year }"
                @click="selectPeriod('year', year)"
              >
                {{ year }}年
              </button>
            </div>
          </div>
        </label>
        <label class="period-field">
          <span>月份</span>
          <div class="period-select-wrap">
            <button
              type="button"
              class="period-select"
              :aria-expanded="openPeriodMenu === 'month'"
              @click="togglePeriodMenu('month')"
            >
              <span>{{ MONTHS[selectedMonth - 1] }}</span>
              <span class="period-select-arrow" aria-hidden="true"></span>
            </button>
            <div v-if="openPeriodMenu === 'month'" class="period-options">
              <button
                v-for="(label, index) in MONTHS"
                :key="label"
                type="button"
                class="period-option"
                :class="{ 'period-option--selected': selectedMonth === index + 1 }"
                @click="selectPeriod('month', index + 1)"
              >
                {{ label }}
              </button>
            </div>
          </div>
        </label>
      </div>
      <div class="period-actions">
        <button type="button" class="period-confirm" @click="confirmPeriod">确认进入</button>
      </div>
    </section>
  </div>

  <div v-if="showCoverPage" class="cover-mask">
    <section class="cover-page" aria-label="业绩目标规划封面">
      <div class="cover-page-topline">
        <span class="cover-brand">BOE</span>
        <span class="cover-confidential">中密</span>
      </div>
      <div class="cover-page-main">
        <h1>
          <span>AIoT CTO组织</span>
          <span class="cover-title-select-wrap">
            <button
              type="button"
              class="cover-title-highlight cover-title-select"
              :aria-expanded="openPeriodMenu === 'year'"
              @click="togglePeriodMenu('year')"
            >
              {{ selectedYear }}年
              <span class="cover-title-select-arrow" aria-hidden="true"></span>
            </button>
            <div v-if="openPeriodMenu === 'year'" class="period-options">
              <button
                v-for="year in yearOptions"
                :key="year"
                type="button"
                class="period-option"
                :class="{ 'period-option--selected': selectedYear === year }"
                @click="selectPeriod('year', year)"
              >
                {{ year }}年
              </button>
            </div>
          </span>
          <span class="cover-title-select-wrap">
            <button
              type="button"
              class="cover-title-highlight cover-title-select"
              :aria-expanded="openPeriodMenu === 'month'"
              @click="togglePeriodMenu('month')"
            >
              {{ MONTHS[selectedMonth - 1] }}
              <span class="cover-title-select-arrow" aria-hidden="true"></span>
            </button>
            <div v-if="openPeriodMenu === 'month'" class="period-options">
              <button
                v-for="(label, index) in MONTHS"
                :key="label"
                type="button"
                class="period-option"
                :class="{ 'period-option--selected': selectedMonth === index + 1 }"
                @click="selectPeriod('month', index + 1)"
              >
                {{ label }}
              </button>
            </div>
          </span>
          <span>运营会</span>
        </h1>
        <div class="cover-date">
          <input
            v-model="coverDate"
            class="cover-date-input"
            aria-label="日期"
            type="text"
          />
        </div>
        <button type="button" class="cover-next" @click="enterPlanning">下一步</button>
      </div>
    </section>
  </div>

  <div v-if="showDepartmentTransition" class="department-transition" aria-label="中心切换" @click="dismissSplash">
    <section class="department-transition-card">
      <span class="department-transition-label">中 心</span>
      <h2>{{ splashCenter }}</h2>
      <small>共 {{ splashTaskCount }} 个大任务 · 按任意键继续</small>
    </section>
  </div>

  <div class="task-transition" :class="{ 'task-transition--show': transitionVisible }" aria-hidden="true">
    <div class="task-transition-inner">
      <span class="task-transition-label">任务切换</span>
      <strong>{{ transitionTitle }}</strong>
      <small>{{ transitionSubtitle }}</small>
    </div>
  </div>

  <div
    ref="pageCanvas"
    class="page-container"
    :style="{
      '--planning-canvas-scale-x': canvasScaleX,
      '--planning-canvas-scale-y': canvasScaleY,
      '--planning-presentation-scale': presentationScale,
    }"
  >
    <div class="task-bar-card card-container boe-content-surface boe-content-surface--filter" :class="{ 'is-editing': isEditing }">
      <div class="task-bar">
        <strong class="task-bar-title" :title="barTitle">{{ barTitle }}</strong>
        <span class="task-bar-counter">
          任务 <b>{{ globalTaskPosition }}</b> / {{ globalTasks.length }}
        </span>
        <span class="task-bar-spacer"></span>
        <span v-if="savedHint" class="task-bar-state">已保存</span>
        <div class="switch-wrap">
          <button type="button" class="switch-label" @click.stop="openSwitch = openSwitch === 'center' ? null : 'center'">
            {{ currentCenter }}
            <ChevronDownIcon class="switch-chevron" />
          </button>
          <div v-if="openSwitch === 'center'" class="switch-menu">
            <button
              v-for="center in centers"
              :key="center"
              type="button"
              :class="{ 'is-active': center === currentCenter }"
              @click="selectCenter(center)"
            >
              {{ center }}
            </button>
          </div>
        </div>
        <div class="switch-wrap">
          <button type="button" class="switch-label" @click.stop="openSwitch = openSwitch === 'task' ? null : 'task'">
            {{ isManagementTask ? MANAGEMENT_TASK : currentTask.name }}
            <ChevronDownIcon class="switch-chevron" />
          </button>
          <div v-if="openSwitch === 'task'" class="switch-menu">
            <button
              v-for="name in taskNames"
              :key="name"
              type="button"
              :class="{ 'is-active': name === (isManagementTask ? MANAGEMENT_TASK : currentTask.name) }"
              @click="selectTask(name)"
            >
              {{ name }}
            </button>
          </div>
        </div>
        <template v-if="isEditing">
          <button type="button" class="task-bar-btn" @click="restoreSample">恢复示例</button>
          <button type="button" class="task-bar-btn" @click="cancelEdit">取消</button>
          <button type="button" class="task-bar-btn task-bar-btn--primary" @click="saveEdit">保存</button>
          <div class="feature-settings">
            <button type="button" class="task-bar-btn" :aria-expanded="featureSettingsOpen" aria-controls="feature-settings-panel" @click="featureSettingsOpen = !featureSettingsOpen">页面设置</button>
            <div v-if="featureSettingsOpen" id="feature-settings-panel" class="feature-settings-panel">
              <h3>当前页面设置</h3>
              <template v-if="isManagementTask">
                <label class="vswitch">
                  <span>隐藏此页</span>
                  <input type="checkbox" v-model="managementMeta[currentCenter].hidePage" />
                  <span class="sw"></span>
                </label>
              </template>
              <template v-else>
                <label class="vswitch">
                  <span>隐藏此页</span>
                  <input type="checkbox" v-model="currentTask.hidePage" />
                  <span class="sw"></span>
                </label>
                <label v-for="(metric, index) in METRICS" :key="metric" class="vswitch">
                  <span class="field-setting-label">
                    {{ metric }}
                    <TinyTag v-if="currentTask.cto === 'CTO级'" size="mini" type="info" effect="light" value="CTO级" />
                  </span>
                  <input type="checkbox" v-model="currentTask.hideRows[index]" />
                  <span class="sw"></span>
                </label>
                <p>开启后，在查看模式中隐藏对应指标行。</p>
              </template>
            </div>
          </div>
        </template>
        <button v-else type="button" class="task-bar-btn task-bar-btn--primary" @click="startEdit">编辑</button>
        <button v-if="!isEditing" type="button" class="task-bar-btn" @click="toggleFullscreen">
          {{ isFullscreen ? '退出全屏' : '全屏' }}
        </button>
      </div>
    </div>

    <div class="page-content planning-body card-container boe-content-surface boe-content-surface--content">
      <div v-if="!isEditing && !taskNames.length" class="management-empty">当前中心暂无显示页面，请进入编辑模式调整页面设置。</div>
      <section v-else-if="isManagementTask" class="management-panel" aria-labelledby="management-title">
        <header class="management-head">
          <h2 id="management-title" class="panel-title">管理事项</h2>
          <button v-if="isEditing" type="button" class="task-bar-btn task-bar-btn--primary management-add" @click="addManagementRow">
            + 新增行
          </button>
        </header>
        <div v-if="showManagementEmpty" class="management-empty">
          <svg class="management-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 4h12l4 4v12H4z" />
            <path d="M16 4v5h5" />
            <path d="M9 13h6" />
            <path d="M9 17h6" />
          </svg>
          <p>暂无管理事项</p>
        </div>
        <div v-else class="management-table-scroll">
          <table class="management-table">
            <colgroup>
              <col class="management-col-major" />
              <col class="management-col-category" />
              <col class="management-col-decision" />
              <col class="management-col-name" />
              <col class="management-col-description" />
              <col v-if="isEditing" class="management-col-action" />
            </colgroup>
            <thead>
              <tr>
                <th>大类</th>
                <th>分类</th>
                <th>知悉 / 决策</th>
                <th>事项名称</th>
                <th>事项描述</th>
                <th v-if="isEditing">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in currentManagementRows" :key="`${currentCenter}-${index}`">
                <td>
                  <SpecSelect
                    v-if="isEditing"
                    v-model="row.majorCategory"
                    class="management-select"
                    size="cell"
                    :values="MANAGEMENT_MAJORS"
                    @change="onMajorChange(row)"
                  />
                  <span v-else>{{ row.majorCategory }}</span>
                </td>
                <td>
                  <SpecSelect
                    v-if="isEditing"
                    v-model="row.category"
                    class="management-select"
                    size="cell"
                    :values="categoryOptions(row.majorCategory)"
                  />
                  <span v-else>{{ row.category }}</span>
                </td>
                <td>
                  <SpecSelect
                    v-if="isEditing"
                    v-model="row.decision"
                    class="management-select"
                    size="cell"
                    :values="MANAGEMENT_DECISIONS"
                  />
                  <span v-else>{{ row.decision }}</span>
                </td>
                <td>
                  <div
                    v-if="isEditing"
                    class="management-editor"
                    contenteditable="true"
                    data-placeholder="填写事项名称"
                    spellcheck="false"
                    v-html="row.name"
                    @blur="updateManagementCell(row, 'name', $event)"
                  ></div>
                  <span v-else>{{ row.name }}</span>
                </td>
                <td>
                  <div
                    v-if="isEditing"
                    class="management-editor"
                    contenteditable="true"
                    data-placeholder="填写事项描述"
                    spellcheck="false"
                    v-html="row.description"
                    @blur="updateManagementCell(row, 'description', $event)"
                  ></div>
                  <span v-else>{{ row.description }}</span>
                </td>
                <td v-if="isEditing">
                  <button type="button" class="management-delete" @click="removeManagementRow(index)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mgt-bottom">
          <div class="month-note">
            <span class="month-note-label">备注</span>
            <button v-if="isEditing" type="button" class="month-note-text" @click="openNote('mgt')">
              <span v-if="currentMeta.note" v-html="currentMeta.note"></span>
              <span v-else>点击添加备注</span>
            </button>
            <span v-else class="month-note-text">
              <span v-if="currentMeta.note" v-html="currentMeta.note"></span>
              <span v-else>暂无备注</span>
            </span>
          </div>
          <div class="month-note">
            <span class="month-note-label">附件</span>
            <div class="file-list">
              <p v-if="!currentMeta.files.length" class="file-empty">{{ isEditing ? '点击下方上传附件' : '暂无附件' }}</p>
              <p v-for="(file, index) in currentMeta.files" :key="`${file.name}-${index}`" class="file-item">
                <button type="button" class="file-link" @click="openStoredFile(file)">{{ file.name }}</button>
                <button v-if="isEditing" type="button" class="file-del" @click="removeStoredFile('mgt', index)">×</button>
              </p>
              <p v-if="isEditing" class="upload-hint">{{ ATTACHMENT_HINT }}</p>
              <button v-if="isEditing" type="button" class="task-bar-btn" @click="openFilePicker('mgt')">上传文件</button>
              <p v-if="attachmentError && isManagementTask" class="attachment-error">{{ attachmentError }}</p>
            </div>
          </div>
        </div>
        <p class="management-note">{{ MANAGEMENT_NOTE }}</p>
      </section>

      <div v-else class="planning-body-content">
      <div class="planning-row planning-row--annual">
        <button type="button" class="planning-rail-step planning-rail-step--annual" @click="scrollToSection('sec-annual')">年度目标</button>
        <section
          id="sec-annual"
          class="planning-panel planning-panel--annual level-sheet level-sheet--annual"
          :class="{ 'planning-panel--annual-collapsed': isAnnualCollapsed }"
        >
          <div class="annual-row">
            <p class="annual-sentence" :class="{ 'is-collapsed': isAnnualCollapsed }">{{ currentTask.focus }}</p>
            <span
              class="cto-badge"
              :class="{ 'is-plain': currentTask.cto !== 'CTO级' }"
            >
              {{ currentTask.cto }}
            </span>
          </div>
        </section>
      </div>

      <div class="planning-row">
        <button type="button" class="planning-rail-step planning-rail-step--quarter" @click="scrollToSection('sec-quarter')">季度目标</button>
        <div class="planning-main level-sheet level-sheet--quarter">
          <PlanningTable
            id="sec-quarter"
            title="季度目标"
            description=""
            :layout-key="`quarter-${selectedQuarter}-${showAnnualColumn}`"
            :content-key="`${centerIndex}-${currentTask.name}-${selectedQuarter}`"
            follow-weights
            :linked-widths="quarterColumnWeights"
          >
            <table class="planning-table planning-table--quarter">
              <colgroup>
                <col class="col-metric" />
                <col v-if="showAnnualColumn" class="col-annual" />
                <col v-for="quarter in QUARTERS" :key="quarter" class="col-period" />
              </colgroup>
              <thead>
                <tr>
                  <th class="col-metric">
                    <span class="metric-head">
                      任务名称
                      <button
                        type="button"
                        class="column-collapse"
                        :aria-expanded="showAnnualColumn"
                        :aria-label="showAnnualColumn ? '收起目标' : '展开目标'"
                        :title="showAnnualColumn ? '收起目标' : '展开目标'"
                        @click="showAnnualColumn = !showAnnualColumn"
                      >
                        <svg v-if="showAnnualColumn" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                          <path d="M34 12L22 24L34 36" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
                          <path d="M14 12V36" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                        <svg v-else viewBox="0 0 48 48" fill="none" aria-hidden="true">
                          <path d="M14 12L26 24L14 36" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
                          <path d="M34 12V36" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                      </button>
                    </span>
                  </th>
                  <th v-if="showAnnualColumn" class="col-annual">目标</th>
                  <th
                    v-for="quarter in QUARTERS"
                    :key="quarter"
                    class="col-period"
                    :class="quarterColumnClass(quarter)"
                  >
                    <button type="button" class="period-head" @click="setQuarter(quarter)">
                      <span class="period-head-label">{{ quarter }}</span>
                      <span v-if="quarter === selectedQuarter" class="goal-chip goal-chip--light">↓ 月度</span>
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in visibleQuarterMetrics" :key="item.metric">
                  <td class="col-metric">
                    {{ item.metric }}
                  </td>
                  <td v-if="showAnnualColumn" class="col-annual"><span class="cell-static">{{ currentTask.annual[item.metric] }}</span></td>
                  <td
                    v-for="(quarter, col) in QUARTERS"
                    :key="quarter"
                    class="col-period"
                    :class="quarterColumnClass(quarter)"
                  >
                    <button type="button" class="target-summary" @click="openTarget($event, 'quarter', item.metric, null, col)">
                      <span v-if="currentTask.quarter[item.metric][col]" class="target-summary-content" v-html="currentTask.quarter[item.metric][col]"></span>
                      <span v-else>-</span>
                      <svg v-if="!isEditing && hasTargetInfo('quarter', item.metric, null, col)" class="target-more-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                        <circle cx="8" cy="8" r="6.25" />
                        <path d="M8 4.6v4.1" />
                        <circle class="target-more-icon__dot" cx="8" cy="11" r="0.65" />
                      </svg>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </PlanningTable>
          <div class="month-note">
            <span class="month-note-label">备注</span>
            <button v-if="isEditing" type="button" class="month-note-text" @click="openNote('quarter')">
              <span v-if="currentTask.qNote" v-html="currentTask.qNote"></span>
              <span v-else>点击添加备注</span>
            </button>
            <span v-else class="month-note-text">
              <span v-if="currentTask.qNote" v-html="currentTask.qNote"></span>
              <span v-else>暂无备注</span>
            </span>
          </div>
        </div>
      </div>

      <div class="planning-row">
        <button type="button" class="planning-rail-step planning-rail-step--month" @click="scrollToSection('sec-month')">月度目标</button>
        <PlanningTable
          class="level-sheet level-sheet--month"
          id="sec-month"
          title="月度目标"
          description=""
          :layout-key="`month-${selectedQuarter}-${months.join('-')}-${achieveMonth}-${showAnnualColumn}`"
          :content-key="`${centerIndex}-${currentTask.name}-${achieveMonth}`"
          follow-weights
          :linked-widths="monthColumnWeights"
        >
          <table class="planning-table planning-table--month">
            <colgroup>
              <col class="col-metric" />
              <col v-if="showAnnualColumn" class="col-annual" />
              <col v-for="itemMonth in months" :key="itemMonth" class="col-period" />
            </colgroup>
            <thead>
              <tr>
                <th class="col-metric">任务名称</th>
                <th v-if="showAnnualColumn" class="col-annual">目标</th>
                <th
                  v-for="itemMonth in months"
                  :key="itemMonth"
                  class="col-period"
                  :class="monthColumnClass(itemMonth)"
                >
                  <button type="button" class="period-head" @click="setAchieveMonth(itemMonth)">
                    <span class="period-head-label">{{ MONTHS[itemMonth - 1] }}</span>
                    <span v-if="itemMonth === focusMonth" class="goal-chip goal-chip--meet">目标月</span>
                    <span v-if="itemMonth === achieveMonth" class="goal-chip goal-chip--down">↓ 达成</span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="metric in METRICS" :key="metric">
                <td class="col-metric">{{ metric }}</td>
                <td v-if="showAnnualColumn" class="col-annual"><span class="cell-static">{{ currentTask.annual[metric] }}</span></td>
                <td
                  v-for="itemMonth in months"
                  :key="`${metric}-${itemMonth}`"
                  class="col-period"
                  :class="monthColumnClass(itemMonth)"
                >
                  <button type="button" class="target-summary" @click="openTarget($event, 'month', metric, itemMonth, 0)">
                    <span v-if="currentTask.target[metric][itemMonth]" class="target-summary-content" v-html="currentTask.target[metric][itemMonth]"></span>
                    <span v-else>-</span>
                    <svg v-if="!isEditing && hasTargetInfo('month', metric, itemMonth, 0)" class="target-more-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                      <circle cx="8" cy="8" r="6.25" />
                      <path d="M8 4.6v4.1" />
                      <circle class="target-more-icon__dot" cx="8" cy="11" r="0.65" />
                    </svg>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </PlanningTable>
      </div>

      <div class="planning-row">
        <button type="button" class="planning-rail-step planning-rail-step--achieve" @click="scrollToSection('sec-achieve')">达成情况</button>
        <div class="planning-main level-sheet level-sheet--achieve">
          <PlanningTable
            id="sec-achieve"
            :title="`${MONTHS[achieveMonth - 1]}目标达成情况`"
            description="达成率由实绩与目标自动计算"
            layout-key="achievement"
            :content-key="`${centerIndex}-${currentTask.name}-${achieveMonth}`"
          >
            <table class="planning-table planning-table--achievement">
              <colgroup>
                <col class="col-metric" />
                <col class="col-actual" />
                <col class="col-rate" />
                <col class="col-cumulative" />
                <col class="col-rate" />
                <col class="col-text" />
                <col class="col-text" />
              </colgroup>
              <thead>
                <tr>
                  <th class="col-metric">任务名称</th>
                  <th class="col-actual is-current" title="填写实绩绝对值">{{ achieveMonth }}月实绩</th>
                  <th class="col-rate is-current" title="自动计算">{{ achieveMonth }}月达成率</th>
                  <th class="col-cumulative is-current" title="自动汇总">1~{{ achieveMonth }}月累计</th>
                  <th class="col-rate is-current" title="自动计算">累计达成率</th>
                  <th class="col-text is-current">差距原因</th>
                  <th class="col-text is-current">追齐举措</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in achieveRows" :key="row.metric">
                  <td class="col-metric">{{ row.metric }}</td>
                  <td class="col-actual">
                    <input v-if="isEditing" v-model="currentTask.real[row.metric][achieveMonth]" class="cell-input" placeholder="如 4.8%" />
                    <span v-else>{{ currentTask.real[row.metric][achieveMonth] || '如 4.8%' }}</span>
                  </td>
                  <td class="col-rate">
                    <div v-if="row.rateValue != null" class="rate" :class="rateLevel(row.rateValue)">
                      <span class="rate-track"><span class="rate-fill" :style="{ width: `${Math.min(row.rateValue, 100)}%` }"></span></span>
                      <span class="rate-value">{{ row.rate }}</span>
                    </div>
                    <span v-else class="is-empty">自动</span>
                  </td>
                  <td class="col-cumulative">
                    <span v-if="row.cum" class="cell-strong">{{ row.cum }}</span>
                    <span v-else class="is-empty">自动</span>
                  </td>
                  <td class="col-rate">
                    <div v-if="row.cumRateValue != null" class="rate" :class="rateLevel(row.cumRateValue)">
                      <span class="rate-track"><span class="rate-fill" :style="{ width: `${Math.min(row.cumRateValue, 100)}%` }"></span></span>
                      <span class="rate-value">{{ row.cumRate }}</span>
                    </div>
                    <span v-else class="is-empty">自动</span>
                  </td>
                  <td class="col-text">
                    <input v-if="isEditing" v-model="currentTask.gap[row.metric][achieveMonth]" class="cell-input" placeholder="-" />
                    <span v-else>{{ currentTask.gap[row.metric][achieveMonth] || '-' }}</span>
                  </td>
                  <td class="col-text">
                    <input v-if="isEditing" v-model="currentTask.plan[row.metric][achieveMonth]" class="cell-input" placeholder="-" />
                    <span v-else>{{ currentTask.plan[row.metric][achieveMonth] || '-' }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </PlanningTable>
        </div>
      </div>

      <div class="planning-row">
        <button type="button" class="planning-rail-step planning-rail-step--decision" @click="scrollToSection('sec-decision')">知悉决策</button>
        <section
          id="sec-decision"
          class="planning-panel planning-panel--decision level-sheet level-sheet--decision"
          :class="{ 'planning-panel--collapsed': isDecisionCollapsed }"
        >
          <template v-if="!isDecisionCollapsed">
            <textarea
              v-if="isEditing"
              v-model="currentTask.decision"
              class="decision-input"
            ></textarea>
            <p v-else-if="currentTask.decision" class="decision-text">
              {{ currentTask.decision }}
            </p>
            <p v-else class="decision-empty">暂无内容</p>
          </template>
        </section>
      </div>
    </div>
  </div>
  </div>

  <aside
    v-if="!isManagementTask && !showPeriodDialog && !showCoverPage"
    class="corner-attach"
    :class="{ 'is-collapsed': isAttachCollapsed }"
  >
    <div class="corner-attach-head">
      <span>附件</span>
      <button
        type="button"
        class="panel-collapse-toggle"
        :aria-expanded="!isAttachCollapsed"
        :aria-label="isAttachCollapsed ? '展开附件' : '收起附件'"
        :title="isAttachCollapsed ? '展开附件' : '收起附件'"
        @click="toggleAttachSection"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" :class="{ 'is-collapsed': isAttachCollapsed }">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
    </div>
    <div v-if="!isAttachCollapsed" class="corner-attach-body">
      <p v-if="!currentTask.files.length" class="file-empty">点击下方上传附件</p>
      <p v-for="(file, index) in currentTask.files" :key="`${file.name}-${index}`" class="file-item">
        <button type="button" class="file-link" @click="openStoredFile(file)">{{ file.name }}</button>
        <button type="button" class="file-del" @click="removeStoredFile('task', index)">×</button>
      </p>
      <p class="upload-hint">{{ ATTACHMENT_HINT }}</p>
      <button type="button" class="corner-upload" @click="openFilePicker('task')">上传文件</button>
      <p v-if="attachmentError" class="attachment-error">{{ attachmentError }}</p>
    </div>
  </aside>

  <input ref="fileInput" class="file-input" type="file" multiple @change="addAttachments" />

  <div v-if="noteDialogOpen" class="note-mask" role="dialog" aria-modal="true" @click.self="noteDialogOpen = false">
    <section class="note-dialog" @click.stop>
      <header class="rich-head">
        <h2>{{ noteMode === 'mgt' ? '管理事项 · 备注' : '季度目标 · 备注' }}</h2>
        <button type="button" class="rich-close" @click="noteDialogOpen = false">×</button>
      </header>
      <div class="rich-toolbar">
        <button type="button" @mousedown.prevent @click="formatRich('bold')"><b>B</b></button>
        <button type="button" @mousedown.prevent @click="formatRich('italic')"><i>I</i></button>
        <button type="button" @mousedown.prevent @click="formatRich('underline')"><u>U</u></button>
        <button type="button" class="rich-swatch" style="background:#21312a" title="文字-黑" @mousedown.prevent @click="formatRich('foreColor', '#21312a')"></button>
        <button type="button" class="rich-swatch" style="background:#c94f42" title="文字-红" @mousedown.prevent @click="formatRich('foreColor', '#c94f42')"></button>
        <button type="button" class="rich-swatch" style="background:#0e8a6b" title="文字-绿" @mousedown.prevent @click="formatRich('foreColor', '#0e8a6b')"></button>
        <button type="button" class="rich-swatch" style="background:#2563eb" title="文字-蓝" @mousedown.prevent @click="formatRich('foreColor', '#2563eb')"></button>
        <button type="button" class="rich-swatch" style="background:#d97706" title="文字-橙" @mousedown.prevent @click="formatRich('foreColor', '#d97706')"></button>
        <button type="button" @mousedown.prevent @click="formatRich('removeFormat')">清除</button>
      </div>
      <div ref="noteBody" class="rich-body" contenteditable="true" data-placeholder="请输入备注内容"></div>
      <div class="note-actions">
        <button type="button" class="task-bar-btn" @click="noteDialogOpen = false">取消</button>
        <button type="button" class="task-bar-btn task-bar-btn--primary" @click="saveNoteDialog">保存</button>
      </div>
    </section>
  </div>

  <div v-if="targetDialogOpen" class="note-mask" role="dialog" aria-modal="true" @click.self="targetDialogOpen = false">
    <section class="note-dialog" @click.stop>
      <header class="rich-head">
        <h2>{{ targetTitle }}</h2>
        <button type="button" class="rich-close" @click="targetDialogOpen = false">×</button>
      </header>
      <div class="rich-toolbar">
        <button type="button" @mousedown.prevent @click="formatRich('bold')"><b>B</b></button>
        <button type="button" @mousedown.prevent @click="formatRich('italic')"><i>I</i></button>
        <button type="button" @mousedown.prevent @click="formatRich('underline')"><u>U</u></button>
        <button type="button" class="rich-swatch" style="background:#21312a" @mousedown.prevent @click="formatRich('foreColor', '#21312a')"></button>
        <button type="button" class="rich-swatch" style="background:#c94f42" @mousedown.prevent @click="formatRich('foreColor', '#c94f42')"></button>
        <button type="button" class="rich-swatch" style="background:#0e8a6b" @mousedown.prevent @click="formatRich('foreColor', '#0e8a6b')"></button>
        <button type="button" class="rich-swatch" style="background:#2563eb" @mousedown.prevent @click="formatRich('foreColor', '#2563eb')"></button>
        <button type="button" class="rich-swatch" style="background:#d97706" @mousedown.prevent @click="formatRich('foreColor', '#d97706')"></button>
        <button type="button" @mousedown.prevent @click="formatRich('removeFormat')">清除</button>
      </div>
      <label class="rich-field">摘要<div ref="targetSum" class="rich-body rich-body--short" contenteditable="true" data-placeholder="请输入摘要"></div></label>
      <label class="rich-field">更多信息<div ref="targetMore" class="rich-body rich-body--short" contenteditable="true" data-placeholder="请输入更多信息"></div></label>
      <div class="note-actions">
        <button type="button" class="task-bar-btn" @click="targetDialogOpen = false">取消</button>
        <button type="button" class="task-bar-btn task-bar-btn--primary" @click="saveTargetDialog">保存</button>
      </div>
    </section>
  </div>

  <div v-if="morePop" class="more-pop" :style="{ left: `${morePop.left}px`, top: `${morePop.top}px` }">
    <header><span>更多信息</span><button type="button" @click="morePop = null">×</button></header>
    <div v-html="morePop.html"></div>
  </div>
  <div
    v-if="bubble"
    class="goal-bubble"
    :class="{ 'is-below': bubble.below }"
    :style="{ left: `${bubble.left}px`, top: `${bubble.top}px` }"
  >{{ bubble.text }}</div>
  </div>
</template>

<style scoped>
.cover-mask {
  position: absolute;
  inset: 0;
  z-index: 55;
  padding: 24px;
  box-sizing: border-box;
  background: #f7f9fc;
}

.cover-page {
  display: flex;
  width: 100%;
  height: 100%;
  flex-direction: column;
  box-sizing: border-box;
  padding: 28px 48px 42px;
  border: 1px solid #e1e4eb;
  border-radius: 12px;
  background:
    radial-gradient(circle at 72% 35%, rgba(219, 234, 254, 0.78), transparent 34%),
    linear-gradient(135deg, #ffffff 0%, #f3f7fc 100%);
  box-shadow: 0 8px 30px rgba(31, 56, 88, 0.08);
}

.cover-page-topline {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.cover-confidential {
  padding: 7px 18px;
  border: 1px solid #e1b9b5;
  border-radius: 4px;
  color: #b42318;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.cover-brand {
  color: var(--color-black-hue-9);
  font-size: 38px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.cover-page-main {
  display: flex;
  flex: 1;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  text-align: center;
}

.cover-page h1 {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0 4px;
  margin: 16px 0 8px;
  color: var(--color-black-hue-9);
  font-size: clamp(34px, 4vw, 64px);
  font-weight: 800;
  line-height: 1.2;
}

.cover-title-highlight {
  padding: 4px 10px;
  border: 0;
  border-radius: 8px;
  background: #e7f2ff;
  line-height: 1.05;
}

.cover-title-select-wrap {
  position: relative;
  display: inline-flex;
}

.cover-title-select {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
}

.cover-title-select-arrow {
  width: 0.34em;
  height: 0.34em;
  flex: none;
  margin-top: -0.14em;
  border-right: 0.09em solid #667085;
  border-bottom: 0.09em solid #667085;
  transform: rotate(45deg);
}

.cover-title-select-wrap .period-options {
  top: calc(100% + 10px);
  min-width: 150px;
  font-size: 16px;
  text-align: left;
}

.cover-title-select-wrap:nth-child(3) .cover-title-select {
  background: #dcecff;
}

.cover-page p {
  margin: 0;
  color: #4e6a8e;
  font-size: 18px;
  letter-spacing: 0.08em;
}

.cover-date {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 48px;
  color: #172b4d;
}

.cover-date-input {
  width: 290px;
  box-sizing: border-box;
  padding: 8px 22px;
  border: 0;
  outline: none;
  background: rgba(255, 255, 255, 0.3);
  color: #172b4d;
  font: inherit;
  font-size: 30px;
  font-weight: 500;
  text-align: center;
}

.cover-date span {
  color: #2254bd;
  font-size: 20px;
}

.cover-next {
  margin-top: 32px;
  min-width: 160px;
  padding: 12px 30px;
  border: 0;
  border-radius: 4px;
  background: #0081ff;
  color: #ffffff;
  cursor: pointer;
  font-size: 18px;
  font-weight: 600;
  transition: background 0.2s ease;
}

.cover-next:hover {
  background: #0070de;
}

.department-transition {
  position: absolute;
  inset: 0;
  z-index: 52;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 24px;
  background:
    radial-gradient(circle at 50% 36%, rgba(215, 232, 255, 0.92), transparent 34%),
    rgba(242, 247, 253, 0.96);
  backdrop-filter: blur(8px);
  pointer-events: none;
}

.department-transition-card {
  display: flex;
  width: min(560px, 100%);
  min-height: 320px;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  box-sizing: border-box;
  padding: 42px 48px;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 20px 60px rgba(51, 94, 142, 0.16);
  text-align: center;
}

.department-transition-label {
  color: #6b82a0;
  font-size: 14px;
  letter-spacing: 0.18em;
}

.department-transition-card h2 {
  margin: 16px 0 8px;
  color: var(--color-black-hue-9);
  font-size: clamp(34px, 5vw, 58px);
  line-height: 1.15;
}

.department-transition-card p {
  margin: 0;
  color: #557092;
  font-size: 16px;
}

.department-transition-arrows {
  display: grid;
  width: 184px;
  grid-template-columns: 1fr 1fr 1fr;
  align-items: center;
  gap: 12px;
  margin-top: 30px;
}

.department-arrow-vertical {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.department-arrow {
  display: inline-flex;
  width: 52px;
  height: 44px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid #a7c8ec;
  border-radius: 12px;
  background: #edf6ff;
  color: #176ec5;
  cursor: pointer;
  font-size: 26px;
  line-height: 1;
  transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.department-arrow:hover,
.department-arrow:focus-visible {
  border-color: #378ee5;
  background: #dceeff;
  outline: none;
  transform: translateY(-2px);
}

.department-transition-card small {
  margin-top: 22px;
  color: #8a9bb0;
  font-size: 12px;
}

.period-mask {
  position: absolute;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
}

.period-dialog {
  width: min(420px, calc(100vw - 32px));
  box-sizing: border-box;
  padding: 24px;
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
}

.period-dialog h2 {
  margin: 0 0 18px;
  color: var(--color-black-hue-9);
  font-size: 18px;
  font-weight: 700;
}

.period-fields {
  display: flex;
  gap: 16px;
  margin-bottom: 22px;
}

.period-field {
  display: flex;
  min-width: 0;
  flex: 1 1 0;
  flex-direction: column;
  gap: 6px;
  color: #606266;
  font-size: 13px;
}

.period-select-wrap {
  position: relative;
}

.period-select {
  display: flex;
  width: 100%;
  height: 38px;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  padding: 0 12px;
  border: 1px solid #d7dae0;
  border-radius: 8px;
  background: #ffffff;
  color: #303133;
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.period-select:hover,
.period-select[aria-expanded='true'] {
  border-color: #0081ff;
  box-shadow: 0 0 0 2px rgba(0, 129, 255, 0.1);
}

.period-select-arrow {
  width: 7px;
  height: 7px;
  flex: none;
  margin-top: -4px;
  border-right: 1.5px solid #909399;
  border-bottom: 1.5px solid #909399;
  transform: rotate(45deg);
}

.period-options {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  left: 0;
  z-index: 5;
  max-height: 220px;
  overflow-y: auto;
  padding: 6px;
  border: 1px solid #d7e4f3;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 8px 24px rgba(31, 56, 88, 0.16);
}

.period-option {
  width: 100%;
  min-height: 34px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #303133;
  cursor: pointer;
  font-size: 13px;
  text-align: left;
}

.period-option:hover,
.period-option--selected {
  background: #e6f4ff;
  color: #0070de;
  font-weight: 600;
}

.period-actions {
  display: flex;
}

.period-confirm {
  width: 100%;
  padding: 8px 18px;
  border: 0;
  border-radius: 8px;
  background: #0081ff;
  color: #ffffff;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
}

.period-confirm:hover {
  background: #0070de;
}

.task-transition {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(238, 242, 247, 0.92);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.28s ease;
  backdrop-filter: blur(8px);
}

.task-transition--show {
  opacity: 1;
}

.task-transition-inner {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 12px;
  text-align: center;
  transform: translateY(10px);
  transition: transform 0.28s ease;
}

.task-transition--show .task-transition-inner {
  transform: translateY(0);
}

.task-transition-label {
  color: #606266;
  font-size: 13px;
  letter-spacing: 0.24em;
}

.task-transition-inner strong {
  color: var(--color-black-hue-9);
  font-size: 42px;
  line-height: 1.2;
}

.task-transition-inner small {
  color: #909399;
  font-size: 14px;
}

.performance-planning-page {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  place-items: center;
  overflow: hidden;
}

.page-container {
  display: flex;
  width: 1280px;
  min-height: 720px;
  height: max-content;
  flex: none;
  flex-direction: column;
  box-sizing: border-box;
  padding: 0;
  overflow: visible;
  transform: scale(var(--planning-canvas-scale-x, 1), var(--planning-canvas-scale-y, 1));
  transform-origin: center;
}

.performance-planning-page.is-presentation-mode .page-container {
  transform: scale(var(--planning-presentation-scale, 1));
  overflow: hidden;
}

.performance-planning-page:not(.is-presentation-mode) {
  display: block;
  box-sizing: border-box;
  padding: 0;
  overflow: auto;
}

.performance-planning-page:not(.is-presentation-mode) .page-container {
  width: 100%;
  min-width: 0;
  min-height: 100%;
  transform: none;
}

.performance-planning-page.is-presentation-mode .task-bar-card {
  margin-bottom: 12px;
  padding: 3px 6px;
}
.performance-planning-page.is-presentation-mode .planning-body {
  flex: 1 1 auto;
  min-height: 0;
  gap: 3px;
  padding: 3px;
  overflow: auto;
}
.performance-planning-page.is-presentation-mode .planning-body-content {
  height: max-content;
  min-height: 100%;
  align-content: start;
  grid-template-rows: var(--planning-annual-height) auto auto auto auto;
}
.performance-planning-page.is-presentation-mode .planning-main.level-sheet,
.performance-planning-page.is-presentation-mode .level-sheet--month,
.performance-planning-page.is-presentation-mode .planning-panel--decision {
  height: auto;
  overflow: visible;
}
.performance-planning-page.is-presentation-mode .planning-main.level-sheet :deep(table.planning-table),
.performance-planning-page.is-presentation-mode .level-sheet--month :deep(table.planning-table) {
  height: auto;
}
.performance-planning-page.is-presentation-mode .planning-table.planning-table--quarter tbody td,
.performance-planning-page.is-presentation-mode .planning-table.planning-table--month tbody td,
.performance-planning-page.is-presentation-mode .planning-table.planning-table--achievement tbody td {
  height: auto;
  min-height: 24px;
}
.performance-planning-page.is-presentation-mode .planning-table th,
.performance-planning-page.is-presentation-mode .planning-table td { padding-block: 2px; }

.task-bar-card {
  position: relative;
  z-index: 20;
  overflow: visible;
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  min-height: 40px;
  margin-bottom: 16px;
  padding: 4px 8px;
  box-sizing: border-box;
}

.task-bar {
  display: flex;
  width: 100%;
  min-height: 28px;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.task-bar-title {
  margin: 0;
  color: var(--color-black-hue-9);
  max-width: clamp(220px, 28vw, 360px);
  min-width: 0;
  flex: 0 1 auto;
  overflow: hidden;
  font-size: clamp(14px, 1.05vw, 18px);
  font-weight: 700;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-bar-counter {
  display: inline-flex;
  height: 26px;
  align-items: center;
  padding: 0 8px;
  border: 1px solid #e1e4eb;
  border-radius: 4px;
  background: #ffffff;
  color: #909399;
  font-size: 12px;
  white-space: nowrap;
}

.task-bar-counter b {
  margin: 0 2px;
  color: #0081ff;
}

.task-bar-spacer {
  flex: 1 1 auto;
}

.task-bar-state {
  color: #00c25b;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.task-switch {
  display: flex;
  height: 28px;
  align-items: center;
  overflow: hidden;
  border: 1px solid #d7dae0;
  border-radius: 4px;
  background: #ffffff;
}

.task-switch-arrow {
  width: 28px;
  height: 100%;
  border: 0;
  background: transparent;
  color: #606266;
  cursor: pointer;
  font-size: 14px;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.task-switch-arrow:hover {
  background: #f5f7fa;
  color: #0081ff;
}

.task-switch-label {
  display: inline-flex;
  max-width: 280px;
  min-width: 88px;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 0 8px;
  border-right: 1px solid #e1e4eb;
  border-left: 1px solid #e1e4eb;
  color: #303133;
  font-size: 14px;
  line-height: 26px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.task-bar-btn {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #c0c4cc;
  border-radius: 4px;
  background: #ffffff;
  color: #303133;
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.task-bar-btn:hover {
  border-color: #0081ff;
  color: #0081ff;
}

.task-bar-btn--primary {
  border-color: #0081ff;
  background: #0081ff;
  color: #ffffff;
}

.task-bar-btn--primary:hover {
  border-color: #0070de;
  background: #0070de;
  color: #ffffff;
}

.planning-body {
  display: flex;
  flex: 1 0 auto;
  min-height: 0;
  flex-direction: column;
  gap: 2px;
  overflow: visible;
  padding: 2px;
}

.planning-body-content {
  --planning-annual-height: 68px;
  --planning-rail-width: 72px;
  display: grid;
  grid-template-columns: var(--planning-rail-width) minmax(0, 1fr);
  grid-template-rows: var(--planning-annual-height) auto auto auto minmax(min-content, 1fr);
  column-gap: 5px;
  row-gap: 12px;
  flex: 1 1 auto;
  min-height: 0;
  align-content: stretch;
  align-items: stretch;
}

.planning-row {
  display: contents;
}

.planning-row > :not(.planning-rail-step) {
  grid-column: 2;
  min-width: 0;
}

.planning-body-content > .planning-row--annual {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: var(--planning-rail-width) minmax(0, 1fr);
  column-gap: 5px;
  align-items: stretch;
  height: var(--planning-annual-height);
  min-height: 0;
  max-height: var(--planning-annual-height);
}

.planning-row--annual > .planning-rail-step--annual,
.planning-row--annual > .level-sheet--annual {
  align-self: stretch;
  height: auto;
  max-height: none;
}

.planning-rail-step {
  grid-column: 1;
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  margin: 0;
  padding: 7px 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: #e2e8f0d1;
  color: var(--color-black-hue-9);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0;
  text-align: center;
  white-space: nowrap;
  text-wrap: nowrap;
  overflow-wrap: normal;
  cursor: pointer;
}

.planning-rail-step--annual {
  align-self: start;
  height: var(--planning-annual-height);
  max-height: var(--planning-annual-height);
  overflow: hidden;
  padding: 0 8px;
  border-radius: 4px;
  white-space: nowrap;
  appearance: none;
}

.management-panel {
  display: flex;
  min-width: 0;
  min-height: 630px;
  flex: 1 1 auto;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e1e4eb;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
}

.management-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px 10px;
  border-bottom: 1px solid #e1e4eb;
}

.management-head-side {
  display: flex;
  max-width: 52%;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.management-head-note {
  margin: 0;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
  text-align: right;
}

.management-subtitle {
  margin: 4px 0 0 11px;
  color: #909399;
  font-size: 12px;
}

.management-add:disabled {
  border-color: #d7dae0;
  background: #f5f7fa;
  color: #e8eaed;
  cursor: not-allowed;
}

.management-table-scroll {
  flex: 1 1 auto;
  overflow: auto;
  padding: 20px;
}

.management-table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;
  table-layout: fixed;
}

.management-col-category {
  width: 15%;
}

.management-col-decision {
  width: 18%;
}

.management-col-name {
  width: 22%;
}

.management-col-description {
  width: 26%;
}

.management-col-action {
  width: 4%;
}

.management-col-major {
  width: 15%;
}

.management-table th,
.management-table td {
  border: 1px solid #e1e4eb;
  text-align: left;
  vertical-align: middle;
}

.management-table th {
  padding: 12px 14px;
  background: #f5f7fa;
  color: var(--color-black-hue-9);
  font-size: 12px;
  font-weight: 700;
}

.management-table td {
  padding: 6px;
  color: #303133;
  font-size: 14px;
  vertical-align: top;
}

.management-table tbody tr:hover {
  background: #fcfcfc;
}

.management-category,
.management-major {
  position: relative;
  background: #f5f7fa;
  font-weight: 600;
  text-align: center !important;
  vertical-align: middle !important;
}

.management-major {
  color: #606266;
}

.management-category .management-input {
  text-align: center;
}

.management-entry {
  text-align: left !important;
  vertical-align: top !important;
}

.management-input {
  width: 100%;
  min-height: 32px;
  box-sizing: border-box;
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 5px;
  background: transparent;
  color: #303133;
  font: inherit;
  line-height: 1.45;
  outline: none;
  resize: vertical;
  text-align: left;
  vertical-align: top;
}

.management-input::placeholder {
  color: #c0c4cc;
}

.management-input:not(:read-only) {
  border-color: #d7dae0;
  background: #ffffff;
}

.management-input:not(:read-only):focus {
  border-color: #0081ff;
  box-shadow: 0 0 0 2px rgba(0, 129, 255, 0.1);
}

.management-input--description {
  min-height: 46px;
}

.management-editor {
  display: block;
  min-height: 32px;
  box-sizing: border-box;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #303133;
  line-height: 1.45;
  outline: none;
  white-space: pre-wrap;
  word-break: break-word;
}

.management-editor:empty::before {
  color: #c0c4cc;
  content: attr(data-placeholder);
  pointer-events: none;
}

.management-editor:focus {
  outline: none;
}

.management-entry .management-editor {
  text-align: left;
  vertical-align: top;
}

.management-choice {
  position: relative;
  z-index: 0;
  width: 100%;
}

.management-choice--open {
  z-index: 20;
}

.management-choice-trigger {
  display: inline-flex;
  width: 100%;
  min-height: 72px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-sizing: border-box;
  padding: 0 8px;
  border: 0;
  background: transparent;
  color: #303133;
  cursor: pointer;
  font: inherit;
  text-align: center;
}

.management-choice-trigger:hover {
  color: #0081ff;
}

.management-choice-icon {
  width: 7px;
  height: 7px;
  flex: 0 0 7px;
  margin-top: -4px;
  border-right: 1.5px solid #909399;
  border-bottom: 1.5px solid #909399;
  transform: rotate(45deg);
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.management-choice-trigger[aria-expanded='true'] .management-choice-icon {
  margin-top: 4px;
  border-color: #0081ff;
  transform: rotate(225deg);
}

.management-choice-menu {
  position: absolute;
  top: calc(100% - 4px);
  right: 0;
  left: 0;
  z-index: 30;
  min-width: max(100%, 150px);
  box-sizing: border-box;
  padding: 5px;
  border: 1px solid #d7e4f3;
  border-radius: 7px;
  background: #ffffff;
  box-shadow: 0 8px 22px rgba(31, 56, 88, 0.18);
}

.management-choice-option {
  display: block;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #303133;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
}

.management-choice-option:hover,
.management-choice-option[aria-selected='true'] {
  background: #e6f4ff;
  color: #0070de;
}

.management-editor--description {
  min-height: 72px;
}

.management-action {
  padding: 0 !important;
  text-align: center !important;
  vertical-align: middle !important;
}

.management-delete {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #909399;
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
}

.management-delete:hover:not(:disabled) {
  background: #fee2e2;
  color: #f56c6c;
}

.management-delete:disabled {
  color: #d7dae0;
  cursor: not-allowed;
}

.management-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 20px 18px;
  border-top: 1px solid #e1e4eb;
  background: #faf9f5;
  color: #909399;
  font-size: 12px;
  line-height: 1.8;
}

.management-note strong {
  flex: 0 0 auto;
  color: #606266;
  font-weight: 700;
}

.planning-row {
  display: contents;
}

.level-sheet {
  border-left-width: 1px;
}

.level-sheet-name {
  flex: 0 0 auto;
  color: var(--color-black-hue-9);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

.planning-main.level-sheet {
  overflow: hidden;
  border: 1px solid #e1e4eb;
  border-radius: 4px;
  background: #ffffff;
}

.planning-panel--decision.level-sheet,
.level-sheet--month {
  height: 100%;
}

.level-sheet--month {
  display: flex;
  flex-direction: column;
}

.planning-main.level-sheet :deep(.planning-table-card),
.level-sheet--month :deep(.planning-table-content) {
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.planning-main.level-sheet :deep(.planning-table-content) {
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.planning-main.level-sheet :deep(table.planning-table),
.level-sheet--month :deep(table.planning-table) {
  height: 152px;
  flex: none;
}

.planning-table.planning-table--quarter tbody td,
.planning-table.planning-table--month tbody td,
.planning-table.planning-table--achievement tbody td {
  height: 40px;
}

.planning-panel--decision .decision-text,
.planning-panel--decision .decision-input,
.planning-panel--decision .decision-empty {
  flex: 1 1 auto;
}

.level-sheet :deep(.planning-table-heading h2) {
  border-left: 0;
  padding-left: 0;
}

.level-sheet .panel-title {
  padding-left: 0;
}

.level-sheet .panel-title::before {
  display: none;
}

.planning-main.level-sheet :deep(.planning-table-card) {
  border: 0;
  border-radius: 0;
  border-bottom: 1px solid #e1e4eb;
}

.planning-panel {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border: 1px solid #e1e4eb;
  border-radius: 8px;
  background: #ffffff;
}

.planning-panel.level-sheet {
  border-radius: 4px;
}

.planning-panel--flush {
  overflow: hidden;
  gap: 0;
  padding: 0;
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}

.panel-head--bar {
  align-items: center;
  padding: 3px 7px;
  border-bottom: 1px solid #e1e4eb;
}

.panel-head--bar .panel-title {
  flex: 1 1 auto;
}

.panel-kicker {
  display: block;
  padding-left: 11px;
  color: #909399;
  font-size: 12px;
  letter-spacing: 0.04em;
  line-height: 1.3;
}

.panel-title {
  position: relative;
  margin: 0;
  padding-left: 11px;
  color: var(--color-black-hue-9);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
}

.panel-title::before {
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: #0081ff;
  content: '';
  transform: translateY(-50%);
}

.panel-extra {
  color: #909399;
  font-size: 12px;
}

.planning-panel--annual {
  position: relative;
  align-self: start;
  box-sizing: border-box;
  height: var(--planning-annual-height);
  max-height: var(--planning-annual-height);
  flex-direction: row;
  min-height: 0;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  padding: 0 10px;
  border-color: #e1e4eb;
  border-radius: 4px;
  background: #ffffff;
}

.planning-panel.planning-panel--annual {
  border-radius: 4px;
}

.planning-panel--annual-collapsed {
  min-height: 0;
  justify-content: flex-start;
}

.annual-sentence {
  min-width: 0;
  flex: 0 1 auto;
  margin: 0;
  color: var(--color-black-hue-9);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.25;
  text-align: center;
}

.annual-sentence.is-collapsed {
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.panel-collapse-toggle {
  display: inline-grid;
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 4px;
  padding: 0;
  background: transparent;
  color: #909399;
  cursor: pointer;
}

.panel-collapse-toggle:hover { color: #606266; }
.panel-collapse-toggle:focus-visible { outline: 2px solid #a0a7b2; outline-offset: 1px; }
.panel-collapse-toggle svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.18s ease;
}
.panel-collapse-toggle svg.is-collapsed { transform: rotate(-90deg); }

.panel-head-tools { display: flex; align-items: center; gap: 8px; }
.planning-panel--decision .panel-head-tools { margin-left: auto; }
.planning-panel--collapsed { min-height: 40px; gap: 2px; padding: 4px 8px; }
.planning-panel--collapsed .panel-head { min-height: 0; }
.planning-panel--collapsed .panel-kicker { display: none; }

.annual-input {
  width: 100%;
  max-width: 520px;
  height: 32px;
  padding: 5px 12px;
  border: 1px solid #b8dbff;
  border-radius: 4px;
  background: #ffffff;
  color: #303133;
  font-size: 14px;
  outline: none;
  text-align: center;
}

.annual-input:focus {
  border-color: #0081ff;
}

.table-scroll {
  min-width: 0;
  flex: 1 1 auto;
  overflow: auto;
}

.planning-table {
  width: 100%;
  min-width: 0;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 15px;
  line-height: 1.25;
}

.planning-table th,
.planning-table td {
  padding: 2px 6px;
  border-bottom: 1px solid #e1e4eb;
  color: #303133;
  text-align: left;
  white-space: normal;
  overflow-wrap: break-word;
  vertical-align: middle;
}

.planning-table td:has(.cell-input) {
  padding: 0 2px;
}

.planning-table thead th {
  height: 32px;
  box-sizing: border-box;
  border-bottom: 1px solid #d7dae0;
  background: #f5f7fa;
  color: #606266;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.1;
  text-wrap: pretty;
}

.planning-table thead th + th {
  border-left: 1px solid #d7dae0;
}

.planning-table tbody tr {
  transition: background-color 0.2s ease;
}

.planning-table tbody tr:hover {
  background: #fcfcfc;
}

.planning-table tbody tr:last-child td {
  border-bottom: 0;
}

.planning-table tbody td {
  height: auto;
  min-height: 24px;
  box-sizing: border-box;
}

.planning-table .col-metric {
  position: sticky;
  left: 0;
  z-index: 1;
  background: #ffffff;
  font-size: inherit;
  font-weight: 400;
}

.planning-table--quarter .col-annual,
.planning-table--month .col-annual {
  position: sticky;
  left: var(--planning-metric-column-width, 0px);
  z-index: 1;
  background: #ffffff;
  box-shadow: 2px 0 3px rgba(25, 52, 82, 0.08);
}

.planning-table--quarter thead .col-annual,
.planning-table--month thead .col-annual {
  background: #f5f7fa;
}

.planning-table tbody tr:hover .col-metric {
  background: #fcfcfc;
}

.planning-table thead .col-metric {
  background: #f5f7fa;
  font-weight: 700;
}

.metric-head {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.column-collapse {
  display: inline-grid;
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 2px;
  padding: 0;
  background: transparent;
  color: #909399;
  cursor: pointer;
}

.column-collapse:hover { color: #606266; }
.column-collapse:focus-visible { outline: 2px solid #a0a7b2; outline-offset: 1px; }
.column-collapse svg {
  display: block;
  width: 16px;
  height: 16px;
}

.period-head {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 4px 6px;
}

.period-head--selected {
  padding: 2px 7px;
  border-radius: 4px;
  background: transparent;
}

.period-head-label {
  color: #606266;
  font-size: 14px;
  font-weight: 700;
}

.is-selected .period-head-label {
  color: #303133;
}

.is-emphasis .period-head-label {
  color: #303133;
}

.status-chip {
  display: inline-flex;
  min-height: 18px;
  align-items: center;
  padding: 0 6px;
  border-radius: 2px;
  font-size: 11px;
  font-weight: 400;
}

.status-chip--done {
  background: #e6fff2;
  color: #009c49;
}

.status-chip--running {
  background: #e6f2ff;
  color: #0081ff;
}

.status-chip--idle {
  background: #f0f2f5;
  color: #909399;
}

.col-rate {
  min-width: 0;
}

.rate {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rate-track {
  display: block;
  overflow: hidden;
  width: 48px;
  height: 5px;
  min-width: 12px;
  max-width: 48px;
  flex: 1 1 48px;
  border-radius: 100px;
  background: #f0f2f5;
}

.rate-fill {
  display: block;
  height: 100%;
  border-radius: 100px;
  background: #0081ff;
  transition: width 0.2s ease;
}

.rate-value {
  flex: 0 0 auto;
  color: #0081ff;
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rate.is-reached .rate-fill {
  background: #0081ff;
}

.rate.is-reached .rate-value {
  color: #0081ff;
}

.rate.is-behind .rate-fill {
  background: #ffaa00;
}

.rate.is-behind .rate-value {
  color: #d99100;
}

.cell-strong {
  color: #303133;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.planning-table .col-text {
  min-width: 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
  text-wrap: pretty;
}

.planning-table .is-muted {
  color: #606266;
}

.planning-table .is-clickable {
  cursor: pointer;
}

.planning-table .is-clickable:hover {
  color: #0081ff;
}

.planning-table .is-selected {
  background-color: transparent;
  color: var(--color-black-hue-9);
}

.planning-table .is-emphasis {
  background-color: transparent;
  color: var(--color-black-hue-9);
}

.planning-table .is-dimmed {
  background-color: #f7f8fa;
  color: #b0b6c0;
}

.planning-table .is-dimmed .cell-input,
.planning-table .is-dimmed .status-chip {
  color: #b0b6c0;
}

.period-head--emphasis {
  padding: 2px 7px;
  border-radius: 4px;
  background: transparent;
}

.planning-table thead .is-selected,
.planning-table thead .is-emphasis,
.planning-table thead .is-dimmed {
  background: transparent;
  box-shadow: none;
}

.planning-table--achievement .col-cumulative {
  min-width: 88px;
  white-space: nowrap;
}

.planning-table--achievement thead .col-cumulative {
  text-align: center;
  white-space: normal;
}

.planning-table .is-empty {
  color: #c0c4cc;
}

.cell-na {
  color: #c0c4cc;
}

.cell-rate {
  color: #0081ff;
  font-weight: 700;
}

.cell-input {
  width: 100%;
  min-width: 0;
  height: 22px;
  box-sizing: border-box;
  padding: 1px 5px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: #303133;
  font-size: 15px;
  line-height: 1.25;
  outline: none;
  overflow-wrap: break-word;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.cell-input::placeholder {
  color: #c0c4cc;
}

.cell-input[placeholder="-"]::placeholder {
  color: #303133;
}

.cell-input:hover {
  border-color: #d7dae0;
  background: #ffffff;
}

.cell-input:focus {
  border-color: #0081ff;
  background: #ffffff;
}

.decision-input {
  width: 100%;
  min-height: 40px;
  padding: 4px 7px;
  border: 1px solid #d7dae0;
  border-radius: 4px;
  background: #ffffff;
  color: #303133;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.3;
  outline: none;
  resize: vertical;
}

.decision-input:focus {
  border-color: #0081ff;
}

.decision-text {
  min-height: 40px;
  margin: 0;
  padding: 4px 8px;
  border: 1px solid #e1e4eb;
  border-left: 3px solid #0081ff;
  border-radius: 8px;
  background: #f5f7fa;
  color: #303133;
  font-size: 14px;
  line-height: 1.3;
}

.decision-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  color: #909399;
  font-size: 14px;
  line-height: 1.3;
}

.planning-main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.month-note {
  display: flex;
  width: 100%;
  min-height: 28px;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border: 1px dashed #d7dae0;
  border-radius: 6px;
  background: #f7f9fc;
  color: #606266;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  text-align: left;
}

.month-note-label {
  flex: 0 0 auto;
  color: #606266;
  font-weight: 700;
}

.month-note-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.achieve-shell {
  position: relative;
  min-height: 96px;
}

.achieve-shell :deep(.planning-table-card) {
  display: flex;
  height: 100%;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.achieve-shell :deep(.planning-table-content) {
  min-height: 0;
  flex: 1 1 auto;
  overflow: auto;
}

.achieve-resize {
  height: 8px;
  flex: 0 0 auto;
  border: 0;
  border-radius: 4px;
  background: #d7dae0;
  cursor: ns-resize;
  touch-action: none;
}

.achieve-resize:hover {
  background: #0081ff;
}

.level-tag {
  display: inline-flex;
  height: 18px;
  align-items: center;
  padding: 0 4px;
  border-radius: 2px;
  background: #fff4e5;
  color: #d99100;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
  line-height: 18px;
}

.level-tag--hidden {
  background: #f0f2f5;
  color: #909399;
}

.management-empty {
  display: flex;
  min-height: 180px;
  align-items: center;
  justify-content: center;
  margin: 0;
  color: #909399;
  font-size: 15px;
}

.management-summary {
  cursor: pointer;
}

.management-summary.is-hidden {
  background: #f7f8fa;
}

.management-hide {
  border: 0;
  background: transparent;
  color: #0081ff;
  cursor: pointer;
  font-size: 12px;
}

.management-detail-grid {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 12px;
  padding: 8px 0;
}

.management-detail-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #909399;
  font-size: 12px;
}

.management-detail-grid p {
  margin: 0;
  color: #303133;
  font-size: 14px;
}

.page-attachments {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 6px 6px;
}

.page-attachments-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #909399;
  font-size: 12px;
}

.attachment-error {
  color: #f56c6c;
}

.attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.attachment-item {
  display: flex;
  width: 140px;
  flex-direction: column;
  gap: 4px;
  margin: 0;
}

.attachment-item img,
.attachment-item video {
  width: 140px;
  height: 80px;
  object-fit: cover;
  border-radius: 4px;
  background: #f5f7fa;
}

.attachment-item a,
.attachment-item figcaption {
  overflow: hidden;
  color: #303133;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-remove {
  width: fit-content;
  border: 0;
  background: transparent;
  color: #f56c6c;
  cursor: pointer;
  font-size: 12px;
}

.file-input {
  display: none;
}

.note-mask {
  position: absolute;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
}

.note-dialog {
  display: flex;
  width: min(480px, calc(100vw - 32px));
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border-radius: 12px;
  background: #ffffff;
}

.note-dialog h2 {
  margin: 0;
  color: var(--color-black-hue-9);
  font-size: 16px;
}

.note-input {
  min-height: 120px;
  padding: 8px;
  border: 1px solid #d7dae0;
  border-radius: 6px;
  color: #303133;
  font: inherit;
  font-size: 14px;
  resize: vertical;
}

.note-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 720px) {
  .planning-body-content {
    grid-template-columns: minmax(0, 1fr);
    column-gap: 0;
  }

  .planning-rail-step {
    display: none;
  }

  .planning-row > :not(.planning-rail-step) {
    grid-column: 1;
  }
}

.vswitch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}

.feature-settings {
  position: relative;
}

.feature-settings > button {
  display: flex;
  align-items: center;
  list-style: none;
  cursor: pointer;
}

.feature-settings-panel {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 50;
  width: min(300px, calc(100vw - 48px));
  box-sizing: border-box;
  padding: 20px;
  border: 1px solid #e1e4eb;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 8px 28px rgba(25, 52, 82, 0.16);
  max-height: 70vh;
  overflow: auto;
}

.feature-settings-panel h3 {
  margin: 0 0 12px;
  color: #303133;
  font-size: 14px;
  font-weight: 700;
}

.feature-settings-panel h3:not(:first-child) {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #e1e4eb;
}

.feature-settings-panel .vswitch {
  display: flex;
  justify-content: space-between;
  width: 100%;
  min-height: 38px;
  font-size: 14px;
  color: #303133;
}

.feature-settings-panel .sw {
  flex-shrink: 0;
}

.feature-settings-panel .vswitch:has(input:disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}

.feature-settings-panel p {
  margin: 10px 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}

.vswitch input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
}

.vswitch .sw {
  position: relative;
  width: 32px;
  height: 18px;
  border-radius: 10px;
  background: #d1d5db;
}

.vswitch .sw::after {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  content: '';
  transition: transform 0.2s ease;
}

.vswitch input:checked + .sw {
  background: #0081ff;
}

.vswitch input:checked + .sw::after {
  transform: translateX(14px);
}

.vswitch--row {
  margin-left: 6px;
}

.switch-wrap {
  position: relative;
}

.switch-label {
  min-width: 96px;
  height: 28px;
  padding: 0 12px;
  border: 1px solid #e1e4eb;
  border-radius: 8px;
  background: #fff;
  color: #303133;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.switch-chevron {
  width: 14px;
  height: 14px;
  margin-left: auto;
  color: #909399;
  flex: 0 0 14px;
}

.switch-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 20;
  min-width: 140px;
  padding: 4px 0;
  border: 1px solid #e1e4eb;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
}

.switch-menu button {
  display: block;
  width: 100%;
  padding: 7px 12px;
  border: 0;
  background: transparent;
  color: #303133;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.switch-menu button.is-active,
.switch-menu button:hover {
  background: #e6f2ff;
  color: #0054a6;
}

.cto-badge {
  display: inline-flex;
  height: 22px;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  padding: 0 8px;
  border: 1px solid #b3d8ff;
  border-radius: 4px;
  background: #e8f3ff;
  color: #0081ff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
  cursor: default;
}

.cto-badge.is-plain {
  border-color: #dcdfe6;
  background: #f4f4f5;
  color: #909399;
}

.annual-row {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.period-head {
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  text-align: left;
}

.period-hint {
  display: block;
  color: #909399;
  font-size: 10px;
  font-weight: 400;
}

.goal-chip {
  display: inline-flex;
  margin-left: 4px;
  padding: 0 6px;
  border-radius: 9px;
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
}

.goal-chip--light,
.goal-chip--down,
.goal-chip--meet {
  border: 1px solid #b8dbff;
  background: #e6f2ff;
  color: #0054a6;
}

.cell-static,
.target-summary {
  display: block;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 1.4;
  white-space: pre-line;
  word-break: break-word;
}

.target-summary {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 0;
  cursor: pointer;
  text-align: left;
}

.target-summary-content {
  min-width: 0;
  flex: 1 1 auto;
  white-space: normal;
  overflow-wrap: anywhere;
}

.target-summary-content :deep(p),
.target-summary-content :deep(div) {
  display: inline;
  margin: 0;
}

.target-more-icon {
  width: 14px;
  height: 14px;
  margin-left: 0;
  flex: 0 0 14px;
  overflow: visible;
  color: #c0c4cc;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.25;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.target-more-icon__dot {
  fill: currentColor;
  stroke: none;
}

.target-summary:hover .target-more-icon,
.target-summary:focus-visible .target-more-icon {
  opacity: 1;
  color: inherit;
}

.level-sheet--quarter :deep(.planning-table-heading),
.level-sheet--month :deep(.planning-table-heading),
.level-sheet--achieve :deep(.planning-table-heading) {
  display: none;
}

.planning-table--quarter thead th.is-selected,
.planning-table--month thead th.col-period.is-selected {
  background: #e6f2ff;
}

.planning-table--quarter thead th.is-selected .period-head-label,
.planning-table--month thead th.col-period.is-selected .period-head-label,
.planning-table--month thead th.col-period.is-emphasis .period-head-label {
  color: #303133;
}

.planning-table thead th.is-selected,
.planning-table thead th.is-emphasis {
  color: #303133;
}

.planning-table--quarter thead th.is-selected .period-hint {
  color: #303133;
}

.planning-table--quarter tbody td.is-selected,
.planning-table--month tbody td.is-selected {
  background: transparent;
}

.planning-table--month thead th.col-period {
  background: #f5f7fa;
}

.planning-table--month thead th.col-period.is-emphasis {
  background: #e6f2ff;
}

.planning-table.planning-table--achievement thead th {
  background: #f5f7fa;
  color: #606266;
}

.planning-table.planning-table--achievement thead th.col-metric {
  background: #f5f7fa;
}

.planning-table.planning-table--achievement thead th.is-current {
  background: #e6f2ff;
  color: #303133;
}

/* 行内编辑下拉：外观由规范下拉控件提供，这里只定宽度 */
.management-select { width: 100%; }

.corner-attach {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 30;
  width: 280px;
  overflow: hidden;
  border: 1px solid #e1e4eb;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
}

.corner-attach-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px 6px 12px;
  border-bottom: 1px solid #f0f2f5;
  background: #faf9f5;
  color: #606266;
  font-size: 12px;
  font-weight: 600;
}

.corner-attach.is-collapsed .corner-attach-head {
  border-bottom: 0;
}

.corner-attach-body,
.file-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}

.corner-attach-body {
  max-height: 240px;
  padding: 10px 12px;
  overflow: auto;
}

.corner-upload {
  padding: 5px 12px;
  border: 1px solid #e6f2ff;
  border-radius: 8px;
  background: #e6f2ff;
  color: #0054a6;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.corner-upload:hover {
  border-color: #0081ff;
  background: #0081ff;
  color: #ffffff;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
}

.file-link {
  border: 0;
  background: transparent;
  color: #0054a6;
  font-size: 12px;
  text-align: left;
  word-break: break-all;
  cursor: pointer;
}

.file-del {
  border: 0;
  background: transparent;
  color: #dc2626;
  cursor: pointer;
}

.file-empty,
.upload-hint,
.attachment-error {
  margin: 0;
  color: #909399;
  font-size: 11px;
  line-height: 1.5;
}

.attachment-error {
  color: #dc2626;
}

.file-input {
  display: none;
}

.rich-head,
.rich-toolbar,
.note-actions,
.more-pop header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rich-head {
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f2f5;
}

.rich-head h2 {
  margin: 0;
  color: var(--color-black-hue-9);
  font-size: 15px;
}

.rich-close,
.more-pop header button {
  border: 0;
  background: transparent;
  color: #909399;
  font-size: 20px;
  cursor: pointer;
}

.rich-toolbar {
  flex-wrap: wrap;
  padding: 8px 12px;
  border-bottom: 1px solid #f0f2f5;
}

.rich-toolbar button {
  min-width: 30px;
  height: 30px;
  border: 1px solid #e1e4eb;
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
}

.rich-swatch {
  width: 20px;
  min-width: 20px;
  padding: 0;
}

.rich-body {
  min-height: 120px;
  padding: 12px 16px;
  outline: none;
  font-size: 14px;
  line-height: 1.6;
}

.rich-body--short {
  min-height: 64px;
  margin-top: 4px;
  border: 1px solid #e1e4eb;
  border-radius: 8px;
}

.rich-field {
  display: block;
  padding: 8px 14px;
  color: #909399;
  font-size: 11px;
}

.more-pop,
.goal-bubble {
  position: fixed;
  z-index: 40;
}

.more-pop {
  width: 280px;
  overflow: hidden;
  border: 1px solid #e1e4eb;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 14px 40px rgba(15, 23, 42, 0.22);
}

.more-pop header {
  justify-content: space-between;
  padding: 6px 10px;
  background: #faf9f5;
  font-size: 12px;
  font-weight: 600;
}

.more-pop div {
  max-height: 220px;
  padding: 10px 12px;
  overflow: auto;
  font-size: 13px;
  line-height: 1.6;
}

.goal-bubble {
  max-width: 300px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #1e293b;
  color: #f8fafc;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.management-empty-icon {
  width: 64px;
  height: 64px;
}

.mgt-bottom {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
</style>

<route>
{
  "path": "/performance-planning",
  "name": "PerformancePlanning",
  "meta": {
    "requiresAuth": true,
    "title": "业绩目标规划"
  }
}
</route>

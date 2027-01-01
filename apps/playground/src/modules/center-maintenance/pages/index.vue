<script setup lang="ts">
import BoeSelect from '../../../components/BoeSelect.vue'
import BoeButton from '../../../components/BoeButton.vue'
import BoeDialog from '../../../components/BoeDialog.vue'
import BoeInput from '../../../components/BoeInput.vue'
import {
  Input as TinyInput,
  Modal as TinyModal,
  Option as TinyOption,
  Select as TinySelect,
  Tag as TinyTag,
} from '@opentiny/vue'
import { IconChevronLeft } from '@opentiny/vue-icon'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { nextTick } from 'vue'
import BoeChevronIcon from '../components/BoeChevronIcon.vue'
import BoeDeleteIcon from '../components/BoeDeleteIcon.vue'
import TaskTable from '../components/TaskTable.vue'
import TaskEditor from '../components/TaskEditor.vue'
import SortHandle from '../components/SortHandle.vue'
import {
  cloneData,
  currentYear,
  downloadData,
  loadData,
  newGoal,
  newId,
  parseMaintenance,
  persistData,
  reorder,
  templateData,
  type CenterTask,
  type SortItem,
} from '../data/maintenance'
import { managementState } from '../../technical-management/data/technical-management'
import '../styles/maintenance.css'

const router = useRouter()
const BackIcon = IconChevronLeft()
const year = ref(currentYear)
const years = Array.from({ length: 6 }, (_, index) => currentYear - index)
const initial = loadData(year.value)
const saved = ref(initial.data)
const draft = ref(cloneData(initial.data))
const editing = ref(false)
const data = computed(() => (editing.value ? draft.value : saved.value))
const collapsed = ref(new Set<string>())
const goalCardElements = new Map<string, HTMLElement>()
function setGoalCardRef(id: string, element: unknown) {
  if (element instanceof HTMLElement) goalCardElements.set(id, element)
  else goalCardElements.delete(id)
}
async function addGoal() {
  const goal = newGoal()
  data.value.goals.push(goal)
  await nextTick()
  const card = goalCardElements.get(goal.id)
  if (!card) return
  card.scrollIntoView({ behavior: 'smooth', block: 'center' })
  card
    .querySelector<HTMLTextAreaElement>('.cm-goal-name-field textarea')
    ?.focus({ preventScroll: true })
}
const allCollapsed = computed(
  () =>
    data.value.goals.length > 0 && data.value.goals.every((goal) => collapsed.value.has(goal.id))
)
const message = ref(initial.error || '')
const messageError = ref(Boolean(initial.error))
const confirmOpen = ref(false)
const confirmMessage = ref('')
let confirmResolve: ((confirmed: boolean) => void) | null = null
function ask(text: string): Promise<boolean> {
  confirmMessage.value = text
  confirmOpen.value = true
  return new Promise((resolve) => {
    confirmResolve = resolve
  })
}
function answer(confirmed: boolean) {
  confirmResolve?.(confirmed)
  confirmResolve = null
  confirmOpen.value = false
}
watch(confirmOpen, (open) => {
  if (!open) answer(false)
})
function notice(text: string, error = false) {
  message.value = text
  messageError.value = error
}
function startEdit() {
  draft.value = cloneData(saved.value)
  editing.value = true
  message.value = ''
}
function cancel() {
  editing.value = false
  draft.value = cloneData(saved.value)
  message.value = ''
}
function save() {
  try {
    persistData(year.value, draft.value)
    saved.value = cloneData(draft.value)
    editing.value = false
    notice('保存成功')
  } catch {
    notice('保存失败，浏览器存储不可用或空间已满。请导出备份后重试。', true)
  }
}
async function changeYear(value: string | number | undefined) {
  if (value === undefined) return
  if (editing.value && !(await ask('切换年度将放弃本次未保存的修改，是否继续？'))) return
  year.value = Number(value)
  const loaded = loadData(year.value)
  saved.value = loaded.data
  draft.value = cloneData(loaded.data)
  editing.value = false
  collapsed.value = new Set()
  notice(loaded.error || '', Boolean(loaded.error))
}
onBeforeRouteLeave(async () => {
  if (!editing.value) return true
  if (!(await ask('离开页面将放弃本次未保存的修改，是否继续？'))) return false
  cancel()
  return true
})
async function goBack() {
  if (window.history.state?.back) router.back()
  else await router.push('/center-weekly-report-2')
}
function toggle(id: string) {
  const next = new Set(collapsed.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  collapsed.value = next
}
function foldAll(fold: boolean) {
  collapsed.value = fold ? new Set(data.value.goals.map((goal) => goal.id)) : new Set()
}
async function remove(label: string, action: () => void) {
  if (await ask(`确认删除${label}？保存后生效。`)) action()
}
function moveGoal(index: number, offset: number) {
  const target = data.value.goals[index + offset]
  if (target) reorder(data.value.goals, data.value.goals[index].id, target.id)
}
function dropGoal(event: DragEvent, targetId: string) {
  if (!editing.value) return
  try {
    const item = JSON.parse(
      event.dataTransfer?.getData('application/x-center-sort') || ''
    ) as SortItem
    if (item.kind === 'goal' && item.parent === 'root') reorder(data.value.goals, item.id, targetId)
  } catch {
    /* Ignore files and drags from other pages. */
  }
}

const showImport = ref(false)
const importFile = ref<File | null>(null)
const importError = ref('')
const importing = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const dropActive = ref(false)
function pickFile(file?: File) {
  importError.value = ''
  importFile.value = null
  if (!file) return
  if (!file.name.toLowerCase().endsWith('.json')) {
    importError.value = '仅支持 .json 文件'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    importError.value = '文件不能超过 5 MB'
    return
  }
  importFile.value = file
}
function fileChanged(event: Event) {
  pickFile((event.target as HTMLInputElement).files?.[0])
}
function dropFile(event: DragEvent) {
  dropActive.value = false
  pickFile(event.dataTransfer?.files[0])
}
function openImport() {
  importFile.value = null
  importError.value = ''
  if (fileInput.value) fileInput.value.value = ''
  showImport.value = true
}
async function importData() {
  if (!importFile.value) {
    importError.value = '请先选择要导入的文件'
    return
  }
  importing.value = true
  try {
    const parsed = parseMaintenance(JSON.parse(await importFile.value.text()))
    draft.value = parsed
    collapsed.value = new Set()
    showImport.value = false
    notice('导入成功，点击“保存”后生效。')
  } catch (error) {
    importError.value = `导入失败：${error instanceof Error ? error.message : '无法读取文件'}`
  } finally {
    importing.value = false
  }
}

const bindOpen = ref(false)
const bindTask = ref<CenterTask | null>(null)
const selectedProject = ref('')
const customProject = reactive({ name: '', code: '', status: '正常', tag: '企划' })
const bindError = ref('')
const availableProjects = computed(() =>
  managementState.projects.filter(
    (project) => !bindTask.value?.projects.some((linked) => linked.code === project.code)
  )
)
function openBinding(task: CenterTask) {
  bindTask.value = task
  selectedProject.value = ''
  Object.assign(customProject, { name: '', code: '', status: '正常', tag: '企划' })
  bindError.value = ''
  bindOpen.value = true
}
function bindProject() {
  if (!bindTask.value) return
  const selected = managementState.projects.find((project) => project.id === selectedProject.value)
  const project = selected
    ? { name: selected.name, code: selected.code, status: '正常', tag: selected.status }
    : customProject
  if (!project.name.trim() || !project.code.trim()) {
    bindError.value = '请选择项目，或填写项目名称和编号'
    return
  }
  if (bindTask.value.projects.some((linked) => linked.code === project.code.trim())) {
    bindError.value = '该项目已绑定'
    return
  }
  bindTask.value.projects.push({
    id: newId(),
    name: project.name.trim(),
    code: project.code.trim(),
    status: project.status,
    tag: project.tag,
  })
  bindOpen.value = false
}
</script>

<template>
  <section class="cm-page" :class="{ 'cm-editing': editing }" aria-label="中心维护">
    <header class="cm-head boe-content-surface boe-content-surface--filter">
      <BoeButton class="cm-back" aria-label="返回上一页" title="返回上一页" @click="goBack"
        ><BackIcon
      /></BoeButton>
      <span
        class="cm-avatar boe-avatar boe-avatar--large boe-avatar--circle boe-avatar--text"
        role="img"
        aria-label="AI+产品应用中心头像"
        >A</span
      >
      <div class="cm-center-info">
        <h1>AI+产品应用中心</h1>
        <p>负责人：张超</p>
      </div>
      <div class="cm-head-actions">
        <BoeSelect
          :model-value="year"
          aria-label="选择年度"
          class="cm-year"
          :options="years.map((value) => ({ value, label: `${value}年` }))"
          @update:model-value="changeYear"
        />
        <BoeButton size="small" @click="downloadData(data, `中心维护目标任务_${year}年.json`)"
          >导出本地</BoeButton
        >
        <template v-if="editing">
          <BoeButton size="small" @click="openImport">导入</BoeButton>
          <BoeButton size="small" @click="cancel">取消</BoeButton>
          <BoeButton size="small" type="primary" @click="save">保存</BoeButton>
        </template>
        <BoeButton v-else size="small" type="primary" @click="startEdit">编辑</BoeButton>
      </div>
    </header>
    <div
      v-if="message"
      class="cm-notice"
      :class="{ 'cm-error': messageError }"
      :role="messageError ? 'alert' : 'status'"
    >
      <svg class="cm-notice-icon" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5" />
        <path
          v-if="messageError"
          d="m5.5 5.5 5 5m0-5-5 5"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.5"
        />
        <path
          v-else
          d="m4.5 8.1 2.2 2.2 4.8-4.8"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
        />
      </svg>
      <span class="cm-notice-message">{{ message }}</span>
      <button type="button" aria-label="关闭提示" @click="message = ''">×</button>
    </div>
    <div class="cm-board-heading">
      <div class="cm-board-title">
        <span class="cm-board-title-mark" aria-hidden="true"></span>
        <h2>目标任务总览</h2>
      </div>
      <div class="cm-board-actions">
        <BoeButton v-if="editing" class="cm-add-goal" size="small" @click="addGoal"
          >＋ 添加目标</BoeButton
        >
        <BoeButton class="cm-fold-all" @click="foldAll(!allCollapsed)">
          <BoeChevronIcon :direction="allCollapsed ? 'down' : 'up'" />
          {{ allCollapsed ? '全部展开' : '全部收起' }}
        </BoeButton>
      </div>
    </div>
    <div class="cm-goals">
      <article
        v-for="(goal, index) in data.goals"
        :key="goal.id"
        :ref="(element) => setGoalCardRef(goal.id, element)"
        class="cm-goal-card boe-content-surface boe-content-surface--content"
        @dragover.prevent
        @drop.prevent.stop="dropGoal($event, goal.id)"
      >
        <div class="cm-goal-head">
          <button
            type="button"
            class="cm-fold"
            :aria-label="`${collapsed.has(goal.id) ? '展开' : '折叠'}目标${index + 1}`"
            :aria-expanded="!collapsed.has(goal.id)"
            @click="toggle(goal.id)"
          >
            <BoeChevronIcon :direction="collapsed.has(goal.id) ? 'right' : 'down'" />
          </button>
          <SortHandle
            v-if="editing"
            :item="{ kind: 'goal', parent: 'root', id: goal.id }"
            :label="`目标${index + 1}`"
            @move="moveGoal(index, $event)"
          />
          <span class="cm-goal-index">目标{{ index + 1 }}</span>
          <div v-if="!editing" class="cm-goal-summary" @click="toggle(goal.id)">
            <div>
              <h3>{{ goal.name || '未命名目标' }}</h3>
              <TinyTag class="cm-tag" :class="{ 'cm-tag-brand': goal.level === 'CTO级' }">{{
                goal.level
              }}</TinyTag>
              <span v-if="collapsed.has(goal.id)" class="cm-muted">
                <span class="cm-task-count">{{ goal.tasks.length }}</span> 个任务
              </span>
            </div>
            <p>{{ goal.desc || '—' }}</p>
          </div>
          <BoeButton
            v-if="editing"
            size="mini"
            class="cm-danger"
            aria-label="删除目标"
            @click="remove('该目标', () => data.goals.splice(index, 1))"
            ><BoeDeleteIcon
          /></BoeButton>
        </div>
        <div v-if="editing && !collapsed.has(goal.id)" class="cm-goal-fields">
          <label class="cm-goal-name-field"
            ><span>目标名称</span
            ><TinyInput
              v-model="goal.name"
              type="textarea"
              :rows="2"
              resize="vertical"
              aria-label="目标名称"
          /></label>
          <label class="cm-level-field"
            ><span>目标等级</span
            ><BoeSelect
              v-model="goal.level"
              aria-label="目标等级"
              :options="['CTO级', '非CTO级'].map((value) => ({ value, label: value }))"
          /></label>
          <label class="cm-description-field"
            ><span>目标描述</span
            ><TinyInput
              v-model="goal.desc"
              type="textarea"
              :rows="2"
              resize="vertical"
              aria-label="目标描述"
          /></label>
        </div>
        <div v-if="!collapsed.has(goal.id)" class="cm-goal-body">
          <TaskEditor
            v-if="editing"
            v-model:goal="data.goals[index]"
            @remove="remove"
            @bind="openBinding"
          />
          <TaskTable
            v-else
            v-model:goal="data.goals[index]"
            :editing="editing"
            @remove="remove"
            @bind="openBinding"
          />
        </div>
      </article>
      <div
        v-if="!data.goals.length"
        class="cm-empty cm-empty-card boe-content-surface boe-content-surface--content"
      >
        {{ year }}年暂无目标{{ editing ? '，请添加目标或导入数据' : '，点击编辑开始维护' }}
      </div>
    </div>

    <TinyModal
      v-model="showImport"
      title="导入目标任务"
      width="560"
      :esc-closable="!importing"
      :show-footer="false"
    >
      <div class="cm-modal-content">
        <label class="cm-field-label">选择文件</label>
        <button
          type="button"
          class="cm-upload"
          :class="{ 'cm-dragover': dropActive }"
          @click="fileInput?.click()"
          @dragover.prevent="dropActive = true"
          @dragleave.prevent="dropActive = false"
          @drop.prevent="dropFile"
        >
          <strong>点击选择，或将文件拖拽到此处</strong><span>仅支持 .json 文件，最大 5 MB</span>
          <span v-if="importFile">已选择：{{ importFile.name }}</span>
        </button>
        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="cm-sr-only"
          aria-label="导入 JSON 文件"
          @change="fileChanged"
        />
        <div class="cm-template">
          <span>数据模板</span
          ><BoeButton
            size="mini"
            @click="downloadData(templateData(), '中心维护目标任务_模板.json')"
            >下载模板</BoeButton
          >
        </div>
        <p class="cm-muted">
          按模板填写后，导入将覆盖{{ year }}年当前编辑内容；点击保存后生效，取消编辑可恢复。
        </p>
        <p v-if="importError" role="alert" class="cm-error">{{ importError }}</p>
        <div class="cm-modal-actions">
          <BoeButton :disabled="importing" @click="showImport = false">取消</BoeButton>
          <BoeButton type="primary" :loading="importing" @click="importData">导入</BoeButton>
        </div>
      </div>
    </TinyModal>
    <BoeDialog v-if="bindOpen" title="绑定项目" @close="bindOpen = false">
      <div class="cm-modal-content cm-bind-modal-content">
        <label class="cm-field-label">选择已有项目</label>
        <TinySelect
          v-model="selectedProject"
          filterable
          clearable
          placeholder="搜索项目名称"
          aria-label="选择关联项目"
        >
          <TinyOption
            v-for="project in availableProjects"
            :key="project.id"
            :value="project.id"
            :label="`${project.name} · ${project.code}`"
          />
        </TinySelect>
        <template v-if="!selectedProject">
          <p class="cm-muted">或手动填写关联项目</p>
          <label class="cm-modal-field"
            >项目名称<BoeInput v-model="customProject.name" aria-label="项目名称"
          /></label>
          <label class="cm-modal-field"
            >项目编号<BoeInput v-model="customProject.code" aria-label="项目编号"
          /></label>
          <div class="cm-modal-columns">
            <label class="cm-modal-field"
              >状态<BoeSelect
                v-model="customProject.status"
                aria-label="项目状态"
                :options="['正常', '有风险', '延期'].map((value) => ({ value, label: value }))"
            /></label>
            <label class="cm-modal-field"
              >阶段<BoeSelect
                v-model="customProject.tag"
                aria-label="项目阶段"
                :options="
                  ['企划', '在研', '结题', '取消'].map((value) => ({ value, label: value }))
                "
            /></label>
          </div>
        </template>
        <p v-if="bindError" class="cm-error" role="alert">{{ bindError }}</p>
        <div class="cm-modal-actions">
          <BoeButton @click="bindOpen = false">取消</BoeButton>
          <BoeButton type="primary" @click="bindProject">确认绑定</BoeButton>
        </div>
      </div>
    </BoeDialog>
    <BoeDialog v-if="confirmOpen" title="请确认" :divider="false" @close="answer(false)">
      <div class="cm-modal-content cm-confirm-modal-content">
        <p>{{ confirmMessage }}</p>
      </div>
      <template #footer>
        <button
          type="button"
          class="boe-dialog__button boe-dialog__button--cancel"
          @click="answer(false)"
        >
          取消
        </button>
        <button
          type="button"
          class="boe-dialog__button boe-dialog__button--confirm"
          @click="answer(true)"
        >
          确认
        </button>
      </template>
    </BoeDialog>
  </section>
</template>

<route>
{
  "path": "/center-maintenance",
  "name": "CenterMaintenance",
  "meta": { "layout": "MainLayout", "requiresAuth": true, "title": "中心维护" }
}
</route>

<script setup lang="ts">
import BoeButton from '../../../components/BoeButton.vue'
import { computed, reactive, ref, watch } from 'vue'
import SpecSelect from '#/components/SpecSelect.vue'

export interface WizardProject {
  id: number
  name: string
  code: string
  direction: string
  detail: string
  field: string
  subdivision: string
  organization: string
  pm: string
  start?: string
  end?: string
  lifecycle?: string
}

export interface WizardPayload {
  name: string
  year: string
  quarter: string
  start: string
  end: string
  description: string
  categories: string[]
  scope: WizardProject[]
  /** 项目级人员配置：填报人 / 知会人，key 为项目 id */
  fillers: Record<number, string>
  notifiers: Record<number, string[]>
}

const props = defineProps<{
  open: boolean
  projects: WizardProject[]
  categories: string[]
  people: string[]
  editing?: boolean
  initial?: Partial<WizardPayload>
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', payload: WizardPayload): void
  (e: 'submit', payload: WizardPayload): void
}>()

const steps = ['基本信息', '收集范围', '发送预览']

const form = reactive({
  name: '',
  year: '2026',
  quarter: 'Q4',
  start: '2026-11-16',
  end: '2026-11-30',
  description: '',
  categories: [] as string[],
})

const step = ref(1)
const scopeIds = ref<number[]>([])
const leftChecked = ref<number[]>([])
const rightChecked = ref<number[]>([])
const confirmOpen = ref(false)
const fillers = reactive<Record<number, string>>({})
const notifiers = reactive<Record<number, string[]>>({})

const scopeFilter = reactive({
  direction: '全部',
  detail: '全部',
  field: '全部',
  lifecycle: '全部',
  keyword: '',
  startFrom: '',
  startTo: '',
  endFrom: '',
  endTo: '',
})

function reset() {
  const init = props.initial || {}
  form.name = init.name || ''
  form.year = init.year || '2026'
  form.quarter = init.quarter || 'Q4'
  form.start = init.start || '2026-11-16'
  form.end = init.end || '2026-11-30'
  form.description = init.description || ''
  form.categories = init.categories?.length ? [...init.categories] : [...props.categories]
  scopeIds.value = init.scope?.map((item) => item.id) || []
  Object.keys(fillers).forEach((key) => delete fillers[Number(key)])
  Object.keys(notifiers).forEach((key) => delete notifiers[Number(key)])
  ;(init.fillers ? Object.entries(init.fillers) : []).forEach(([id, person]) => {
    fillers[Number(id)] = person
  })
  ;(init.notifiers ? Object.entries(init.notifiers) : []).forEach(([id, list]) => {
    notifiers[Number(id)] = [...list]
  })
  step.value = 1
  leftChecked.value = []
  rightChecked.value = []
  confirmOpen.value = false
  Object.assign(scopeFilter, {
    direction: '全部',
    detail: '全部',
    field: '全部',
    lifecycle: '全部',
    keyword: '',
    startFrom: '',
    startTo: '',
    endFrom: '',
    endTo: '',
  })
}

watch(
  () => props.open,
  (open) => {
    if (open) reset()
  },
  { immediate: true }
)

const options = (key: keyof WizardProject) => [
  ...new Set(props.projects.map((p) => String(p[key] ?? '')).filter((v) => v && v !== '—')),
]

function inRange(value: string | undefined, from: string, to: string) {
  const date = value || ''
  if (!date) return !from && !to
  if (from && date < from) return false
  if (to && date > to) return false
  return true
}

const candidates = computed(() =>
  props.projects.filter((p) => {
    const q = scopeFilter.keyword.trim().toLowerCase()
    return (
      (scopeFilter.direction === '全部' || p.direction === scopeFilter.direction) &&
      (scopeFilter.detail === '全部' || p.detail === scopeFilter.detail) &&
      (scopeFilter.field === '全部' || p.field === scopeFilter.field) &&
      (scopeFilter.lifecycle === '全部' || p.lifecycle === scopeFilter.lifecycle) &&
      (!q || `${p.name} ${p.code}`.toLowerCase().includes(q)) &&
      inRange(p.start, scopeFilter.startFrom, scopeFilter.startTo) &&
      inRange(p.end, scopeFilter.endFrom, scopeFilter.endTo)
    )
  })
)

/** 左侧待选：符合筛选条件且尚未纳入 */
const leftPool = computed(() => candidates.value.filter((p) => !scopeIds.value.includes(p.id)))
/** 右侧已选：不受筛选影响，避免筛完看不到已选内容 */
const rightPool = computed(() => props.projects.filter((p) => scopeIds.value.includes(p.id)))

function toggle(list: number[], id: number, on: boolean) {
  if (on) {
    if (!list.includes(id)) list.push(id)
  } else {
    const index = list.indexOf(id)
    if (index >= 0) list.splice(index, 1)
  }
}

function moveRight(ids: number[]) {
  if (!ids.length) return
  scopeIds.value = [...new Set([...scopeIds.value, ...ids])]
  leftChecked.value = []
}

function moveLeft(ids: number[]) {
  if (!ids.length) return
  scopeIds.value = scopeIds.value.filter((id) => !ids.includes(id))
  rightChecked.value = []
}

function toggleAll(side: 'left' | 'right', on: boolean) {
  if (side === 'left')
    leftChecked.value = on
      ? leftPool.value
          .filter((p) => !rightPool.value.some((item) => item.id === p.id))
          .map((p) => p.id)
      : []
  else rightChecked.value = on ? rightPool.value.map((p) => p.id) : []
}

function searchPeople(project: WizardProject) {
  const contact = props.people[0] || ''
  return contact
}

function fillerOf(project: WizardProject) {
  if (fillers[project.id]) return fillers[project.id]
  return props.people.includes('陈默') ? '陈默' : props.people[0] || ''
}

function notifierOf(project: WizardProject) {
  if (notifiers[project.id]) return notifiers[project.id]
  return [searchPeople(project)].filter(Boolean)
}

function addNotifier(project: WizardProject, person: string) {
  if (!person) return
  const list = notifierOf(project)
  if (!list.includes(person)) notifiers[project.id] = [...list, person]
  else notifiers[project.id] = [...list]
}

function removeNotifier(project: WizardProject, person: string) {
  notifiers[project.id] = notifierOf(project).filter((item) => item !== person)
}

const step1Invalid = computed(
  () =>
    !form.name.trim() ||
    !form.start ||
    !form.end ||
    form.start > form.end ||
    !form.categories.length
)
const step2Invalid = computed(() => !scopeIds.value.length)

function next() {
  if (step.value === 1 && step1Invalid.value) return
  if (step.value === 2 && step2Invalid.value) return
  step.value = Math.min(3, step.value + 1)
}

function payload(): WizardPayload {
  const scope = props.projects.filter((p) => scopeIds.value.includes(p.id))
  const fillerMap: Record<number, string> = {}
  const notifyMap: Record<number, string[]> = {}
  scope.forEach((project) => {
    fillerMap[project.id] = fillerOf(project)
    notifyMap[project.id] = notifierOf(project)
  })
  return {
    name: form.name.trim(),
    year: form.year,
    quarter: form.quarter,
    start: form.start,
    end: form.end,
    description: form.description,
    categories: [...form.categories],
    scope,
    fillers: fillerMap,
    notifiers: notifyMap,
  }
}

function confirmSubmit() {
  confirmOpen.value = false
  emit('submit', payload())
}

function exportPreview() {
  const scope = props.projects.filter((p) => scopeIds.value.includes(p.id))
  if (!scope.length) return
  const head = [
    'AI+方向',
    'AI+细分方向',
    '业务领域',
    '业务细分领域',
    '项目名称',
    '项目编号',
    'PM',
    '填报人',
    '知会人',
  ]
  const rows = scope.map((p) => [
    p.direction,
    p.detail,
    p.field,
    p.subdivision,
    p.name,
    p.code,
    p.pm,
    fillerOf(p),
    notifierOf(p).join('、'),
  ])
  const csv = [head, ...rows]
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n')
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${form.name || '发送预览'}-明细.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal wiz-modal" role="dialog" aria-modal="true" aria-labelledby="wiz-title">
      <header>
        <div class="wiz-head">
          <strong id="wiz-title">{{ editing ? '编辑草稿任务' : '发起新任务' }}</strong>
          <span class="wiz-sub">第 {{ step }} 步 · {{ steps[step - 1] }}</span>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <ol class="wiz-steps">
        <li
          v-for="(label, index) in steps"
          :key="label"
          :class="{ on: step === index + 1, done: step > index + 1 }"
        >
          <i>{{ index + 1 }}</i
          ><span>{{ label }}</span>
        </li>
      </ol>

      <!-- 第 1 步：基本信息 -->
      <div v-if="step === 1" class="wiz-body">
        <label class="field is-required">
          <span>任务名称</span>
          <input v-model="form.name" placeholder="如：2026 年 Q4 业务价值专项收集" />
        </label>
        <div class="grid-2">
          <label class="field is-required">
            <span>填报周期 · 年份</span>
            <SpecSelect
              v-model="form.year"
              :options="
                ['2024', '2025', '2026', '2027', '2028'].map((y) => ({
                  label: `${y} 年`,
                  value: y,
                }))
              "
            />
          </label>
          <label class="field is-required">
            <span>填报周期 · 季度</span>
            <SpecSelect v-model="form.quarter" :values="['Q1', 'Q2', 'Q3', 'Q4']" />
          </label>
        </div>
        <div class="grid-2">
          <label class="field is-required">
            <span>填报开始时间</span>
            <input v-model="form.start" type="date" />
          </label>
          <label class="field">
            <span>填报结束时间</span>
            <input v-model="form.end" type="date" />
          </label>
        </div>
        <div class="field is-required">
          <span>填写内容设置</span>
          <div class="sec-row">
            <button
              v-for="c in categories"
              :key="c"
              type="button"
              class="sec-pill"
              :class="{ on: form.categories.includes(c) }"
              :aria-pressed="form.categories.includes(c)"
              @click="
                form.categories.includes(c)
                  ? (form.categories = form.categories.filter((item) => item !== c))
                  : form.categories.push(c)
              "
            >
              <span v-if="form.categories.includes(c)" aria-hidden="true">✓</span>{{ c }}
            </button>
          </div>
          <p class="hint">选中的模块会出现在填报人的填报页里，未选中的不展示。</p>
        </div>
        <label class="field">
          <span>填报说明（展示给填报人）</span>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="说明填报口径、可用数据来源、截止时间等"
          ></textarea>
        </label>
      </div>

      <!-- 第 2 步：收集范围 -->
      <div v-else-if="step === 2" class="wiz-body is-fill">
        <div class="scope-filter">
          <label class="sf">
            <span>AI+方向</span>
            <SpecSelect
              v-model="scopeFilter.direction"
              all-label="全部"
              :values="options('direction')"
            />
          </label>
          <label class="sf">
            <span>AI+细分方向</span>
            <SpecSelect v-model="scopeFilter.detail" all-label="全部" :values="options('detail')" />
          </label>
          <label class="sf">
            <span>业务领域</span>
            <SpecSelect v-model="scopeFilter.field" all-label="全部" :values="options('field')" />
          </label>
          <label class="sf">
            <span>项目状态</span>
            <SpecSelect
              v-model="scopeFilter.lifecycle"
              all-label="全部"
              :values="options('lifecycle')"
            />
          </label>
          <label class="sf">
            <span>项目名称</span>
            <input v-model="scopeFilter.keyword" placeholder="名称 / 编号" />
          </label>
          <label class="sf sf-range">
            <span>立项时间</span>
            <span class="range"
              ><input v-model="scopeFilter.startFrom" type="date" aria-label="立项开始日期" /><i
                >→</i
              ><input v-model="scopeFilter.startTo" type="date" aria-label="立项结束日期"
            /></span>
          </label>
          <label class="sf sf-range">
            <span>结项时间</span>
            <span class="range"
              ><input v-model="scopeFilter.endFrom" type="date" aria-label="结项开始日期" /><i>→</i
              ><input v-model="scopeFilter.endTo" type="date" aria-label="结项结束日期"
            /></span>
          </label>
          <div class="sf-actions">
            <BoeButton
              @click="
                Object.assign(scopeFilter, {
                  direction: '全部',
                  detail: '全部',
                  field: '全部',
                  lifecycle: '全部',
                  keyword: '',
                  startFrom: '',
                  startTo: '',
                  endFrom: '',
                  endTo: '',
                })
              "
              >重置</BoeButton
            >
          </div>
        </div>

        <div class="transfer">
          <section class="tp">
            <header>
              <label class="tp-check"
                ><input
                  type="checkbox"
                  :checked="leftPool.length > 0 && leftChecked.length === leftPool.length"
                  @change="toggleAll('left', ($event.target as HTMLInputElement).checked)"
                />
                全选</label
              >
              <span class="tp-count"
                >待选项目 <b>{{ leftPool.length }}</b> 个<template v-if="leftChecked.length">
                  · 已勾选 <b>{{ leftChecked.length }}</b></template
                ></span
              >
            </header>
            <div class="tp-list">
              <label v-for="p in leftPool" :key="p.id" class="tr-card">
                <input
                  type="checkbox"
                  :checked="leftChecked.includes(p.id)"
                  @change="toggle(leftChecked, p.id, ($event.target as HTMLInputElement).checked)"
                />
                <span class="tr-body">
                  <b>{{ p.name }}</b
                  ><small>{{ p.code }}</small>
                  <em>立项 {{ p.start || '—' }}　结项 {{ p.end || '—' }}　PM {{ p.pm }}</em>
                </span>
              </label>
              <p v-if="!leftPool.length" class="tr-empty">暂无符合条件的项目</p>
            </div>
          </section>

          <div class="transfer-mid">
            <button
              type="button"
              class="transfer-btn"
              :disabled="!leftChecked.length"
              title="移入右侧"
              @click="moveRight(leftChecked)"
            >
              ›
            </button>
            <button
              type="button"
              class="transfer-btn"
              :disabled="!rightChecked.length"
              title="移回左侧"
              @click="moveLeft(rightChecked)"
            >
              ‹
            </button>
          </div>

          <section class="tp">
            <header>
              <label class="tp-check"
                ><input
                  type="checkbox"
                  :checked="rightPool.length > 0 && rightChecked.length === rightPool.length"
                  @change="toggleAll('right', ($event.target as HTMLInputElement).checked)"
                />
                全选</label
              >
              <span class="tp-count"
                >已选项目：<b>{{ rightPool.length }}</b> 个</span
              >
            </header>
            <div class="tp-list">
              <label v-for="p in rightPool" :key="p.id" class="tr-card on">
                <input
                  type="checkbox"
                  :checked="rightChecked.includes(p.id)"
                  @change="toggle(rightChecked, p.id, ($event.target as HTMLInputElement).checked)"
                />
                <span class="tr-body">
                  <b>{{ p.name }}</b
                  ><small>{{ p.code }}</small>
                  <em>立项 {{ p.start || '—' }}　结项 {{ p.end || '—' }}　PM {{ p.pm }}</em>
                </span>
              </label>
              <p v-if="!rightPool.length" class="tr-empty">尚未选择项目，从左侧移入</p>
            </div>
          </section>
        </div>
      </div>

      <!-- 第 3 步：发送预览 -->
      <div v-else class="wiz-body wiz-preview is-fill">
        <div class="preview-head">
          <span
            >已纳入 <b>{{ rightPool.length }}</b> 个项目，可逐条确认填报人与知会人</span
          >
          <BoeButton @click="exportPreview">导出明细</BoeButton>
        </div>
        <div class="preview-wrap">
          <table>
            <thead>
              <tr>
                <th>AI+方向</th>
                <th>AI+细分方向</th>
                <th>业务领域</th>
                <th>业务细分领域</th>
                <th class="col-name">项目名称</th>
                <th>PM</th>
                <th>填报人</th>
                <th>知会人</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in rightPool" :key="p.id">
                <td>{{ p.direction }}</td>
                <td>{{ p.detail }}</td>
                <td>{{ p.field }}</td>
                <td>{{ p.subdivision }}</td>
                <td class="col-name">
                  <b>{{ p.name }}</b
                  ><small>{{ p.code }}</small>
                </td>
                <td>{{ p.pm }}</td>
                <td>
                  <SpecSelect
                    class="cell-select"
                    size="sm"
                    :model-value="fillerOf(p)"
                    :values="people"
                    @change="fillers[p.id] = String($event)"
                  />
                </td>
                <td>
                  <div class="chips">
                    <span v-for="person in notifierOf(p)" :key="person" class="chip">
                      {{ person
                      }}<button
                        type="button"
                        :aria-label="'移除 ' + person"
                        @click="removeNotifier(p, person)"
                      >
                        ×
                      </button>
                    </span>
                    <SpecSelect
                      class="chip-add"
                      aria-label="添加知会人"
                      placeholder="＋ 添加"
                      :model-value="''"
                      :values="people.filter((item) => !notifierOf(p).includes(item))"
                      @change="addNotifier(p, String($event))"
                    />
                  </div>
                </td>
              </tr>
              <tr v-if="!rightPool.length">
                <td colspan="8" class="empty">尚未选择项目</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <footer>
        <BoeButton @click="emit('close')">取消</BoeButton>
        <span class="foot-gap"></span>
        <BoeButton :disabled="step === 1 && step1Invalid" @click="emit('save', payload())"
          >暂存</BoeButton
        >
        <button v-if="step > 1" type="button" class="normal" @click="step--">上一步</button>
        <button
          v-if="step < 3"
          type="button"
          class="primary"
          :disabled="step === 1 ? step1Invalid : step2Invalid"
          @click="next"
        >
          下一步
        </button>
        <BoeButton v-else type="primary" :disabled="step2Invalid" @click="confirmOpen = true"
          >确认发送</BoeButton
        >
      </footer>

      <div v-if="confirmOpen" class="confirm-mask" @click.self="confirmOpen = false">
        <section
          class="confirm-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-title"
        >
          <header>
            <strong id="publish-title">确认发送</strong
            ><button class="close" aria-label="关闭" @click="confirmOpen = false">×</button>
          </header>
          <div class="pub-grid">
            <div class="pub-row">
              <span>任务名称</span><b>{{ form.name }}</b>
            </div>
            <div class="pub-row">
              <span>填报周期</span><b>{{ form.year }} 年 {{ form.quarter }}</b>
            </div>
            <div class="pub-row">
              <span>任务时间</span><b>{{ form.start }} 至 {{ form.end }}</b>
            </div>
            <div class="pub-row">
              <span>收集模块</span
              ><span class="pub-chips"
                ><i v-for="c in form.categories" :key="c">{{ c }}</i></span
              >
            </div>
            <div class="pub-row">
              <span>填报说明</span>
              <p>{{ form.description || '—' }}</p>
            </div>
            <div class="pub-row">
              <span>涉及项目</span><b>{{ rightPool.length }} 个</b>
            </div>
          </div>
          <p class="hint">点击「确定」后完成发送，任务进入进行中状态，填报人会收到待办。</p>
          <footer>
            <BoeButton @click="confirmOpen = false">取消</BoeButton>
            <BoeButton type="primary" @click="confirmSubmit">确定</BoeButton>
          </footer>
        </section>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* 弹窗外壳：控件外观由全局表单样式提供，这里只负责布局 */
.wiz-modal {
  max-height: 90vh;
  width: min(1080px, 100%);
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}
.wiz-modal > header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 24px 14px;
  border-bottom: 1px solid var(--divider-hue-2, #e1e4eb);
}
.wiz-head {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
}
.wiz-sub {
  font-size: 12px;
  font-weight: 400;
  color: var(--text-hue-3, #909399);
}
.close {
  flex: none;
  border: 0;
  background: none;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  color: #909399;
}

.wiz-steps {
  display: flex;
  gap: 28px;
  margin: 0;
  padding: 14px 24px;
  list-style: none;
  border-bottom: 1px solid var(--divider-hue-2, #e1e4eb);
  background: var(--bg-hue-1, #fcfcfc);
}
.wiz-steps li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-hue-3, #909399);
}
.wiz-steps i {
  display: grid;
  width: 20px;
  height: 20px;
  place-items: center;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 50%;
  font-size: 11px;
  font-style: normal;
  background: #fff;
}
.wiz-steps li.on {
  color: var(--color-primary-hue-6, #0081ff);
  font-weight: 600;
}
.wiz-steps li.on i {
  border-color: var(--color-primary-hue-6, #0081ff);
  background: var(--color-primary-hue-6, #0081ff);
  color: #fff;
}
.wiz-steps li.done {
  color: var(--text-hue-2, #606266);
}
.wiz-steps li.done i {
  border-color: var(--color-success-hue-7, #009c49);
  color: var(--color-success-hue-7, #009c49);
}

.wiz-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 18px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
/* 第 2/3 步内容撑满剩余高度，由内部列表/表格各自滚动，避免整块被弹窗底边切断 */
.wiz-body.is-fill {
  overflow: hidden;
  gap: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--text-hue-2, #606266);
}
/* 竖向排布的字段里，下拉占满整列 */
.field .spec-select,
.sf .spec-select {
  width: 100%;
}
/* 竖向排布的字段里，下拉占满整列 */
.field .spec-select,
.sf .spec-select {
  width: 100%;
}
.field > span {
  font-weight: 500;
}
.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-hue-3, #909399);
}

.sec-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
/* 填写内容多选：规范次要按钮的圆角（原来 15px 是胶囊形） */
.sec-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-2, #606266);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.sec-pill:hover {
  border-color: var(--color-primary-hue-4, #5caeff);
  color: var(--color-primary-hue-6, #0081ff);
}
.sec-pill.on {
  border-color: var(--color-primary-hue-6, #0081ff);
  background: rgba(0, 129, 255, 0.08);
  color: var(--color-primary-hue-6, #0081ff);
  font-weight: 500;
}
.sec-pill span {
  font-size: 12px;
}

/* 收集范围：筛选 + 穿梭框
 * 固定 5 列等宽（不是 auto-fill）：列宽由容器宽度取整决定时，同样宽度的字段会差几像素，
 * 排在一起就是「长短不一」。7 个字段刚好两行铺满 —— 第 1 行 5 个单值控件，
 * 第 2 行两个日期区间各占 2 列 + 重置占最后 1 列右对齐，行尾不留空洞。 */
.scope-filter {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 6px;
  background: var(--bg-hue-1, #fcfcfc);
}
.sf {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  color: var(--text-hue-2, #606266);
}
/* 标签统一 18px 行高：字段名长短不一时，下面控件顶边才对得齐 */
.sf > span:first-child {
  display: block;
  line-height: 18px;
}
.sf-range {
  grid-column: span 2;
}
.sf-actions {
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
}

/* 日期区间：一个外框包住两个日期，和单值控件同高同宽，不是两个独立输入框拼起来 */
.range {
  display: flex;
  align-items: center;
  gap: 2px;
  box-sizing: border-box;
  height: 32px;
  padding: 0 6px 0 8px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}
.range:hover {
  border-color: var(--color-primary-hue-4, #5caeff);
}
.range:focus-within {
  border-color: var(--color-primary-hue-6, #0081ff);
  box-shadow: 0 0 0 2px var(--input-focus-shadow-color, #e6f2ff);
}
/* 内部两个日期不画自己的边框，视觉上属于同一个控件 */
.range input {
  flex: 1 1 0;
  min-width: 0;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  font-size: 13px;
}
.range input:hover,
.range input:focus {
  border: 0;
  box-shadow: none;
  outline: none;
}
.range input::-webkit-calendar-picker-indicator {
  margin: 0;
  opacity: 0.55;
  cursor: pointer;
}
.range i {
  flex: none;
  padding: 0 5px;
  color: var(--text-hue-3, #909399);
  font-style: normal;
  font-size: 12px;
}

.transfer {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: 1fr 44px 1fr;
  gap: 12px;
  min-height: 220px;
}
.tp {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 6px;
  overflow: hidden;
}
.tp > header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--divider-hue-2, #e1e4eb);
  background: var(--bg-card-hue-1, #f5f7fa);
  font-size: 12px;
}
.tp-check {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-hue-2, #606266);
  cursor: pointer;
}
.tp-count b {
  color: var(--color-primary-hue-6, #0081ff);
}
.tp-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tr-card {
  display: flex;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.tr-card:hover {
  border-color: var(--color-primary-hue-4, #5caeff);
}
.tr-card.on {
  border-color: var(--color-primary-hue-6, #0081ff);
  background: rgba(0, 129, 255, 0.05);
}
.tr-card input {
  margin-top: 2px;
  flex: none;
}
.tr-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.tr-body b {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-hue-1, #303133);
}
.tr-body small {
  font-size: 11px;
  color: var(--text-hue-3, #909399);
}
.tr-body em {
  font-size: 11px;
  font-style: normal;
  color: var(--text-hue-2, #606266);
}
.tr-empty {
  margin: 0;
  padding: 24px 0;
  text-align: center;
  font-size: 12px;
  color: var(--text-hue-3, #909399);
}
.transfer-mid {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.transfer-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-2, #606266);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.transfer-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.transfer-btn:not(:disabled):hover {
  border-color: var(--color-primary-hue-6, #0081ff);
  color: var(--color-primary-hue-6, #0081ff);
}

/* 发送预览 */
.wiz-preview {
  gap: 10px;
}
.preview-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-hue-2, #606266);
}
.preview-head b {
  color: var(--color-primary-hue-6, #0081ff);
}
.preview-wrap {
  flex: 1 1 auto;
  min-height: 0;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 6px;
  overflow: auto;
}
.preview-wrap table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}
.preview-wrap th,
.preview-wrap td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--divider-hue-1, #f0f2f5);
  font-size: 12px;
  text-align: left;
}
.preview-wrap th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--bg-card-hue-1, #f5f7fa);
  font-weight: 600;
}
.preview-wrap .col-name b {
  display: block;
  font-size: 12px;
}
.preview-wrap .col-name small {
  color: var(--text-hue-3, #909399);
}
/* 表格行内下拉：尺寸压到 28，宽度下限保证人名不被截断 */
.cell-select {
  min-width: 96px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0 6px;
  height: 22px;
  border-radius: 11px;
  background: rgba(0, 129, 255, 0.1);
  color: var(--color-primary-hue-6, #0081ff);
  font-size: 11px;
}
.chip button {
  border: 0;
  background: none;
  padding: 0 2px;
  color: inherit;
  cursor: pointer;
  font-size: 12px;
  line-height: 1;
}
/* 「＋ 添加」小下拉：尺寸跟着 chip 行走，外观仍由规范控件提供 */
.chip-add {
  width: 68px;
}
.chip-add :deep(.spec-select-trigger) {
  height: 24px;
  padding: 0 2px 0 6px;
  font-size: 11px;
}
.chip-add :deep(.spec-select-caret) {
  width: 12px;
  height: 12px;
}

.wiz-modal > footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 24px;
  border-top: 1px solid var(--divider-hue-2, #e1e4eb);
  background: var(--bg-hue-1, #fcfcfc);
}
.foot-gap {
  flex: 1;
}

/*
 * 确认发送（盖在向导之上）。
 * 蒙版必须显式给 z-index：预览表的吸顶表头是 position:sticky + z-index:1，
 * 蒙版留 auto（=0）时会被表头压住，表面上看就是「表头那一行没被蒙版盖到」。
 * 用 fixed 而不是 absolute，也不再依赖某个祖先恰好是定位元素。
 */
.confirm-mask {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.45);
  padding: 20px;
}
.confirm-card {
  width: min(600px, 100%);
  max-height: 86%;
  overflow: auto;
  background: var(--bg-elevated, #fff);
  border-radius: 8px;
  padding: 18px 22px;
  box-shadow: 0 8px 24px #0003;
}
.confirm-card header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--divider-hue-2, #e1e4eb);
  padding-bottom: 12px;
}
.pub-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 0 0;
}
.pub-row {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 12px;
  font-size: 13px;
}
.pub-row > span:first-child {
  color: var(--text-hue-2, #606266);
}
.pub-row b {
  color: var(--text-hue-1, #303133);
  font-weight: 600;
}
.pub-row p {
  margin: 0;
  line-height: 1.6;
  color: var(--text-hue-1, #303133);
}
.pub-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pub-chips i {
  padding: 0 8px;
  height: 22px;
  line-height: 22px;
  border-radius: 4px;
  background: rgba(0, 129, 255, 0.1);
  color: var(--color-primary-hue-6, #0081ff);
  font-size: 11px;
  font-style: normal;
}
.confirm-card footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 16px;
}

.empty {
  text-align: center;
  padding: 32px;
  color: var(--text-hue-3, #909399);
}
/* 弹窗本身最宽 1080，屏幕窄下来时 5 列会挤，退成 2 列让字段名和控件都有呼吸空间，
 * 日期区间和重置各占满一行。 */
@media (max-width: 900px) {
  .scope-filter {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .sf-range,
  .sf-actions {
    grid-column: span 2;
  }
}
@media (max-width: 820px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
  .transfer {
    grid-template-columns: 1fr;
  }
  .transfer-mid {
    flex-direction: row;
  }
}
</style>

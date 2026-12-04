<script lang="ts">
/** 审批流模板：弹窗里选、外面按 id 取节点链，放模块级导出一份避免两处各写一遍 */
export const flowTemplates = [
  { id: 'standard', name: '标准两级审批', nodes: ['填报人提交', '部门负责人审核', '业务价值评审'] },
  { id: 'pmo', name: 'PMO 复核加强', nodes: ['填报人提交', '部门负责人审核', 'PMO 复核', '业务价值评审'] },
  { id: 'fast', name: '快速通道', nodes: ['填报人提交', '部门负责人审核'] },
]
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { deptOf } from './people'

/** 六种轻量动作用一个弹窗承载：字段少、形状相近，拆成六个组件反而更散 */
export type ActionMode = 'assign' | 'notify' | 'urge' | 'revise' | 'append-org' | 'flow'

export interface ActionPayload {
  /** 人员类动作的选择结果；指派时第 1 位是负责人 */
  people: string[]
  remark: string
  /** 追加落地组织 */
  orgs: { org: string; person: string }[]
  /** 修订范围 */
  scope: string
  /** 流程模板 id */
  template: string
  /** 催办勾选的待办项 */
  items: string[]
}

const props = defineProps<{
  open: boolean
  mode: ActionMode
  /** 作用对象的名称，用于头部说明与影响范围提示 */
  targets: string[]
  people: string[]
  orgOptions: string[]
  /** 催办：可勾选的待办项 */
  pending?: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', payload: ActionPayload): void
}>()

const meta: Record<ActionMode, { title: string; sub: string; ok: string }> = {
  assign: { title: '指派任务', sub: '选定负责人后，该负责人会收到任务待办与填报入口', ok: '确认指派' },
  notify: { title: '知会', sub: '知会人可在「价值阅知」查看本次填报结果，不参与审批流转', ok: '发送知会' },
  urge: { title: '催办', sub: '向未完成填报的人员推送一次提醒，不改变任务状态', ok: '发送催办' },
  revise: { title: '发起修订', sub: '修订会把项目退回填报环节，已审核的金额与履历保留为上一版', ok: '确认修订' },
  'append-org': { title: '追加落地组织', sub: '为一个已在填报的项目追加落地组织，新增组织会生成独立填报待办', ok: '追加组织' },
  flow: { title: '导入审批流程', sub: '从模板导入审批节点，应用到本任务下所有项目的提交链路', ok: '应用流程' },
}

const title = computed(() => meta[props.mode].title)
const subtitle = computed(() => meta[props.mode].sub)
const okText = computed(() => meta[props.mode].ok)

const picked = ref<string[]>([])
const remark = ref('')
const pickerOpen = ref(false)
const error = ref('')
const scope = ref('all')
const template = ref('standard')
const orgRows = ref<{ org: string; person: string }[]>([{ org: '', person: '' }])
const urged = ref<string[]>([])

const flowTemplatesList = flowTemplates
const urgeTemplates = [
  '请在今日 18:00 前完成本期填报',
  '本期填报即将截止，请尽快提交',
  '填报内容有缺失，请补充后重新提交',
]
const activeFlow = computed(() => flowTemplatesList.find(item => item.id === template.value) || flowTemplatesList[0])

function reset() {
  picked.value = []
  remark.value = ''
  pickerOpen.value = false
  error.value = ''
  scope.value = 'all'
  template.value = 'standard'
  orgRows.value = [{ org: '', person: '' }]
  urged.value = [...(props.pending || [])]
}

watch(() => props.open, open => { if (open) reset() }, { immediate: true })

function togglePick(person: string) {
  picked.value = picked.value.includes(person)
    ? picked.value.filter(item => item !== person)
    : [...picked.value, person]
  error.value = ''
}

function toggleUrged(name: string) {
  urged.value = urged.value.includes(name)
    ? urged.value.filter(item => item !== name)
    : [...urged.value, name]
}

function addOrgRow() {
  if (orgRows.value.some(row => !row.org || !row.person)) {
    error.value = '请先补全已添加的落地组织与填报人'
    return
  }
  error.value = ''
  orgRows.value = [...orgRows.value, { org: '', person: '' }]
}

function removeOrgRow(index: number) {
  if (orgRows.value.length <= 1) return
  orgRows.value = orgRows.value.filter((_, i) => i !== index)
  error.value = ''
}

function onOrg(index: number, org: string) {
  // 换组织就清掉填报人，避免「组织」和「选的人」对不上
  orgRows.value = orgRows.value.map((row, i) => (i === index ? { org, person: '' } : row))
  error.value = ''
}

function submit() {
  const mode = props.mode
  if (mode === 'assign' && !picked.value.length) { error.value = '请选择任务负责人'; return }
  if (mode === 'assign' && !remark.value.trim()) { error.value = '请填写指派说明，负责人会看到这段说明'; return }
  if (mode === 'notify' && !picked.value.length) { error.value = '请选择至少 1 名知会人'; return }
  if (mode === 'urge' && !urged.value.length) { error.value = '请选择需要催办的待办项'; return }
  if (mode === 'revise' && !remark.value.trim()) { error.value = '请填写修订原因，将写入审批履历'; return }
  if (mode === 'append-org') {
    const rows = orgRows.value.map(row => ({ org: row.org.trim(), person: row.person.trim() }))
    if (rows.some(row => !row.org || !row.person)) { error.value = '请为每个落地组织选择填报人'; return }
    const orgs = rows.map(row => row.org)
    if (new Set(orgs).size !== orgs.length) { error.value = '同一落地组织只能追加一次'; return }
    // 已存在的组织不能重复追加（由调用方去重，这里只做格式校验）
    error.value = ''
    emit('confirm', { people: [], remark: remark.value.trim(), orgs: rows, scope: scope.value, template: template.value, items: [] })
    return
  }
  error.value = ''
  emit('confirm', {
    people: [...picked.value],
    remark: remark.value.trim(),
    orgs: [],
    scope: scope.value,
    template: mode === 'flow' ? template.value : '',
    items: mode === 'urge' ? [...urged.value] : [],
  })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal act-dialog" role="dialog" aria-modal="true" aria-labelledby="act-title">
      <header>
        <div class="act-head">
          <strong id="act-title">{{ title }}</strong>
          <p class="act-sub">{{ subtitle }}</p>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <div class="act-body">
        <!-- 作用对象 -->
        <div class="act-block">
          <span class="act-label">{{ mode === 'assign' ? '任务' : '作用对象' }}</span>
          <div class="act-chips">
            <span v-for="name in targets" :key="name" class="act-chip">{{ name }}</span>
            <span v-if="!targets.length" class="hint">未选择对象</span>
          </div>
        </div>

        <!-- 指派：负责人单选 + 协同人 -->
        <template v-if="mode === 'assign'">
          <label class="act-field">
            <span>任务负责人 <em>*</em></span>
            <select :value="picked[0] || ''" @change="picked = [($event.target as HTMLSelectElement).value, ...picked.slice(1)].filter(Boolean)">
              <option value="">请选择负责人</option>
              <option v-for="person in people" :key="person" :value="person">{{ person }}（{{ deptOf(person) }}）</option>
            </select>
          </label>
          <label class="act-field">
            <span>协同人（可多选）</span>
            <div class="ms">
              <button type="button" class="ms-trigger" :aria-expanded="pickerOpen" @click="pickerOpen = !pickerOpen">
                <span :class="picked.length > 1 ? 'ms-value' : 'ms-ph'">{{ picked.length > 1 ? picked.slice(1).join('、') : '请选择协同人' }}</span>
                <span class="ms-chev" aria-hidden="true">▾</span>
              </button>
              <div v-if="pickerOpen" class="ms-menu">
                <button
                  v-for="person in people"
                  :key="person"
                  type="button"
                  class="ms-option"
                  :class="{ on: picked.includes(person) }"
                  :aria-checked="picked.includes(person)"
                  @click="togglePick(person)"
                >
                  <span class="ms-check">{{ picked.includes(person) ? '✓' : '' }}</span>
                  <span class="ms-name">{{ person }}</span>
                  <span class="ms-sub">{{ deptOf(person) }}</span>
                </button>
              </div>
            </div>
          </label>
        </template>

        <!-- 知会：多人 -->
        <template v-else-if="mode === 'notify'">
          <div class="act-field">
            <span>知会人 <em>*</em></span>
            <div class="ms">
              <button type="button" class="ms-trigger" :aria-expanded="pickerOpen" @click="pickerOpen = !pickerOpen">
                <span :class="picked.length ? 'ms-value' : 'ms-ph'">{{ picked.length ? picked.join('、') : '请选择知会人，可多选' }}</span>
                <span class="ms-chev" aria-hidden="true">▾</span>
              </button>
              <div v-if="pickerOpen" class="ms-menu">
                <button
                  v-for="person in people"
                  :key="person"
                  type="button"
                  class="ms-option"
                  :class="{ on: picked.includes(person) }"
                  :aria-checked="picked.includes(person)"
                  @click="togglePick(person)"
                >
                  <span class="ms-check">{{ picked.includes(person) ? '✓' : '' }}</span>
                  <span class="ms-name">{{ person }}</span>
                  <span class="ms-sub">{{ deptOf(person) }}</span>
                </button>
              </div>
            </div>
            <div class="ms-selected">
              <span v-if="!picked.length" class="hint">尚未选择知会人</span>
              <span v-for="person in picked" :key="person" class="ms-tag">{{ person }}<button type="button" :aria-label="'移除 ' + person" @click="togglePick(person)">×</button></span>
            </div>
          </div>
        </template>

        <!-- 催办：勾选待办 -->
        <template v-else-if="mode === 'urge'">
          <div class="act-field">
            <span>催办范围 <small>已勾选 {{ urged.length }} / {{ (pending || []).length }}</small></span>
            <div class="urge-list">
              <label v-for="name in pending" :key="name" class="urge-item">
                <input type="checkbox" :checked="urged.includes(name)" @change="toggleUrged(name)" />
                <span>{{ name }}</span>
              </label>
              <p v-if="!(pending || []).length" class="hint">当前任务下没有待填报的项目</p>
            </div>
          </div>
          <div class="act-field">
            <span>快捷话术</span>
            <div class="act-chips">
              <button v-for="text in urgeTemplates" :key="text" type="button" class="act-pill" @click="remark = text">{{ text }}</button>
            </div>
          </div>
        </template>

        <!-- 修订 -->
        <template v-else-if="mode === 'revise'">
          <div class="act-field">
            <span>修订范围</span>
            <div class="act-radios">
              <label><input v-model="scope" type="radio" value="all" /> 全部内容退回重填</label>
              <label><input v-model="scope" type="radio" value="amount" /> 仅修订价值金额</label>
              <label><input v-model="scope" type="radio" value="evidence" /> 仅补充佐证材料</label>
            </div>
          </div>
        </template>

        <!-- 追加落地组织 -->
        <template v-else-if="mode === 'append-org'">
          <div class="act-field">
            <span>新增落地组织与填报人</span>
            <div v-for="(row, index) in orgRows" :key="index" class="org-row">
              <select :value="row.org" @change="onOrg(index, ($event.target as HTMLSelectElement).value)">
                <option value="">请选择落地组织</option>
                <option v-for="org in orgOptions" :key="org" :value="org">{{ org }}</option>
              </select>
              <select :value="row.person" @change="orgRows = orgRows.map((item, i) => i === index ? { ...item, person: ($event.target as HTMLSelectElement).value } : item)">
                <option value="">请选择填报人</option>
                <option v-for="person in people" :key="person" :value="person">{{ person }}</option>
              </select>
              <button v-if="orgRows.length > 1" type="button" class="org-del" :aria-label="'删除第 ' + (index + 1) + ' 行'" @click="removeOrgRow(index)">×</button>
            </div>
            <button type="button" class="act-add" @click="addOrgRow">＋ 添加一行</button>
          </div>
        </template>

        <!-- 流程导入 -->
        <template v-else>
          <div class="act-field">
            <span>审批流模板</span>
            <div class="flow-list">
              <label v-for="item in flowTemplatesList" :key="item.id" class="flow-card" :class="{ on: template === item.id }">
                <input v-model="template" type="radio" :value="item.id" />
                <span class="flow-body">
                  <b>{{ item.name }}</b>
                  <em>{{ item.nodes.join(' → ') }}</em>
                </span>
              </label>
            </div>
          </div>
          <div class="act-field">
            <span>应用后链路</span>
            <ol class="flow-chain">
              <li v-for="(node, index) in activeFlow.nodes" :key="node">
                <i>{{ index + 1 }}</i><span>{{ node }}</span>
              </li>
            </ol>
          </div>
        </template>

        <!-- 说明 -->
        <label class="act-field">
          <span>
            {{ mode === 'assign' ? '指派说明' : mode === 'revise' ? '修订原因' : mode === 'urge' ? '催办说明' : mode === 'flow' ? '流程说明' : '说明' }}
            <em v-if="mode === 'assign' || mode === 'revise'">*</em>
          </span>
          <textarea v-model="remark" rows="3" :placeholder="mode === 'revise' ? '说明为什么需要修订，审核人可追溯' : '补充一段说明，会随消息一起发出'"></textarea>
        </label>

        <p v-if="error" class="act-error" role="alert">{{ error }}</p>
      </div>

      <footer>
        <span class="hint">此操作为本地演示，不会向他人发送真实消息。</span>
        <span class="foot-gap"></span>
        <button type="button" class="normal" @click="emit('close')">取消</button>
        <button type="button" class="primary" @click="submit">{{ okText }}</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.act-dialog { max-height: 90vh; width: min(640px, 100%); display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.act-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.act-head { min-width: 0; }
.act-sub { margin: 4px 0 0; font-size: 12px; font-weight: 400; color: var(--text-hue-3, #909399); }
.close { flex: none; border: 0; background: none; font-size: 24px; line-height: 1; cursor: pointer; color: #909399; }

.act-body { padding: 16px 24px; display: flex; flex-direction: column; gap: 14px; max-height: 62vh; overflow: auto; }
.act-field { position: relative; display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--text-hue-2, #606266); }
.act-field > span { font-weight: 500; }
.act-field small { margin-left: 6px; font-weight: 400; color: var(--text-hue-3, #909399); }
.act-label { font-size: 13px; font-weight: 500; color: var(--text-hue-2, #606266); }
.hint { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }
em { color: #bf2d1d; font-style: normal; }

.act-block { display: flex; flex-direction: column; gap: 8px; }
.act-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.act-chip { padding: 0 8px; height: 24px; line-height: 24px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); font-size: 12px; color: var(--text-hue-1, #303133); }
.act-pill { height: 26px; padding: 0 10px; border: 1px dashed var(--input-border-hue-1, #d7dae0); border-radius: 13px; background: transparent; color: var(--color-primary-hue-6, #0081ff); font-size: 12px; cursor: pointer; }
.act-pill:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }

.urge-list { display: flex; flex-direction: column; gap: 4px; max-height: 168px; overflow: auto; padding: 8px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; }
.urge-item { display: flex; align-items: center; gap: 8px; padding: 4px 6px; border-radius: 4px; font-size: 13px; cursor: pointer; }
.urge-item:hover { background: var(--bg-card-hue-1, #f5f7fa); }

.act-radios { display: flex; flex-wrap: wrap; gap: 8px 20px; }
.act-radios label { display: flex; align-items: center; gap: 6px; font-weight: 400; cursor: pointer; }

.org-row { display: grid; grid-template-columns: 1fr 1fr auto; align-items: center; gap: 8px; }
.org-row:first-of-type { margin-top: 4px; }
.org-del { width: 32px; height: 32px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-3, #909399); font-size: 16px; line-height: 1; cursor: pointer; }
.org-del:hover { border-color: #e6412e; color: #e6412e; }
.act-add { align-self: flex-start; height: 30px; padding: 0 12px; border: 1px dashed var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: transparent; color: var(--color-primary-hue-6, #0081ff); font-size: 12px; cursor: pointer; }
.act-add:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }

.flow-list { display: flex; flex-direction: column; gap: 8px; }
.flow-card { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; cursor: pointer; transition: border-color .15s ease, background .15s ease; }
.flow-card.on { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }
.flow-body { display: flex; flex-direction: column; gap: 3px; min-width: 0; font-weight: 400; }
.flow-body b { font-size: 13px; font-weight: 600; color: var(--text-hue-1, #303133); }
.flow-body em { font-size: 11px; font-style: normal; color: var(--text-hue-3, #909399); }
.flow-chain { display: flex; flex-direction: column; gap: 0; margin: 0; padding: 4px 0 0; list-style: none; }
.flow-chain li { display: flex; align-items: center; gap: 8px; padding: 5px 0; font-size: 12px; color: var(--text-hue-2, #606266); }
.flow-chain i { display: grid; width: 18px; height: 18px; place-items: center; border: 1px solid var(--color-primary-hue-4, #5caeff); border-radius: 50%; background: #fff; color: var(--color-primary-hue-6, #0081ff); font-size: 11px; font-style: normal; flex: none; }

.ms { position: relative; }
.ms-trigger { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 32px; padding: 0 10px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); font-size: 14px; text-align: left; cursor: pointer; }
.ms-ph { color: var(--text-hue-3, #909399); }
.ms-value { color: var(--text-hue-1, #303133); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ms-chev { color: var(--text-hue-3, #909399); font-size: 12px; }
.ms-menu { position: absolute; z-index: 3; left: 0; right: 0; top: calc(100% + 4px); max-height: 220px; overflow: auto; padding: 4px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-elevated, #fff); box-shadow: 0 6px 18px #0002; }
.ms-option { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: transparent; font-size: 13px; text-align: left; cursor: pointer; }
.ms-option:hover { background: var(--bg-card-hue-1, #f5f7fa); }
.ms-option.on { color: var(--color-primary-hue-6, #0081ff); }
.ms-check { width: 14px; flex: none; font-size: 12px; }
.ms-name { flex: 1 1 auto; }
.ms-sub { font-size: 11px; color: var(--text-hue-3, #909399); }
.ms-selected { display: flex; flex-wrap: wrap; gap: 6px; min-height: 22px; }
.ms-tag { display: inline-flex; align-items: center; gap: 2px; padding: 0 8px; height: 22px; border-radius: 11px; background: rgba(0, 129, 255, .1); color: var(--color-primary-hue-6, #0081ff); font-size: 11px; }
.ms-tag button { border: 0; background: none; padding: 0 2px; color: inherit; cursor: pointer; line-height: 1; }

.act-error { margin: 0; font-size: 12px; color: #e6412e; }
.act-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.foot-gap { flex: 1; }
@media (max-width: 680px) {
  .org-row { grid-template-columns: 1fr; }
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import SpecSelect from '#/components/SpecSelect.vue'
import type { ApNode } from './approval-model'

/**
 * 审批流配置（对齐原型 apCfgBodyHtml）。
 *
 * 节点模型是三段混合的：
 * - 固定节点：项目负责人填报 / 部门负责人审核 / PMO 复核 / 业务总监终审 / 中心财务，不可删不可移
 * - 部门负责人 + PMO 在视觉上合并成「一个节点、两个审核子行」（原型 apVisualNodeCount 的算法）
 * - 自定义节点：可改名、可上下移、可删，但永远排在「中心财务」之前
 *
 * 每个节点内的审批人是数组（原型 apPersons 支持顿号分隔的多值），财务固定单人不可改。
 * 多落地组织时每个组织一条独立的审批流，由父级按组织名分桶存储，这里只负责渲染当前那条。
 */

const props = withDefaults(
  defineProps<{
    nodes: ApNode[]
    people: string[]
    orgs: string[]
    activeOrg: string
    /** 未产生经济价值：只保留统筹推进组审核，整块只读 */
    noValue?: boolean
    editing?: boolean
  }>(),
  { noValue: false, editing: true }
)

const emit = defineEmits<{
  'select-org': [org: string]
  'add-node': []
  'remove-node': [id: string]
  'move-node': [id: string, dir: -1 | 1]
  'rename-node': [id: string, name: string]
  'add-person': [id: string, person: string]
  'remove-person': [id: string, person: string]
}>()

type Row =
  | { seq: number; kind: 'group'; nodes: ApNode[] }
  | { seq: number; kind: 'single'; node: ApNode }

/** 部门负责人 + PMO 相邻时合并成一行，序号也共用 */
const rows = computed<Row[]>(() => {
  const list: Row[] = []
  let seq = 0
  for (let index = 0; index < props.nodes.length; index += 1) {
    const node = props.nodes[index]
    if (node.fixed === 'dept' && props.nodes[index + 1]?.fixed === 'pmo') {
      seq += 1
      list.push({ seq, kind: 'group', nodes: [node, props.nodes[index + 1]] })
      index += 1
      continue
    }
    seq += 1
    list.push({ seq, kind: 'single', node })
  }
  return list
})

/** 只有自定义节点能删能移；财务固定收尾，任何节点都不能跨过它 */
const movable = (node: ApNode) => !node.fixed
const financeIndex = computed(() => props.nodes.findIndex((node) => node.fixed === 'finance'))

function canMove(node: ApNode, dir: -1 | 1) {
  if (!movable(node)) return false
  const index = props.nodes.indexOf(node)
  const target = index + dir
  if (target < 0 || target >= props.nodes.length) return false
  if (props.nodes[target]?.fixed === 'finance') return false
  return true
}

const personHint = (node: ApNode) => {
  if (node.fixed === 'init') return '填写项目负责人；可多选'
  if (node.fixed === 'finance') return ''
  return '输入姓名添加，可多选'
}

function remaining(node: ApNode) {
  return props.people.filter((name) => !node.persons.includes(name))
}

function onPickPerson(node: ApNode, value: string | number | undefined) {
  const name = String(value || '').trim()
  if (!name) return
  emit('add-person', node.id, name)
}

const orgIndex = computed(() => Math.max(0, props.orgs.indexOf(props.activeOrg)))

/**
 * 点输入框的空白处也打开选人下拉：现在是「框内 tag + 末尾输入位」，
 * 用户直觉是点框任意位置都能继续加人，只有文字那一小块能点会很别扭。
 */
function openPickerOnBlank(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (target.closest('.ap-person-tag') || target.closest('.ap-person-add')) return
  const trigger = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
    '.spec-select-trigger'
  )
  trigger?.click()
}
</script>

<template>
  <div class="ap-cfg" :class="{ 'is-readonly': !editing }">
    <!-- 多组织：每个落地组织一条独立审批流 -->
    <div v-if="orgs.length > 1" class="ap-org-switch">
      <div class="ap-org-switch-head">
        共 <b>{{ orgs.length }}</b> 个落地组织 · 将生成 {{ orgs.length }} 条审批流
      </div>
      <div class="ap-org-switch-tabs" role="tablist" aria-label="落地组织审批流">
        <button
          v-for="org in orgs"
          :key="org"
          type="button"
          role="tab"
          :aria-selected="org === activeOrg"
          :class="{ on: org === activeOrg }"
          @click="emit('select-org', org)"
        >
          {{ org }}
        </button>
      </div>
      <div class="ap-org-switch-hint">
        当前配置第 {{ orgIndex + 1 }}/{{ orgs.length }} 条审批流（{{
          activeOrg
        }}），审批人仅作用于当前落地组织
      </div>
    </div>

    <!-- 未产生经济价值：只展示统筹推进组审核，无需配置 -->
    <div v-if="noValue" class="ap-list">
      <div class="ap-row is-fixed">
        <div class="ap-idx">1</div>
        <div class="ap-main">
          <div class="ap-name">统筹推进组审核</div>
          <div class="ap-sub">审核节点</div>
        </div>
        <div class="ap-person-fixed"><span class="ap-fixed-badge">景亚楠</span></div>
      </div>
    </div>

    <div v-else class="ap-list">
      <div
        v-for="row in rows"
        :key="row.kind === 'group' ? row.nodes[0].id : row.node.id"
        class="ap-row"
        :class="{
          'is-fixed': row.kind === 'single' && row.node.fixed,
          'is-group': row.kind === 'group',
          'is-custom': row.kind === 'single' && !row.node.fixed,
        }"
      >
        <div class="ap-idx">{{ row.seq }}</div>

        <!-- 固定节点：一个节点两个审核子行 -->
        <div v-if="row.kind === 'group'" class="ap-main ap-sub-list">
          <div v-for="node in row.nodes" :key="node.id" class="ap-sub-row">
            <div class="ap-sub-name">
              <div class="ap-name">{{ node.name }}</div>
              <div class="ap-sub">固定节点</div>
            </div>
            <div class="ap-person-editor" @click="openPickerOnBlank">
              <span v-for="name in node.persons" :key="name" class="ap-person-tag">
                {{ name }}
                <button
                  v-if="editing"
                  type="button"
                  :aria-label="`移除 ${name}`"
                  @click="emit('remove-person', node.id, name)"
                >
                  ×
                </button>
              </span>
              <SpecSelect
                v-if="editing"
                class="ap-person-add"
                :model-value="''"
                :placeholder="personHint(node)"
                :values="remaining(node)"
                :panel-min-width="240"
                :aria-label="`${node.name} 添加审批人`"
                @change="onPickPerson(node, $event)"
              />
              <span v-else-if="!node.persons.length" class="ap-empty">—</span>
            </div>
          </div>
        </div>

        <!-- 固定节点：单行 -->
        <template v-else-if="row.node.fixed">
          <div class="ap-main">
            <div class="ap-name">{{ row.node.name }}</div>
            <div class="ap-sub">固定节点</div>
          </div>
          <div v-if="row.node.fixed === 'finance'" class="ap-person-fixed">
            <span class="ap-fixed-badge">{{ row.node.persons[0] || '史文婷' }}</span>
          </div>
          <div v-else class="ap-person-editor" @click="openPickerOnBlank">
            <span v-for="name in row.node.persons" :key="name" class="ap-person-tag">
              {{ name }}
              <button
                v-if="editing"
                type="button"
                :aria-label="`移除 ${name}`"
                @click="emit('remove-person', row.node.id, name)"
              >
                ×
              </button>
            </span>
            <SpecSelect
              v-if="editing"
              class="ap-person-add"
              :model-value="''"
              :placeholder="personHint(row.node)"
              :values="remaining(row.node)"
              :panel-min-width="240"
              :aria-label="`${row.node.name} 添加审批人`"
              @change="onPickPerson(row.node, $event)"
            />
            <span v-else-if="!row.node.persons.length" class="ap-empty">—</span>
          </div>
        </template>

        <!-- 自定义节点：名称和它的增删移按钮同一格，审批人列才能和固定节点等宽 -->
        <template v-else>
          <div class="ap-name-cell">
            <input
              class="ap-name-input"
              :value="row.node.name"
              :disabled="!editing"
              placeholder="填写节点名称"
              :aria-label="`第 ${row.seq} 个节点名称`"
              @input="emit('rename-node', row.node.id, ($event.target as HTMLInputElement).value)"
            />
            <div v-if="editing" class="ap-node-ops">
              <button
                type="button"
                :disabled="!canMove(row.node, -1)"
                aria-label="上移"
                @click="emit('move-node', row.node.id, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                :disabled="!canMove(row.node, 1)"
                aria-label="下移"
                @click="emit('move-node', row.node.id, 1)"
              >
                ↓
              </button>
              <button type="button" aria-label="删除节点" @click="emit('remove-node', row.node.id)">
                ×
              </button>
            </div>
          </div>
          <div class="ap-person-editor" @click="openPickerOnBlank">
            <span v-for="name in row.node.persons" :key="name" class="ap-person-tag">
              {{ name }}
              <button
                v-if="editing"
                type="button"
                :aria-label="`移除 ${name}`"
                @click="emit('remove-person', row.node.id, name)"
              >
                ×
              </button>
            </span>
            <SpecSelect
              v-if="editing"
              class="ap-person-add"
              :model-value="''"
              placeholder="填写审批人，可多选"
              :values="remaining(row.node)"
              :panel-min-width="240"
              :aria-label="`第 ${row.seq} 个节点添加审批人`"
              @change="onPickPerson(row.node, $event)"
            />
            <span v-else-if="!row.node.persons.length" class="ap-empty">—</span>
          </div>
        </template>
      </div>
    </div>

    <div v-if="editing && !noValue" class="ap-add-row">
      <button type="button" class="ap-add" @click="emit('add-node')">＋ 增加自定义节点</button>
      <span class="ap-add-hint">自定义节点默认插入在「中心财务」之前，可上下移调整顺序</span>
    </div>

    <p v-if="noValue" class="ap-modal-tip">
      已选择「未产生经济价值」：无经济价值，无需配置审批流，默认由统筹推进组审核（景亚楠）。
    </p>
  </div>
</template>

<style scoped>
.ap-cfg {
  --ap-node-col: minmax(150px, 0.85fr);
  --ap-person-col: minmax(0, 1.15fr);
  display: grid;
  gap: 12px;
  min-width: 0;
}

/* 多组织切换 */
.ap-org-switch {
  display: grid;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--bg-card-hue-1, #f5f7fa);
}
.ap-org-switch-head {
  font-size: 13px;
  color: var(--text-hue-2, #606266);
}
.ap-org-switch-head b {
  color: var(--text-hue-1, #303133);
}
.ap-org-switch-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ap-org-switch-tabs button {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-2, #606266);
  font: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.ap-org-switch-tabs button.on {
  border-color: var(--color-primary-hue-6, #0081ff);
  background: var(--color-primary-hue-1, #e6f2ff);
  color: var(--color-primary-hue-6, #0081ff);
  font-weight: 600;
}
.ap-org-switch-hint {
  font-size: 12px;
  color: var(--text-hue-3, #909399);
}

/* 节点列表 */
.ap-list {
  display: grid;
  gap: 8px;
  min-width: 0;
}
/*
 * 节点名 / 审批人两列的比例只在这里定义一次。
 * 单行节点是「序号 + 名称 + 审批人」，部门负责人/PMO 这种合并节点是「名称 + 审批人」两列，
 * 两套列宽公式只要有一点差别，选人框的左右边缘就对不上（之前 1fr/1.4fr vs 0.85fr/1.15fr 差 6px）。
 * 合并行的两列可用宽度与单行相同，所以共用变量就能完全对齐。
 */
.ap-row {
  display: grid;
  grid-template-columns: 28px var(--ap-node-col) var(--ap-person-col);
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
}
.ap-row.is-group {
  grid-template-columns: 28px minmax(0, 1fr);
  align-items: start;
}
.ap-idx {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--color-primary-hue-1, #e6f2ff);
  color: var(--color-primary-hue-6, #0081ff);
  font-size: 12px;
  font-weight: 600;
  line-height: 22px;
  text-align: center;
}
.ap-main {
  min-width: 0;
}
.ap-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-hue-1, #303133);
}
.ap-sub {
  font-size: 12px;
  color: var(--text-hue-3, #909399);
}
.ap-sub-list {
  display: grid;
  gap: 10px;
}
.ap-sub-row {
  display: grid;
  grid-template-columns: var(--ap-node-col) var(--ap-person-col);
  align-items: center;
  gap: 10px;
}
.ap-sub-name {
  min-width: 0;
}

/*
 * 多人审批：整块就是一个多选输入框（对齐原型 apPersonEditorHtml / .ap-person-editor）。
 * 已选人做成框内的 tag 顺着流排，输入区嵌在末尾占剩余宽度；人多时在框内换行、框变高，
 * 而不是把 tag 摆在框外、右边再挂一个下拉——那样超过三个人就被挤成两截，很别扭。
 */
.ap-person-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  min-height: 32px;
  padding: 3px 4px 3px 6px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}
.ap-person-editor:focus-within {
  border-color: var(--color-primary-hue-6, #0081ff);
  box-shadow: 0 0 0 2px var(--color-primary-hue-1, #e6f2ff);
}
/* 只读态不画框线，只留 tag 本身 */
.ap-cfg.is-readonly .ap-person-editor {
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.ap-person-tag {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 22px;
  padding: 0 2px 0 6px;
  border-radius: 3px;
  background: var(--color-primary-hue-1, #e6f2ff);
  color: var(--color-primary-hue-7, #0072e0);
  font-size: 12px;
  line-height: 22px;
  white-space: nowrap;
}
.ap-person-tag button {
  width: 15px;
  height: 15px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  line-height: 15px;
  text-align: center;
  cursor: pointer;
  opacity: 0.7;
}
.ap-person-tag button:hover {
  opacity: 1;
  background: var(--color-primary-hue-2, #cfe4ff);
}

/*
 * 输入区嵌在框内：去掉自己的边框/底色/内边距，只保留文字和箭头，
 * 视觉上就是「框内最后的那个输入位」。浮层给 240 宽，否则选项里的「姓名（工号 · 部门）」会被截断。
 */
.ap-person-add {
  flex: 1 1 130px;
  min-width: 96px;
  margin-left: 0;
}
.ap-person-add :deep(.spec-select-trigger) {
  height: 24px;
  padding: 0 2px;
  border-color: transparent;
  background: transparent;
  font-size: 12.5px;
}
.ap-person-add :deep(.spec-select-trigger:hover:not(:disabled):not([aria-expanded='true'])) {
  border-color: transparent;
}
.ap-person-add :deep(.spec-select-caret) {
  width: 14px;
  height: 14px;
}
.ap-empty {
  font-size: 13px;
  color: var(--text-hue-3, #909399);
}
/* 固定单人（中心财务 / 统筹推进组）：靠右，和其它行的输入框右边缘对齐 */
.ap-person-fixed {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
}
.ap-fixed-badge {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 8px;
  border-radius: 4px;
  background: var(--bg-card-hue-2, #eef1f6);
  color: var(--text-hue-2, #606266);
  font-size: 12px;
}

/* 自定义节点：名称输入 + 顺序操作同一格（操作不单独占列，审批人列才能和固定节点等宽） */
.ap-name-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.ap-name-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-1, #303133);
  font: inherit;
  font-size: 13px;
}
.ap-name-input:focus {
  border-color: var(--color-primary-hue-6, #0081ff);
  box-shadow: 0 0 0 2px var(--color-primary-hue-1, #e6f2ff);
  outline: none;
}
.ap-node-ops {
  display: flex;
  flex: none;
  gap: 3px;
}
.ap-node-ops button {
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-2, #606266);
  font: inherit;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
}
.ap-node-ops button:hover:not(:disabled) {
  border-color: var(--color-primary-hue-6, #0081ff);
  color: var(--color-primary-hue-6, #0081ff);
}
.ap-node-ops button:disabled {
  color: var(--text-hue-4, #c0c4cc);
  cursor: not-allowed;
}

/* 增加自定义节点 */
.ap-add-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.ap-add {
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--color-primary-hue-6, #0081ff);
  font: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.ap-add:hover {
  border-color: var(--color-primary-hue-6, #0081ff);
}
.ap-add-hint {
  font-size: 12px;
  color: var(--text-hue-3, #909399);
}
.ap-modal-tip {
  margin: 0;
  padding: 8px 12px;
  border-radius: 4px;
  background: var(--bg-card-hue-1, #f5f7fa);
  color: var(--text-hue-2, #606266);
  font-size: 12px;
}

@media (max-width: 720px) {
  /* 窄屏下节点名和审批人上下排：审批人框落回第二列，不会掉到序号那一列里 */
  .ap-row:not(.is-group) {
    grid-template-columns: 28px minmax(0, 1fr);
  }
  .ap-row:not(.is-group) .ap-person-editor,
  .ap-row:not(.is-group) .ap-person-fixed {
    grid-column: 2;
  }
  .ap-sub-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .ap-person-add {
    flex: 1 1 100%;
  }
}
</style>

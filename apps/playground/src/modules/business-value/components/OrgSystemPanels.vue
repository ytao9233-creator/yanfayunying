<script setup lang="ts">
import { computed } from 'vue'

/**
 * 落地组织 + 系统信息：两个面板左右同排（产品要求横排，原来上下叠）。
 *
 * 用在两处 —— 价值填报页（可编辑）、项目价值详情（收集/审核/阅知只读、修订态可编辑）。
 * 抽成一个组件是为了避免两边各写一套：只要有一边漏改，同一个详情页从审核进和
 * 从阅知进就会长得不一样。
 */
export interface OrgSystemItem {
  name: string
  /** 上线时间 yyyy-mm */
  online: string
  /** 上线时长（月）。不传则按 online 推到当前填报期 */
  runtime?: number
}

const props = withDefaults(defineProps<{
  organizations: string[]
  activeOrg?: string
  /** 落地组织可否改名 / 增删 */
  orgEditable?: boolean
  systems: OrgSystemItem[]
  systemOptions?: string[]
  /** 系统信息可否编辑（和经济价值类别无关，由调用方决定） */
  systemEditable?: boolean
  /** 计算上线时长的参照月份，默认按填报周期末月 */
  reference?: { year: number; month: number }
}>(), {
  orgEditable: false,
  systemEditable: false,
  systemOptions: () => [],
})

const emit = defineEmits<{
  selectOrg: [string]
  addOrg: []
  removeOrg: [number]
  renameOrg: [number, string]
  addSystem: []
  removeSystem: [number]
  renameSystem: [number, string]
  changeOnline: [number, string]
}>()

const canRemoveOrg = computed(() => props.orgEditable && props.organizations.length > 1)
const orgHint = computed(() => props.organizations.length > 1
  ? '多个落地组织同页展示，下方页签选择当前填报组织'
  : '经济价值按落地组织分别归集')

/** 上线时长：参照期 - 上线月 + 1，和填报页口径一致 */
function runtimeOf(system: OrgSystemItem) {
  if (typeof system.runtime === 'number') return `${system.runtime} 个月`
  if (!system.online) return '—'
  const [year, month] = system.online.split('-').map(Number)
  if (!year || !month) return '—'
  const ref = props.reference || { year: 2026, month: 12 }
  const diff = (ref.year - year) * 12 + (ref.month - month) + 1
  return diff > 0 ? `${diff} 个月` : '—'
}

function onRename(index: number, event: Event) {
  emit('renameOrg', index, (event.target as HTMLInputElement).value)
}
function onRenameSystem(index: number, event: Event) {
  emit('renameSystem', index, (event.target as HTMLSelectElement).value)
}
function onChangeOnline(index: number, event: Event) {
  emit('changeOnline', index, (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="org-sys-row">
    <section class="org-sys-panel" aria-label="落地组织">
      <header class="panel-head">
        <h3>落地组织</h3>
        <span class="count-badge">{{ organizations.length }} 个</span>
        <span class="panel-hint">{{ orgHint }}</span>
      </header>

      <div class="org-items">
        <div v-for="(org, index) in organizations" :key="index" class="org-item">
          <span class="org-item-label">落地组织</span>
          <div class="org-field">
            <input
              v-if="orgEditable"
              :value="org"
              type="text"
              placeholder="选择或输入落地组织"
              :aria-label="`第 ${index + 1} 个落地组织`"
              @change="onRename(index, $event)"
            />
            <span v-else class="org-text">{{ org }}</span>
            <button
              v-if="canRemoveOrg"
              type="button"
              class="org-del"
              :aria-label="`删除 ${org}`"
              @click="emit('removeOrg', index)"
            >×</button>
          </div>
        </div>
        <p v-if="!organizations.length" class="panel-empty">暂无落地组织</p>
      </div>

      <button v-if="orgEditable" type="button" class="ghost-add" @click="emit('addOrg')">＋ 添加落地组织</button>

      <div class="org-tabs" role="group" aria-label="选择当前填报组织">
        <button
          v-for="org in organizations"
          :key="org"
          type="button"
          :class="{ on: org === activeOrg }"
          :aria-pressed="org === activeOrg"
          @click="emit('selectOrg', org)"
        >{{ org }}</button>
        <span v-if="organizations.length > 1" class="org-tabs-hint">切换落地组织，下方价值类别同步切换</span>
      </div>
    </section>

    <section class="org-sys-panel" aria-label="系统信息">
      <header class="panel-head">
        <h3>系统信息</h3>
        <span class="panel-hint">经济价值按系统归集</span>
      </header>

      <div class="sys-table-wrap">
        <table class="sys-table">
          <thead>
            <tr><th>系统名称</th><th>上线时间</th><th>上线时长</th><th class="sys-act">操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="(system, index) in systems" :key="index">
              <td>
                <select
                  v-if="systemEditable"
                  :value="system.name"
                  :aria-label="`第 ${index + 1} 个系统名称`"
                  @change="onRenameSystem(index, $event)"
                >
                  <option v-for="option in systemOptions" :key="option" :value="option">{{ option }}</option>
                </select>
                <span v-else class="sys-name">{{ system.name }}</span>
              </td>
              <td>
                <input
                  v-if="systemEditable"
                  :value="system.online"
                  type="month"
                  :aria-label="`第 ${index + 1} 个系统上线时间`"
                  @change="onChangeOnline(index, $event)"
                />
                <span v-else class="sys-date">{{ system.online || '—' }}</span>
              </td>
              <td class="sys-runtime">{{ runtimeOf(system) }}</td>
              <td class="sys-act">
                <button
                  v-if="systemEditable && systems.length > 1"
                  type="button"
                  class="link-btn"
                  @click="emit('removeSystem', index)"
                >删除</button>
                <span v-else class="sys-lock">—</span>
              </td>
            </tr>
            <tr v-if="!systems.length">
              <td colspan="4" class="panel-empty">暂无系统，请先添加</td>
            </tr>
          </tbody>
        </table>
      </div>

      <button v-if="systemEditable" type="button" class="ghost-add" @click="emit('addSystem')">＋ 添加系统</button>
    </section>
  </div>
</template>

<style scoped>
/* 1:1 等宽：两块视觉权重一致，系统信息四列刚好放得下 */
.org-sys-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
  margin-bottom: 14px;
  align-items: stretch;
}
.org-sys-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 14px 16px 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 8px;
  background: linear-gradient(180deg, #f8fbff 0%, #fff 72px);
}
.panel-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.panel-head h3 { margin: 0; color: var(--text-hue-1, #303133); font-size: 13px; font-weight: 600; }
.count-badge { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 9px; background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-7, #0072e0); font-size: 11px; }
.panel-hint { color: var(--text-hue-3, #909399); font-size: 11.5px; }
.panel-empty { margin: 0; padding: 10px 0; color: var(--text-hue-3, #909399); font-size: 12px; text-align: center; }

/*
 * 落地组织：能塞两列就两列，只有一个组织时占满整行。
 * 固定两列会让单组织项目右边空出半屏，和右边系统信息表一比就像缺了块内容。
 */
.org-items { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px 12px; }
.org-item { display: grid; gap: 4px; min-width: 0; }
.org-item-label { color: var(--text-hue-3, #909399); font-size: 11.5px; line-height: 16px; }
.org-field { position: relative; display: flex; align-items: center; gap: 6px; min-width: 0; }
.org-field input { flex: 1 1 auto; min-width: 0; height: 32px; }
/* 只读态用纯文字，不再画输入框：画了反而像禁用控件，页签已经标出当前组织 */
.org-text { flex: 1 1 auto; min-width: 0; overflow: hidden; height: 32px; color: var(--text-hue-1, #303133); font-size: 13px; line-height: 32px; text-overflow: ellipsis; white-space: nowrap; }
.org-del {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--bg-card-hue-1, #f0f2f5);
  color: var(--text-hue-3, #909399);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.org-del:hover { background: #fde8e5; color: #d93026; }

.ghost-add {
  align-self: flex-start;
  height: 28px;
  padding: 0 10px;
  border: 1px dashed var(--input-border-hue-1, #d7dae0);
  border-radius: 4px;
  background: transparent;
  color: var(--color-primary-hue-6, #0081ff);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: border-color .15s ease, background .15s ease;
}
.ghost-add:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }

/* 页签跟在面板里，贴着下方内容，选中的就是当前填报组织 */
.org-tabs { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--divider-hue-1, #eceff5); }
.org-tabs button {
  height: 26px;
  padding: 0 12px;
  border: 1px solid var(--divider-hue-2, #e1e4eb);
  border-radius: 13px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--text-hue-2, #606266);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.org-tabs button:hover { border-color: var(--color-primary-hue-4, #5caeff); color: var(--color-primary-hue-6, #0081ff); }
.org-tabs button.on { border-color: var(--color-primary-hue-6, #0081ff); background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-7, #0072e0); font-weight: 600; }
.org-tabs-hint { margin-left: auto; color: var(--text-hue-3, #909399); font-size: 11.5px; }

/* 系统信息表：四列固定节奏，右两列窄，名称占大头 */
.sys-table-wrap { min-width: 0; }
.sys-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.sys-table th,
.sys-table td { padding: 7px 8px; border-bottom: 1px solid var(--divider-hue-1, #f0f2f5); text-align: left; vertical-align: middle; }
.sys-table th { color: var(--text-hue-3, #909399); font-size: 11.5px; font-weight: 500; }
.sys-table tbody tr:last-child td { border-bottom: 0; }
.sys-table td select,
.sys-table td input { width: 100%; min-width: 0; height: 30px; }
.sys-name { color: var(--text-hue-1, #303133); }
.sys-date,
.sys-runtime { color: var(--text-hue-2, #606266); font-variant-numeric: tabular-nums; white-space: nowrap; }
.sys-act { width: 56px; text-align: center; }
.sys-lock { color: var(--text-hue-3, #909399); }
.link-btn { padding: 0; border: 0; background: transparent; color: var(--color-primary-hue-6, #0081ff); font: inherit; font-size: 12px; cursor: pointer; }
.link-btn:hover { text-decoration: underline; }

/* 窄屏退成一列，避免两个面板各剩半屏挤成两行文字 */
@media (max-width: 1180px) {
  .org-sys-row { grid-template-columns: minmax(0, 1fr); }
  .org-items { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
}
</style>

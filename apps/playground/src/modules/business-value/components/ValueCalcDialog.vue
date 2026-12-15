<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  CALC_DIM_LABEL,
  CALC_GROUP_ORDER,
  calcItem as getCalcItem,
  calcResultFor,
  calcZeroDefaults,
  dimItems,
  emptyRevRow,
  formulaSegments,
  money2,
  revRowsSum,
  type CalcField,
  type CalcItem,
  type RevRow,
} from './calc-model'

/** 追加的同类公式（同一个维度公式再添加一次，按原型记在 extras 里） */
interface ExtraRow {
  id: string
  k: string
  fields: Record<string, string>
  desc: string
}

/** 自定义公式 */
interface CustomRow {
  id: string
  name: string
  desc: string
  result: string
}

/** 单个系统在弹窗里的录入状态 */
interface SysState {
  name: string
  sel: Record<string, boolean>
  fields: Record<string, Record<string, string>>
  descs: Record<string, string>
  extras: ExtraRow[]
  custom: CustomRow[]
  revRows: RevRow[]
}

const props = defineProps<{
  open: boolean
  /** 维度键：revenue / eff / qual / down / hro / oerev（「其他」用 oerev） */
  dimKey: string
  /** 维度中文名，直接显示在标题 */
  dimension: string
  year: string
  month: number
  /** 填报页配置的系统名称 */
  systems: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', payload: { month: number; amount: number }): void
}>()

const states = ref<SysState[]>([])
const activeSys = ref(0)
const addOpen = ref(false)
const inlineMsg = ref('')
const listRef = ref<HTMLElement | null>(null)

let seq = 0
let msgTimer = 0

/** 同一次会话内按「维度 + 年月 + 系统」记住录入内容，反复打开不丢 */
const sessionCache = new Map<string, SysState[]>()

function createSys(name: string): SysState {
  return { name, sel: {}, fields: {}, descs: {}, extras: [], custom: [], revRows: [emptyRevRow()] }
}

function cacheKey() {
  return [props.dimKey, props.year, props.month, props.systems.join('\u0001')].join('|')
}

watch(() => props.open, open => {
  if (!open) {
    addOpen.value = false
    return
  }
  inlineMsg.value = ''
  addOpen.value = false
  activeSys.value = 0
  const key = cacheKey()
  const cached = sessionCache.get(key)
  if (cached) {
    states.value = cached
  } else {
    states.value = props.systems.map(createSys)
  }
  sessionCache.set(key, states.value)
}, { immediate: true })

const dim = computed(() => props.dimKey || 'revenue')
const isRevenue = computed(() => dim.value === 'revenue')
const current = computed<SysState | undefined>(() => states.value[activeSys.value])
const sysName = computed(() => current.value?.name || '—')

function selKeysOf(sys: SysState) {
  return Object.keys(sys.sel).filter(key => sys.sel[key])
}

function dimAmount(sys: SysState, key: string) {
  return calcResultFor(key, sys.fields[key] || {}).amount
}

function extraAmount(extra: ExtraRow) {
  return calcResultFor(extra.k, extra.fields || {}).amount
}

function customAmount(custom: CustomRow) {
  const value = Number(custom.result)
  return Number.isNaN(value) ? 0 : value
}

/** 单系统合计：营收走明细合计，降本走已选公式 + 追加公式 + 自定义公式 */
function sysTotal(sys: SysState): number {
  if (!sys) return 0
  if (isRevenue.value) return revRowsSum(sys.revRows)
  const selTotal = selKeysOf(sys).reduce((sum, key) => sum + dimAmount(sys, key), 0)
  const extraTotal = sys.extras.reduce((sum, extra) => sum + extraAmount(extra), 0)
  const customTotal = sys.custom.reduce((sum, custom) => sum + customAmount(custom), 0)
  return Math.round((selTotal + extraTotal + customTotal) * 100) / 100
}

const total = computed(() => Math.round(states.value.reduce((sum, sys) => sum + sysTotal(sys), 0) * 100) / 100)

const allSelCount = computed(() => states.value.reduce((sum, sys) => sum + selKeysOf(sys).length + sys.extras.length, 0))
const allCustomCount = computed(() => states.value.reduce((sum, sys) => sum + sys.custom.length, 0))
const currentCount = computed(() => {
  const sys = current.value
  return sys ? selKeysOf(sys).length + sys.extras.length + sys.custom.length : 0
})

const selKeys = computed(() => (current.value ? selKeysOf(current.value) : []))

function showInline(message: string) {
  inlineMsg.value = message
  window.clearTimeout(msgTimer)
  msgTimer = window.setTimeout(() => {
    if (inlineMsg.value === message) inlineMsg.value = ''
  }, 2200)
}

function selectSys(index: number) {
  if (states.value.length <= 1) return
  activeSys.value = index
  addOpen.value = false
}

function scrollListToBottom() {
  nextTick(() => {
    const el = listRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

/* ---------- 营收支撑：按系统录明细 ---------- */

function addRevRow() {
  const sys = current.value
  if (!sys) return
  sys.revRows.push(emptyRevRow())
  scrollListToBottom()
}

function removeRevRow(index: number) {
  const sys = current.value
  if (!sys) return
  if (sys.revRows.length <= 1) {
    sys.revRows.splice(0, sys.revRows.length, emptyRevRow())
    return
  }
  sys.revRows.splice(index, 1)
}

function revRowCount(index: number) {
  return index + 1
}

/* ---------- 降本增效：按系统选维度公式 ---------- */

function setField(key: string, field: CalcField, value: string) {
  const sys = current.value
  if (!sys) return
  if (!sys.fields[key]) sys.fields[key] = {}
  sys.fields[key][field.k] = value
}

function fieldValue(sys: SysState, key: string, field: CalcField) {
  const box = sys.fields[key]
  return box && box[field.k] != null ? box[field.k] : ''
}

function fieldSize(sys: SysState, key: string, field: CalcField) {
  return Math.max(3, String(fieldValue(sys, key, field)).length + 1)
}

function descOf(sys: SysState, key: string) {
  if (sys.descs && Object.prototype.hasOwnProperty.call(sys.descs, key)) return sys.descs[key]
  return getCalcItem(key).example
}

function setDesc(key: string, value: string) {
  const sys = current.value
  if (!sys) return
  sys.descs[key] = value
}

function toggleItem(item: CalcItem) {
  const sys = current.value
  if (!sys) return
  if (!sys.sel[item.k]) {
    sys.sel[item.k] = true
    if (!sys.fields[item.k]) sys.fields[item.k] = calcZeroDefaults(item.k)
  } else {
    sys.extras.push({ id: `cx${++seq}`, k: item.k, fields: calcZeroDefaults(item.k), desc: '' })
  }
  addOpen.value = false
  showInline(`${item.name} 已添加到下方公式`)
  scrollListToBottom()
}

function removeRow(rid: string, key: string) {
  const sys = current.value
  if (!sys) return
  if (rid && rid !== key) {
    sys.extras = sys.extras.filter(extra => extra.id !== rid)
    return
  }
  delete sys.sel[key]
  delete sys.fields[key]
  delete sys.descs[key]
}

function setExtraField(extra: ExtraRow, field: CalcField, value: string) {
  extra.fields[field.k] = value
}

function extraFieldValue(extra: ExtraRow, field: CalcField) {
  return extra.fields[field.k] != null ? extra.fields[field.k] : ''
}

function extraFieldSize(extra: ExtraRow, field: CalcField) {
  return Math.max(3, String(extraFieldValue(extra, field)).length + 1)
}

function extraDesc(extra: ExtraRow) {
  return extra.desc || getCalcItem(extra.k).example
}

function addCustom() {
  const sys = current.value
  if (!sys) return
  const id = `cc${++seq}`
  sys.custom.push({ id, name: '', desc: '', result: '' })
  addOpen.value = false
  nextTick(() => {
    const el = document.getElementById(`cc-name-${id}`) as HTMLInputElement | null
    el?.focus()
  })
  scrollListToBottom()
}

function removeCustom(id: string) {
  const sys = current.value
  if (!sys) return
  sys.custom = sys.custom.filter(custom => custom.id !== id)
}

function submit() {
  emit('confirm', { month: props.month, amount: total.value })
}

/** 供模板里减少重复的包装函数 */
function itemOf(key: string) {
  return getCalcItem(key)
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal calc-dialog" role="dialog" aria-modal="true" aria-labelledby="calc-title">
      <header class="md-head">
        <strong id="calc-title" class="md-title">价值计算 · {{ dimension }} · {{ year }} 年 · {{ month }}月</strong>
        <div class="md-actions">
          <button
            type="button"
            class="btn-sm"
            @click="showInline('已复制上月明细，可在下方微调后确定')"
          >复制历史月份信息</button>
          <button type="button" class="icon-btn" aria-label="关闭" @click="emit('close')">×</button>
        </div>
      </header>

      <div class="calc-amt-bar">
        <div class="calc-sum-head">
          <span class="lbl">合计价值</span>
          <span class="num">{{ money2(total) }}</span>
          <span class="unit">万元</span>
          <span class="calc-sum-meta">
            <template v-if="isRevenue">共 <b>{{ states.length }}</b> 个系统 · 营收明细自动汇总</template>
            <template v-else>共 <b>{{ states.length }}</b> 个系统 · <b>{{ allSelCount }}</b> 个维度<template v-if="allCustomCount"> · <b>{{ allCustomCount }}</b> 个自定义公式</template></template>
          </span>
        </div>
      </div>

      <div class="calc-sys-flat">
        <div v-if="states.length" class="calc-sys-tabline">
          <span class="calc-sys-tabs-label">系统</span>
          <div class="calc-sys-tabs" role="tablist" aria-label="按系统查看">
            <button
              v-for="(sys, index) in states"
              :key="sys.name"
              type="button"
              role="tab"
              :aria-selected="activeSys === index"
              class="calc-sys-tab"
              :class="{ on: activeSys === index }"
              :disabled="states.length === 1"
              @click="selectSys(index)"
            >
              {{ sys.name }}<span>{{ money2(sysTotal(sys)) }}</span>
            </button>
          </div>
        </div>
        <p v-else class="calc-sys-empty">尚未在填报页配置系统</p>
      </div>

      <!-- 营收支撑：按系统录入明细 -->
      <div v-if="isRevenue" class="calc-list">
        <div v-if="current" class="calc-rev-section">
          <div class="calc-rev-head">
            <span class="calc-sec-step">01</span>
            <div class="calc-sec-copy">
              <div class="calc-rev-title">营收支撑明细</div>
              <div class="calc-rev-sub">当前系统：{{ current.name }} · 按系统维度归集营收支撑数据</div>
            </div>
            <div class="calc-rev-actions">
              <button type="button" class="btn-sm" @click="showInline('已导出模板，按列填入明细后可再导入')">导出模板</button>
              <button type="button" class="btn-sm" @click="showInline('请选择明细文件，识别后自动追加到下表')">导入</button>
              <button type="button" class="btn-sm" @click="showInline('已导出当前系统明细')">导出</button>
            </div>
          </div>

          <div class="calc-rev-card">
            <div class="calc-rev-card-h">
              <span class="calc-rev-formula">营收支撑</span>
              <span class="calc-rev-sys">系统：{{ current.name }}</span>
              <span class="calc-rev-sum">营收合计 <b>{{ money2(revRowsSum(current.revRows)) }}</b> 万元</span>
            </div>
            <table class="rev-table">
              <colgroup>
                <col style="width: 19%">
                <col style="width: 21%">
                <col style="width: 17%">
                <col style="width: 11%">
                <col style="width: 19%">
                <col style="width: 13%">
              </colgroup>
              <thead>
                <tr>
                  <th>FGCODE-物料号<span class="rev-th-req">*</span></th>
                  <th>落地产品<span class="rev-th-req">*</span></th>
                  <th>落地客户</th>
                  <th>销量（个）</th>
                  <th>营收（元）<span class="rev-th-req">*</span></th>
                  <th>产品BU别</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in current.revRows" :key="index">
                  <td>
                    <input
                      v-model="row.fgcode"
                      class="rev-input"
                      placeholder="必填，如 FG202611001"
                      aria-label="FGCODE-物料号"
                    >
                  </td>
                  <td>
                    <input v-model="row.product" class="rev-input" placeholder="必填，落地产品" aria-label="落地产品">
                  </td>
                  <td>
                    <input v-model="row.customer" class="rev-input" placeholder="落地客户" aria-label="落地客户">
                  </td>
                  <td>
                    <input
                      v-model="row.qty"
                      class="rev-input"
                      placeholder="如 1,200"
                      aria-label="销量（个）"
                      inputmode="decimal"
                    >
                  </td>
                  <td>
                    <input
                      v-model="row.revenue"
                      class="rev-input"
                      placeholder="必填，单位：元"
                      aria-label="营收（元）"
                      inputmode="decimal"
                    >
                  </td>
                  <td>
                    <div class="rev-bu-wrap">
                      <input v-model="row.bu" class="rev-input" placeholder="如：智能制造" aria-label="产品BU别">
                      <button
                        v-if="current.revRows.length > 1"
                        type="button"
                        class="rev-del"
                        title="删除该行"
                        :aria-label="`删除第 ${revRowCount(index)} 行`"
                        @click="removeRevRow(index)"
                      >×</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <button type="button" class="btn-sm rev-add" @click="addRevRow">＋ 添加明细</button>
          </div>
        </div>
      </div>

      <!-- 降本增效：按系统选维度公式 -->
      <template v-else>
        <div class="calc-picks">
          <div class="calc-picks-bar">
            <span class="calc-sec-step">01</span>
            <div class="calc-sec-copy">
              <div class="calc-sec-title">计算维度与公式</div>
              <div class="calc-sec-sub">仅作用于当前系统 <b>{{ sysName }}</b> · 已添加 <b>{{ currentCount }}</b> 项</div>
            </div>
          </div>
          <div v-if="!currentCount" class="calc-add-wrap calc-add-left">
            <button
              type="button"
              class="btn-sm calc-add"
              :aria-expanded="addOpen"
              @click="addOpen = !addOpen"
            >{{ addOpen ? '收起选择' : '＋ 添加公式' }}</button>
            <div v-if="addOpen" class="calc-dim-menu">
              <div class="calc-dim-menu-h">
                <span>选择维度或自定义公式</span>
                <span>已添加 {{ currentCount }} 项</span>
              </div>
              <button type="button" class="calc-dim-item calc-dim-custom" @click="addCustom">
                <b>自定义</b><span class="sub">自定义公式与结果</span><span class="calc-dim-add">＋</span>
              </button>
              <div v-for="group in CALC_GROUP_ORDER" :key="group" class="calc-dim-group">
                <div class="calc-dim-group-t">{{ CALC_DIM_LABEL[group] }}</div>
                <button
                  v-for="item in dimItems(group)"
                  :key="item.k"
                  type="button"
                  class="calc-dim-item"
                  @click="toggleItem(item)"
                >
                  <b>{{ item.name }}</b><span class="sub">{{ item.sub }}</span><span class="calc-dim-add">＋</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div ref="listRef" class="calc-list" :class="{ 'calc-add-open': addOpen }">
          <template v-if="current && currentCount">
            <!-- 已选中的维度公式 -->
            <div v-for="key in selKeys" :key="key" class="ic-line">
              <div class="ic-head">
                <span class="ic-name">
                  {{ itemOf(key).name }}<span class="ic-sub">{{ itemOf(key).sub }}</span>
                </span>
                <span class="ic-res">= <b>{{ money2(dimAmount(current, key)) }}</b> 万元</span>
              </div>
              <div class="ic-formula-wrap">
                <div class="ic-formula">
                  <template v-for="(seg, segIndex) in formulaSegments(itemOf(key))" :key="segIndex">
                    <input
                      v-if="seg.field"
                      class="ic-inline"
                      :value="fieldValue(current, key, seg.field)"
                      :size="fieldSize(current, key, seg.field)"
                      :title="seg.field.label"
                      :aria-label="seg.field.label"
                      inputmode="decimal"
                      @input="setField(key, seg.field, ($event.target as HTMLInputElement).value)"
                    >
                    <template v-else>{{ seg.text }}</template>
                  </template>
                </div>
                <button
                  type="button"
                  class="ic-del"
                  title="删除该公式"
                  aria-label="删除该公式"
                  @click="removeRow(key, key)"
                >×</button>
              </div>
              <div class="calc-formula-desc">
                <b>公式说明</b>
                <textarea
                  rows="2"
                  :value="descOf(current, key)"
                  :aria-label="`${itemOf(key).name} 公式说明`"
                  @change="setDesc(key, ($event.target as HTMLTextAreaElement).value)"
                ></textarea>
              </div>
            </div>

            <!-- 追加的同类公式 -->
            <div v-for="extra in current.extras" :key="extra.id" class="ic-line ic-extra">
              <div class="ic-head">
                <span class="ic-name">
                  {{ itemOf(extra.k).name }}<span class="ic-sub">{{ itemOf(extra.k).sub }}</span>
                </span>
                <span class="ic-res">= <b>{{ money2(extraAmount(extra)) }}</b> 万元</span>
              </div>
              <div class="ic-formula-wrap">
                <div class="ic-formula">
                  <template v-for="(seg, segIndex) in formulaSegments(itemOf(extra.k))" :key="segIndex">
                    <input
                      v-if="seg.field"
                      class="ic-inline"
                      :value="extraFieldValue(extra, seg.field)"
                      :size="extraFieldSize(extra, seg.field)"
                      :title="seg.field.label"
                      :aria-label="seg.field.label"
                      inputmode="decimal"
                      @input="setExtraField(extra, seg.field, ($event.target as HTMLInputElement).value)"
                    >
                    <template v-else>{{ seg.text }}</template>
                  </template>
                </div>
                <button
                  type="button"
                  class="ic-del"
                  title="删除该公式"
                  aria-label="删除该公式"
                  @click="removeRow(extra.id, extra.k)"
                >×</button>
              </div>
              <div class="calc-formula-desc">
                <b>公式说明</b>
                <textarea
                  rows="2"
                  :value="extraDesc(extra)"
                  :aria-label="`${itemOf(extra.k).name} 公式说明`"
                  @change="extra.desc = ($event.target as HTMLTextAreaElement).value"
                ></textarea>
              </div>
            </div>

            <!-- 自定义公式 -->
            <div v-if="current.custom.length" class="calc-custom">
              <div v-for="(custom, index) in current.custom" :key="custom.id" class="calc-custom-row">
                <div class="calc-custom-row-h">
                  <span class="cc-no">自定义公式 {{ index + 1 }}</span>
                  <button
                    type="button"
                    class="icon-btn"
                    title="删除自定义公式"
                    aria-label="删除自定义公式"
                    @click="removeCustom(custom.id)"
                  >×</button>
                </div>
                <div class="calc-custom-grid">
                  <div class="cc-field">
                    <div class="cc-l">公式名称</div>
                    <input
                      :id="`cc-name-${custom.id}`"
                      v-model="custom.name"
                      class="cc-in"
                      placeholder="填写公式名称"
                    >
                  </div>
                  <div class="cc-field cc-desc">
                    <div class="cc-l">公式计算说明</div>
                    <textarea v-model="custom.desc" placeholder="填写公式计算方式"></textarea>
                  </div>
                  <div class="cc-field cc-result">
                    <div class="cc-l">计算结果</div>
                    <div class="cc-result-box">
                      <input v-model="custom.result" aria-label="自定义公式计算结果" inputmode="decimal">
                      <span>万元</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="calc-add-wrap calc-add-after">
              <button
                type="button"
                class="btn-sm calc-add"
                :aria-expanded="addOpen"
                @click="addOpen = !addOpen"
              >{{ addOpen ? '收起选择' : '＋ 添加公式' }}</button>
              <div v-if="addOpen" class="calc-dim-menu">
                <div class="calc-dim-menu-h">
                  <span>选择维度或自定义公式</span>
                  <span>已添加 {{ currentCount }} 项</span>
                </div>
                <button type="button" class="calc-dim-item calc-dim-custom" @click="addCustom">
                  <b>自定义</b><span class="sub">自定义公式与结果</span><span class="calc-dim-add">＋</span>
                </button>
                <div v-for="group in CALC_GROUP_ORDER" :key="group" class="calc-dim-group">
                  <div class="calc-dim-group-t">{{ CALC_DIM_LABEL[group] }}</div>
                  <button
                    v-for="item in dimItems(group)"
                    :key="item.k"
                    type="button"
                    class="calc-dim-item"
                    :class="{ on: current.sel[item.k] }"
                    @click="toggleItem(item)"
                  >
                    <b>{{ item.name }}</b><span class="sub">{{ item.sub }}</span><span class="calc-dim-add">＋</span>
                  </button>
                </div>
              </div>
            </div>
          </template>
          <div v-else class="calc-empty">暂未添加公式，点击「添加公式」选择计算维度或自定义公式</div>
        </div>
      </template>

      <p v-if="inlineMsg" class="calc-tip" role="status">{{ inlineMsg }}</p>

      <footer class="wiz-foot">
        <div class="left">
          <template v-if="isRevenue">系统来自价值填报页配置，营收明细的金额合计作为该月填报值。</template>
          <template v-else>每个系统独立填写计算维度与公式，合计所有系统的金额作为该月填报值。</template>
        </div>
        <div class="foot-actions">
          <button type="button" class="normal" @click="emit('close')">取消</button>
          <button type="button" class="primary" @click="submit">确定</button>
        </div>
      </footer>
    </section>
  </div>
</template>

<style scoped>
/* 弹窗外壳尺寸对齐原型：1240 × 840，主体三段（头 / 合计+系统 / 列表 / 脚） */
.calc-dialog {
  --brand: var(--color-primary-hue-6, #0081ff);
  --brand-2: var(--color-primary-hue-7, #0072e0);
  --brand-bg: var(--color-primary-hue-1, #e6f2ff);
  --brand-line: var(--color-primary-hue-3, #80c4ff);
  --ink: var(--text-hue-1, #303133);
  --ink-2: var(--text-hue-2, #606266);
  --ink-3: var(--text-hue-3, #909399);
  --line: var(--divider-hue-2, #e1e4eb);
  --line-2: var(--divider-hue-1, #f0f2f5);
  --line-3: var(--input-border-hue-1, #d7dae0);
  width: min(1240px, 96vw);
  height: min(840px, 90vh);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  color: var(--ink);
}

.md-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--line);
  flex: none;
}
.md-title { font-size: 14.5px; font-weight: 600; color: var(--ink); }
.md-actions { margin-left: auto; display: flex; align-items: center; gap: 8px; }

.btn-sm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--line-3);
  border-radius: 5px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--ink-2);
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.btn-sm:hover { background: #f7f9fc; border-color: #c3cee0; color: var(--ink); }
.btn-sm:disabled { opacity: 0.5; cursor: not-allowed; }

.icon-btn {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border: 0;
  background: none;
  border-radius: 4px;
  color: var(--ink-3);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.icon-btn:hover { background: #edf1f7; color: var(--ink); }

/* 合计价值条 */
.calc-amt-bar {
  margin: 12px 14px 0;
  padding: 10px 14px;
  border: 1px solid var(--brand-line);
  border-radius: 8px;
  background: var(--brand-bg);
  flex: none;
}
.calc-sum-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; min-width: 0; }
.calc-amt-bar .lbl { font-size: 11.5px; color: var(--ink-2); }
.calc-amt-bar .num { font-size: 26px; line-height: 1.1; font-weight: 700; color: var(--brand); font-variant-numeric: tabular-nums; }
.calc-amt-bar .unit { font-size: 12px; color: var(--ink-2); }
.calc-sum-meta { margin-left: auto; font-size: 10.5px; color: var(--ink-3); text-align: right; line-height: 1.5; }
.calc-sum-meta b { color: var(--ink-2); font-weight: 600; font-variant-numeric: tabular-nums; }

/* 系统切换行 */
.calc-sys-flat { margin: 8px 14px 0; flex: none; }
.calc-sys-tabline { display: flex; align-items: center; gap: 9px; min-width: 0; }
.calc-sys-tabs-label { flex: 0 0 auto; font-size: 10px; color: var(--ink-3); letter-spacing: 0.02em; }
.calc-sys-tabs { display: flex; gap: 8px; flex: 1 1 auto; min-width: 0; overflow-x: auto; padding: 1px 1px 2px; }
.calc-sys-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 12px;
  border: 1px solid #d5e0f1;
  border-radius: 8px;
  background: var(--input-bg-hue-1, #fff);
  color: #45546b;
  font-size: 11.5px;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  flex: 0 0 auto;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.calc-sys-tab:hover:not(:disabled):not(.on) { border-color: #8caee7; background: #f7faff; color: var(--brand-2); }
.calc-sys-tab.on {
  border-color: var(--brand);
  background: linear-gradient(135deg, var(--brand-2), var(--brand));
  color: #fff;
  font-weight: 600;
  box-shadow: 0 4px 11px rgba(0, 129, 255, 0.2);
}
.calc-sys-tab:disabled { cursor: default; }
.calc-sys-tab span {
  display: inline-flex;
  align-items: center;
  height: 19px;
  padding: 0 6px;
  border-radius: 10px;
  background: #f0f3f8;
  color: #66758b;
  font-size: 10px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.calc-sys-tab.on span { background: rgba(255, 255, 255, 0.2); color: #fff; font-weight: 600; }
.calc-sys-empty { margin: 0; font-size: 12px; color: var(--ink-3); }

/* 内容滚动区 */
.calc-list { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 2px 14px 12px; scrollbar-width: thin; }
.calc-list.calc-add-open { overflow: visible; }

/* 步骤条（01） */
.calc-sec-step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 19px;
  padding: 0 6px;
  border-radius: 4px;
  background: var(--brand-bg);
  color: var(--brand);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  flex: none;
}
.calc-sec-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.calc-sec-title, .calc-rev-title { font-size: 12.5px; font-weight: 600; color: var(--ink); letter-spacing: 0.01em; }
.calc-sec-sub, .calc-rev-sub { font-size: 10.5px; color: var(--ink-3); }
.calc-sec-sub b { color: var(--brand); font-weight: 600; }

/* ---------- 营收支撑 ---------- */
.calc-rev-section { margin: 10px 0 2px; padding-top: 12px; border-top: 1px solid var(--line-2); }
.calc-rev-head { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; padding: 0 2px 2px; }
.calc-rev-actions { margin-left: auto; align-self: center; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.calc-rev-actions .btn-sm { height: 26px; padding: 0 8px; font-size: 11.5px; }
.calc-rev-card { margin-top: 8px; border: 1px solid #dde6f4; border-radius: 8px; background: var(--input-bg-hue-1, #fff); overflow: hidden; }
.calc-rev-card-h {
  display: flex;
  align-items: baseline;
  gap: 9px;
  flex-wrap: wrap;
  padding: 8px 10px;
  background: var(--bg-hue-2, #f7fafd);
  border-bottom: 1px solid #e1e8f3;
}
.calc-rev-formula { font-size: 11.5px; font-weight: 600; color: var(--ink); }
.calc-rev-sys { font-size: 10.5px; color: #6b7c95; }
.calc-rev-sum { margin-left: auto; font-size: 10.5px; color: #6b7c95; }
.calc-rev-sum b { color: var(--brand); font-variant-numeric: tabular-nums; }

.rev-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.rev-table th {
  padding: 7px 10px;
  background: #fafbfd;
  border-bottom: 1px solid var(--line-2);
  text-align: left;
  font-size: 10.5px;
  color: #66758b;
  font-weight: 600;
  line-height: 1.45;
}
.rev-table td { padding: 6px 8px; border-bottom: 1px dashed var(--line-2); font-size: 11px; color: var(--ink-2); vertical-align: middle; }
.rev-table tbody tr:last-child td { border-bottom: 0; }
.rev-th-req { color: #d84a4a; margin-left: 2px; }
.rev-input {
  width: 100%;
  height: 28px;
  border: 1px solid var(--line-3);
  border-radius: 5px;
  padding: 0 7px;
  font: inherit;
  font-size: 11.5px;
  color: var(--ink);
  background: var(--input-bg-hue-1, #fff);
  box-sizing: border-box;
}
.rev-input::placeholder { color: #a7b3c4; }
.rev-input:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 2px var(--brand-bg); }
.rev-bu-wrap { display: flex; align-items: center; gap: 4px; }
.rev-del {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  border: 1px solid #e3d5d5;
  border-radius: 4px;
  background: #fff9f9;
  color: #b45a5a;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  padding: 0;
}
.rev-del:hover { background: #fdeeee; border-color: #d9afaf; }
.rev-add { margin: 8px 10px 10px; }

/* ---------- 降本增效：计算维度与公式 ---------- */
.calc-picks {
  padding: 12px 14px;
  margin-top: 12px;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line-2);
  background: #fafbfd;
  flex: none;
}
.calc-picks-bar { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }

.calc-add-wrap { position: relative; flex: 0 0 auto; margin-left: auto; }
.calc-add-wrap.calc-add-left { margin-top: 9px; }
.calc-add-wrap.calc-add-after { margin: 8px 0 2px; }
.calc-dim-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 30;
  width: 390px;
  max-height: 360px;
  overflow: auto;
  background: var(--bg-elevated, #fff);
  border: 1px solid var(--line);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(15, 38, 70, 0.16);
  padding: 7px;
  box-sizing: border-box;
}
.calc-add-wrap.calc-add-left .calc-dim-menu,
.calc-add-wrap.calc-add-after .calc-dim-menu { left: 0; right: auto; }
.calc-add-wrap.calc-add-after .calc-dim-menu { top: auto; bottom: calc(100% + 6px); }
.calc-dim-menu-h {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 9px 8px;
  font-size: 11px;
  color: var(--ink-3);
  border-bottom: 1px solid var(--line-2);
}
.calc-dim-group { margin-top: 3px; }
.calc-dim-group-t { padding: 7px 9px 4px; font-size: 10.5px; color: var(--ink-3); letter-spacing: 0.02em; }
.calc-dim-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-size: 11.5px;
  font-family: inherit;
  color: var(--ink-2);
}
.calc-dim-item:hover { background: #f5f9ff; }
.calc-dim-item.on { background: var(--brand-bg); color: var(--brand); }
.calc-dim-item b { font-weight: 600; color: inherit; }
.calc-dim-item .sub { color: var(--ink-3); font-size: 10.5px; margin-left: auto; }
.calc-dim-add { color: var(--brand); font-size: 12px; font-weight: 600; width: 14px; text-align: center; flex: none; }
.calc-dim-custom { background: #f8fbff; border: 1px dashed var(--brand-line); margin-bottom: 3px; }

/* 公式行 */
.ic-line { border-top: 1px dashed #d8e2f2; padding: 10px 0; }
.ic-line:first-child { border-top: 0; }
.ic-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ic-name {
  flex: 0 0 auto;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ink);
  background: var(--bg-elevated, #fff);
  border: 1px solid #d8e2f2;
  border-radius: 4px;
  padding: 2px 6px;
  white-space: nowrap;
}
.ic-sub { font-weight: 400; color: var(--ink-3); font-size: 10.5px; margin-left: 5px; }
.ic-res { flex: 0 0 auto; margin-left: auto; font-size: 11.5px; color: var(--ink-2); white-space: nowrap; }
.ic-res b { color: var(--brand); font-size: 14px; font-variant-numeric: tabular-nums; }
.ic-formula-wrap { display: flex; align-items: flex-start; gap: 7px; margin-top: 5px; }
.ic-formula {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11.5px;
  color: var(--ink-2);
  line-height: 2;
  white-space: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 2px;
}
.ic-inline {
  border: 0;
  border-bottom: 1px solid #9db4dd;
  background: transparent;
  text-align: center;
  font-size: 11.5px;
  font-family: inherit;
  line-height: 1.5;
  padding: 0 3px 1px;
  color: var(--brand);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  min-width: 32px;
}
.ic-inline:focus { outline: none; border-bottom-color: var(--brand); background: var(--bg-elevated, #fff); }
.ic-del {
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border: 1px solid #f0cfcc;
  border-radius: 4px;
  background: #fff5f4;
  color: #b23a3a;
  cursor: pointer;
  padding: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1;
}
.ic-del:hover { background: #fde7e5; border-color: #e7b2ad; }
.calc-formula-desc {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 6px;
  padding: 7px 10px;
  border-radius: 6px;
  background: #f7f9fc;
  font-size: 11px;
  line-height: 1.6;
}
.calc-formula-desc b { color: var(--ink-2); font-weight: 600; flex: none; padding-top: 4px; }
.calc-formula-desc textarea {
  flex: 1;
  min-height: 42px;
  resize: vertical;
  border: 1px solid var(--line-2);
  border-radius: 5px;
  background: var(--input-bg-hue-1, #fff);
  padding: 4px 6px;
  font: inherit;
  color: var(--ink-2);
  outline: none;
}
.calc-formula-desc textarea:focus { border-color: var(--brand); box-shadow: 0 0 0 2px var(--brand-bg); }

/* 自定义公式 */
.calc-custom { margin-top: 8px; border-top: 1px dashed #d8e2f2; padding-top: 8px; }
.calc-custom-row {
  border: 1px solid var(--line);
  background: var(--bg-elevated, #fff);
  border-radius: 6px;
  padding: 8px 10px;
  margin-top: 8px;
}
.calc-custom-row-h { display: flex; align-items: center; gap: 8px; }
.calc-custom-row-h .icon-btn { margin-left: auto; width: 22px; height: 22px; font-size: 16px; }
.cc-no { font-size: 11px; font-weight: 600; color: var(--ink); }
.calc-custom-grid {
  display: grid;
  grid-template-columns: minmax(130px, 0.9fr) minmax(220px, 2fr) 104px;
  gap: 8px;
  margin-top: 6px;
  align-items: start;
}
.cc-field { min-width: 0; }
.cc-l { font-size: 10px; color: var(--ink-3); line-height: 1.35; margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cc-in, .cc-desc textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--line-3);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  color: var(--ink);
  font-size: 11.5px;
  font-family: inherit;
  padding: 5px 7px;
}
.cc-in:focus, .cc-desc textarea:focus { outline: none; border-color: var(--brand); }
.cc-desc textarea { height: 46px; resize: vertical; line-height: 1.5; }
.cc-result-box {
  display: flex;
  align-items: center;
  border: 1px solid var(--line-3);
  border-radius: 4px;
  background: var(--input-bg-hue-1, #fff);
  padding-right: 5px;
}
.cc-result-box input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 5px 7px;
  color: var(--brand);
  font-size: 11.5px;
  font-family: inherit;
  font-variant-numeric: tabular-nums;
}
.cc-result-box input:focus { outline: none; }
.cc-result-box span { font-size: 10.5px; color: var(--ink-3); white-space: nowrap; }

.calc-empty { padding: 26px 10px; text-align: center; font-size: 11.5px; color: var(--ink-3); }

/* 顶部提示条（与旧版一致：轻量提示，不做全局 toast） */
.calc-tip {
  margin: 0;
  padding: 8px 14px;
  background: var(--brand-bg);
  font-size: 11.5px;
  color: var(--brand);
  flex: none;
}

/* 底部 */
.wiz-foot {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  border-top: 1px solid var(--line);
  background: #f7f9fd;
  flex: none;
}
.wiz-foot .left { font-size: 11px; color: var(--ink-3); min-width: 0; }
.foot-actions { margin-left: auto; display: flex; gap: 8px; flex: none; }
</style>

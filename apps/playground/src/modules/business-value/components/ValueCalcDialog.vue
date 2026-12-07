<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SpecSelect from '#/components/SpecSelect.vue'

export interface CalcRow {
  code: string
  product: string
  customer: string
  qty: string
  revenue: string
  bu: string
}

const props = defineProps<{
  open: boolean
  /** 维度：营收支撑 / 降本增效 */
  dimension: string
  year: string
  month: number
  /** 填报页配置的系统名称，计算弹窗按系统分别录入明细 */
  systems: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', payload: { month: number; amount: number }): void
}>()

const activeSys = ref(0)
const month = ref(props.month)
const rowsBySystem = ref<Record<number, CalcRow[]>>({})
const error = ref('')

const months = Array.from({ length: 12 }, (_, index) => index + 1)

function emptyRow(): CalcRow {
  return { code: '', product: '', customer: '', qty: '', revenue: '', bu: '' }
}

function rowsOf(index: number) {
  if (!rowsBySystem.value[index]) rowsBySystem.value[index] = [emptyRow()]
  return rowsBySystem.value[index]
}

function reset() {
  activeSys.value = 0
  month.value = props.month
  rowsBySystem.value = {}
  error.value = ''
}

watch(() => props.open, open => { if (open) reset() }, { immediate: true })

const rows = computed(() => rowsOf(activeSys.value))

/** 明细按系统分别录入，合计取所有系统的「营收（元）」之和，除以一万折成万元 */
const systemTotal = (index: number) => rowsOf(index).reduce((sum, row) => sum + (Number(row.revenue) || 0), 0) / 10000
const total = computed(() => props.systems.reduce((sum, _, index) => sum + systemTotal(index), 0))

function addRow() {
  rows.value.push(emptyRow())
}

function removeRow(index: number) {
  if (rows.value.length <= 1) {
    rows.value = [emptyRow()]
    return
  }
  rows.value.splice(index, 1)
}

function fakeExport(kind: string) {
  error.value = ''
  showInline(kind)
}
const inlineMsg = ref('')
function showInline(message: string) {
  inlineMsg.value = message
  setTimeout(() => { if (inlineMsg.value === message) inlineMsg.value = '' }, 2200)
}

function submit() {
  const filled = rows.value.filter(row => row.code.trim() || row.revenue.trim())
  if (!filled.length) {
    error.value = '请至少填写一条明细（FGCODE-物料号与营收为必填）'
    return
  }
  if (filled.some(row => !row.code.trim() || !row.revenue.trim())) {
    error.value = 'FGCODE-物料号与营收为必填，请补全后确定'
    return
  }
  error.value = ''
  emit('confirm', { month: month.value, amount: total.value })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal calc-dialog" role="dialog" aria-modal="true" aria-labelledby="calc-title">
      <header>
        <div class="calc-head">
          <strong id="calc-title">价值计算 · {{ dimension }} · {{ year }} 年 · {{ month }}月</strong>
          <p class="calc-sub">按系统录入明细，金额合计自动作为该月的填报值</p>
        </div>
        <div class="calc-head-actions">
          <button type="button" class="calc-ghost" @click="showInline('已复制上月明细，可在下方微调后确定')">复制历史月份信息</button>
          <label class="calc-month">
            <span>月份</span>
            <SpecSelect
              :model-value="month"
              :options="months.map(item => ({ label: `${item} 月`, value: item }))"
              @update:model-value="month = Number($event)"
            />
          </label>
          <button class="close" aria-label="关闭" @click="emit('close')">×</button>
        </div>
      </header>

      <div class="calc-body">
        <div class="calc-total">
          <div class="calc-total-main">
            <span>合计价值</span>
            <b>{{ total.toFixed(2) }}</b>
            <em>万元</em>
          </div>
          <span class="calc-total-note">共 {{ systems.length }} 个系统 · {{ dimension }}明细自动汇总</span>
        </div>

        <div class="calc-systems" role="tablist" aria-label="按系统查看">
          <button
            v-for="(sys, index) in systems"
            :key="sys"
            type="button"
            role="tab"
            :aria-selected="activeSys === index"
            :class="{ on: activeSys === index }"
            @click="activeSys = index"
          >
            {{ sys }}<i>{{ systemTotal(index).toFixed(2) }}</i>
          </button>
          <span v-if="!systems.length" class="calc-systems-empty">尚未在填报页配置系统</span>
        </div>

        <section class="calc-sec">
          <header class="calc-sec-head">
            <div>
              <b><i class="calc-sec-no">01</i>{{ dimension }}明细</b>
              <small>当前系统：{{ systems[activeSys] || '—' }} · 按系统维度归集{{ dimension }}数据</small>
            </div>
            <div class="calc-sec-actions">
              <button type="button" class="calc-ghost" @click="fakeExport('已导出模板，按列填入明细后可再导入')">导出模板</button>
              <button type="button" class="calc-ghost" @click="fakeExport('请选择明细文件，识别后自动追加到下表')">导入</button>
              <button type="button" class="calc-ghost" @click="fakeExport('已导出当前系统明细')">导出</button>
            </div>
          </header>

          <div class="calc-table-head">
            <b>{{ dimension }} · 系统：{{ systems[activeSys] || '—' }}</b>
            <span>{{ dimension }}合计 {{ systemTotal(activeSys).toFixed(2) }} 万元</span>
          </div>

          <div class="calc-table-wrap">
            <table class="calc-table">
              <thead>
                <tr>
                  <th class="col-code is-required"><span>FGCODE-物料号</span></th>
                  <th class="is-required"><span>落地产品</span></th>
                  <th>落地客户</th>
                  <th class="col-num">销量（个）</th>
                  <th class="col-num is-required"><span>营收（元）</span></th>
                  <th>产品BU别</th>
                  <th class="col-act">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in rows" :key="index">
                  <td><input v-model="row.code" placeholder="必填，如 FG20261001" :aria-label="`第 ${index + 1} 行物料号`" /></td>
                  <td><input v-model="row.product" placeholder="必填，落地产品" /></td>
                  <td><input v-model="row.customer" placeholder="落地客户" /></td>
                  <td><input v-model="row.qty" class="num" placeholder="如 1,200" /></td>
                  <td><input v-model="row.revenue" class="num" placeholder="必填，单位：元" /></td>
                  <td><input v-model="row.bu" placeholder="如：智能制造" /></td>
                  <td class="col-act"><button type="button" class="calc-del" :aria-label="`删除第 ${index + 1} 行`" @click="removeRow(index)">×</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <button type="button" class="calc-add" @click="addRow">＋ 添加明细</button>
        </section>

        <p v-if="inlineMsg" class="calc-tip" role="status">{{ inlineMsg }}</p>
        <p v-if="error" class="calc-error" role="alert">{{ error }}</p>
      </div>

      <footer>
        <span class="hint">系统来自价值填报页配置，{{ dimension }}明细的金额合计作为 {{ month }} 月的填报值。</span>
        <span class="foot-gap"></span>
        <button type="button" class="normal" @click="emit('close')">取消</button>
        <button type="button" class="primary" @click="submit">确定</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.calc-dialog { width: min(1080px, 100%); max-height: 90vh; display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.calc-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.calc-head { min-width: 0; }
.calc-sub { margin: 4px 0 0; font-size: 12px; font-weight: 400; color: var(--text-hue-3, #909399); }
.calc-head-actions { display: flex; align-items: center; gap: 12px; flex: none; }
.calc-month { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-hue-2, #606266); }
.calc-month .spec-select { width: 92px; }
.close { flex: none; border: 0; background: none; font-size: 24px; line-height: 1; cursor: pointer; color: #909399; }

.calc-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px 24px; display: flex; flex-direction: column; gap: 12px; }
.calc-total { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 16px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-hue-1, #fcfcfc); }
.calc-total-main { display: flex; align-items: baseline; gap: 8px; font-size: 13px; color: var(--text-hue-2, #606266); }
.calc-total-main b { font-size: 24px; font-weight: 700; color: var(--color-primary-hue-7, #0072e0); font-variant-numeric: tabular-nums; }
.calc-total-main em { font-style: normal; font-size: 12px; color: var(--text-hue-3, #909399); }
.calc-total-note { font-size: 12px; color: var(--text-hue-3, #909399); }

.calc-systems { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.calc-systems button { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-2, #606266); font-size: 13px; cursor: pointer; transition: all .15s ease; }
.calc-systems button.on { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .06); color: var(--color-primary-hue-6, #0081ff); font-weight: 600; }
.calc-systems button i { font-style: normal; font-size: 12px; font-variant-numeric: tabular-nums; color: var(--text-hue-3, #909399); }
.calc-systems button.on i { color: var(--color-primary-hue-6, #0081ff); }
.calc-systems-empty { font-size: 12px; color: var(--text-hue-3, #909399); }

.calc-sec { border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.calc-sec-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.calc-sec-head b { display: block; font-size: 13px; color: var(--text-hue-1, #303133); }
.calc-sec-head small { display: block; margin-top: 4px; font-size: 12px; color: var(--text-hue-3, #909399); }
.calc-sec-no { display: inline-block; margin-right: 8px; padding: 0 5px; border-radius: 3px; background: rgba(0, 129, 255, .1); color: var(--color-primary-hue-6, #0081ff); font-size: 11px; font-style: normal; }
.calc-sec-actions { display: flex; gap: 8px; flex: none; }
.calc-ghost { height: 28px; padding: 0 10px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-2, #606266); font-size: 12px; cursor: pointer; transition: border-color .15s ease, color .15s ease; }
.calc-ghost:hover { border-color: var(--color-primary-hue-6, #0081ff); color: var(--color-primary-hue-6, #0081ff); }

.calc-table-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 10px; border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); font-size: 12px; color: var(--text-hue-2, #606266); }
.calc-table-head b { font-size: 12px; font-weight: 600; color: var(--text-hue-1, #303133); }
.calc-table-wrap { overflow-x: auto; }
.calc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.calc-table th, .calc-table td { padding: 6px 8px; border-bottom: 1px solid var(--divider-hue-1, #f0f2f5); text-align: left; }
.calc-table th { font-weight: 500; color: var(--text-hue-2, #606266); white-space: nowrap; }
/* 必填星号由全局 .is-required 规则统一给出（前置 + 标红），这里不再自绘 */
.calc-table td input { width: 100%; height: 30px; }
.calc-table td.num input, .calc-table .col-num { text-align: right; font-variant-numeric: tabular-nums; }
.calc-table .col-code { min-width: 150px; }
.calc-table .col-act { width: 44px; text-align: center; }
.calc-del { width: 26px; height: 26px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-3, #909399); font-size: 14px; line-height: 1; cursor: pointer; }
.calc-del:hover { border-color: #e6412e; color: #e6412e; }
.calc-add { align-self: flex-start; height: 32px; padding: 0 14px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--color-primary-hue-6, #0081ff); font-size: 13px; cursor: pointer; }
.calc-add:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }

.calc-tip { margin: 0; padding: 8px 12px; border-radius: 4px; background: rgba(0, 129, 255, .06); font-size: 12px; color: var(--color-primary-hue-7, #0072e0); }
.calc-error { margin: 0; font-size: 12px; color: #e6412e; }
.hint { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }

.calc-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.foot-gap { flex: 1; }
@media (max-width: 900px) {
  .calc-head-actions { flex-wrap: wrap; justify-content: flex-end; }
}
</style>

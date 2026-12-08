<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { personLabel, deptOf } from './people'
import type { ProjectValueRow } from './project-value-columns'

export type AuditMode = 'audit' | 'batch' | 'cosign' | 'cosign-review'

export interface AuditResult {
  result: 'pass' | 'reject'
  remark: string
  nextNode?: string
  nextApprover?: string
  cosigners?: string[]
}

const props = defineProps<{
  open: boolean
  mode: AuditMode
  rows: ProjectValueRow[]
  people: string[]
  /** 完成会签时展示已选的会签人 */
  cosigners?: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: AuditResult): void
}>()

const result = ref<'' | 'pass' | 'reject'>('')
const remark = ref('')
const picked = ref<string[]>([])
const pickerOpen = ref(false)
const confirmStep = ref(false)
const error = ref('')

function reset() {
  result.value = ''
  remark.value = ''
  picked.value = []
  pickerOpen.value = false
  confirmStep.value = false
  error.value = ''
}

watch(() => props.open, open => { if (open) reset() }, { immediate: true })
watch(() => props.mode, () => { if (props.open) reset() })

const title = computed(() => ({
  audit: '审核',
  batch: '批量审核',
  cosign: '发起会签',
  'cosign-review': '完成会签',
}[props.mode]))

const single = computed(() => props.rows[0])
const isCosign = computed(() => props.mode === 'cosign' || props.mode === 'cosign-review')

/**
 * 审核摘要：营收 / 降本 / 合计，跟列表里的口径保持一致。
 * 单条按本条汇总，批量按勾选的条目加总——审核的人先看数再下结论，
 * 所以审核、批量审核、发起会签、完成会签四个弹窗都带这块。
 */
const summary = computed(() => {
  if (!props.rows.length) return null
  const revenue = props.rows.reduce((sum, row) => sum + (row.reportedRevenue || 0), 0)
  const savings = props.rows.reduce((sum, row) => sum + (row.reportedSavings || 0), 0)
  return {
    label: props.mode === 'batch' ? '所选合计' : '经济价值合计',
    revenue: revenue.toLocaleString('zh-CN'),
    savings: savings.toLocaleString('zh-CN'),
    total: (revenue + savings).toLocaleString('zh-CN'),
  }
})

const nextNode = computed(() => '业务价值评审')
const nextApprover = computed(() => '评审委员会')

const canSubmit = computed(() => {
  if (isCosign.value) return props.mode === 'cosign' ? picked.value.length > 0 : true
  if (props.mode === 'audit' || props.mode === 'batch') return result.value !== ''
  return true
})

function togglePick(name: string) {
  picked.value = picked.value.includes(name)
    ? picked.value.filter(item => item !== name)
    : [...picked.value, name]
}

function submit() {
  error.value = ''
  if (isCosign.value) {
    if (props.mode === 'cosign' && !picked.value.length) {
      error.value = '请至少选择 1 位会签人'
      return
    }
    emit('submit', { result: 'pass', remark: remark.value.trim(), cosigners: picked.value })
    return
  }
  if (!result.value) {
    error.value = '请选择审核通过或退回'
    return
  }
  if (result.value === 'reject' && !remark.value.trim()) {
    error.value = '退回时请填写退回理由'
    return
  }
  // 通过要走一步「确认下一环节」，退回直接生效
  if (result.value === 'pass' && !confirmStep.value) {
    confirmStep.value = true
    return
  }
  emit('submit', {
    result: result.value,
    remark: remark.value.trim(),
    nextNode: nextNode.value,
    nextApprover: nextApprover.value,
  })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal audit-dialog" role="dialog" aria-modal="true" aria-labelledby="audit-title">
      <header>
        <div>
          <strong id="audit-title">
            {{ title }}
            <template v-if="single && mode !== 'batch'"> · {{ single.name }}</template>
            <template v-if="mode === 'batch'"> · 已选 {{ rows.length }} 条</template>
          </strong>
          <p class="audit-sub">
            <template v-if="single && mode !== 'batch'">{{ single.code }} · {{ single.field }}　|　填报人 {{ single.reporter || '—' }}　|　{{ single.period }}</template>
            <template v-else>批量处理当前勾选的 {{ rows.length }} 条待审核条目</template>
          </p>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <div class="audit-body">
        <!-- 审核摘要：先看数，再下结论。四种模式（单条/批量/发起会签/完成会签）都有 -->
        <div v-if="summary" class="audit-sum">
          <div class="sum-main"><span>{{ summary.label }}</span><b>{{ summary.total }}</b><i>万元</i></div>
          <div class="sum-split"><span>营收支撑 {{ summary.revenue }} 万元</span><span>降本增效 {{ summary.savings }} 万元</span></div>
        </div>
        <ul v-if="mode === 'batch'" class="audit-batch-list">
          <li v-for="row in rows" :key="row.id"><b>{{ row.name }}</b><small>{{ row.organization }} · {{ row.reporter || '—' }}</small></li>
        </ul>

        <div v-if="!isCosign" class="seg-block">
          <span class="audit-label">审核结果</span>
          <div class="seg" role="group" aria-label="审核结果">
            <button type="button" :class="{ on: result === 'pass' }" :aria-pressed="result === 'pass'" @click="result = 'pass'; confirmStep = false">审核通过</button>
            <button type="button" :class="{ on: result === 'reject' }" :aria-pressed="result === 'reject'" @click="result = 'reject'; confirmStep = false">退回</button>
          </div>
        </div>

        <!-- 发起会签：选人 + 留言 -->
        <template v-if="mode === 'cosign'">
          <div class="audit-callout">将对 {{ rows.length }} 条条目追加会签审核节点</div>
          <div class="seg-block">
            <span class="audit-label">会签人（可多选）</span>
            <div class="ms">
              <button type="button" class="ms-trigger" :aria-expanded="pickerOpen" @click="pickerOpen = !pickerOpen">
                <span :class="picked.length ? 'ms-value' : 'ms-ph'">{{ picked.length ? picked.join('、') : '请选择会签人' }}</span>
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
                  role="checkbox"
                  @click="togglePick(person)"
                >
                  <span class="ms-check">{{ picked.includes(person) ? '✓' : '' }}</span>
                  <span class="ms-name">{{ person }}</span>
                  <span class="ms-sub">{{ deptOf(person) }}</span>
                </button>
              </div>
            </div>
            <div class="ms-selected">
              <span v-if="!picked.length" class="hint">尚未选择会签人</span>
              <span v-for="person in picked" :key="person" class="ms-tag">{{ person }}<button type="button" :aria-label="'移除 ' + person" @click="togglePick(person)">×</button></span>
            </div>
            <p class="hint">已选 {{ picked.length }} 人</p>
          </div>
        </template>

        <!-- 意见 / 留言 -->
        <label class="audit-field" :class="{ 'is-required': result === 'reject' && (mode === 'audit' || mode === 'batch') }">
          <span>{{ mode === 'cosign' ? '留言' : mode === 'cosign-review' ? '会签意见' : '审核意见' }}</span>
          <textarea
            v-model="remark"
            :rows="mode === 'cosign' ? 3 : 4"
            :placeholder="mode === 'cosign' ? '填写发起会签的留言或关注点（选填）' : result === 'reject' ? '退回理由（必填），会写入审批履历' : '填写审核意见（选填）'"
          ></textarea>
        </label>

        <p v-if="mode === 'cosign'" class="audit-note">会签节点插在当前评审节点之后，会签人全部通过后审批单才继续流转；会签记录写入审批履历，不影响原节点结论。</p>
        <p v-else-if="mode === 'cosign-review'" class="audit-note">会签人：{{ (cosigners || []).join('、') || '—' }}</p>

        <!-- 通过后的下一环节确认 -->
        <div v-if="confirmStep" class="audit-next">
          <div class="next-row">
            <span aria-hidden="true">→</span>
            <span>将提交给下一环节「<b>{{ nextNode }}</b>」审核，审核人：<b>{{ nextApprover }}</b></span>
          </div>
          <p class="hint">确认后将提交审核并进入下一环节；如果还要改意见，点「返回修改」。</p>
        </div>

        <p v-if="error" class="audit-error" role="alert">{{ error }}</p>
      </div>

      <footer>
        <span class="hint">{{ isCosign && mode === 'cosign' ? `已选 ${picked.length} 位会签人` : '' }}</span>
        <span class="foot-gap"></span>
        <button type="button" class="normal" @click="emit('close')">取消</button>
        <template v-if="confirmStep">
          <button type="button" class="normal" @click="confirmStep = false">返回修改</button>
          <button type="button" class="primary" @click="submit">确定并提交审核</button>
        </template>
        <button v-else type="button" class="primary" :disabled="!canSubmit" @click="submit">
          {{ mode === 'cosign' ? '确定发起会签' : mode === 'cosign-review' ? '完成会签' : '完成审核' }}
        </button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.audit-dialog { max-height: 90vh; width: min(720px, 100%); display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.audit-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.audit-sub { margin: 4px 0 0; font-size: 12px; font-weight: 400; color: var(--text-hue-3, #909399); }
.close { border: 0; background: none; font-size: 24px; line-height: 1; cursor: pointer; color: #909399; }

.audit-body { padding: 16px 24px; display: flex; flex-direction: column; gap: 14px; max-height: 64vh; overflow: auto; }
.audit-label { font-size: 13px; font-weight: 500; color: var(--text-hue-2, #606266); }
.hint { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }

.audit-sum { display: flex; align-items: center; gap: 20px; padding: 14px 16px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-card-hue-1, #f5f7fa); }
.sum-main { display: flex; align-items: baseline; gap: 6px; font-size: 12px; color: var(--text-hue-2, #606266); }
.sum-main b { font-size: 24px; line-height: 1; color: var(--text-hue-1, #303133); font-variant-numeric: tabular-nums; }
.sum-main i { font-style: normal; font-size: 12px; color: var(--text-hue-3, #909399); }
.sum-split { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-hue-2, #606266); }

.audit-batch-list { margin: 0; padding: 10px 14px; list-style: none; max-height: 160px; overflow: auto; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; }
.audit-batch-list li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px dashed var(--divider-hue-2, #e1e4eb); font-size: 12px; }
.audit-batch-list li:last-child { border: 0; }
.audit-batch-list small { color: var(--text-hue-3, #909399); }

.seg-block { display: flex; flex-direction: column; gap: 8px; }
.seg { display: inline-flex; padding: 3px; border-radius: 6px; background: var(--bg-card-hue-1, #f5f7fa); align-self: flex-start; }
.seg button { height: 30px; padding: 0 18px; border: 0; border-radius: 4px; background: transparent; color: var(--text-hue-2, #606266); font-size: 13px; cursor: pointer; }
.seg button.on { background: var(--bg-elevated, #fff); color: var(--color-primary-hue-6, #0081ff); font-weight: 600; box-shadow: 0 1px 3px #0001; }

.audit-field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--text-hue-2, #606266); }
.audit-callout { padding: 8px 12px; border-radius: 4px; background: rgba(0, 129, 255, .06); font-size: 12px; color: var(--text-hue-2, #606266); }
.audit-note { margin: 0; padding: 10px 12px; border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); font-size: 12px; line-height: 1.6; color: var(--text-hue-2, #606266); }
.audit-error { margin: 0; font-size: 12px; color: #e6412e; }

/* 会签人多选 */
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
.ms-selected { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; min-height: 22px; }
.ms-tag { display: inline-flex; align-items: center; gap: 2px; padding: 0 8px; height: 22px; border-radius: 11px; background: rgba(0, 129, 255, .1); color: var(--color-primary-hue-6, #0081ff); font-size: 11px; }
.ms-tag button { border: 0; background: none; padding: 0 2px; color: inherit; cursor: pointer; line-height: 1; }

.audit-next { padding: 12px; border: 1px solid var(--color-primary-hue-4, #5caeff); border-radius: 6px; background: rgba(0, 129, 255, .05); }
.next-row { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-hue-1, #303133); }
.next-row b { color: var(--color-primary-hue-6, #0081ff); }

.audit-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.foot-gap { flex: 1; }
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

/**
 * 完成会签（对齐原型 openCosignReviewLayer → confirmCosignReview 两步）。
 *
 * 会签是插在原审核节点之后的附加节点，会签人全部通过后原节点才继续流转。
 * 所以这里不能只给一个「同意」按钮：要先写会签意见，再确认下一环节是谁——
 * 会签结论会连同下一环节一起写进履历，后面的人才知道是谁把单子放行的。
 */
const props = defineProps<{
  open: boolean
  name: string
  code?: string
  field?: string
  cosigners: string[]
  /** 本条项目的申报价值：会签人同样需要先看数再签字，合计口径与审核弹窗一致 */
  amounts?: { revenue: number; savings: number } | null
}>()

const emit = defineEmits<{
  close: []
  confirm: [payload: { remark: string; nextNode: string; nextApprover: string }]
}>()

const remark = ref('')
const step = ref<1 | 2>(1)
const error = ref('')

function reset() {
  remark.value = ''
  step.value = 1
  error.value = ''
}
watch(() => props.open, open => { if (open) reset() })

const nextNode = '归档阅知'
const nextApprover = '统筹推进组'

const displayRemark = computed(() => remark.value.trim() || '会签完成，同意通过')

/** 经济价值合计：营收支撑 + 降本增效，两个环节都显示，避免会签时看不到数 */
const summary = computed(() => {
  const a = props.amounts
  if (!a) return null
  const revenue = a.revenue || 0
  const savings = a.savings || 0
  return {
    revenue: revenue.toLocaleString('zh-CN'),
    savings: savings.toLocaleString('zh-CN'),
    total: (revenue + savings).toLocaleString('zh-CN'),
  }
})

function goConfirm() {
  error.value = ''
  if (remark.value.length > 200) {
    error.value = '会签意见不超过 200 字'
    return
  }
  step.value = 2
}

function submit() {
  emit('confirm', { remark: displayRemark.value, nextNode, nextApprover })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal cosign-dialog" role="dialog" aria-modal="true" aria-labelledby="cosign-title">
      <header>
        <div>
          <strong id="cosign-title">{{ step === 1 ? '会签审核' : '完成会签' }} · {{ name }}</strong>
          <p class="cosign-sub">{{ code }}<template v-if="field"> · {{ field }}</template></p>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <div class="cosign-body">
        <div v-if="summary" class="cosign-sum">
          <div class="sum-main"><span>经济价值合计</span><b>{{ summary.total }}</b><i>万元</i></div>
          <div class="sum-split"><span>营收支撑 {{ summary.revenue }} 万元</span><span>降本增效 {{ summary.savings }} 万元</span></div>
        </div>
        <template v-if="step === 1">
          <label class="cosign-field">
            <span>会签意见</span>
            <textarea
              v-model="remark"
              rows="5"
              maxlength="200"
              placeholder="填写会签意见，完成后写入审批履历"
            ></textarea>
            <em class="cosign-counter">{{ remark.length }}/200</em>
          </label>
          <p v-if="error" class="cosign-error" role="alert">{{ error }}</p>
        </template>

        <template v-else>
          <div class="cosign-next">
            <span class="cosign-arrow" aria-hidden="true">→</span>
            <span>将提交给下一环节「<b>{{ nextNode }}</b>」，处理人：<b>{{ nextApprover }}</b></span>
          </div>
          <div class="cosign-readback">
            <span class="cosign-readback-k">会签意见</span>
            <p>{{ displayRemark }}</p>
          </div>
          <p class="cosign-note">确认后会签节点标记为已完成，审批单回到原审核节点继续流转。</p>
        </template>
      </div>

      <footer>
        <span class="cosign-hint">会签人：{{ cosigners.join('、') || '—' }}</span>
        <button type="button" class="normal" @click="emit('close')">取消</button>
        <template v-if="step === 1">
          <button type="button" class="primary" @click="goConfirm">完成会签</button>
        </template>
        <template v-else>
          <button type="button" class="normal" @click="step = 1">返回修改</button>
          <button type="button" class="primary" @click="submit">确定并提交</button>
        </template>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.cosign-dialog { display: flex; flex-direction: column; width: min(620px, 100%); padding: 0; overflow: hidden; }
.cosign-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.cosign-dialog strong { font-size: 15px; color: var(--text-hue-1, #303133); }
.cosign-sub { margin: 4px 0 0; font-size: 12px; color: var(--text-hue-3, #909399); }
.close { border: 0; background: none; font-size: 24px; line-height: 1; color: #909399; cursor: pointer; }

.cosign-body { display: grid; gap: 14px; padding: 16px 24px; overflow: auto; }
/* 与 AuditDialog 的 .audit-sum 同款，会签人在签字前也能看到本条申报的合计 */
.cosign-sum { display: flex; align-items: center; gap: 20px; padding: 14px 16px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-card-hue-1, #f5f7fa); }
.cosign-sum .sum-main { display: flex; align-items: baseline; gap: 6px; font-size: 12px; color: var(--text-hue-2, #606266); }
.cosign-sum .sum-main b { font-size: 24px; line-height: 1; color: var(--text-hue-1, #303133); font-variant-numeric: tabular-nums; }
.cosign-sum .sum-main i { font-style: normal; font-size: 12px; color: var(--text-hue-3, #909399); }
.cosign-sum .sum-split { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-hue-2, #606266); }
.cosign-field { position: relative; display: grid; gap: 6px; font-size: 13px; color: var(--text-hue-2, #606266); }
.cosign-field textarea { width: 100%; padding: 8px 10px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-1, #303133); font: inherit; font-size: 14px; line-height: 1.6; resize: vertical; }
.cosign-field textarea:focus { border-color: var(--color-primary-hue-6, #0081ff); box-shadow: 0 0 0 2px var(--color-primary-hue-1, #e6f2ff); outline: none; }
.cosign-counter { position: absolute; right: 8px; bottom: 6px; font-style: normal; font-size: 11px; color: var(--text-hue-3, #909399); }
.cosign-error { margin: 0; font-size: 12px; color: #e6412e; }

.cosign-next { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1px solid var(--color-primary-hue-4, #5caeff); border-radius: 6px; background: var(--color-primary-hue-1, #f2f8ff); font-size: 13px; color: var(--text-hue-1, #303133); }
.cosign-arrow { color: var(--color-primary-hue-6, #0081ff); }
.cosign-next b { color: var(--color-primary-hue-6, #0081ff); }
.cosign-readback { display: grid; gap: 6px; padding: 12px 14px; border-radius: 4px; background: var(--bg-card-hue-1, #f7f8fa); }
.cosign-readback-k { font-size: 12px; color: var(--text-hue-3, #909399); }
.cosign-readback p { margin: 0; font-size: 13px; line-height: 1.7; color: var(--text-hue-1, #303133); }
.cosign-note { margin: 0; font-size: 12px; line-height: 1.6; color: var(--text-hue-3, #909399); }

.cosign-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.cosign-hint { flex: 1 1 auto; overflow: hidden; font-size: 12px; color: var(--text-hue-3, #909399); text-overflow: ellipsis; white-space: nowrap; }
</style>

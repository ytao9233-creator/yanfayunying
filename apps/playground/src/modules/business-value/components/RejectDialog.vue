<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SpecSelect from '#/components/SpecSelect.vue'

/**
 * 退回填报（对齐原型 openRejectLayer）。
 *
 * 和「审核意见」里的退回不是一回事：那里退回只能退到填报人，
 * 这里要选退回到哪个节点——退给填报人重填，还是退给部门负责人补充审核意见。
 * 理由必填，会写进审批履历，所以单独成一个弹层，避免和通过操作混在一个表单里。
 */
const props = defineProps<{
  open: boolean
  /** 被退回的条目名；批量时是多条 */
  targets: string[]
}>()

const emit = defineEmits<{
  close: []
  confirm: [payload: { node: string; reason: string }]
}>()

const NODE_OPTIONS = [
  { label: '退回至项目负责人填报', value: 'filler' },
  { label: '退回至部门负责人审核', value: 'dept' },
]

const node = ref('filler')
const reason = ref('')

function reset() {
  node.value = 'filler'
  reason.value = ''
}
watch(() => props.open, open => { if (open) reset() })

const ready = computed(() => reason.value.trim().length > 0)

function submit() {
  if (!ready.value) return
  emit('confirm', { node: node.value, reason: reason.value.trim() })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal reject-dialog" role="dialog" aria-modal="true" aria-labelledby="reject-title">
      <header>
        <div>
          <strong id="reject-title">退回填报</strong>
          <p class="reject-sub">{{ targets.length > 1 ? `将退回 ${targets.length} 条条目` : targets[0] }}</p>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <div class="reject-body">
        <label class="reject-field">
          <span>退回节点</span>
          <SpecSelect v-model="node" :options="NODE_OPTIONS" aria-label="退回节点" />
        </label>
        <label class="reject-field is-required">
          <span>退回理由</span>
          <textarea
            v-model="reason"
            rows="4"
            maxlength="200"
            placeholder="填写退回原因与需补充 / 修正的内容，理由将写入审批履历"
          ></textarea>
          <em class="reject-counter">{{ reason.length }}/200</em>
        </label>
        <ul v-if="targets.length > 1" class="reject-list">
          <li v-for="name in targets" :key="name">{{ name }}</li>
        </ul>
      </div>

      <footer>
        <span class="reject-hint">退回后条目回到所选节点重新流转，当前勾选 {{ targets.length }} 条。</span>
        <button type="button" class="normal" @click="emit('close')">取消</button>
        <button type="button" class="primary" :disabled="!ready" @click="submit">确认退回</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.reject-dialog { display: flex; flex-direction: column; width: min(560px, 100%); padding: 0; overflow: hidden; }
.reject-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.reject-dialog strong { font-size: 15px; color: var(--text-hue-1, #303133); }
.reject-sub { margin: 4px 0 0; font-size: 12px; color: var(--text-hue-3, #909399); }
.close { border: 0; background: none; font-size: 24px; line-height: 1; color: #909399; cursor: pointer; }

.reject-body { display: grid; gap: 14px; padding: 16px 24px; overflow: auto; }
.reject-field { position: relative; display: grid; gap: 6px; font-size: 13px; color: var(--text-hue-2, #606266); }
.reject-field > span { color: var(--text-hue-2, #606266); }
.reject-field :deep(.spec-select) { width: 100%; }
.reject-field textarea { width: 100%; padding: 8px 10px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-1, #303133); font: inherit; font-size: 14px; line-height: 1.6; resize: vertical; }
.reject-field textarea:focus { border-color: var(--color-primary-hue-6, #0081ff); box-shadow: 0 0 0 2px var(--color-primary-hue-1, #e6f2ff); outline: none; }
.reject-counter { position: absolute; right: 8px; bottom: 6px; font-style: normal; font-size: 11px; color: var(--text-hue-3, #909399); }
.reject-list { margin: 0; padding: 8px 12px; max-height: 140px; overflow: auto; list-style: none; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--bg-card-hue-1, #f7f8fa); font-size: 12px; color: var(--text-hue-2, #606266); }
.reject-list li { padding: 4px 0; border-bottom: 1px dashed var(--divider-hue-2, #e9ebf0); }
.reject-list li:last-child { border-bottom: 0; }

.reject-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.reject-hint { flex: 1 1 auto; font-size: 12px; color: var(--text-hue-3, #909399); }
</style>

<script setup lang="ts">
import BoeButton from '../../../components/BoeButton.vue'
import { computed, ref, watch } from 'vue'
import { personLabel } from './people'
import SpecSelect from '#/components/SpecSelect.vue'

export interface DistTarget {
  id: number
  name: string
  organization: string
  period: string
}

export interface DistRow {
  org: string
  person: string
}

const props = defineProps<{
  open: boolean
  targets: DistTarget[]
  orgOptions: string[]
  people: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', rows: DistRow[]): void
}>()

const rows = ref<DistRow[]>([])
const error = ref('')

function reset() {
  const first = props.targets[0]
  rows.value = [{ org: first && first.organization !== '多组织' ? first.organization : '', person: '' }]
  error.value = ''
}

watch(() => props.open, open => { if (open) reset() }, { immediate: true })

const title = computed(() => (props.targets.length > 1 ? '批量分发' : '分发填报任务'))
const locked = computed(() => props.targets.length === 1)

function addRow() {
  if (rows.value.some(row => !row.org || !row.person)) {
    error.value = '请先补全已添加的落地组织与填报人'
    return
  }
  error.value = ''
  rows.value = [...rows.value, { org: '', person: '' }]
}

function removeRow(index: number) {
  if (locked.value && index === 0) {
    error.value = '默认落地组织不可删除'
    return
  }
  if (rows.value.length <= 1) return
  rows.value = rows.value.filter((_, i) => i !== index)
  error.value = ''
}

function onOrg(index: number, org: string) {
  // 换组织就把原来的填报人清掉，避免「组织的负责人」和「选的人」对不上
  rows.value = rows.value.map((row, i) => (i === index ? { org, person: '' } : row))
  error.value = ''
}

function submit() {
  const list = rows.value.map(row => ({ org: row.org.trim(), person: row.person.trim() }))
  if (list.some(row => !row.org || !row.person)) {
    error.value = '请为每个落地组织选择填报人'
    return
  }
  const orgs = list.map(row => row.org)
  if (new Set(orgs).size !== orgs.length) {
    error.value = '同一落地组织只能分发一次'
    return
  }
  error.value = ''
  emit('confirm', list)
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <section class="modal dist-dialog" role="dialog" aria-modal="true" aria-labelledby="dist-title">
      <header>
        <div>
          <strong id="dist-title">{{ title }}</strong>
          <p class="dist-sub">按落地组织拆分为多个填报审批单，各自找一个填写人</p>
        </div>
        <button class="close" aria-label="关闭" @click="emit('close')">×</button>
      </header>

      <div class="dist-body">
        <div class="dist-targets">
          <span class="dist-label">分发范围</span>
          <div class="dist-chips">
            <span v-for="t in targets" :key="t.id" class="dist-chip">{{ t.name }}<i>{{ t.organization }} · {{ t.period }}</i></span>
          </div>
        </div>

        <div class="dist-rows">
          <div class="dist-row-head">
            <span class="dist-label">落地组织与填报人</span>
            <span class="hint">每个落地组织需 1 名填报人，可分发给自己</span>
          </div>
          <div v-for="(row, index) in rows" :key="index" class="dist-row">
            <label class="dist-field">
              <span>落地组织 {{ index + 1 }}</span>
              <SpecSelect
                :model-value="row.org"
                placeholder="请选择落地组织"
                :values="orgOptions"
                @update:model-value="onOrg(index, String($event))"
              />
            </label>
            <label class="dist-field">
              <span>填报人 {{ index + 1 }}</span>
              <SpecSelect
                :model-value="row.person"
                placeholder="请选择填报人"
                :options="people.map(person => ({ label: personLabel(person), value: person }))"
                @update:model-value="rows = rows.map((item, i) => i === index ? { ...item, person: String($event) } : item)"
              />
            </label>
            <button
              v-if="!(locked && index === 0)"
              type="button"
              class="dist-del"
              :aria-label="'删除第 ' + (index + 1) + ' 行'"
              @click="removeRow(index)"
            >×</button>
            <span v-else class="dist-lock" title="默认落地组织，不可删除">默认</span>
          </div>
          <button type="button" class="dist-add" @click="addRow">＋ 添加落地组织</button>
        </div>

        <p v-if="error" class="dist-error" role="alert">{{ error }}</p>
        <p class="dist-note">确认后，每个落地组织生成一条待办，发送给对应填报人；原记录转为「已分发」。</p>
      </div>

      <footer>
        <span class="hint">共 {{ rows.length }} 个落地组织 · {{ targets.length }} 个项目</span>
        <span class="foot-gap"></span>
        <BoeButton   @click="emit('close')">取消</BoeButton>
        <BoeButton  type="primary" @click="submit">确认分发</BoeButton>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.dist-dialog { max-height: 90vh; width: min(720px, 100%); display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.dist-dialog > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 14px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.dist-sub { margin: 4px 0 0; font-size: 12px; font-weight: 400; color: var(--text-hue-3, #909399); }
.close { border: 0; background: none; font-size: 24px; line-height: 1; cursor: pointer; color: #909399; }

.dist-body { padding: 16px 24px; display: flex; flex-direction: column; gap: 16px; max-height: 62vh; overflow: auto; }
.dist-label { font-size: 13px; font-weight: 500; color: var(--text-hue-2, #606266); }
.hint { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }

.dist-targets { display: flex; flex-direction: column; gap: 8px; }
.dist-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.dist-chip { display: inline-flex; flex-direction: column; gap: 2px; padding: 6px 10px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); font-size: 12px; color: var(--text-hue-1, #303133); }
.dist-chip i { font-style: normal; font-size: 11px; color: var(--text-hue-3, #909399); }

.dist-rows { display: flex; flex-direction: column; gap: 10px; }
.dist-row-head { display: flex; align-items: baseline; gap: 12px; }
.dist-row { display: grid; grid-template-columns: 1fr 1fr 32px; align-items: end; gap: 10px; padding: 10px; border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-hue-1, #fcfcfc); }
.dist-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-hue-2, #606266); }
.dist-del { width: 32px; height: 32px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-3, #909399); font-size: 16px; line-height: 1; cursor: pointer; }
.dist-del:hover { border-color: #e6412e; color: #e6412e; }
.dist-lock { display: grid; place-items: center; width: 32px; height: 22px; align-self: center; border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); font-size: 11px; color: var(--text-hue-3, #909399); }
.dist-add { align-self: flex-start; height: 32px; padding: 0 14px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--color-primary-hue-6, #0081ff); font-size: 13px; cursor: pointer; }
.dist-add:hover { border-color: var(--color-primary-hue-6, #0081ff); background: rgba(0, 129, 255, .05); }
.dist-error { margin: 0; font-size: 12px; color: #e6412e; }
.dist-note { margin: 0; padding: 10px 12px; border-radius: 4px; background: rgba(0, 129, 255, .06); font-size: 12px; color: var(--text-hue-2, #606266); }

.dist-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.foot-gap { flex: 1; }
@media (max-width: 720px) {
  .dist-row { grid-template-columns: 1fr; }
}
</style>

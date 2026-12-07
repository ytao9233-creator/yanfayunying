<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import SpecSelect from '#/components/SpecSelect.vue'
import { personnelContacts } from './personnel-rules'
import {
  STAFF_METHODS,
  defaultStaffRoles,
  empNo,
  methodHint,
  ruleKeyOptions,
  type StaffMethod,
  type StaffRole,
  type StaffRule,
} from './staff-roles'

/**
 * 角色识别规则（对齐原型 staffCard / ruleRow）。
 *
 * 每个角色卡片回答一个问题：这个角色的负责人是怎么被「认」出来的。
 * 四种识别方式是可切换的，切换后规则表整体换一套对象（项目 / 业务方向 / 工厂 / 无）。
 * 全局默认是兜底，只保留一条规则，所以那种方式下不出现「添加规则」。
 */
const roles = reactive<StaffRole[]>(defaultStaffRoles())

const ownerOptions = personnelContacts

const importOpen = ref(false)
const importRoleId = ref('')
const importText = ref('')
const importError = ref('')
const tip = ref('')
let tipTimer: ReturnType<typeof setTimeout> | undefined

function showTip(message: string) {
  tip.value = message
  if (tipTimer) clearTimeout(tipTimer)
  tipTimer = setTimeout(() => { tip.value = '' }, 2400)
}

const currentImportRole = computed(() => roles.find(role => role.id === importRoleId.value) || null)

function toggleCard(role: StaffRole) {
  role.open = !role.open
}

function setMethod(role: StaffRole, method: StaffMethod) {
  if (role.method === method) return
  role.method = method
  /*
   * 换识别方式后旧规则的对象类型全变了（项目名 vs 业务方向名），留着就是脏数据，
   * 所以直接清空；全局默认给一条空的兜底规则，避免出现「没有规则」的空态。
   */
  role.rules.splice(0, role.rules.length)
  if (method === 'global') role.rules.push({ key: '', label: '全局默认', owner: '' })
}

function addRule(role: StaffRole) {
  role.rules.push({ key: '', label: '', owner: '' })
}

function removeRule(role: StaffRole, index: number) {
  role.rules.splice(index, 1)
}

/** 选对象时同时把 label 写上，导出 CSV 和列表展示都读 label */
function setRuleKey(role: StaffRole, rule: StaffRule, key: string) {
  rule.key = key
  rule.label = key
}

function setRuleOwner(rule: StaffRule, owner: string) {
  rule.owner = owner
  if (!rule.no) rule.no = empNo(owner)
}

const keyOptionsCache = computed(() => {
  const map: Record<string, string[]> = {}
  for (const role of roles) map[role.id] = ruleKeyOptions(role.method)
  return map
})

function openImport(role: StaffRole) {
  importRoleId.value = role.id
  importText.value = ''
  importError.value = ''
  importOpen.value = true
}

/**
 * 批量导入：每行「识别对象,负责人」，中英文逗号都吃。
 * 对象已存在的就地更新负责人，与原型 doImport 的「重复对象以最后一条为准」一致。
 */
function runImport() {
  const role = currentImportRole.value
  if (!role) return
  const lines = importText.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  if (!lines.length) {
    importError.value = '请粘贴要导入的规则，每行一条'
    return
  }
  const allowed = new Set(ruleKeyOptions(role.method))
  let added = 0
  let skipped = 0
  lines.forEach(line => {
    const parts = line.split(/[,，]/).map(part => part.trim())
    if (parts.length < 2 || !parts[0] || !parts[1]) { skipped += 1; return }
    const [label, owner] = parts
    if (role.method !== 'global' && allowed.size && !allowed.has(label)) { skipped += 1; return }
    const exist = role.rules.find(rule => rule.key === label)
    if (exist) {
      exist.owner = owner
      exist.no = empNo(owner)
    } else {
      role.rules.push({ key: label, label, owner, no: empNo(owner) })
    }
    added += 1
  })
  importOpen.value = false
  role.open = true
  showTip(`已导入 ${added} 条规则${skipped ? `，${skipped} 条无法识别已跳过` : ''}`)
}

/** 导出规则：与导入同一套列，方便导出改完再导回来 */
function exportRules(role: StaffRole) {
  const head = '识别对象,负责人,工号'
  const lines = role.rules.map(rule => `${rule.label || rule.key},${rule.owner},${rule.no || empNo(rule.owner)}`)
  const csv = `\ufeff${[head, ...lines].join('\r\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${role.name}-负责人规则.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  showTip(`已导出 ${role.rules.length} 条规则（CSV）`)
}
</script>

<template>
  <section class="staff-roles" aria-label="角色识别规则">
    <header class="sr-head">
      <div>
        <h3>角色与识别规则</h3>
        <p>同一个角色可以用不同方式识别到负责人，规则优先级：按项目 → 按业务方向 → 按工厂 → 全局默认。</p>
      </div>
    </header>

    <div class="sr-list">
      <article v-for="role in roles" :key="role.id" class="sr-card" :class="{ 'is-open': role.open }">
        <header class="sr-card-head">
          <div class="sr-card-main">
            <strong>{{ role.name }}</strong>
            <span class="sr-badge">{{ STAFF_METHODS.find(item => item.value === role.method)?.label }}</span>
            <p>{{ role.desc }}</p>
          </div>
          <div class="sr-card-ops">
            <button type="button" class="sr-btn" :aria-expanded="!!role.open" @click="toggleCard(role)">
              {{ role.open ? '收起配置' : '角色配置' }}
            </button>
          </div>
        </header>

        <div v-show="role.open" class="sr-card-body">
          <div class="sr-method">
            <span class="sr-method-label">识别方式</span>
            <div class="sr-seg" role="group" :aria-label="`${role.name} 识别方式`">
              <button
                v-for="method in STAFF_METHODS"
                :key="method.value"
                type="button"
                :class="{ on: role.method === method.value }"
                :aria-pressed="role.method === method.value"
                @click="setMethod(role, method.value)"
              >{{ method.label }}</button>
            </div>
          </div>
          <p class="sr-hint">{{ methodHint(role.method) }}</p>

          <!-- 全局默认：只有一条兜底规则，没有「识别对象」可选 -->
          <div v-if="role.method === 'global'" class="sr-rule is-global">
            <div class="sr-rule-object is-fixed">全局默认，无需选择对象</div>
            <label class="sr-field">
              <span>默认负责人</span>
              <SpecSelect
                :model-value="role.rules[0]?.owner || ''"
                placeholder="请选择默认负责人"
                :values="ownerOptions"
                @update:model-value="role.rules[0] && setRuleOwner(role.rules[0], String($event))"
              />
            </label>
            <label class="sr-field">
              <span>工号</span>
              <input :value="role.rules[0]?.no || empNo(role.rules[0]?.owner || '')" readonly aria-label="工号" />
            </label>
          </div>

          <template v-else>
            <div class="sr-rule is-title" aria-hidden="true">
              <span>识别对象</span><span>负责人</span><span>工号</span><span></span>
            </div>
            <p v-if="!role.rules.length" class="sr-empty">暂无规则，点击下方「添加规则」或「批量导入」。</p>
            <div v-for="(rule, index) in role.rules" :key="`${role.id}-${index}`" class="sr-rule">
              <SpecSelect
                :model-value="rule.key"
                placeholder="选择对象"
                :values="keyOptionsCache[role.id] || []"
                :aria-label="`${role.name} 第 ${index + 1} 条规则的识别对象`"
                @update:model-value="setRuleKey(role, rule, String($event))"
              />
              <SpecSelect
                :model-value="rule.owner"
                placeholder="负责人"
                :values="ownerOptions"
                :aria-label="`${role.name} 第 ${index + 1} 条规则的负责人`"
                @update:model-value="setRuleOwner(rule, String($event))"
              />
              <input :value="rule.no || empNo(rule.owner)" readonly class="sr-no" :aria-label="`${role.name} 第 ${index + 1} 条规则的工号`" />
              <button type="button" class="sr-del" :aria-label="`删除第 ${index + 1} 条规则`" @click="removeRule(role, index)">删除</button>
            </div>
            <div class="sr-tools">
              <button type="button" class="sr-btn" @click="addRule(role)">＋ 添加规则</button>
              <button type="button" class="sr-btn" @click="openImport(role)">批量导入</button>
              <button type="button" class="sr-btn" @click="exportRules(role)">导出规则</button>
            </div>
          </template>
        </div>
      </article>
    </div>

    <Teleport to="body">
      <div v-if="importOpen" class="sr-overlay" @click.self="importOpen = false">
        <section class="sr-dialog" role="dialog" aria-modal="true" aria-labelledby="sr-import-title">
          <header>
            <h3 id="sr-import-title">批量导入识别规则 · {{ currentImportRole?.name }}</h3>
            <button type="button" aria-label="关闭" @click="importOpen = false">×</button>
          </header>
          <div class="sr-dialog-body">
            <p class="sr-dialog-hint">
              每行一条规则，格式：<b>识别对象,负责人</b>（英文或中文逗号均可）。当前识别方式是
              <b>{{ currentImportRole ? STAFF_METHODS.find(item => item.value === currentImportRole?.method)?.label : '' }}</b>，
              对象需与可选值一致，否则该行会被跳过。
            </p>
            <textarea
              v-model="importText"
              rows="7"
              :placeholder="currentImportRole?.method === 'project' ? '智慧园区能耗管理平台,陈默\n城市交通信号优化,周颂' : '智慧城市,王琳\n智能制造,赵启'"
              aria-label="批量导入规则内容"
            ></textarea>
            <p v-if="importError" class="sr-error" role="alert">{{ importError }}</p>
          </div>
          <footer>
            <span class="sr-dialog-hint">导入结果追加到现有规则，重复对象以最后一条为准。</span>
            <button type="button" class="sr-btn" @click="importOpen = false">取消</button>
            <button type="button" class="sr-btn is-primary" @click="runImport">解析并导入</button>
          </footer>
        </section>
      </div>
    </Teleport>

    <div v-if="tip" class="sr-tip" role="status">{{ tip }}</div>
  </section>
</template>

<style scoped>
.staff-roles { display: grid; gap: 12px; margin-bottom: 28px; color: var(--text-hue-1, #303133); }
.sr-head h3 { margin: 0 0 4px; font-size: 15px; font-weight: 600; }
.sr-head p { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }

.sr-list { display: grid; gap: 10px; }
.sr-card { border: 1px solid var(--divider-hue-2, #e1e4eb); border-radius: 6px; background: var(--bg-hue-1, #fcfcfc); }
.sr-card.is-open { border-color: var(--color-primary-hue-2, #cfe4ff); }
.sr-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 12px 16px; }
.sr-card-main { min-width: 0; }
.sr-card-main strong { font-size: 14px; font-weight: 600; }
.sr-badge { margin-left: 8px; padding: 0 6px; border-radius: 8px; background: var(--color-primary-hue-1, #e6f2ff); color: var(--color-primary-hue-6, #0081ff); font-size: 11px; line-height: 18px; }
.sr-card-main p { margin: 4px 0 0; font-size: 12px; color: var(--text-hue-3, #909399); }
.sr-card-ops { display: flex; flex: none; gap: 8px; }

.sr-btn { height: 30px; padding: 0 12px; border: 1px solid var(--divider-hue-3, #d7dae0); border-radius: 4px; background: var(--bg-hue-1, #fcfcfc); color: var(--text-hue-1, #303133); font: inherit; font-size: 13px; line-height: 1; cursor: pointer; white-space: nowrap; }
.sr-btn:hover { border-color: var(--color-primary-hue-6, #0081ff); color: var(--color-primary-hue-6, #0081ff); }
.sr-btn.is-primary { border-color: var(--color-primary-hue-6, #0081ff); background: var(--color-primary-hue-6, #0081ff); color: #fff; }

.sr-card-body { display: grid; gap: 10px; padding: 0 16px 14px; }
.sr-method { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.sr-method-label { font-size: 12px; font-weight: 500; color: var(--text-hue-2, #606266); }
.sr-seg { display: inline-flex; padding: 3px; border-radius: 4px; background: var(--bg-card-hue-1, #f5f7fa); }
.sr-seg button { height: 28px; padding: 0 14px; border: 0; border-radius: 4px; background: transparent; color: var(--text-hue-2, #606266); font: inherit; font-size: 13px; cursor: pointer; }
.sr-seg button.on { background: var(--bg-elevated, #fff); color: var(--color-primary-hue-6, #0081ff); font-weight: 600; box-shadow: 0 1px 3px #0001; }
.sr-hint { margin: 0; font-size: 12px; color: var(--text-hue-3, #909399); }

/* 规则行：对象 / 负责人 / 工号 / 删除，四列等距 */
.sr-rule { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 96px 56px; align-items: center; gap: 10px; }
.sr-rule.is-title { font-size: 11px; color: var(--text-hue-3, #909399); }
.sr-rule.is-title span { padding-left: 2px; }
.sr-rule.is-global { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr) 96px; }
.sr-rule-object.is-fixed { font-size: 13px; color: var(--text-hue-2, #606266); }
.sr-field { display: grid; gap: 4px; font-size: 12px; color: var(--text-hue-3, #909399); }
.sr-field :deep(.spec-select) { width: 100%; }
.sr-field input, .sr-no, .sr-rule input { height: 32px; padding: 0 8px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-2, #f5f7fa); color: var(--text-hue-2, #606266); font: inherit; font-size: 13px; }
.sr-del { height: 32px; padding: 0 8px; border: 0; background: transparent; color: var(--color-danger-hue-7, #bf2d1d); font: inherit; font-size: 13px; cursor: pointer; }
.sr-del:hover { text-decoration: underline; }
.sr-empty { margin: 0; padding: 8px 0; font-size: 12px; color: var(--text-hue-3, #909399); }
.sr-tools { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px; }

.sr-overlay { position: fixed; inset: 0; z-index: 2100; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0, 0, 0, .45); }
.sr-dialog { display: flex; flex-direction: column; width: min(620px, 100%); max-height: 88vh; border-radius: 8px; background: var(--bg-hue-1, #fcfcfc); box-shadow: 0 12px 32px #0003; overflow: hidden; }
.sr-dialog > header { display: flex; align-items: center; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid var(--divider-hue-2, #e1e4eb); }
.sr-dialog h3 { margin: 0; font-size: 15px; font-weight: 600; }
.sr-dialog > header button { border: 0; background: none; color: var(--text-hue-2, #606266); font-size: 22px; line-height: 1; cursor: pointer; }
.sr-dialog-body { display: grid; gap: 10px; padding: 16px 24px; overflow: auto; }
.sr-dialog-body textarea { width: 100%; padding: 8px 10px; border: 1px solid var(--input-border-hue-1, #d7dae0); border-radius: 4px; background: var(--input-bg-hue-1, #fff); color: var(--text-hue-1, #303133); font: inherit; font-size: 13px; line-height: 1.7; resize: vertical; }
.sr-dialog-body textarea:focus { border-color: var(--color-primary-hue-6, #0081ff); box-shadow: 0 0 0 2px var(--color-primary-hue-1, #e6f2ff); outline: none; }
.sr-dialog-hint { margin: 0; font-size: 12px; line-height: 1.7; color: var(--text-hue-3, #909399); }
.sr-error { margin: 0; font-size: 12px; color: var(--color-danger-hue-7, #bf2d1d); }
.sr-dialog > footer { display: flex; align-items: center; gap: 8px; padding: 14px 24px; border-top: 1px solid var(--divider-hue-2, #e1e4eb); background: var(--bg-hue-1, #fcfcfc); }
.sr-dialog > footer .sr-dialog-hint { flex: 1 1 auto; }

.sr-tip { position: fixed; left: 50%; bottom: 36px; z-index: 2300; padding: 8px 16px; border-radius: 4px; background: rgba(24, 34, 52, .9); color: #fff; font-size: 13px; transform: translateX(-50%); }

@media (max-width: 900px) {
  .sr-rule { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .sr-rule.is-title { display: none; }
  .sr-rule.is-global { grid-template-columns: minmax(0, 1fr); }
}
</style>

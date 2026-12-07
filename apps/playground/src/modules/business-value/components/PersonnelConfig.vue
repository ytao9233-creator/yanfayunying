<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { personnelContacts, personnelRules as rows, type PersonnelRule as Config } from './personnel-rules'
import { vStickyShadow } from './sticky-shadow'
import SpecSelect from '#/components/SpecSelect.vue'
const dialogOpen = ref(false)
const deleting = ref<Config | null>(null)
const editingId = ref<number | null>(null)
const form = reactive({ direction: '全选', subdivision: '全选', domain: '全选', contact: '' })
const error = ref('')
const dialogTitle = computed(() => editingId.value === null ? '添加AI+接口人' : '编辑AI+接口人')
const directionOptions = ['全选', 'AI+园区', 'AI+制造', 'AI+交通', 'AI+医疗', 'AI+零售', 'AI+能源', 'AI+供应链', 'AI+金融', 'AI+服务']
const subdivisionOptions = ['全选', '智慧城市', '智能制造', '智慧交通', '智慧医疗', '智慧零售', '技术平台', '供应链', '金融科技', '企业服务']
const domainOptions = ['全选', '智慧城市中心', '智能制造中心', '交通业务中心', '医疗业务中心', '零售数字化中心', '技术平台中心', '供应链中心', '金融科技中心', '企业服务中心']
const contactOptions = personnelContacts

function openEditor(row?: Config) {
  editingId.value = row?.id ?? null
  Object.assign(form, row ? { direction: row.direction, subdivision: row.subdivision, domain: row.domain, contact: row.contact } : { direction: '全选', subdivision: '全选', domain: '全选', contact: '' })
  error.value = ''
  dialogOpen.value = true
}
function save() {
  const direction = form.direction.trim()
  const subdivision = form.subdivision.trim() || '全选'
  const domain = form.domain.trim() || '全选'
  const contact = form.contact.trim()
  if (!contact) { error.value = '请选择接口人'; return }
  if (rows.value.some(row => row.id !== editingId.value && row.direction === direction && row.subdivision === subdivision && row.domain === domain && row.contact === contact)) {
    error.value = '该方向、细分方向、业务领域和接口人的配置已存在，请勿重复添加'
    return
  }
  const item = { id: editingId.value ?? Date.now(), direction, subdivision, domain, contact }
  if (editingId.value === null) rows.value.push(item)
  else rows.value = rows.value.map(row => row.id === editingId.value ? item : row)
  dialogOpen.value = false
}
function remove() {
  if (deleting.value) rows.value = rows.value.filter(row => row.id !== deleting.value?.id)
  deleting.value = null
}
</script>

<template>
  <section class="personnel" aria-label="人员配置">
    <div class="personnel-header">
      <div>
        <h2>人员配置</h2>
        <p>按 AI+方向、细分方向与业务领域配置对应接口人；新增或编辑时自动校验重复配置。</p>
      </div>
      <button class="personnel-primary" type="button" @click="openEditor()">＋ 添加AI+接口人</button>
    </div>
    <div class="personnel-summary"><strong>{{ rows.length }} 条配置</strong><span>未选择 AI+细分方向或业务领域时，统一按“全选”匹配</span></div>
    <div v-sticky-shadow class="personnel-table-wrap">
      <table class="personnel-table">
        <thead><tr><th>AI+方向</th><th>AI+细分方向</th><th>业务领域</th><th>接口人</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id"><td>{{ row.direction }}</td><td :class="{ 'staff-all': row.subdivision === '全选' }">{{ row.subdivision }}</td><td :class="{ 'staff-all': row.domain === '全选' }">{{ row.domain }}</td><td><span class="staff-person"><span class="staff-avatar" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 6a6 6 0 0 1 12 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" /></svg></span><span>{{ row.contact }}</span></span></td><td><button class="personnel-link" @click="openEditor(row)">编辑</button><button class="personnel-link danger" @click="deleting = row">删除</button></td></tr>
          <tr v-if="!rows.length"><td colspan="5" class="personnel-empty">暂无人员配置，点击右上角「添加AI+接口人」新增</td></tr>
        </tbody>
      </table>
    </div>
    <Teleport to="body">
      <div v-if="dialogOpen" class="personnel-overlay" @click.self="dialogOpen = false" @keydown.esc="dialogOpen = false">
        <section class="personnel-dialog" role="dialog" aria-modal="true" :aria-label="dialogTitle">
          <header><h3>{{ dialogTitle }}</h3><button aria-label="关闭" @click="dialogOpen = false">×</button></header>
          <form @submit.prevent="save">
            <label><span>AI+方向</span><SpecSelect v-model="form.direction" :values="directionOptions" /></label>
            <label><span>AI+细分方向</span><SpecSelect v-model="form.subdivision" :values="subdivisionOptions" /></label>
            <label><span>业务领域</span><SpecSelect v-model="form.domain" :values="domainOptions" /></label>
            <label class="is-required"><span>接口人</span><SpecSelect v-model="form.contact" placeholder="请选择接口人" :values="contactOptions" /></label>
            <p v-if="error" class="personnel-error" role="alert">{{ error }}</p>
            <footer><button type="button" class="personnel-secondary" @click="dialogOpen = false">取消</button><button type="submit" class="personnel-primary">保存</button></footer>
          </form>
        </section>
      </div>
      <div v-if="deleting" class="personnel-overlay" @click.self="deleting = null" @keydown.esc="deleting = null">
        <section class="personnel-dialog personnel-confirm" role="dialog" aria-modal="true" aria-label="删除配置">
          <header><h3>删除配置</h3><button aria-label="关闭" @click="deleting = null">×</button></header>
          <p>确定删除 {{ deleting.direction }} 的接口人配置吗？</p><footer><button class="personnel-secondary" @click="deleting = null">取消</button><button class="personnel-primary" @click="remove">确认删除</button></footer>
        </section>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.personnel { --sticky-shadow: rgba(15,23,42,.10); color: var(--text-hue-1, #303133); font-size: 14px; }
.personnel-header { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; margin-bottom:24px; }
h2 { margin:0 0 8px; font-size:18px; font-weight:600; }
.personnel-header p { margin:0; color:var(--text-hue-3,#909399); font-size:12.5px; line-height:1.6; }
/* 「全选」是兜底值不是真实配置，按原型压成正常墨色加粗，和具体方向区分开 */
.staff-all { color:var(--text-hue-1,#303133); font-weight:500; }
.staff-person { display:inline-flex; align-items:center; gap:8px; }
.staff-avatar { display:grid; place-items:center; flex:0 0 auto; width:24px; height:24px; border-radius:50%; border:1px solid var(--color-primary-hue-3,#99caff); background:var(--color-primary-hue-1,#e6f2ff); color:var(--color-primary-hue-6,#0081ff); }
.staff-avatar svg { width:13px; height:13px; }
.personnel-summary { display:flex; justify-content:space-between; gap:12px; align-items:center; margin-bottom:12px; }
.personnel-summary span { color:var(--text-hue-3,#909399); font-size:12px; }
.personnel-table-wrap { overflow-x:auto; background:var(--bg-hue-1,#fcfcfc); border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:4px; }
.personnel-table { border-collapse:collapse; width:100%; min-width:650px; text-align:left; }
.personnel-table th,.personnel-table td { padding:12px 16px; border-bottom:1px solid var(--divider-hue-2,#e1e4eb); }
.personnel-table th { background:var(--bg-card-hue-1,#f5f7fa); color:var(--text-hue-2,#606266); font-weight:600; }
.personnel-table tbody tr:last-child td { border-bottom:0; }
.personnel-table tbody tr:hover td { background:var(--color-primary-hue-1,#e6f2ff); }
/* 首末列固定，中间列横向滚动；用投影区分，不画分隔线
   （collapse 表格里 box-shadow 画不到单元格外面，只能贴渐变伪元素）
   默认隐藏，只有真滚到端点之间时才由 v-sticky-shadow 挂上 can-scroll-* 淡入 */
.personnel-table th:first-child,
.personnel-table td:first-child { position:sticky; left:0; z-index:2; }
.personnel-table th:last-child,
.personnel-table td:last-child { position:sticky; right:0; z-index:2; }
.personnel-table th:first-child::after,
.personnel-table td:first-child::after,
.personnel-table th:last-child::before,
.personnel-table td:last-child::before {
  content:''; position:absolute; top:0; bottom:0; width:10px; opacity:0;
  transition:opacity .15s ease; pointer-events:none;
}
.personnel-table th:first-child::after,
.personnel-table td:first-child::after {
  left:100%; background:linear-gradient(to right, var(--sticky-shadow, rgba(15,23,42,.10)), transparent);
}
.personnel-table th:last-child::before,
.personnel-table td:last-child::before {
  right:100%; background:linear-gradient(to left, var(--sticky-shadow, rgba(15,23,42,.10)), transparent);
}
.personnel-table-wrap.can-scroll-left .personnel-table th:first-child::after,
.personnel-table-wrap.can-scroll-left .personnel-table td:first-child::after { opacity:1; }
.personnel-table-wrap.can-scroll-right .personnel-table th:last-child::before,
.personnel-table-wrap.can-scroll-right .personnel-table td:last-child::before { opacity:1; }
@media (prefers-reduced-motion: reduce) {
  .personnel-table th:first-child::after,
  .personnel-table td:first-child::after,
  .personnel-table th:last-child::before,
  .personnel-table td:last-child::before { transition:none; }
}
.personnel-table tbody td:first-child,
.personnel-table tbody td:last-child { background:var(--bg-hue-1,#fcfcfc); }
.personnel-table thead th:first-child,
.personnel-table thead th:last-child { z-index:3; background:var(--bg-card-hue-1,#f5f7fa); }
.personnel-table .personnel-empty { position:static; box-shadow:none; background:transparent; }
button { cursor:pointer; font:inherit; }
.personnel-primary,.personnel-secondary { min-height:32px; padding:0 16px; border-radius:var(--border-radius-base,4px); white-space:nowrap; }
.personnel-primary { border:1px solid var(--color-primary-hue-6,#0081ff); background:var(--color-primary-hue-6,#0081ff); color:#fff; }
.personnel-secondary { border:1px solid var(--divider-hue-3,#d7dae0); background:var(--bg-hue-1,#fcfcfc); color:var(--text-hue-1,#303133); }
.personnel-link { padding:4px 12px 4px 0; border:0; background:transparent; color:var(--color-primary-hue-6,#0081ff); }
.personnel-link.danger,.personnel-error { color:var(--color-danger-hue-7,#bf2d1d); }
.personnel-empty { text-align:center; color:var(--text-hue-3,#909399); }
.personnel-overlay { position:fixed; inset:0; z-index:2000; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(0,0,0,.45); }
.personnel-dialog { width:min(520px,100%); max-height:90vh; overflow:auto; background:var(--bg-hue-1,#fcfcfc); border-radius:var(--border-radius-large,8px); box-shadow:var(--box-shadow-base,0 4px 16px #0002); color:var(--text-hue-1,#303133); }
.personnel-dialog header { display:flex; align-items:center; justify-content:space-between; padding:18px 24px; border-bottom:1px solid var(--divider-hue-2,#e1e4eb); }
.personnel-dialog header h3 { margin:0; font-size:16px; font-weight:600; }
.personnel-dialog header button { border:0; background:none; font-size:22px; color:var(--text-hue-2,#606266); }
.personnel-dialog form { padding:20px 24px; }
.personnel-dialog label { display:grid; grid-template-columns:110px minmax(0,1fr); align-items:center; gap:12px; margin-bottom:16px; }
.personnel-dialog label > span { text-align:right; }

/* 弹窗里的下拉与同排输入框同高（34px），外观交给规范下拉控件 */
.personnel-dialog .spec-select { --spec-select-h: 34px; width: 100%; }
.personnel-dialog footer { display:flex; justify-content:flex-end; gap:8px; margin-top:20px; }
.personnel-confirm > p { padding:20px 24px 0; margin:0; }
.personnel-confirm footer { padding:0 24px 20px; }
.personnel-error { margin:0; font-size:13px; }
@media (max-width:700px) { .personnel-header,.personnel-summary { flex-direction:column; } .personnel-dialog label { grid-template-columns:1fr; gap:6px; } }
</style>

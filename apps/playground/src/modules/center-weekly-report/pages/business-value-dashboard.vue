<script setup lang="ts">
import { computed, ref } from 'vue'
import ValueDashboard from '../../business-value/components/ValueDashboard.vue'
import ValueManagement from '../../business-value/components/ValueManagement.vue'
import PersonnelConfig from '../../business-value/components/PersonnelConfig.vue'

// 周远的完整视角；后续接入权限时在此过滤可访问的模块。
const modules = [
  { id: 'dashboard', label: '业务价值看板', component: ValueDashboard },
  { id: 'management', label: '业务价值管理', component: ValueManagement },
  { id: 'personnel', label: '人员配置', component: PersonnelConfig },
]
const active = ref('dashboard')
const detailOpen = ref(false)
const current = computed(() => modules.find(item => item.id === active.value) || modules[0])
</script>

<template>
  <div class="value-page">
    <nav v-if="modules.length > 1 && !detailOpen" class="value-tabs" aria-label="业务价值模块">
      <button v-for="item in modules" :key="item.id" type="button" :class="{ active: active === item.id }" :aria-current="active === item.id ? 'page' : undefined" @click="active = item.id">{{ item.label }}</button>
    </nav>
    <main class="value-content card-container">
      <KeepAlive><component :is="current.component" @detail-change="detailOpen = $event" /></KeepAlive>
    </main>
  </div>
</template>

<style scoped>
.value-page { height: 100%; min-height: 0; display: flex; flex-direction: column; gap: 16px; padding: 24px; box-sizing: border-box; }
.value-tabs { display: flex; flex-shrink: 0; align-items: center; overflow-x: auto; }
.value-tabs button { position:relative; flex-shrink: 0; height:40px; min-width:120px; border:1px solid var(--divider-hue-3,#d7dae0); margin-left:-1px; padding:0 28px; color:var(--text-hue-1,#303133); background:var(--bg-hue-1,#fcfcfc); cursor:pointer; font-size:14px; white-space:nowrap; }
.value-tabs button:first-child { margin-left:0; border-radius:6px 0 0 6px; }
.value-tabs button:last-child { border-radius:0 6px 6px 0; }
.value-tabs button:hover { color:var(--color-primary-hue-6,#0081ff); }
.value-tabs button.active { z-index:1; color:var(--color-primary-hue-6,#0081ff); border-color:var(--color-primary-hue-6,#0081ff); background:var(--color-primary-hue-1,#e6f2ff); font-weight:700; }
.value-content { flex: 1; min-height: 0; overflow: auto; }
@media (max-width: 700px) { .value-page { padding: 16px; } }
</style>

<style>
/* 统一业务价值页面及其弹窗的原生下拉图标留白。 */
.value-page select,
.personnel-overlay select,
.modal-backdrop select {
  appearance: none;
  padding-right: 32px !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%23606266' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important;
  background-position: right 8px center !important;
  background-size: 16px 16px !important;
}
.value-page .dashboard-heading h2, .value-page .personnel-header h2 { display:flex; align-items:center; gap:8px; color:var(--text-hue-1,#303133); }
.value-page .dashboard-heading h2::before, .value-page .personnel-header h2::before { content:''; display:block; width:4px; height:18px; background:var(--color-primary-hue-6,#0081ff); }
.value-page .panel-heading h3, .value-page .value-management h3 { color:var(--text-hue-1,#303133); }
</style>

<route>
{ "path": "/center-weekly-report-2/business-value", "name": "CenterWeeklyReportBusinessValue", "meta": { "requiresAuth": true, "title": "业务价值" } }
</route>

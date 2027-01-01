<script setup lang="ts">
import {vBoeTable} from '../../../components/boeTable'
import BoeButton from '../../../components/BoeButton.vue'
import { computed, ref } from 'vue'
import ValueStatusTag from './ValueStatusTag.vue'
import SpecSelect from '#/components/SpecSelect.vue'
import { currentRole } from '../role-view'

type Project = { name: string; dir: string; domain: string; aiDir: string; org: string; type: string; value: number; level: string; rate: number; status: string }
/* 原型 RANK：截至 10 月的 20 个项目，字段逐一照搬，量和达成率不改。 */
const projects: Project[] = [
  { name: '会员一体化经营中台', dir: '智慧零售', domain: '零售数字化', aiDir: 'AI+零售', org: '智慧零售事业部', type: '收入增长', value: 3772, level: '战略级', rate: 73.9, status: '待复核' },
  { name: '反欺诈实时决策', dir: '金融科技', domain: '智能风控', aiDir: 'AI+金融', org: '金融科技事业部', type: '风险规避', value: 3713, level: '战略级', rate: 91.2, status: '需我审核' },
  { name: '仓储机器人集群调度', dir: '供应链与制造', domain: '智能制造', aiDir: 'AI+制造', org: '智能制造事业部', type: '成本节约', value: 2948, level: '战略级', rate: 95.6, status: '已通过' },
  { name: '门店智能补货与库存共享', dir: '智慧零售', domain: '零售数字化', aiDir: 'AI+零售', org: '智慧零售事业部', type: '成本节约', value: 2818, level: '战略级', rate: 87, status: '已通过' },
  { name: '小微企业信用评分', dir: '金融科技', domain: '智能风控', aiDir: 'AI+金融', org: '金融科技事业部', type: '收入增长', value: 2075, level: '重点项目', rate: 71.6, status: '需我审核' },
  { name: '采购价格智能比对', dir: '供应链与制造', domain: '供应链协同', aiDir: 'AI+供应链', org: '供应链事业部', type: '成本节约', value: 2070, level: '重点项目', rate: 112.8, status: '已通过' },
  { name: '视觉质检缺陷识别', dir: '供应链与制造', domain: '智能制造', aiDir: 'AI+制造', org: '智能制造事业部', type: '成本节约', value: 1779, level: '重点项目', rate: 103.7, status: '已通过' },
  { name: '全渠道履约调度引擎', dir: '智慧零售', domain: '全渠道增长', aiDir: 'AI+零售', org: '智慧零售事业部', type: '收入增长', value: 1671, level: '重点项目', rate: 67.9, status: '审核中' },
  { name: '门店数字孪生巡检', dir: '智慧零售', domain: '零售数字化', aiDir: 'AI+零售', org: '智慧零售事业部', type: '效率增益', value: 1655, level: '重点项目', rate: 106, status: '未提交' },
  { name: '客户健康度预警', dir: '企业服务', domain: '客户成功', aiDir: 'AI+服务', org: '企业服务事业部', type: '收入增长', value: 1604, level: '重点项目', rate: 77, status: '需我审核' },
  { name: '支付路由成本优化', dir: '金融科技', domain: '支付与信贷', aiDir: 'AI+金融', org: '金融科技事业部', type: '成本节约', value: 1598, level: '重点项目', rate: 107.9, status: '已通过' },
  { name: 'CI/CD 流水线统一', dir: '企业服务', domain: '研发效能', aiDir: 'AI+服务', org: '企业服务事业部', type: '效率增益', value: 1475, level: '重点项目', rate: 82.3, status: '需我审核' },
  { name: '交付知识库智能化', dir: '企业服务', domain: '客户成功', aiDir: 'AI+服务', org: '企业服务事业部', type: '效率增益', value: 998, level: '常规项目', rate: 115.6, status: '审核中' },
  { name: '贷后智能催收', dir: '金融科技', domain: '支付与信贷', aiDir: 'AI+金融', org: '金融科技事业部', type: '效率增益', value: 973, level: '常规项目', rate: 89, status: '已通过' },
  { name: '产线排程优化 APS', dir: '供应链与制造', domain: '智能制造', aiDir: 'AI+制造', org: '智能制造事业部', type: '效率增益', value: 910, level: '常规项目', rate: 80.1, status: '需我审核' },
  { name: '供应商协同门户', dir: '供应链与制造', domain: '供应链协同', aiDir: 'AI+供应链', org: '供应链事业部', type: '成本节约', value: 680, level: '常规项目', rate: 99.3, status: '已通过' },
  { name: '设备预测性维护', dir: '供应链与制造', domain: '智能制造', aiDir: 'AI+制造', org: '智能制造事业部', type: '风险规避', value: 635, level: '常规项目', rate: 60.8, status: '已退回' },
  { name: '数据资产目录与治理', dir: '企业服务', domain: '研发效能', aiDir: 'AI+服务', org: '企业服务事业部', type: '合规资质', value: 559, level: '常规项目', rate: 95.8, status: '已通过' },
  { name: '即时零售前置仓网络', dir: '智慧零售', domain: '全渠道增长', aiDir: 'AI+零售', org: '智慧零售事业部', type: '收入增长', value: 272, level: '常规项目', rate: 35.3, status: '未提交' },
  { name: 'AI 编码助手试点', dir: '企业服务', domain: '研发效能', aiDir: 'AI+服务', org: '企业服务事业部', type: '战略能力', value: 217, level: '常规项目', rate: 43.8, status: '未提交' },
]
const query = ref('')
const type = ref('全部类型')
const selected = ref<Project | null>(null)
/*
 * 列表口径按角色收窄（原型 boardRows）：
 * 统筹推进组看「零售数字化 / 全渠道增长」两个业务领域；
 * 项目经理A 只看自己负责的那一个项目；
 * 价值审核人只看需要自己过审的（含被退回要重新走的）。
 * 四张指标卡和收集任务流转统计是固定盘点数，只有列表随角色变。
 */
const REVIEW_STATUS = ['需我审核', '审核中', '待复核']
const roleRows = computed(() => {
  const rows = projects.filter((p) => {
    if (currentRole.value === 'pmA') return p.name === '会员一体化经营中台'
    if (currentRole.value === 'auditor') return REVIEW_STATUS.includes(p.status) || p.status === '已退回'
    return p.domain === '零售数字化' || p.domain === '全渠道增长'
  })
  // 原型 rankRows() 按 AI+方向 / 组织 / 金额排序，同方向同组织合并展示
  return rows.slice().sort((a, b) => a.aiDir.localeCompare(b.aiDir, 'zh') || a.org.localeCompare(b.org, 'zh') || b.value - a.value)
})
const typeOptions = computed(() => ['全部类型', ...new Set(roleRows.value.map(p => p.type))])
const roleTotal = computed(() => roleRows.value.reduce((sum, p) => sum + p.value, 0))
const roleAvgRate = computed(() => roleRows.value.length
  ? Math.round(roleRows.value.reduce((sum, p) => sum + p.rate, 0) / roleRows.value.length * 10) / 10
  : 0)
const filtered = computed(() => roleRows.value.filter((p) => (type.value === '全部类型' || p.type === type.value) && `${p.name} ${p.dir} ${p.domain} ${p.aiDir} ${p.org}`.toLowerCase().includes(query.value.trim().toLowerCase())))
type MetricNotePart = { text: string; emphasis?: boolean }
const metrics: { title: string; value: string; unit: string; note: MetricNotePart[]; trend?: { label: string; direction: 'up' | 'down' } }[] = [
  { title: '本年确认价值', value: '10,188', unit: '万元', trend: { label: '▲ 17.8%', direction: 'up' }, note: [{ text: '上年同期 ' }, { text: '8,651', emphasis: true }, { text: ' 万元' }] },
  { title: '全年可确认价值', value: '12,640', unit: '万元', note: [{ text: '剩余预测 ' }, { text: '2,452', emphasis: true }, { text: ' 万元　占 ' }, { text: '19.4%', emphasis: true }] },
  { title: '同期预测达成率', value: '85.3', unit: '%', note: [{ text: '同期预测 ' }, { text: '11,940', emphasis: true }, { text: ' 万元　缺口 ' }, { text: '1,752', emphasis: true }, { text: ' 万元' }] },
  { title: '在审价值敞口', value: '5,443', unit: '万元', note: [{ text: '2', emphasis: true }, { text: ' 条在审　占全年 ' }, { text: '43.1%', emphasis: true }, { text: '　审核为当前瓶颈' }] },
]
const flow: { title: string; value: string; note: MetricNotePart[] }[] = [
  { title: '应填报项目', value: '5', note: [{ text: '纳入本财年收集范围' }] },
  { title: '已提交（含审核中）', value: '3', note: [{ text: '填报已进入审批链路' }] },
  { title: '审核通过并归档', value: '1', note: [{ text: '通过率 ' }, { text: '33.3%', emphasis: true }] },
  { title: '审核环节滞留', value: '2 条', note: [{ text: '平均停留 ' }, { text: '4.2', emphasis: true }, { text: ' 天' }] },
]
function exportOverview() {
  const rows = [['项目', 'AI+业务方向', '落地组织', '价值类型', '确认价值(万元)', '量级', '达成率', '状态'], ...filtered.value.map((p) => [p.name, p.aiDir, p.org, p.type, p.value, p.level, `${p.rate}%`, p.status])]
  const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = '业务价值看板.csv'; link.click(); URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="value-dashboard">
    <div class="dashboard-heading"><h2>价值看板</h2><BoeButton   @click="exportOverview">导出总览</BoeButton></div>
    <section class="metrics" aria-label="价值总览">
      <div v-for="item in metrics" :key="item.title" class="metric"><div class="muted">{{ item.title }}</div><div class="metric-number">{{ item.value }} <span>{{ item.unit }}</span></div><div class="muted note"><span v-if="item.trend" :class="`trend-${item.trend.direction}`">{{ item.trend.label }}</span><span v-if="item.trend">　</span><span v-for="(part, index) in item.note" :key="index" :class="{ 'note-emphasis': part.emphasis }">{{ part.text }}</span></div></div>
    </section>
    <section class="panel flow-panel">
      <header class="panel-heading"><h3>收集任务流转统计</h3><span class="muted">2026 财年 · 按填报与审批环节汇总</span></header>
      <div class="flow-grid"><div v-for="item in flow" :key="item.title" class="flow-item"><div class="muted">{{ item.title }}</div><strong>{{ item.value }}</strong><div class="muted"><span v-for="(part, index) in item.note" :key="index" :class="{ 'note-emphasis': part.emphasis }">{{ part.text }}</span></div></div></div>
    </section>
    <section class="panel ranking">
      <header class="panel-heading ranking-heading"><div><h3>项目确认价值排行</h3><span class="muted">截至 10 月 · 点击行查看明细</span></div><div class="filters"><input v-model="query" aria-label="搜索项目、方向或领域" placeholder="搜索项目 / 方向 / 领域" /><SpecSelect v-model="type" aria-label="价值类型" :values="typeOptions" /></div></header>
      <div v-boe-table class="table-scroll table-module-details"><table class="boe-table " data-boe-table="basic"><thead><tr><th>AI+业务方向</th><th>落地组织</th><th>项目</th><th>价值类型</th><th>确认价值(万元)</th><th>量级</th><th>达成率</th><th>状态</th><th>方向</th></tr></thead><tbody><tr v-for="p in filtered" :key="p.name" tabindex="0" @click="selected = p" @keydown.enter="selected = p"><td>{{ p.aiDir }}</td><td>{{ p.org }}</td><td><strong>{{ p.name }}</strong><small>{{ p.dir }} · {{ p.domain }}</small></td><td>{{ p.type }}</td><td>{{ p.value.toLocaleString() }}</td><td>{{ p.level }}</td><td><div class="progress"><i :style="{ width: Math.min(p.rate, 100) + '%' }"></i></div>{{ p.rate }}%</td><td><ValueStatusTag :status="p.status" /></td><td>{{ p.dir }}</td></tr><tr v-if="!filtered.length"><td colspan="9" class="empty">暂无符合条件的项目</td></tr></tbody></table></div>
      <footer class="muted">共 {{ roleRows.length }} 个项目 · 确认价值 {{ roleTotal.toLocaleString() }} 万元 · 整体达成率 {{ roleAvgRate }}%<span class="updated">更新于 2026-10-31 · 已结账</span></footer>
    </section>
    <div v-if="selected" class="modal-overlay" @click.self="selected = null"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="project-detail-title"><header><h3 id="project-detail-title">项目价值明细</h3><button type="button" aria-label="关闭" @click="selected = null">×</button></header><dl><dt>项目</dt><dd>{{ selected.name }}</dd><dt>AI+业务方向</dt><dd>{{ selected.aiDir }}</dd><dt>落地组织</dt><dd>{{ selected.org }}</dd><dt>业务领域</dt><dd>{{ selected.dir }} · {{ selected.domain }}</dd><dt>价值类型</dt><dd>{{ selected.type }}</dd><dt>确认价值</dt><dd>{{ selected.value.toLocaleString() }} 万元</dd><dt>达成率</dt><dd>{{ selected.rate }}%</dd><dt>状态</dt><dd>{{ selected.status }}</dd></dl><BoeButton   @click="selected = null">关闭</BoeButton></section></div>
  </div>
</template>

<style scoped>
.value-dashboard { display: grid; gap: 16px; color: var(--text-hue-1, #303133); font-size: 14px; }
.dashboard-heading,.panel-heading { display:flex; align-items:center; justify-content:space-between; gap:16px; }
h2,h3 { margin:0; font-weight:600; color:var(--color-primary-hue-10,#00366b); } h2 { font-size:18px; } h3 { font-size:15px; }
.dashboard-button { height:32px; padding:0 16px; border:1px solid var(--color-primary-hue-6,#0081ff); color:var(--color-primary-hue-6,#0081ff); background:var(--bg-hue-1,#fcfcfc); border-radius:4px; cursor:pointer; } .dashboard-button:hover { background:var(--color-primary-hue-1,#e6f2ff); }
.metrics,.flow-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
.metric,.panel { background:var(--bg-hue-1,#fcfcfc); border:1px solid var(--divider-hue-2,#e1e4eb); border-radius:8px; }
.metric { padding:16px; min-width:0; } .muted { color:var(--text-hue-3,#909399); font-size:12px; } .metric-number { font-size:24px; font-weight:700; margin:8px 0 5px; }.metric-number span { font-size:12px; font-weight:400; color:var(--text-hue-3,#909399); }.note { line-height:1.5; }.note-emphasis { color:var(--text-hue-1,#303133); font-weight:600; }.trend-up { color:var(--color-success-hue-7,#009c49); font-weight:600; }.trend-down { color:var(--color-danger-hue-7,#bf2d1d); font-weight:600; }
.panel-heading { padding:16px; border-bottom:1px solid var(--divider-hue-2,#e1e4eb); } .flow-grid { padding:16px; }.flow-item { background:var(--bg-card-hue-1,#f5f7fa); border-radius:4px; padding:14px; }.flow-item strong { display:block; font-size:21px; margin:8px 0; }
.ranking-heading > div:first-child { display:flex; align-items:baseline; gap:8px; flex-wrap:wrap; }.filters { display:flex; gap:8px; flex-wrap:wrap; }.filters input,.filters .spec-select { box-sizing:border-box; }.filters input { width:220px; }.table-scroll { overflow-x:auto; } table { width:100%; min-width:950px; border-collapse:collapse; text-align:left; } th,td { padding:12px; border-bottom:1px solid var(--divider-hue-1,#f0f2f5); } th { font-size:12px; color:var(--text-hue-2,#606266); background:var(--bg-card-hue-1,#f5f7fa); white-space:nowrap; } td { font-size:13px; } tbody tr { cursor:pointer; } tbody tr:hover { background:var(--color-primary-hue-1,#e6f2ff); } td small { display:block; margin-top:4px; color:var(--text-hue-3,#909399); }.progress { width:70px; height:4px; background:var(--bg-card-hue-2,#f0f2f5); border-radius:4px; margin-bottom:5px; }.progress i { display:block; height:100%; background:var(--color-primary-hue-6,#0081ff); border-radius:4px; }.empty { text-align:center; color:var(--text-hue-3,#909399); } footer { padding:14px 16px; }.updated { float:right; }
.modal-overlay { position:fixed; inset:0; z-index:1000; display:grid; place-items:center; background:rgba(0,0,0,.4); padding:16px; }.modal { background:var(--bg-hue-1,#fcfcfc); border-radius:8px; padding:20px; width:min(480px,100%); box-shadow:var(--box-shadow-base); }.modal header { display:flex; align-items:center; justify-content:space-between; }.modal header button { border:0; background:none; font-size:22px; cursor:pointer; }.modal dl { display:grid; grid-template-columns:100px 1fr; gap:12px; margin:20px 0; }.modal dt { color:var(--text-hue-3,#909399); }.modal dd { margin:0; }
@media (max-width:1000px) { .metrics,.flow-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } } @media (max-width:600px) { .metrics,.flow-grid { grid-template-columns:1fr; }.ranking-heading { align-items:flex-start; flex-direction:column; }.updated { float:none; display:block; margin-top:6px; } }
/* 控件外观与聚焦态统一由 pages/business-value.vue 的全局样式提供 */
</style>

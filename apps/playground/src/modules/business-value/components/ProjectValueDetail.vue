<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { IconChevronLeft, IconTime } from '@opentiny/vue-icon'
import ProjectEconomicValue from './ProjectEconomicValue.vue'
import OrgSystemPanels, { type OrgSystemItem } from './OrgSystemPanels.vue'
import ValueStatusTag from './ValueStatusTag.vue'
import { defaultContact } from './personnel-rules'
import { innovationValue, systemsOf } from './project-value-data'
import type { ProjectValueRow } from './project-value-columns'

const props = defineProps<{
  project: ProjectValueRow
  organizations: string[]
  backLabel: string
  taskName?: string
  deadline?: string
  instructions?: string
  reportedTotal?: string
  categories: string[]
  history: { action: string; actor: string; detail: string }[]
  /** 从「价值审核」进来的详情：头部按审核状态给出审核 / 会签 / 修订动作 */
  auditable?: boolean
  /** 已进入修订状态（原型 auditStartRevise 之后的样子） */
  revising?: boolean
}>()
const emit = defineEmits<{ back: []; notify: []; audit: []; cosign: []; revise: []; finishRevise: [] }>()

const defaultInstructions = '请按本填报周期实际发生的价值逐项填写：金额统一为万元，数量统一为个；经济价值需先选择系统名称，再按维度填写；数据须与财务、业务台账及验收材料一致。'

const BackIcon = IconChevronLeft()
const TimeIcon = IconTime()
const heading = ref<HTMLHeadingElement | null>(null)
const organization = ref(props.organizations[0])
const category = ref(props.categories[0] || '审批记录')
const notifier = computed(() => defaultContact({
  direction: props.project.direction,
  subdivision: props.project.detail,
  domain: props.project.field,
}))
/** 项目级填报值归属首个落地组织；多组织项目的其余组织需要各自填报 */
const primaryOrganization = computed(() => props.organizations[0] || props.project.organization)
const selectedOrganizationHasData = computed(() => organization.value === primaryOrganization.value)
const revenue = computed(() => selectedOrganizationHasData.value ? props.project.reportedRevenue : undefined)
const savings = computed(() => selectedOrganizationHasData.value ? props.project.reportedSavings : undefined)

/** 2026年Q4 → 2026年第四季度 */
const periodLabel = computed(() => {
  const match = props.project.period.match(/(\d{4})年Q([1-4])/)
  if (!match) return props.project.period
  return `${match[1]}年第${['一', '二', '三', '四'][Number(match[2]) - 1]}季度`
})

const rangeNote = computed(() => {
  if (category.value === '经济价值') return `（填写时间范围：项目立项—${periodLabel.value}）`
  if (category.value === '创新价值') return '（按本填报周期实际数量填写，单位：个）'
  if (category.value === '审批记录') return ''
  return '（1—50 字）'
})

const innovation = computed(() => innovationValue(props.project.name, props.project.period))

/** 文案类价值没有录入表单，按项目属性拼出可读的内容，避免整块留白 */
const narratives = computed<Record<string, string>>(() => ({
  战略价值: `对齐${props.project.direction}战略主线，沉淀「${props.project.detail}」场景能力，支撑${props.project.field}方向的长期布局。`,
  市场价值: `已在${props.project.organization}完成落地验证，形成可复用方案，具备向同类${props.project.field}场景复制推广的条件。`,
  风控价值: `通过${props.project.detail}的规则化与自动化，减少人工判断偏差与合规风险，降低返工与潜在损失。`,
}))

/** 审批记录为空时，按当前状态推出一条进度轨道，而不是丢一句「暂无」 */
const approvalTrack = computed(() => {
  const status = props.project.status
  const returned = ['已退回', '待修改'].includes(status)
  const approved = ['已通过', '已审核'].includes(status)
  const submitted = ['待审核', '审核中', '已填报', '已分发', '审批中'].includes(status)
  // done 表示已经走完的节点数；0 表示连提交都还没发生
  const done = approved ? 3 : returned || submitted ? 1 : 0
  const nodes = [
    { title: '填报提交', actor: props.project.reporter || props.project.pm, note: `${periodLabel.value}价值填报${done >= 1 ? '已提交' : '待提交'}` },
    { title: '统筹推进组审核', actor: notifier.value, note: '核对口径与金额，确认价值归属' },
    { title: '财务复核与归档', actor: '财务共享中心', note: '与财务台账、验收材料核对后归档' },
  ]
  return nodes.map((node, index) => {
    let state: 'done' | 'active' | 'pending' | 'returned' = 'pending'
    if (index < done) state = 'done'
    else if (index === done) state = 'active'
    if (returned && index === 1) state = 'returned'
    return { ...node, state }
  })
})

/**
 * 审核详情页头部的动作形态（对齐原型 auditPageActions）：
 * 待审核 → 审核 + 发起会签；会签中 → 审核置灰 + 完成会签；已审核 → 修订；修订中 → 完成修订。
 * 只决定「显示什么」，具体动作交给父组件处理。
 */
const auditStage = computed(() => {
  if (!props.auditable) return 'none'
  if (props.revising) return 'revising'
  if (props.project.status === '会签中') return 'cosigning'
  if (['已审核', '已通过'].includes(props.project.status)) return 'done'
  if (props.project.status === '待审核') return 'need'
  return 'none'
})

/*
 * 顶部「落地组织 + 系统信息」：和填报页共用同一组件。
 * 组织名单在修订态可改，所以留一份本地副本；系统信息默认按项目排期派生，只读。
 */
const reportingYear = computed(() => Number(props.project.period.match(/^\d{4}/)?.[0]) || 2026)
const systemOptions = ['核心业务系统', '数据中台', '会员系统', '订单中心', '财务共享']
const orgList = ref<string[]>([...props.organizations])
watch(() => props.organizations, list => { orgList.value = [...list] })
const systems = ref<OrgSystemItem[]>(systemsOf(props.project.start, props.project.period).map(item => ({
  name: item.name,
  online: item.start,
  runtime: item.duration,
})))
watch(() => props.project.name, () => {
  systems.value = systemsOf(props.project.start, props.project.period).map(item => ({
    name: item.name,
    online: item.start,
    runtime: item.duration,
  }))
})

function addOrg() {
  const used = new Set(orgList.value)
  const next = ['B10', 'B11', 'B12', 'B17', 'B18'].find(code => !used.has(code)) || `新组织 ${orgList.value.length + 1}`
  orgList.value.push(next)
}
function removeOrg(index: number) {
  if (orgList.value.length <= 1) return
  const [removed] = orgList.value.splice(index, 1)
  if (organization.value === removed) organization.value = orgList.value[0]
}
function renameOrg(index: number, name: string) {
  const next = name.trim()
  if (!next) return
  const previous = orgList.value[index]
  if (previous === next) return
  orgList.value[index] = next
  if (organization.value === previous) organization.value = next
}
function addSystem() {
  const used = new Set(systems.value.map(item => item.name))
  const next = systemOptions.find(name => !used.has(name)) || '核心业务系统'
  systems.value.push({ name: next, online: `${reportingYear.value}-12` })
}
function removeSystem(index: number) {
  if (systems.value.length <= 1) return
  systems.value.splice(index, 1)
}
function renameSystem(index: number, name: string) {
  const row = systems.value[index]
  if (row) row.name = name
}
function changeOnline(index: number, online: string) {
  const row = systems.value[index]
  if (!row) return
  row.online = online
  row.runtime = undefined
}

onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>

<template>
  <article class="project-detail" aria-labelledby="project-detail-title">
    <button class="detail-back-link" type="button" @click="$emit('back')">
      <BackIcon aria-hidden="true" /> {{ backLabel }}
    </button>

    <div class="detail-card">
      <header class="detail-head">
        <div class="head-main">
          <div class="head-title">
            <h1 id="project-detail-title" ref="heading" tabindex="-1">{{ project.name }}</h1>
            <span v-if="project.code" class="chip chip-code" title="项目编号">项目编号 {{ project.code }}</span>
            <span v-if="project.organization && project.organization !== '—'" class="chip chip-org">落地组织 {{ project.organization }}</span>
            <ValueStatusTag :status="project.status" />
            <!-- 金额是按项目规模派生的原型演示值，明确标出来，免得被当成真实台账数据 -->
            <span class="chip chip-demo" title="原型示例数据：金额按项目规模派生，供演示查看分布与走势；接入真实填报后以填报值为准">示例数据</span>
          </div>

          <p class="head-meta">
            <span>填报人：<b>{{ project.reporter || '—' }}</b></span>
            <i class="meta-sep" aria-hidden="true"></i>
            <span class="meta-notify">
              <svg class="meta-icon" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 1.6c.4 0 .7.3.7.7v.5a4.3 4.3 0 0 1 3.5 4.2v2.7l1.1 1.7c.2.3 0 .7-.4.7H3.1c-.4 0-.6-.4-.4-.7L3.8 9.7V7a4.3 4.3 0 0 1 3.5-4.2v-.5c0-.4.3-.7.7-.7Zm0 12.7a1.6 1.6 0 0 1-1.6-1.4h3.2A1.6 1.6 0 0 1 8 14.3Z" />
              </svg>
              默认知会人：<b>{{ notifier || '—' }}</b>
            </span>
            <i class="meta-sep" aria-hidden="true"></i>
            <span>填报价值：<b>{{ reportedTotal ? `${reportedTotal} 万元` : '—' }}</b></span>
            <template v-if="taskName">
              <i class="meta-sep" aria-hidden="true"></i>
              <span class="meta-task">{{ taskName }}</span>
            </template>
            <!-- 填报周期不再单独占一行：并入元信息排，靠右收尾 -->
            <span class="meta-period">
              <TimeIcon aria-hidden="true" />
              填报周期 <b>{{ project.period }}</b>
              <template v-if="deadline"><i class="meta-period-sep" aria-hidden="true">|</i>截止 {{ deadline }}</template>
            </span>
          </p>
        </div>

        <div class="head-actions">
          <template v-if="auditStage === 'need'">
            <button class="primary-button" type="button" @click="emit('audit')">审核</button>
            <button class="ghost-button" type="button" @click="emit('cosign')">发起会签</button>
          </template>
          <template v-else-if="auditStage === 'cosigning'">
            <button class="primary-button" type="button" disabled title="会签处理中，暂不可审核">审核</button>
            <button class="ghost-button" type="button" @click="emit('cosign')">完成会签</button>
          </template>
          <template v-else-if="auditStage === 'revising'">
            <span class="stage-badge">修订中</span>
            <button class="primary-button" type="button" @click="emit('finishRevise')">完成修订</button>
          </template>
          <button v-else-if="auditStage === 'done'" class="primary-button" type="button" @click="emit('revise')">修订</button>
          <button class="ghost-button" type="button" @click="emit('notify')">知会</button>
        </div>
      </header>

      <p v-if="auditStage === 'revising'" class="revise-banner">
        <span class="revise-dot" aria-hidden="true"></span>
        当前为修订状态，可修改经济价值月度数据、创新价值与文本内容；完成后写入审批记录。
      </p>

      <p class="detail-note">
        <span class="note-label">填报说明</span>
        <span class="note-text">{{ instructions || defaultInstructions }}</span>
      </p>

      <div class="project-workspace">
        <nav class="category-menu" aria-label="价值类别">
          <span class="menu-caption">价值类别</span>
          <button
            v-for="item in categories"
            :key="item"
            type="button"
            :aria-pressed="category === item"
            @click="category = item"
          >{{ item }}</button>
          <div class="menu-divider"></div>
          <button
            type="button"
            :aria-pressed="category === '审批记录'"
            @click="category = '审批记录'"
          >审批记录</button>
        </nav>

        <div class="workspace-main">
          <!-- 落地组织 + 系统信息：和填报页同一组件，左右同排；修订态可编辑，其余只读 -->
          <OrgSystemPanels
            :organizations="orgList"
            :active-org="organization"
            :org-editable="auditStage === 'revising'"
            :systems="systems"
            :system-options="systemOptions"
            :system-editable="auditStage === 'revising' && category === '经济价值'"
            :reference="{ year: reportingYear, month: 12 }"
            @select-org="organization = $event"
            @add-org="addOrg"
            @remove-org="removeOrg"
            @rename-org="renameOrg"
            @add-system="addSystem"
            @remove-system="removeSystem"
            @rename-system="renameSystem"
            @change-online="changeOnline"
          />

          <section class="category-panel" :aria-label="category">
            <header class="category-heading">
              <h2>{{ category }}</h2>
              <span v-if="rangeNote" class="sec-range">{{ rangeNote }}</span>
            </header>

            <ProjectEconomicValue
              v-if="category === '经济价值'"
              :key="organization"
              :name="project.name"
              :period="project.period"
              :start="project.start"
              :reported-revenue="revenue"
              :reported-savings="savings"
            />

            <div v-else-if="category === '创新价值'" class="innov-grid">
              <div v-for="item in innovation" :key="item.key" class="innov-cell">
                <span class="innov-label">{{ item.label }}</span>
                <span class="innov-value">{{ item.count }}<small>个</small></span>
              </div>
            </div>

            <p v-else-if="narratives[category]" class="text-value">{{ narratives[category] }}</p>

            <template v-else-if="category === '审批记录'">
              <ol v-if="history.length" class="approval-track">
                <li v-for="(entry, index) in history" :key="index" class="track-item is-done">
                  <span class="track-dot" aria-hidden="true"></span>
                  <div class="track-body">
                    <p class="track-title">{{ entry.action }}<span class="track-actor">{{ entry.actor }}</span></p>
                    <p class="track-note">{{ entry.detail }}</p>
                  </div>
                </li>
              </ol>
              <ol v-else class="approval-track">
                <li v-for="node in approvalTrack" :key="node.title" class="track-item" :class="`is-${node.state}`">
                  <span class="track-dot" aria-hidden="true"></span>
                  <div class="track-body">
                    <p class="track-title">{{ node.title }}<span class="track-actor">{{ node.actor }}</span></p>
                    <p class="track-note">{{ node.note }}</p>
                  </div>
                </li>
              </ol>
            </template>

            <p v-else class="empty-record">暂无{{ category }}填报记录</p>
          </section>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.project-detail {
  --surface: var(--bg-hue-1, #fcfcfc);
  --divider: var(--divider-hue-2, #e1e4eb);
  --primary: var(--color-primary-hue-6, #0081ff);
  --primary-light: var(--color-primary-hue-1, #e6f2ff);
  --primary-line: var(--color-primary-hue-2, #cce5ff);
  --secondary: var(--text-hue-2, #606266);
  --tertiary: var(--text-hue-3, #909399);
  color: var(--text-hue-1, #303133);
}

/* ---------- 头部：标题一行 + 元信息一行，动作靠右 ---------- */
.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--divider);
}
.head-main { display: grid; min-width: 0; gap: 5px; }
.head-title { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.head-title h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.2px;
}
.head-title h1:focus { outline: none; }
.chip {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}
.chip-code { border: 1px solid var(--divider); color: var(--secondary); background: var(--bg-card-hue-1, #f5f7fa); }
.chip-org { border: 1px solid var(--primary-line); color: var(--primary); background: var(--primary-light); }
/* 虚线描边 + 弱化文字：在场但不抢注意力，和企业微信里「草稿」那种标记一个意思 */
.chip-demo {
  border: 1px dashed var(--divider-hue-1, #dcdfe6);
  color: var(--text-hue-3, #909399);
  background: transparent;
  cursor: help;
}

.head-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  color: var(--tertiary);
  font-size: 12px;
  line-height: 1.5;
}
.head-meta b { color: var(--text-hue-1, #303133); font-weight: 600; }
.meta-notify { display: inline-flex; align-items: center; gap: 4px; }
.meta-icon { width: 13px; height: 13px; fill: var(--tertiary); }
.meta-sep { width: 1px; height: 10px; background: var(--divider); }
.meta-task { color: var(--tertiary); }
/* 周期是整页最关键的上文，保留高亮，但压缩到与元信息同高，不再自成一行 */
.meta-period {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 8px;
  margin-left: 3px;
  border: 1px solid var(--color-warning-hue-3, #f5d8a6);
  border-radius: 4px;
  background: var(--color-warning-hue-1, #fff8e9);
  color: var(--color-warning-hue-8, #855600);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.meta-period b { color: currentColor; }
.meta-period :deep(svg) { width: 12px; height: 12px; fill: currentColor; }
.meta-period-sep { margin: 0 3px; font-style: normal; opacity: 0.45; }

.ghost-button {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 16px;
  border: 1px solid var(--divider);
  border-radius: 4px;
  background: var(--surface);
  color: var(--text-hue-1, #303133);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.ghost-button:hover { border-color: var(--primary); color: var(--primary); }
/* 头部动作区：审核 / 会签 / 修订按状态出现，宽度不固定，靠右并允许换行 */
.head-actions { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.primary-button {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 16px;
  border: 1px solid var(--primary);
  border-radius: 4px;
  background: var(--primary);
  color: #fff;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: filter 0.15s ease;
}
.primary-button:hover:not(:disabled) { filter: brightness(1.08); }
.primary-button:disabled { opacity: 0.45; cursor: not-allowed; }
/* 修订中 / 会签中这类过程态标记，和按钮同高才排得整齐 */
.stage-badge {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;
  background: var(--color-warning-hue-1, #fdf6ec);
  color: var(--color-warning-hue-7, #b88230);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}
.revise-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px 0 0;
  padding: 9px 14px;
  border: 1px solid var(--color-warning-hue-3, #f5d8a6);
  border-radius: 6px;
  background: var(--color-warning-hue-1, #fdf6ec);
  color: var(--color-warning-hue-8, #8a6420);
  font-size: 12.5px;
}
.revise-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

/* ---------- 填报说明：一条轻量提示带，不再是一整块蓝底 ---------- */
.detail-note {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 12px 0 14px;
  padding: 8px 14px;
  border: 1px solid var(--primary-line);
  border-radius: 8px;
  background: var(--primary-light);
  font-size: 12px;
  line-height: 1.7;
  color: var(--secondary);
}
.note-label { flex: none; color: var(--primary); font-weight: 600; }
.note-text { min-width: 0; }

/* ---------- 左导航 + 右侧工作区 ---------- */
.project-workspace {
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr);
  align-items: start;
  gap: 14px;
}
.category-menu {
  display: grid;
  gap: 2px;
  padding: 10px;
  border: 1px solid var(--divider);
  border-radius: 8px;
  background: var(--surface);
}
.menu-caption { padding: 0 8px 6px; color: var(--tertiary); font-size: 12px; }
.category-menu button {
  padding: 8px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--secondary);
  font: inherit;
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;
}
.category-menu button:hover { color: var(--text-hue-1, #303133); background: var(--bg-card-hue-1, #f5f7fa); }
.category-menu button[aria-pressed='true'] { color: var(--primary); background: var(--primary-light); font-weight: 600; }
.menu-divider { margin: 6px 0; border-top: 1px solid var(--divider); }

.workspace-main { display: grid; min-width: 0; gap: 12px; }

/* ---------- 类别面板 ---------- */
.category-panel {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--divider);
  border-radius: 8px;
  background: var(--surface);
}
.category-heading {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.category-heading h2 { margin: 0; font-size: 15px; font-weight: 600; line-height: 1.5; }
.sec-range { color: var(--tertiary); font-size: 12px; }

/* 创新价值：六个计量格 */
.innov-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 10px;
}
.innov-cell {
  display: grid;
  gap: 6px;
  padding: 12px 14px;
  border: 1px solid var(--divider);
  border-radius: 8px;
  background: var(--bg-card-hue-1, #f5f7fa);
}
.innov-label { color: var(--secondary); font-size: 12px; }
.innov-value {
  color: var(--text-hue-1, #303133);
  font-size: 22px;
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.innov-value small { margin-left: 3px; color: var(--tertiary); font-size: 11px; font-weight: 400; }

.text-value {
  margin: 0;
  padding: 14px 16px;
  border: 1px solid var(--divider);
  border-radius: 8px;
  background: var(--bg-card-hue-1, #f5f7fa);
  font-size: 13px;
  line-height: 1.9;
}

/* 审批记录：时间轴 */
.approval-track { display: grid; gap: 0; margin: 0; padding: 0 0 0 4px; list-style: none; }
.track-item { position: relative; padding: 0 0 18px 22px; }
.track-item:last-child { padding-bottom: 0; }
.track-item::before {
  content: '';
  position: absolute;
  top: 14px;
  bottom: -2px;
  left: 4px;
  width: 1px;
  background: var(--divider);
}
.track-item:last-child::before { display: none; }
.track-dot {
  position: absolute;
  top: 5px;
  left: 0;
  width: 9px;
  height: 9px;
  border: 2px solid var(--divider);
  border-radius: 50%;
  background: var(--surface);
  box-sizing: border-box;
}
.track-item.is-done .track-dot,
.track-item.is-active .track-dot { border-color: var(--primary); background: var(--primary); }
.track-item.is-active .track-dot { box-shadow: 0 0 0 3px var(--primary-light); }
.track-item.is-active .track-title { color: var(--primary); }
.track-item.is-returned .track-dot { border-color: var(--color-danger-hue-6, #e34d59); background: var(--color-danger-hue-6, #e34d59); }
.track-item.is-returned .track-title { color: var(--color-danger-hue-6, #e34d59); }
.track-title {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  font-size: 13px;
  font-weight: 600;
}
.track-item.is-pending .track-title { color: var(--tertiary); font-weight: 400; }
.track-actor { color: var(--tertiary); font-size: 12px; font-weight: 400; }
.track-note { margin: 4px 0 0; color: var(--secondary); font-size: 12.5px; line-height: 1.6; }
.empty-record { padding: 12px 0; margin: 0; color: var(--tertiary); font-size: 13px; }

@media (max-width: 900px) {
  .project-workspace { grid-template-columns: minmax(0, 1fr); }
  .category-menu { display: flex; flex-wrap: wrap; align-items: center; }
  .menu-caption, .menu-divider { display: none; }
}
</style>

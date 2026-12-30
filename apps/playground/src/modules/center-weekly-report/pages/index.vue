<script setup lang="ts">
import BoeButton from '../../../components/BoeButton.vue'
import { computed, ref } from 'vue'
import { IconChevronDown, IconChevronRight, IconClose, IconLeftWardArrow } from '@opentiny/vue-icon'
import * as reportProject1 from '../data/report'
import * as reportProject2 from '../data/report-project-2'

const props = withDefaults(defineProps<{ projectId?: '1' | '2' }>(), { projectId: '1' })
const report = props.projectId === '2' ? reportProject2 : reportProject1
const {
  aiApplications,
  allIndicators,
  applicationMatrix,
  developmentSections,
  innovations,
  metricCards,
  milestones,
  nextPlans,
  progressModules,
  progressSummary,
  projectLocations,
  projectMetadata,
  projectIntro,
  risks,
  STATUS_LABELS,
  technicalRows,
  yearDistribution,
} = report
const projectIndexLabel = props.projectId === '2' ? '2 / 2' : '1 / 2'
const businessLanding = props.projectId === '2' ? reportProject2.businessLanding : null
const businessValue = props.projectId === '2' ? reportProject2.businessValue : null
const gaugeDash = (rate: number) => `${(rate / 100) * 100.5} 1000`
const landingTab = ref(businessLanding?.stats[0]?.key ?? 'heat')
const detailLandingTab = ref(businessLanding?.stats[0]?.key ?? 'heat')
const funnelClip = (index: number) => {
  const count = businessLanding?.funnel.length ?? 1
  const bottomInset = 30
  const start = (bottomInset * index) / count
  const end = (bottomInset * (index + 1)) / count
  return `polygon(${start}% 0, ${100 - start}% 0, ${100 - end}% 100%, ${end}% 100%)`
}
const waterLevel = (rate: string) => Math.min(100, Math.max(0, Number.parseFloat(rate) || 0))
const wavePath = (rate: string, lift = 0) => {
  const level = waterLevel(rate)
  if (level >= 96) return 'M0 0 H100 V108 H0 Z'
  const y = 100 - level - lift
  return `M0 ${y + 4} C 16 ${y - 7}, 34 ${y + 9}, 50 ${y + 2} C 66 ${y - 6}, 84 ${y + 8}, 100 ${y + 3} V 108 H 0 Z`
}
const heatStyle = (value: number) => ({
  background: `color-mix(in srgb, var(--chart-blue) ${value}%, var(--color-primary-hue-1))`,
  color: value >= 72 ? '#fff' : 'var(--navy)',
})
const ChevronDown = IconChevronDown()
const ChevronRight = IconChevronRight()
const CloseIcon = IconClose()
const LeftIcon = IconLeftWardArrow()
const landingOrganization = projectMetadata.find((item) => item.label === '落地组织')?.value ?? ''
const isPresenting = ref(false)
const showDetail = ref(false)
const showLocations = ref(false)
const detailTitle = ref('')
const detailContent = ref('')
const showAllRisks = ref(false)
const riskLevelLabel: Record<'high' | 'medium' | 'low', string> = { high: '高', medium: '中', low: '低' }
const visibleRisks = computed(() => (showAllRisks.value ? risks : risks.slice(0, 3)))
const indicatorFilter = ref('全部')
const innovationFilter = ref('全部')
const indicatorFilters = ['全部', '业务指标', '技术指标']
const innovationFilters = ['全部', '产品', '系统', '工具', '智能体', '技术', '方法']
const filteredAllIndicators = computed(() => {
  if (indicatorFilter.value === '业务指标') return allIndicators.filter((item) => item.category === '业务')
  if (indicatorFilter.value === '技术指标') return allIndicators.filter((item) => item.category === '技术')
  return allIndicators
})
const filteredInnovations = computed(() => {
  if (innovationFilter.value === '全部') return innovations
  return innovations.filter((item) => item.category === innovationFilter.value)
})
const featuredIndicators = computed(() =>
  metricCards.map((item) => ({
    ...item,
    completion: allIndicators.find((indicator) => indicator.name === item.title)?.completion ?? '',
  }))
)
const openDetail = (title: string, content: string) => {
  detailTitle.value = title
  detailContent.value = content
  showDetail.value = true
}
const togglePresentation = () => {
  isPresenting.value = !isPresenting.value
  window.dispatchEvent(
    new CustomEvent('boe:presentation-mode', { detail: { enabled: isPresenting.value } })
  )
}
const router = useRouter()
const goBoard = () => {
  router.push('/center-board')
}
</script>
<template>
  <Teleport to="body" :disabled="!isPresenting">
    <div class="weekly-report-page" :class="{ 'is-presenting': isPresenting }">
      <div class="weekly-report-shell">
        <header class="report-header">
          <div v-if="isPresenting" class="presenting-header-row">
            <div class="presenting-heading"><h1>大数据量测试项目</h1></div>
            <div class="report-header-actions presenting-actions"><span>{{ projectIndexLabel }}</span><BoeButton  @click="togglePresentation">× 关闭</BoeButton></div>
          </div>
          <div v-else class="default-header">
            <div class="default-header-main">
              <div class="report-heading">
                <button class="back-link" aria-label="返回中心看板" @click="goBoard"><LeftIcon class="ui-icon" /></button>
                <button type="button" class="report-title-link" @click="goBoard">大数据量测试项目</button><span class="normal-status">正常</span><span class="project-type-tag">企划</span>
              </div>
              <div class="report-header-actions">
                <BoeButton >
                  <svg class="park-icon" viewBox="0 0 48 48" aria-hidden="true">
                    <path d="M7 42H43" />
                    <path d="M11 26.7199V34H18.3172L39 13.3081L31.6951 6L11 26.7199Z" />
                  </svg>
                  <span>编辑</span>
                </BoeButton>
                <BoeButton >
                  <svg class="park-icon" viewBox="0 0 48 48" aria-hidden="true">
                    <path d="M8 6C8 4.89543 8.89543 4 10 4H30L40 14V42C40 43.1046 39.1046 44 38 44H10C8.89543 44 8 43.1046 8 42V6Z" />
                    <path d="M30 4V14H40" />
                    <path d="M16 26H32" />
                    <path d="M16 34H28" />
                  </svg>
                  <span>项目周报填写说明</span>
                </BoeButton>
                <BoeButton type="primary" @click="togglePresentation">
                  <svg class="park-icon" viewBox="0 0 48 48" aria-hidden="true">
                    <path d="M33 6H42V15" />
                    <path d="M42 33V42H33" />
                    <path d="M15 42H6V33" />
                    <path d="M6 15V6H15" />
                  </svg>
                  <span>全屏</span>
                </BoeButton>
              </div>
            </div>
          </div>
          <section v-if="!isPresenting" class="project-meta-strip" aria-label="项目基本信息">
            <span v-for="item in projectMetadata" :key="item.label" class="project-meta-item">
              <b>{{ item.label }}：</b><span>{{ item.value }}</span>
            </span>
          </section>
        </header>
        <section class="goal-timeline-card">
          <div class="project-strip">
            <div class="project-strip-field project-goal-field">
              <strong class="project-strip-label">项目目标</strong>
              <p class="project-target">{{ projectIntro }}</p>
            </div>
            <div class="project-strip-field">
              <b>落地组织</b><span>{{ landingOrganization }}</span>
            </div>
            <div class="project-strip-field">
              <b>项目周期</b><span>2026.10 ~ 2027.06</span>
            </div>
          </div>
          <div class="summary-strip">
          <button
            v-for="item in milestones"
            :key="item.title"
            :class="['summary-item', `summary-item--${item.status}`]"
            @click="openDetail(item.title, item.value + '，计划日期 ' + item.date)"
          >
            <strong class="summary-item-title">{{ item.title }}</strong>
            <small class="summary-status">{{ item.value }}</small>
            <span class="summary-node" aria-hidden="true"></span>
            <small class="summary-date">{{ item.date }}</small>
          </button>
          </div>
        </section>
        <section class="board-grid">
          <article class="panel">
            <header>
              <h2><b>01</b> AI应用</h2>
              <span>5 个方向</span>
            </header>
            <div class="ai-grid">
              <button
                v-for="item in aiApplications"
                :key="item.index"
                :class="['ai-card', `ai-card--${item.status}`]"
                @click="openDetail(item.title, item.description)"
              >
                <span class="ai-card-title">
                  <i>{{ item.index }}</i>
                  <strong>{{ item.title }}</strong>
                </span>
                <p>{{ item.description }}</p>
                <small>{{ STATUS_LABELS[item.status] }}</small>
              </button>
            </div>
          </article>
          <article class="panel">
            <header>
              <h2><b>02</b> 开发内容</h2>
              <span>子模块 16 · 已完成 10 · 进行中 6</span>
            </header>
            <div class="dev-lines">
              <div v-for="section in developmentSections" :key="section.title" class="dev-group">
                <p class="dev-group-title"><span>{{ section.title }}</span><b>{{ section.count }}</b></p>
                <div class="dev-progress-list">
                  <div v-for="row in section.rows" :key="row.name" class="dev-progress-row">
                    <span>{{ row.name }}</span><em :class="{ complete: row.value >= 100 }">{{ row.value }}%</em><i><b :class="{ complete: row.value >= 100 }" :style="{ width: row.value + '%' }"></b></i>
                  </div>
                </div>
              </div>
            </div>
          </article>
          <article class="panel">
            <header>
              <h2><b>03</b> {{ businessLanding ? '业务落地' : '技术落地' }}</h2>
              <span v-if="!businessLanding">4 项策略 · 5 个项目</span>
            </header>
            <div v-if="businessLanding" class="landing-board">
              <div class="landing-stats">
                <button
                  v-for="item in businessLanding.stats"
                  :key="item.key"
                  type="button"
                  class="landing-stat"
                  :class="{ active: landingTab === item.key }"
                  @click="landingTab = item.key"
                >
                  <span>{{ item.label }}</span><b>{{ item.value }}</b>
                </button>
              </div>
              <div v-if="landingTab === 'heat'" class="landing-stage">
                <table class="landing-heat">
                  <thead><tr>
                    <th>工厂</th>
                    <th v-for="column in businessLanding.columns" :key="column">{{ column }}</th>
                  </tr></thead>
                  <tbody><tr v-for="row in businessLanding.rows" :key="row.name">
                    <th>{{ row.name }}</th>
                    <td v-for="(value, index) in row.values" :key="row.name + index" :style="heatStyle(value)">{{ value }}</td>
                  </tr></tbody>
                </table>
                <div class="heat-legend"><span>0</span><i></i><span>100</span><em>无值不着色</em></div>
              </div>
              <div v-else-if="landingTab === 'bar'" class="landing-stage">
                <div class="landing-bars">
                  <div v-for="row in businessLanding.bars" :key="row.name" class="landing-bar-row">
                    <span>{{ row.name }}</span>
                    <i><b :style="{ width: (row.actual / row.target) * 100 + '%' }"></b></i>
                    <em>{{ row.actual }} / {{ row.target }}</em>
                  </div>
                </div>
                <div class="landing-legend"><i></i><span>目标</span><i class="actual"></i><span>实际</span></div>
              </div>
              <div v-else-if="landingTab === 'column'" class="landing-stage">
                <div class="landing-columns">
                  <div v-for="item in businessLanding.columnsChart" :key="item.value" class="landing-column">
                    <span>{{ item.actual }} / {{ item.target }}</span>
                    <i><b :style="{ height: (item.actual / item.target) * 100 + '%' }">{{ item.value }}</b></i>
                  </div>
                </div>
                <div class="landing-legend"><i></i><span>目标</span><i class="actual"></i><span>实际</span></div>
              </div>
              <div v-else class="landing-stage">
                <div class="landing-funnel">
                  <div
                    v-for="(item, index) in businessLanding.funnel"
                    :key="item.index"
                    class="funnel-band"
                    :style="{ clipPath: funnelClip(index) }"
                  >
                    <span>{{ item.index }}</span><b>{{ item.value }}</b><em>{{ item.label }}</em>
                  </div>
                </div>
              </div>
            </div>
            <table v-else>
              <thead><tr>
                <th>技术项</th>
                <th>落地项目</th>
                <th>技术价值</th>
                <th>落地时间</th>
              </tr></thead>
              <tbody><tr v-for="row in technicalRows.slice(0, 4)" :key="row.title + row.project">
                <td>{{ row.title }}</td>
                <td>{{ row.project }}</td>
                <td>{{ row.value }}</td>
                <td>{{ row.date }}<i class="status-dot" :class="row.status"></i></td>
              </tr></tbody>
            </table>
          </article>
          <article class="panel">
            <header>
              <h2><b>04</b> 关键指标</h2>
            </header>
            <div class="metrics">
              <button
                v-for="item in metricCards"
                :key="item.title"
                @click="openDetail(item.title, item.value + item.unit + ' ' + item.target)"
              >
                <span class="metric-head"><em class="metric-subject">{{ item.subject }}</em><em class="metric-category">{{ item.category }}</em></span>
                <b :class="item.color">{{ item.value }}<small>{{ item.unit }}</small></b>
                <strong>{{ item.title }}</strong>
                <span class="metric-meta"><em>{{ item.target }}</em><em>{{ item.benchmark }}</em></span>
              </button>
            </div>
          </article>
          <article class="panel">
            <header>
              <h2><b>05</b> 下一步计划</h2>
            </header>
            <table>
              <thead><tr>
                <th>事项</th>
                <th>当前进展</th>
                <th>下一步计划</th>
                <th>完成时间</th>
              </tr></thead>
              <tbody><tr v-for="row in nextPlans.slice(0, 3)" :key="row.item + row.current + row.date">
                <td>{{ row.item }}</td>
                <td>{{ row.current }}</td>
                <td>{{ row.next }}</td>
                <td>{{ row.date }}</td>
              </tr></tbody>
            </table>
            <div class="risk-block">
              <div class="risk-head">
                <strong>风险与行动项 Top3</strong>
                <button type="button" class="risk-expand" :aria-expanded="showAllRisks" @click="showAllRisks = !showAllRisks">
                  {{ showAllRisks ? '收起' : '展开全部' }} (共{{ risks.length }}条)
                  <ChevronDown class="collapse-icon" :class="{ expanded: showAllRisks }" />
                </button>
              </div>
              <p class="risk">
                <span v-for="risk in visibleRisks" :key="risk.text" :class="risk.level"><b>{{ riskLevelLabel[risk.level as 'high' | 'medium' | 'low'] }}</b>{{ risk.text }}</span>
              </p>
            </div>
          </article>
          <article class="panel">
            <header>
              <h2><b>06</b> {{ businessValue ? '业务价值' : '创新性' }}</h2>
              <span v-if="!businessValue">8 项领先性 · 2 已完成 · 2 进行中</span>
            </header>
            <div v-if="businessValue" class="value-board">
              <div class="value-tile">
                <span>{{ businessValue.revenue.label }}</span>
                <div class="value-gauge-wrap">
                  <svg class="value-gauge" viewBox="0 0 80 46" aria-hidden="true">
                    <path d="M8 40 A32 32 0 0 1 72 40" />
                    <path class="value-gauge-bar" d="M8 40 A32 32 0 0 1 72 40" :stroke-dasharray="gaugeDash(businessValue.revenue.rate)" />
                  </svg>
                  <strong>{{ businessValue.revenue.rate }}%</strong>
                </div>
              </div>
              <div class="value-summary">
                <div class="value-tile">
                  <span>{{ businessValue.savingRate.label }}</span>
                  <div class="value-gauge-wrap">
                    <svg class="value-gauge" viewBox="0 0 80 46" aria-hidden="true">
                      <path d="M8 40 A32 32 0 0 1 72 40" />
                      <path class="value-gauge-bar" d="M8 40 A32 32 0 0 1 72 40" :stroke-dasharray="gaugeDash(businessValue.savingRate.rate)" />
                    </svg>
                    <strong>{{ businessValue.savingRate.rate }}%</strong>
                  </div>
                </div>
                <div class="value-tile">
                  <span>{{ businessValue.savingTarget.label }}</span>
                  <b>{{ businessValue.savingTarget.value }}</b>
                </div>
                <div class="value-tile">
                  <span>{{ businessValue.savingActual.label }}</span>
                  <b>{{ businessValue.savingActual.value }}</b>
                </div>
              </div>
              <div class="value-items value-revenue-chart">
                <div class="value-item">
                  <b>{{ businessValue.revenue.detailRate }}</b>
                  <em>{{ businessValue.revenue.target }}</em>
                  <i><s :style="{ height: businessValue.revenue.bar + '%' }"></s></i>
                  <em class="value-amount">{{ businessValue.revenue.achieved }}</em>
                  <small>{{ businessValue.revenue.name }}</small>
                </div>
              </div>
              <div class="value-items">
                <div v-for="item in businessValue.items" :key="item.name" class="value-item">
                  <b :class="{ full: item.rate.startsWith('100') }">{{ item.rate }}</b>
                  <em class="value-target"><span>目标</span><span>{{ item.target.replace('目标 ', '') }}</span></em>
                  <i><s :style="{ height: item.bar + '%' }"></s></i>
                  <em class="value-amount">{{ item.achieved }}</em>
                  <small>{{ item.name }}</small>
                </div>
              </div>
            </div>
            <table v-else>
              <thead><tr>
                <th>创新性</th>
                <th>分类</th>
                <th>内容</th>
                <th>当前状态</th>
              </tr></thead>
              <tbody><tr v-for="row in innovations.slice(0, 4)" :key="row.rank + row.category + row.content">
                <td>{{ row.rank }}</td>
                <td>{{ row.category }}</td>
                <td>{{ row.content }}</td>
                <td>{{ STATUS_LABELS[row.status] }}</td>
              </tr></tbody>
            </table>
          </article>
        </section>
        <footer class="note">
          <b>07　备注</b>　本节重点用于展示项目阶段性成果、风险与下一步推进计划。
        </footer>
        <section v-if="!isPresenting" class="details">
          <section class="detail-block intro-card">
            <h2>项目简介</h2>
            <p class="intro-detail">{{ projectIntro }}</p>
          </section>
          <section class="detail-block intro-card workflow-card">
            <h2>业务流程</h2>
          <div class="detail-columns">
            <div class="detail-panel workflow-panel">
              <header class="detail-panel-head"><strong>流程步骤</strong><span>共 {{ aiApplications.length }} 个步骤 · {{ aiApplications.filter(item => item.status === 'completed').length }} 个完成</span></header>
              <div class="flow-cards">
                <button
                  v-for="item in aiApplications"
                  :key="item.index"
                  :class="['flow-card', 'ai-card', `ai-card--${item.status}`]"
                  @click="openDetail(item.title, item.description)"
                >
                  <span class="ai-card-title"><i>{{ item.index }}</i><strong>{{ item.title }}</strong></span>
                  <p>{{ item.description }}</p>
                  <small>AI {{ STATUS_LABELS[item.status] }}</small>
                  <ChevronRight v-if="[1, 2, 4].includes(item.index)" class="flow-arrow" />
                </button>
              </div>
            </div>
            <div class="detail-panel data-table-block">
              <header class="detail-panel-head"><strong>AI 应用</strong><span>AI 参与 {{ applicationMatrix.length }} / {{ applicationMatrix.length }} 项</span></header>
              <table class="detail-table">
                <thead><tr><th>流程节点</th><th>业务场景</th><th>AI 应用</th><th>可测指标</th><th>状态</th></tr></thead>
                <tbody><tr v-for="row in applicationMatrix" :key="row.name"><td>{{ row.name }}</td><td>{{ row.type }}</td><td>{{ row.ai }}</td><td>{{ row.comparison }}</td><td><span class="status-label" :class="row.progress === '已完成' ? 'completed' : row.progress === '未开始' ? 'planned' : 'active'">{{ row.progress }}</span></td></tr></tbody>
              </table>
            </div>
          </div>
          </section>
          <section class="detail-block intro-card progress-card">
            <h2>项目进度</h2>
          <div class="detail-block timeline-block">
            <div class="detail-timeline">
              <div v-for="item in milestones" :key="item.title" class="detail-timeline-item" :class="item.status">
                <strong>{{ item.title }}</strong>
                <span>{{ item.value }}</span>
                <i aria-hidden="true"></i>
                <small>{{ item.date }}</small>
              </div>
            </div>
          </div>
          <div class="progress-layout">
            <div class="summary-cards">
              <div v-for="item in progressSummary" :key="item.title" class="summary-card" :class="item.color"><b>{{ item.value }}</b><span>{{ item.title }}</span></div>
            </div>
            <div class="detail-block module-progress">
              <div class="detail-block-title">项目进度: 0%</div>
              <div v-for="item in progressModules" :key="item.title" class="module-row"><span>{{ item.title }}</span><b>{{ item.value }}%</b><i><em :class="item.tone" :style="{width: item.value + '%'}"></em></i></div>
            </div>
          </div>
          </section>
          <section class="detail-block intro-card next-stage-card">
            <h2>下一阶段规划</h2>
            <div class="next-stage-panel">
              <table class="detail-table"><thead><tr><th>事项</th><th>当前进展</th><th>下一步计划</th><th>完成时间</th></tr></thead><tbody><tr v-for="row in nextPlans.slice(0, 4)" :key="row.item + row.current"><td>{{ row.item }}</td><td>{{ row.current }}</td><td>{{ row.next }}</td><td>{{ row.date }}</td></tr></tbody></table>
              <div class="risk-block">
                <div class="risk-head">
                  <strong>风险与行动项 Top3</strong>
                  <button type="button" class="risk-expand" :aria-expanded="showAllRisks" @click="showAllRisks = !showAllRisks">
                    {{ showAllRisks ? '收起' : '展开全部' }} (共{{ risks.length }}条)
                    <ChevronDown class="collapse-icon" :class="{ expanded: showAllRisks }" />
                  </button>
                </div>
                <p class="risk">
                  <span v-for="risk in visibleRisks" :key="risk.text" :class="risk.level"><b>{{ riskLevelLabel[risk.level as 'high' | 'medium' | 'low'] }}</b>{{ risk.text }}</span>
                </p>
              </div>
            </div>
          </section>
          <section class="detail-block intro-card indicator-section">
            <h2>关键指标</h2>
            <div class="indicator-panel">
              <div class="indicator-layout">
                <div class="detail-block achievement-card"><div class="donut-chart"><svg class="donut-chart-canvas" viewBox="0 0 74 74" aria-hidden="true"><circle class="donut-track" cx="37" cy="37" r="30" /><circle class="donut-value" cx="37" cy="37" r="30" /></svg><span>4/11</span></div><strong>总体达成情况</strong><b>完成率 36.4%</b><span>已完成 4 · 进行中 3 · 未开始 4</span></div>
                <div class="indicator-cards">
                  <div v-for="row in featuredIndicators" :key="row.title" class="detail-block indicator-card">
                    <strong>{{ row.title }}</strong>
                    <b :class="row.color">{{ row.value }}<i>{{ row.unit }}</i></b>
                    <span class="metric-meta"><em>目标 {{ row.target.replace('目标 ', '') }}</em><em>对标 {{ row.benchmark.replace('竞品 ', '') }}</em></span>
                    <div class="indicator-completion" :class="row.color"><span>达成 {{ row.completion }}</span><i><b :style="{ width: row.completion }"></b></i></div>
                  </div>
                </div>
              </div>
              <p class="indicator-legend"><span class="legend-dot positive"></span>达成/正向　<span class="legend-dot negative"></span>未达成/需关注（以业务指标定义为准）</p>
            </div>
          </section>
          <section class="detail-block intro-card">
            <div class="full-indicator-block">
              <div class="detail-list-head">
                <h2>全部指标</h2>
                <div class="filter-chips" role="group" aria-label="指标类型筛选">
                  <button v-for="filter in indicatorFilters" :key="filter" :class="{ active: indicatorFilter === filter }" @click="indicatorFilter = filter">{{ filter }}</button>
                </div>
              </div>
              <table class="detail-table all-indicator-table"><thead><tr><th>指标项</th><th>指标定义</th><th>类型</th><th>目标值</th><th>当前值</th><th>上期</th><th>环比</th><th>对标值</th><th>达成率</th><th>差距原因</th><th>当前状态</th></tr></thead><tbody><tr v-for="row in filteredAllIndicators" :key="row.name"><td>{{ row.name }}</td><td>{{ row.definition }}</td><td>{{ row.category }}</td><td>{{ row.target }}</td><td>{{ row.current }}</td><td>—</td><td>—</td><td>{{ row.benchmark }}</td><td :class="'rate-' + row.status">{{ row.completion }}</td><td>{{ row.gap }}</td><td><span class="status-label" :class="row.status">{{ STATUS_LABELS[row.status] }}</span></td></tr></tbody></table>
            </div>
          </section>
          <section class="detail-block location-card">
            <button class="location-card-head" @click="showLocations = !showLocations" :aria-expanded="showLocations">
              <h2>地点/卡点</h2>
              <small>{{ projectLocations.length }} 个地点/点位 · 难点/卡点 0 项</small>
              <ChevronDown class="collapse-icon" :class="{ expanded: showLocations }" />
            </button>
            <div v-if="showLocations" class="location-card-body">
              <table class="detail-table"><thead><tr><th>#</th><th>地点/点位</th><th>类型</th><th>关联内容</th><th>责任组织</th><th>当前状态</th></tr></thead><tbody><tr v-for="row in projectLocations" :key="row.index"><td>{{ row.index }}</td><td>{{ row.name }}</td><td>{{ row.type }}</td><td>{{ row.content }}</td><td>{{ row.owner }}</td><td><span class="status-label" :class="row.status">{{ STATUS_LABELS[row.status] }}</span></td></tr></tbody></table>
              <div class="blocker-empty">难点/卡点：当前暂无记录</div>
            </div>
          </section>
          <section v-if="businessLanding" class="detail-block intro-card">
            <h2>业务落地</h2>
            <div class="detail-landing">
              <div class="detail-landing-tabs">
                <button
                  v-for="item in businessLanding.stats"
                  :key="item.key"
                  type="button"
                  class="detail-landing-tab"
                  :class="{ active: detailLandingTab === item.key }"
                  @click="detailLandingTab = item.key"
                >
                  <b>{{ item.value }}</b><span>{{ item.label }}</span>
                </button>
              </div>
              <div class="detail-landing-stage">
                <table v-if="detailLandingTab === 'heat'" class="landing-heat">
                  <thead><tr>
                    <th>工厂</th>
                    <th v-for="column in businessLanding.columns" :key="column">{{ column }}</th>
                  </tr></thead>
                  <tbody><tr v-for="row in businessLanding.rows" :key="row.name">
                    <th>{{ row.name }}</th>
                    <td v-for="(value, index) in row.values" :key="row.name + index" :style="heatStyle(value)">{{ value }}</td>
                  </tr></tbody>
                </table>
                <div v-else-if="detailLandingTab === 'bar'" class="landing-bars">
                  <div v-for="row in businessLanding.bars" :key="row.name" class="landing-bar-row">
                    <span>{{ row.name }}</span>
                    <i><b :style="{ width: (row.actual / row.target) * 100 + '%' }"></b></i>
                    <em>{{ row.actual }} / {{ row.target }}</em>
                  </div>
                </div>
                <div v-else-if="detailLandingTab === 'column'" class="landing-columns">
                  <div v-for="item in businessLanding.columnsChart" :key="item.value" class="landing-column">
                    <span>{{ item.actual }} / {{ item.target }}</span>
                    <i><b :style="{ height: (item.actual / item.target) * 100 + '%' }">{{ item.value }}</b></i>
                  </div>
                </div>
                <div v-else class="detail-funnel-layout">
                  <div class="landing-funnel">
                    <div
                      v-for="(item, index) in businessLanding.funnel"
                      :key="item.index"
                      class="funnel-band"
                      :style="{ clipPath: funnelClip(index) }"
                    >
                      <span>{{ item.index }}</span><b>{{ item.value }}</b><em>{{ item.label }}</em>
                    </div>
                  </div>
                  <div class="funnel-side">
                    <div v-for="(card, index) in businessLanding.funnelCards" :key="index" class="funnel-side-card">
                      <template v-if="card">
                        <span class="crystal-ball" :class="{ full: waterLevel(card.rate) >= 96 }">
                          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            <path class="wave-soft" :d="wavePath(card.rate, 8)" />
                            <path class="wave" :d="wavePath(card.rate)" />
                          </svg>
                          <b>{{ card.rate }}</b>
                        </span>
                        <strong>{{ card.title }}</strong>
                        <em>{{ card.detail }}</em>
                      </template>
                    </div>
                  </div>
                </div>
                <div v-if="detailLandingTab === 'heat'" class="heat-legend"><span>0</span><i></i><span>100</span><em>无值不着色</em></div>
                <div v-else-if="detailLandingTab !== 'funnel'" class="landing-legend"><i></i><span>目标</span><i class="actual"></i><span>实际</span></div>
              </div>
            </div>
          </section>
          <section v-else class="detail-block intro-card">
            <div>
              <div class="detail-list-head"><h2>技术落地</h2><small>4 项技术 · 5 个项目</small></div>
              <table class="detail-table"><thead><tr><th>#</th><th>技术项</th><th>落地项目</th><th>技术价值</th><th>落地时间</th><th>状态</th></tr></thead><tbody><tr v-for="(row, index) in technicalRows" :key="row.title + row.project"><td>{{ index + 1 }}</td><td>{{ row.title }}</td><td>{{ row.project }}</td><td>{{ row.value }}</td><td>{{ row.date }}</td><td><span class="status-label" :class="row.status">{{ STATUS_LABELS[row.status] }}</span></td></tr></tbody></table>
              <div class="year-distribution"><strong>年度进展分布</strong><div v-for="year in yearDistribution" :key="year.year" class="year-row"><b>{{ year.year }}</b><span><em>Q1</em><i aria-hidden="true">｜</i><b>{{ year.q1 }}</b></span><span><em>Q2</em><i aria-hidden="true">｜</i><b>{{ year.q2 }}</b></span><span><em>Q3</em><i aria-hidden="true">｜</i><b>{{ year.q3 }}</b></span><span class="current"><em>Q4</em><i aria-hidden="true">｜</i><b>{{ year.q4 }}</b></span></div></div>
            </div>
          </section>
          <section v-if="businessValue" class="detail-block intro-card">
            <h2>业务价值</h2>
            <div class="detail-value">
              <div class="detail-value-card">
                <span>{{ businessValue.revenue.label }}</span>
                <div class="value-gauge-wrap detail-gauge">
                  <svg class="value-gauge" viewBox="0 0 80 46" aria-hidden="true">
                    <path d="M8 40 A32 32 0 0 1 72 40" />
                    <path class="value-gauge-bar" d="M8 40 A32 32 0 0 1 72 40" :stroke-dasharray="gaugeDash(businessValue.revenue.rate)" />
                  </svg>
                  <strong>{{ businessValue.revenue.rate }}%</strong>
                </div>
                <div class="detail-value-meta"><em>{{ businessValue.detail.timeProgress }}</em><b>{{ businessValue.detail.revenueDelta }}</b></div>
              </div>
              <div class="detail-value-card">
                <span>{{ businessValue.savingRate.label }}</span>
                <div class="value-gauge-wrap detail-gauge">
                  <svg class="value-gauge" viewBox="0 0 80 46" aria-hidden="true">
                    <path d="M8 40 A32 32 0 0 1 72 40" />
                    <path class="value-gauge-bar" d="M8 40 A32 32 0 0 1 72 40" :stroke-dasharray="gaugeDash(businessValue.savingRate.rate)" />
                  </svg>
                  <strong>{{ businessValue.savingRate.rate }}%</strong>
                </div>
                <div class="detail-value-meta"><em>{{ businessValue.detail.timeProgress }}</em><b>{{ businessValue.detail.savingDelta }}</b></div>
              </div>
              <div class="detail-value-card detail-value-metric">
                <span>{{ businessValue.detail.totalTarget.label }}</span>
                <strong>{{ businessValue.detail.totalTarget.value }}<small>{{ businessValue.detail.totalTarget.unit }}</small></strong>
                <i class="detail-target-bar" aria-hidden="true"><b :style="{ width: businessValue.detail.totalTarget.bar + '%' }"></b></i>
                <div class="detail-value-notes"><em>{{ businessValue.detail.totalTarget.caption }}</em></div>
              </div>
              <div class="detail-value-card detail-value-metric">
                <span>{{ businessValue.detail.totalActual.label }}</span>
                <strong>{{ businessValue.detail.totalActual.value }}<small>{{ businessValue.detail.totalActual.unit }}</small></strong>
                <i class="detail-target-bar" aria-hidden="true"><b :style="{ width: businessValue.detail.totalActual.bar + '%' }"></b></i>
                <div class="detail-value-notes"><em v-for="caption in businessValue.detail.totalActual.captions" :key="caption">{{ caption }}</em></div>
              </div>
              <div class="detail-value-card detail-value-metric">
                <span>{{ businessValue.detail.gap.label }}</span>
                <strong>{{ businessValue.detail.gap.value }}<small>{{ businessValue.detail.gap.unit }}</small></strong>
                <i class="detail-target-bar" aria-hidden="true"><b :style="{ width: businessValue.detail.gap.bar + '%' }"></b></i>
                <div class="detail-value-notes"><em v-for="caption in businessValue.detail.gap.captions" :key="caption">{{ caption }}</em></div>
              </div>
            </div>
          </section>
          <section v-else class="detail-block intro-card">
            <div class="innovation-detail">
              <div class="detail-list-head"><h2>创新性</h2><div class="filter-chips" role="group" aria-label="创新性分类筛选"><button v-for="filter in innovationFilters" :key="filter" :class="{ active: innovationFilter === filter }" @click="innovationFilter = filter">{{ filter }}</button></div></div>
              <table class="detail-table"><thead><tr><th>#</th><th>标签</th><th>分类</th><th>内容</th><th>当前状态</th></tr></thead><tbody><tr v-for="(row, index) in filteredInnovations" :key="row.rank + row.content"><td>{{ index + 1 }}</td><td><span class="rank-tag">{{ row.rank }}</span></td><td>{{ row.category }}</td><td>{{ row.content }}</td><td><span class="status-label" :class="row.status">{{ STATUS_LABELS[row.status] }}</span></td></tr></tbody></table>
            </div>
          </section>
          <section class="detail-block intro-card">
            <h2>备注</h2>
            <div class="note-block">本节重点用于展示项目阶段性成果、风险与下一步推进计划。</div>
          </section>
        </section>
      </div>
      <div v-if="showDetail" class="mask" @click.self="showDetail = false">
        <div class="dialog">
          <button @click="showDetail = false"><CloseIcon /></button>
          <h2>{{ detailTitle }}</h2>
          <p>{{ detailContent }}</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>
<style scoped>
.weekly-report-page {
  --blue: var(--color-primary-hue-8);
  --blue-strong: var(--color-primary-hue-6);
  --chart-blue: oklch(from var(--blue-strong) l calc(c * 0.68) h);
  --navy: var(--text-hue-1);
  --text: var(--text-hue-1);
  --muted: var(--text-hue-2);
  --subtle: var(--text-hue-3);
  --line: var(--divider-hue-2);
  --pale: var(--bg-card-hue-1);
  --green: var(--color-success-hue-7);
  --orange: var(--color-warning-hue-7);
  --red: var(--color-danger-hue-7);
  position: relative;
  width: 100%;
  height: 100%;
  overflow: auto;
  background: transparent;
  color: var(--text);
  font: 14px/1.6 "Microsoft YaHei", Arial, sans-serif;
}
.weekly-report-page.is-presenting {
  position: fixed !important;
  inset: 0;
  z-index: 10000;
  width: 100vw;
  height: 100vh;
  overflow: auto;
  background-color: var(--boe-layout-app-bg, #f5f6f7);
  background-image: var(--boe-layout-bg-image);
  background-size: 100% 110%;
  background-position: center;
  background-repeat: no-repeat;
}
:root[theme-mode='dark'] .weekly-report-page.is-presenting {
  background-color: var(--boe-layout-app-bg-dark);
  background-image: var(--boe-layout-bg-image-dark);
}
.weekly-report-shell {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: min(100%, 1680px);
  min-height: 100%;
  margin: 0 auto;
  padding: 16px 16px 24px;
}
.report-header,
.goal-timeline-card,
.panel,
.note,
.details,
.detail-panel,
.detail-block {
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
}
.report-header {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 88px;
  padding: 8px 16px 12px;
}
.default-header {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
}
.default-header-main,
.presenting-header-row {
  display: flex;
  width: 100%;
  min-width: 0;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.presenting-header-row { width: 100%; height: 100%; }
.default-header-main .report-header-actions { flex: none; }
.is-presenting .report-header {
  display: flex;
  flex-direction: row;
  min-height: 48px;
  align-items: center;
  padding: 0 12px;
}
.report-heading,
.presenting-heading,
.report-header-actions {
  display: flex;
  align-items: center;
}
.report-heading { gap: 10px; }
.report-heading h1,
.presenting-heading h1,
.report-title-link {
  color: var(--navy);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}
.report-title-link {
  border: 0;
  padding: 0;
  background: transparent;
  font-family: inherit;
  cursor: pointer;
}
.report-title-link:hover {
  color: #0081ff;
}
.back-link,
.header-action {
  color: var(--blue-strong);
}
.back-link {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
}
.back-link .ui-icon { width: 20px; height: 20px; }
.normal-status,
.project-type-tag {
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
}
.normal-status {
  color: var(--green);
  background: var(--color-success-hue-1);
}
.project-type-tag {
  color: var(--blue-strong);
  background: var(--color-primary-hue-1);
}
.report-header-actions { gap: 6px; }
.presenting-actions { gap: 8px; }
.presenting-actions > span { color: var(--muted); font-size: 11px; }
.header-action {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 12px;
  border: 1px solid var(--divider-hue-2);
  border-radius: var(--border-radius-base, 4px);
  background: #fff;
  color: var(--navy);
  font-size: 13px;
  white-space: nowrap;
}
.park-icon {
  width: 14px;
  height: 14px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.header-action .park-icon { color: var(--navy); }
.header-action.primary {
  border-color: var(--blue-strong);
  color: #fff;
  background: var(--blue-strong);
}
.header-action.primary .park-icon { color: #fff; }
.ui-icon { width: 14px; height: 14px; flex: none; }
.project-meta-strip {
  display: flex;
  min-height: 0;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
  overflow: hidden;
  padding: 0;
  border: 0;
  color: var(--subtle);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}
.project-meta-item { display: inline-flex; flex: none; gap: 0; align-items: center; }
.project-meta-item b,
.project-meta-item span { color: var(--subtle); font-weight: 400; }
.goal-timeline-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.project-strip {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 0;
  padding: 12px 16px;
  border-bottom: 0;
  background: #fff;
}
.project-strip-field {
  display: flex;
  min-width: 0;
  align-self: center;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
}
.project-strip-field::before {
  width: 1px;
  height: 1em;
  flex: none;
  background: var(--color-primary-hue-2);
  content: "";
}
.project-goal-field::before { display: none; }
.project-strip-field b { color: var(--navy); font-weight: 600; }
.project-strip-field span { overflow: hidden; text-overflow: ellipsis; }
.project-goal-field { gap: 0; padding-left: 0; border-left: 0; }
.project-strip-label {
  flex: none;
  padding-right: 12px;
  border-right: 1px solid var(--color-primary-hue-2);
  color: var(--navy);
  font-size: 14px;
  font-weight: 700;
}
.project-target {
  min-width: 0;
  flex: 1;
  padding: 0 12px;
  color: var(--text);
  font-size: 13px;
  line-height: 1.55;
  white-space: normal;
}
.project-strip-field:last-child { padding-right: 0; }
.summary-strip {
  position: relative;
  display: grid;
  min-height: 0;
  grid-template-columns: repeat(12, minmax(96px, 1fr));
  overflow-x: auto;
  margin: 0 12px 12px;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
}
.summary-item {
  position: relative;
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: 18px 20px 14px 16px;
  align-items: center;
  justify-items: center;
  row-gap: 6px;
  padding: 12px 4px 10px;
  border: 0;
  background: transparent;
  text-align: center;
  cursor: pointer;
}
.summary-item::before {
  position: absolute;
  z-index: 0;
  top: 69px;
  right: 0;
  left: 0;
  height: 1px;
  background: var(--divider-hue-2);
  content: "";
  pointer-events: none;
}
.summary-item:first-child::before { left: 50%; }
.summary-item:last-child::before { right: 50%; }
.summary-node {
  position: relative;
  z-index: 1;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #fff;
  box-shadow: inset 0 0 0 1.5px var(--color-black-hue-5), 0 0 0 2px var(--bg-card-hue-1);
}
.summary-item--completed .summary-node { background: var(--green); box-shadow: 0 0 0 2px var(--bg-card-hue-1); }
.summary-item--active .summary-node { background: var(--blue-strong); box-shadow: 0 0 0 2px var(--bg-card-hue-1); }
.summary-item-title,
.summary-status,
.summary-date {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.summary-item-title {
  width: 100%;
  min-height: 0;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
}
.summary-status {
  width: max-content;
  max-width: calc(100% - 4px);
  height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  color: var(--subtle);
  background: var(--bg-card-hue-3);
  font-size: 12px;
  font-weight: 400;
  line-height: 20px;
}
.summary-item--completed .summary-status { color: var(--green); background: var(--color-success-hue-1); }
.summary-item--active .summary-status { color: var(--blue-strong); background: var(--color-primary-hue-1); }
.summary-date { margin: 0; color: var(--subtle); font-size: 12px; line-height: 16px; }
.board-grid {
  display: grid;
  flex: none;
  grid-template-columns: 1.05fr 1.1fr 1.15fr;
  grid-template-rows: auto auto;
  gap: 12px;
}
.panel {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  padding: 14px 16px;
}
.panel > header {
  display: flex;
  min-height: 25px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
  padding-bottom: 5px;
  border-bottom: 1px solid var(--divider-hue-1);
}
.panel h2 {
  display: flex;
  align-items: center;
  gap: 3px;
  margin: 0;
  color: var(--navy);
  font-size: 16px;
  font-weight: 700;
}
.panel h2 b {
  display: inline-flex;
  width: 22px;
  height: 20px;
  align-items: center;
  justify-content: center;
  margin-right: 4px;
  border-radius: 4px;
  color: #fff;
  background: var(--blue-strong);
  font-size: 12px;
}
.panel h2 svg { width: 12px; height: 12px; }
.panel > header > span { color: var(--muted); font-size: 12px; white-space: nowrap; }
.ai-grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 8px;
  align-content: stretch;
}
.ai-card {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  align-items: flex-start;
  padding: 12px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 6px;
  background: #fff;
  text-align: left;
}
.ai-card-title {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.ai-card-title i {
  display: inline-flex;
  width: 18px;
  height: 18px;
  flex: none;
  align-items: center;
  justify-content: center;
  margin-top: 1px;
  border-radius: 4px;
  color: var(--blue-strong);
  background: var(--color-primary-hue-1);
  font-size: 12px;
  font-style: normal;
  font-weight: 700;
  line-height: 18px;
}
.ai-card strong {
  color: var(--navy);
  font-size: 14px;
  font-weight: 700;
  line-height: 20px;
}
.ai-card p {
  margin: 6px 0 0;
  color: var(--subtle);
  font-size: 12px;
  line-height: 18px;
}
.ai-card small {
  display: inline-flex;
  height: 20px;
  align-items: center;
  margin-top: auto;
  padding: 0 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 400;
  line-height: 20px;
}
.ai-card--active small { color: var(--blue-strong); background: var(--color-primary-hue-1); }
.ai-card--planned small { color: var(--subtle); background: var(--bg-card-hue-3); }
.ai-card--completed small { color: var(--green); background: var(--color-success-hue-1); }
.dev-lines { min-height: 0; flex: 1; overflow: auto; }
.dev-group { margin-bottom: 3px; }
.dev-group-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0;
  padding: 4px 0;
  border-bottom: 1px solid var(--divider-hue-1);
  color: var(--navy);
  font-size: 13px;
  font-weight: 700;
}
.dev-group-title b { color: var(--blue-strong); font-size: 12px; }
.dev-progress-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px 8px;
  padding: 3px 0 5px;
}
.dev-progress-row {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 4px;
  align-items: center;
  color: var(--muted);
  font-size: 12px;
}
.dev-progress-row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dev-progress-row em { color: oklch(from var(--blue-strong) l calc(c * 0.68) h); font-size: 12px; font-style: normal; font-weight: 700; }
.dev-progress-row em.complete { color: oklch(from var(--green) l calc(c * 0.68) h); }
.dev-progress-row i {
  display: block;
  grid-column: 1 / -1;
  height: 4px;
  overflow: hidden;
  border-radius: 4px;
  background: var(--color-primary-hue-1);
}
.dev-progress-row i b { display: block; height: 100%; border-radius: inherit; background: oklch(from var(--blue-strong) l calc(c * 0.68) h); }
.dev-progress-row i b.complete { background: oklch(from var(--color-success-hue-6) l calc(c * 0.68) h); }
.panel table {
  width: 100%;
  border-collapse: collapse;
  color: var(--muted);
  font-size: 14px;
  table-layout: fixed;
}
.panel th {
  color: var(--navy);
  background: var(--bg-card-hue-1);
  font-size: 14px;
  font-weight: 700;
  text-align: left;
}
.panel th,
.panel td {
  padding: 7px 5px;
  border-bottom: 1px solid var(--divider-hue-1);
  overflow-wrap: anywhere;
  vertical-align: middle;
}
.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-left: 4px;
  border-radius: 50%;
  background: var(--subtle);
}
.status-dot.completed { background: var(--green); }
.status-dot.active { background: var(--blue-strong); }
.status-dot.planned { background: var(--color-black-hue-5); }
.landing-board,
.value-board { display: flex; min-height: 0; flex: 1; flex-direction: column; gap: 8px; }
.landing-stats { display: grid; flex: none; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.landing-stat {
  display: flex;
  min-width: 0;
  height: 52px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  font: inherit;
  cursor: pointer;
}
.landing-stat.active { border-color: var(--color-primary-hue-3); background: var(--color-primary-hue-1); }
.landing-stat span { color: var(--subtle); font-size: 12px; line-height: 16px; }
.landing-stat b { color: var(--navy); font-size: 16px; line-height: 22px; }
.landing-stat.active b { color: var(--blue-strong); }
.landing-stage { display: flex; min-height: 0; flex: 1; flex-direction: column; gap: 8px; }
.landing-heat { width: 100%; height: 100%; border-collapse: separate; border-spacing: 4px; font-size: 12px; table-layout: fixed; }
.landing-heat th,
.landing-heat td { border-radius: 4px; text-align: center; font-weight: 400; }
.landing-heat th { color: var(--muted); background: var(--pale); }
.heat-legend { display: flex; flex: none; align-items: center; gap: 6px; color: var(--subtle); font-size: 12px; line-height: 16px; }
.heat-legend i { width: 72px; height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--color-primary-hue-1), var(--chart-blue)); }
.landing-bars,
.landing-columns,
.landing-funnel { display: flex; min-height: 0; flex: 1; }
.landing-bars { flex-direction: column; justify-content: space-evenly; padding: 4px 2px; }
.landing-bar-row { display: grid; grid-template-columns: 48px minmax(0, 1fr) 64px; align-items: center; gap: 10px; }
.landing-bar-row > span,
.landing-bar-row > em { color: var(--muted); font-size: 12px; font-style: normal; line-height: 18px; }
.landing-bar-row > em { text-align: right; }
.landing-bar-row > i,
.landing-column > i { overflow: hidden; border-radius: 4px; background: var(--color-primary-hue-1); }
.landing-bar-row > i { height: 8px; }
.landing-bar-row > i b { display: block; height: 100%; border-radius: inherit; background: var(--chart-blue); }
.landing-columns { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: stretch; padding: 4px 8px 0; }
.landing-column { display: flex; min-width: 0; min-height: 0; flex-direction: column; gap: 6px; }
.landing-column > span { color: var(--subtle); font-size: 12px; line-height: 16px; text-align: center; }
.landing-column > i { display: flex; min-height: 0; flex: 1; align-items: flex-end; }
.landing-column > i b {
  display: grid;
  width: 100%;
  min-height: 20px;
  place-items: center;
  color: #fff;
  background: var(--chart-blue);
  font-size: 12px;
  font-weight: 400;
}
.landing-legend { display: flex; flex: none; align-items: center; justify-content: center; gap: 6px; color: var(--subtle); font-size: 12px; line-height: 16px; }
.landing-legend i { width: 10px; height: 10px; border: 1px solid var(--color-black-hue-5); border-radius: 2px; background: #fff; }
.landing-legend i.actual { border-color: var(--chart-blue); background: var(--chart-blue); }
.landing-legend span + i { margin-left: 10px; }
.landing-funnel { flex-direction: column; gap: 4px; padding: 4px 8px 0; }
.funnel-band { display: flex; min-height: 0; flex: 1; align-items: center; justify-content: center; gap: 16px; font-size: 12px; line-height: 18px; }
.funnel-band b,
.funnel-band em { font-style: normal; font-weight: 400; }
.funnel-band:nth-child(1) { color: #fff; background: var(--color-primary-hue-8); }
.funnel-band:nth-child(2) { color: var(--navy); background: var(--chart-blue); }
.funnel-band:nth-child(3) { color: var(--navy); background: var(--color-primary-hue-3); }
.funnel-band:nth-child(4) { color: var(--navy); background: var(--color-primary-hue-2); }
.value-board {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: 118px minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  gap: 8px;
}
.value-summary { display: grid; min-height: 0; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.value-tile {
  display: flex;
  min-width: 0;
  min-height: 108px;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 8px 6px 10px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  text-align: center;
}
.value-tile > span {
  display: flex;
  min-height: 32px;
  align-items: flex-start;
  justify-content: center;
  color: var(--muted);
  font-size: 12px;
  line-height: 16px;
}
.value-tile > b {
  display: flex;
  flex: 1;
  align-items: center;
  color: var(--navy);
  font-size: 20px;
  line-height: 28px;
}
.value-gauge-wrap { position: relative; width: 84px; height: 48px; margin-top: 2px; }
.value-gauge { width: 84px; height: 48px; }
.value-gauge path { fill: none; stroke: var(--bg-card-hue-3); stroke-width: 6; stroke-linecap: round; }
.value-gauge-bar { stroke: var(--chart-blue) !important; }
.value-gauge-wrap strong {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  color: var(--navy);
  font-size: 16px;
  line-height: 20px;
  text-align: center;
}
.value-items {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  padding: 10px 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
}
.value-items.value-revenue-chart { grid-template-columns: minmax(0, 1fr); }
.value-item { display: flex; min-width: 0; height: 100%; min-height: 0; flex-direction: column; align-items: center; justify-content: space-evenly; gap: 4px; }
.value-item > b {
  display: inline-flex;
  height: 22px;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  border-radius: 11px;
  color: var(--chart-blue);
  background: var(--color-primary-hue-1);
  font-size: 12px;
  font-weight: 600;
  line-height: 22px;
  white-space: nowrap;
}
.value-item > b.full { color: #fff; background: var(--chart-blue); }
.value-item em {
  color: var(--subtle);
  font-size: 12px;
  font-style: normal;
  line-height: 16px;
  text-align: center;
}
.value-target { display: flex; flex-direction: column; align-items: center; }
.value-item i {
  display: flex;
  width: 100%;
  height: 64px;
  flex: none;
  align-items: flex-end;
  overflow: hidden;
  border-radius: 4px;
  background: var(--color-primary-hue-1);
}
.value-item s {
  display: block;
  width: 100%;
  background: var(--chart-blue);
  text-decoration: none;
}
.value-amount { color: var(--chart-blue) !important; }
.value-item small { color: var(--muted); font-size: 12px; line-height: 16px; }
.detail-landing { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 12px; align-items: stretch; }
.detail-landing-tabs { display: flex; flex-direction: column; gap: 8px; }
.detail-landing-tab {
  display: flex;
  min-height: 64px;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  font: inherit;
  cursor: pointer;
}
.detail-landing-tab b { color: var(--navy); font-size: 20px; line-height: 28px; }
.detail-landing-tab span { color: var(--subtle); font-size: 12px; line-height: 16px; }
.detail-landing-tab.active { border-color: var(--color-primary-hue-3); background: var(--color-primary-hue-1); }
.detail-landing-tab.active b { color: var(--blue-strong); }
.detail-landing-stage { display: flex; min-height: 280px; flex-direction: column; gap: 8px; }
.detail-landing-stage > .landing-heat,
.detail-landing-stage > .landing-bars,
.detail-landing-stage > .landing-columns,
.detail-landing-stage > .landing-funnel,
.detail-landing-stage > .detail-funnel-layout { min-height: 220px; flex: 1; }
.detail-funnel-layout { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(240px, .85fr); gap: 16px; align-items: stretch; }
.detail-funnel-layout > .landing-funnel { min-height: 0; height: 100%; }
.funnel-side { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 12px; min-height: 0; }
.funnel-side-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  text-align: center;
}
.crystal-ball {
  position: relative;
  display: grid;
  width: 64px;
  height: 64px;
  margin-bottom: 6px;
  place-items: center;
  overflow: hidden;
  border: 1.5px solid oklch(from var(--color-primary-hue-2) l calc(c * 0.68) h);
  border-radius: 50%;
  background: var(--color-primary-hue-1);
}
.crystal-ball svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.crystal-ball .wave-soft { fill: oklch(from var(--color-primary-hue-3) l calc(c * 0.68) h); }
.crystal-ball .wave { fill: var(--chart-blue); }
.crystal-ball b {
  position: relative;
  z-index: 1;
  align-self: start;
  margin-top: 6px;
  color: var(--chart-blue);
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
}
.crystal-ball.full b {
  align-self: center;
  margin-top: 0;
  color: #fff;
}
.funnel-side-card strong { color: var(--navy); font-size: 18px; font-weight: 700; line-height: 26px; }
.funnel-side-card em { color: var(--subtle); font-size: 12px; font-style: normal; font-weight: 400; line-height: 16px; }
.detail-value { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
.detail-value-card {
  display: flex;
  min-height: 156px;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 12px 10px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  text-align: center;
}
.detail-value-card > span { color: var(--muted); font-size: 12px; line-height: 16px; }
.detail-value-card > strong { color: var(--navy); font-size: 28px; line-height: 36px; }
.detail-value-card > strong small { margin-left: 2px; font-size: 14px; font-weight: 400; }
.detail-value-card > em,
.detail-value-notes em { color: var(--subtle); font-size: 12px; font-style: normal; line-height: 16px; }
.detail-value-metric {
  align-items: stretch;
  justify-content: flex-start;
  gap: 8px;
  padding: 16px 16px 12px;
}
.detail-value-metric > span,
.detail-value-metric > strong { text-align: center; }
.detail-value-metric > strong { margin-top: 4px; }
.detail-value-notes { display: flex; flex-direction: column; align-items: center; gap: 2px; margin-top: 4px; }
.detail-target-bar {
  display: block;
  width: 100%;
  height: 8px;
  overflow: hidden;
  border-radius: 4px;
  background: var(--color-primary-hue-1);
}
.detail-target-bar b { display: block; height: 100%; border-radius: inherit; background: var(--chart-blue); }
.detail-gauge { width: 108px; height: 62px; }
.detail-gauge .value-gauge { width: 108px; height: 62px; }
.detail-gauge strong { font-size: 20px; line-height: 24px; }
.detail-value-meta { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 8px; }
.detail-value-meta em { color: var(--subtle); font-size: 12px; font-style: normal; line-height: 16px; }
.detail-value-meta b { color: var(--red); font-size: 12px; font-weight: 400; line-height: 16px; }
.metrics { display: flex; flex: 1; flex-direction: column; gap: 8px; }
.metrics button {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto auto auto;
  align-content: center;
  column-gap: 12px;
  row-gap: 2px;
  padding: 10px 14px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 6px;
  background: #fff;
  text-align: left;
}
.metric-head {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.metric-subject {
  color: var(--navy);
  font-size: 14px;
  font-style: normal;
  font-weight: 700;
  line-height: 22px;
  white-space: nowrap;
}
.metric-category {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 11px;
  color: var(--muted);
  background: var(--bg-card-hue-3);
  font-size: 12px;
  font-style: normal;
  font-weight: 400;
  line-height: 20px;
  white-space: nowrap;
}
.metrics strong {
  grid-column: 1;
  color: var(--muted);
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
}
.metrics b {
  grid-column: 1;
  color: var(--red);
  font-size: 24px;
  font-weight: 700;
  line-height: 28px;
  white-space: nowrap;
}
.metrics b.success { color: var(--green); }
.metrics b small { margin-left: 4px; font-size: 12px; font-weight: 400; }
.metric-meta {
  display: flex;
  grid-column: 2;
  grid-row: 2 / span 2;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
}
.metric-meta em { color: var(--subtle); font-size: 12px; font-style: normal; line-height: 18px; }
.risk {
  flex: none;
  margin: 6px 0 0;
  padding: 5px 7px;
  border-radius: 4px;
  background: var(--bg-card-hue-1);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}
.risk span {
  display: block;
  margin: 3px 0;
  padding-left: 6px;
  border-left: 2px solid var(--subtle);
}
.risk-block { flex: none; margin-top: 8px; }
.risk-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.risk-head strong { color: var(--navy); font-size: 14px; font-weight: 700; }
.risk-expand {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  color: var(--subtle);
  background: transparent;
  font-size: 12px;
  line-height: 18px;
}
.risk .high { border-color: var(--red); color: var(--red); }
.risk .medium { border-color: var(--orange); color: var(--orange); }
.risk .low { border-color: var(--green); color: var(--green); }
.risk span b { margin-right: 6px; font-weight: 700; }
.note {
  flex: none;
  min-height: 36px;
  padding: 10px 14px;
  color: var(--muted);
  font-size: 13px;
}
.note b { color: var(--navy); }
.details {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-top: 4px;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}
.details > h2 {
  display: flex;
  min-height: 24px;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  margin-bottom: 0;
  padding: 0;
  border: 0;
  color: var(--navy);
  font-size: 16px;
  font-weight: 700;
}
.details > h2::before {
  width: 3px;
  height: 16px;
  flex: none;
  border-radius: 2px;
  background: var(--blue-strong);
  content: "";
}
.details > p,
.detail-block {
  margin: 0;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  color: var(--text);
  font-size: 14px;
  line-height: 1.6;
}
.details > * + * { margin-top: 16px; }
.details > h2 + * { margin-top: 12px; }
.intro-card { display: flex; flex-direction: column; gap: 12px; }
.intro-card h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--navy);
  font-size: 16px;
  font-weight: 700;
  line-height: 24px;
}
.intro-card h2::before {
  width: 3px;
  height: 16px;
  flex: none;
  border-radius: 2px;
  background: var(--blue-strong);
  content: "";
}
.intro-card .intro-detail { margin: 0; min-height: 0; }
.detail-columns,
.progress-layout,
.indicator-layout {
  display: grid;
  gap: 8px;
}
.detail-columns { grid-template-columns: 1fr 1fr; }
.workflow-card .detail-columns { gap: 12px; }
.workflow-card .detail-panel {
  border: 0;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
  box-shadow: none;
  padding: 12px;
}
.workflow-card .detail-panel-head { margin-bottom: 10px; }
.workflow-card .detail-panel-head strong { font-size: 14px; font-weight: 700; }
.workflow-card .detail-table th,
.workflow-card .detail-table td { background: #fff; }
.progress-card .progress-layout { gap: 12px; }
.progress-card .timeline-block,
.progress-card .module-progress {
  border: 0;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
  box-shadow: none;
}
.progress-card .module-row,
.progress-card .summary-card,
.progress-card .detail-table th,
.progress-card .detail-table td { background: #fff; }
.progress-card .detail-timeline { background: var(--bg-card-hue-1); }
.progress-card .module-row i { background: var(--bg-card-hue-1); }
.detail-panel {
  min-width: 0;
  overflow: hidden;
  padding: 9px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 8px;
  background: #fff;
}
.detail-panel-head,
.detail-list-head {
  display: flex;
  min-height: 23px;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  color: var(--navy);
  font-size: 14px;
}
.detail-panel-head span,
.detail-list-head span,
.detail-list-head small { color: var(--muted); font-size: 12px; font-weight: 400; }
.flow-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.flow-card { position: relative; min-height: 132px; }
.flow-arrow {
  position: absolute;
  z-index: 2;
  top: 50%;
  right: -12px;
  width: 14px;
  height: 14px;
  transform: translateY(-50%);
  color: var(--color-black-hue-5);
}
.flow-card:nth-child(3) .flow-arrow,
.flow-card:nth-child(5) .flow-arrow { display: none; }
.data-table-block { min-width: 0; }
.detail-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--muted);
  font-size: 14px;
  table-layout: fixed;
}
.detail-table th,
.detail-table td {
  padding: 9px 5px;
  border-bottom: 1px solid var(--divider-hue-1);
  text-align: left;
  overflow-wrap: anywhere;
  vertical-align: middle;
}
.detail-table th { color: var(--navy); background: var(--bg-card-hue-1); font-weight: 600; }
.detail-table td.rate-active { color: var(--blue-strong); font-weight: 700; }
.detail-table td.rate-completed { color: var(--green); font-weight: 700; }
.detail-table td.rate-planned { color: var(--muted); }
.timeline-block { padding: 16px; }
.detail-block-title { margin-bottom: 8px; color: var(--navy); font-size: 14px; font-weight: 700; }
.detail-timeline {
  display: grid;
  grid-template-columns: repeat(12, minmax(96px, 1fr));
  overflow-x: auto;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
}
.detail-timeline-item {
  position: relative;
  display: grid;
  grid-template-rows: 18px 20px 14px 16px;
  row-gap: 6px;
  justify-items: center;
  padding: 12px 4px 10px;
  text-align: center;
}
.detail-timeline-item::before {
  position: absolute;
  top: 69px;
  right: 0;
  left: 0;
  height: 1px;
  background: var(--divider-hue-2);
  content: "";
}
.detail-timeline-item:first-child::before { left: 50%; }
.detail-timeline-item:last-child::before { right: 50%; }
.detail-timeline-item strong {
  max-width: 100%;
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.detail-timeline-item > span {
  height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  color: var(--subtle);
  background: var(--bg-card-hue-3);
  font-size: 12px;
  line-height: 20px;
}
.detail-timeline-item.completed > span { color: var(--green); background: var(--color-success-hue-1); }
.detail-timeline-item.active { border: 0; }
.detail-timeline-item.active > span { color: var(--blue-strong); background: var(--color-primary-hue-1); }
.detail-timeline-item i {
  z-index: 1;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #fff;
  box-shadow: inset 0 0 0 1.5px var(--color-black-hue-5), 0 0 0 2px var(--bg-card-hue-1);
}
.detail-timeline-item.completed i { background: var(--green); box-shadow: 0 0 0 2px var(--bg-card-hue-1); }
.detail-timeline-item.active i { background: var(--blue-strong); box-shadow: 0 0 0 2px var(--bg-card-hue-1); }
.detail-timeline-item small { color: var(--subtle); font-size: 12px; line-height: 16px; }
.progress-layout { grid-template-columns: minmax(0, 1fr); align-items: stretch; }
.summary-cards { display: grid; grid-column: 1 / -1; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.summary-card {
  display: flex;
  min-height: 72px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--divider-hue-2);
  border-radius: 6px;
  background: #fff;
}
.summary-card b { color: var(--blue-strong); font-size: 24px; line-height: 28px; }
.summary-card.green b { color: var(--green); }
.summary-card.orange b { color: var(--orange); }
.summary-card.gray b { color: var(--subtle); }
.summary-card span { margin-top: 2px; color: var(--subtle); font-size: 12px; }
.module-progress { min-width: 0; }
.progress-card .module-progress { display: flex; flex-direction: column; gap: 8px; }
.module-progress .detail-block-title { margin-bottom: 0; }
.progress-card .module-row { flex: 1; margin: 0; align-content: center; }
.module-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 8px;
  align-items: center;
  margin: 0 0 8px;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
}
.module-row span { color: var(--navy); font-size: 14px; }
.module-row b { color: var(--green); font-size: 12px; }
.module-row i {
  display: block;
  grid-column: 1 / -1;
  height: 4px;
  overflow: hidden;
  border-radius: 4px;
  background: #fff;
}
.module-row i em { display: block; height: 100%; border-radius: inherit; background: var(--blue-strong); }
.module-row i em.green { background: var(--color-success-hue-5); }
.next-stage-card .next-stage-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
}
.next-stage-card .detail-table th,
.next-stage-card .detail-table td { padding: 8px 6px; background: #fff; }
.next-stage-card .risk-block { margin-top: 0; }
.next-stage-card .risk {
  margin: 0;
  padding: 8px 10px;
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  line-height: 18px;
}
.indicator-layout { grid-template-columns: 1fr 3fr; align-items: stretch; }
.indicator-section .indicator-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  border-radius: 6px;
  background: var(--bg-card-hue-1);
}
.indicator-section .indicator-layout,
.indicator-section .indicator-cards { gap: 12px; }
.indicator-section .achievement-card,
.indicator-section .indicator-card {
  border: 0;
  border-radius: 6px;
  background: #fff;
  box-shadow: none;
}
.achievement-card {
  display: grid;
  grid-template-columns: 86px 1fr;
  align-content: center;
  gap: 5px 8px;
}
.donut-chart {
  position: relative;
  display: grid;
  width: 74px;
  height: 74px;
  grid-row: span 3;
  place-items: center;
}
.donut-chart-canvas { width: 100%; height: 100%; }
.donut-track,
.donut-value { fill: none; stroke-width: 8; }
.donut-track { stroke: var(--red); }
.donut-value { stroke: var(--green); stroke-dasharray: 68.54 188.5; transform: rotate(-90deg); transform-origin: center; }
.donut-chart > span { position: absolute; z-index: 1; color: var(--navy); font-size: 13px; font-weight: 700; }
.achievement-card strong { align-self: end; color: var(--navy); font-size: 14px; font-weight: 700; }
.achievement-card b { color: var(--green); font-size: 20px; line-height: 28px; }
.achievement-card span { color: var(--subtle); font-size: 12px; }
.achievement-card .donut-chart > span { color: var(--navy); font-size: 13px; font-weight: 700; }
.indicator-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.indicator-card {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto auto auto;
  align-content: center;
  column-gap: 12px;
  row-gap: 2px;
  padding: 12px 14px;
}
.indicator-card > strong { color: var(--navy); font-size: 14px; font-weight: 700; line-height: 20px; }
.indicator-card > b { color: var(--red); font-size: 24px; font-weight: 700; line-height: 28px; }
.indicator-card > b.success { color: var(--green); }
.indicator-card > b i { margin-left: 4px; font-size: 12px; font-style: normal; font-weight: 400; }
.indicator-card .metric-meta { grid-row: 1 / span 2; }
.indicator-completion { display: flex; grid-column: 1 / -1; flex-direction: column; gap: 4px; margin-top: 8px; color: var(--red); font-size: 12px; }
.indicator-completion i { display: block; height: 5px; overflow: hidden; border-radius: 4px; background: var(--color-danger-hue-1); }
.indicator-completion i b { display: block; height: 100%; border-radius: inherit; background: var(--color-danger-hue-5); }
.indicator-completion.success { color: var(--green); }
.indicator-completion.success i { background: var(--color-success-hue-1); }
.indicator-completion.success i b { background: var(--color-success-hue-6); }
.indicator-legend { margin: 0; color: var(--subtle); font-size: 12px; }
.legend-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; }
.legend-dot.positive { background: var(--green); }
.legend-dot.negative { background: var(--red); }
.detail-list-head {
  display: flex;
  min-height: 25px;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
}
.intro-card .detail-list-head { min-height: 24px; margin-bottom: 12px; }
.intro-card .detail-list-head h2 { min-height: 24px; }
.detail-list-head strong { color: var(--navy); font-size: 14px; font-weight: 700; }
.detail-list-head span,
.detail-list-head small { color: var(--subtle); font-size: 12px; }
.filter-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.filter-chips button {
  min-height: 24px;
  padding: 0 10px;
  border: 1px solid var(--divider-hue-2);
  border-radius: 12px;
  color: var(--muted);
  background: #fff;
  font-size: 12px;
}
.filter-chips button.active { border-color: var(--blue-strong); color: #fff; background: var(--blue-strong); }
.full-indicator-block,
.location-card-body,
.innovation-detail { min-width: 0; overflow: auto; }
.all-indicator-table { min-width: 1180px; }
.all-indicator-table th,
.all-indicator-table td { padding: 8px 6px; font-size: 14px; line-height: 20px; }
.location-card { padding: 0; overflow: hidden; }
.location-card-head {
  display: flex;
  width: 100%;
  min-height: 48px;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 0;
  background: transparent;
  text-align: left;
}
.location-card-head h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--navy);
  font-size: 16px;
  font-weight: 700;
}
.location-card-head h2::before {
  width: 3px;
  height: 16px;
  flex: none;
  border-radius: 2px;
  background: var(--blue-strong);
  content: "";
}
.location-card-head small { margin-left: auto; color: var(--subtle); font-size: 12px; }
.location-card-body { padding: 0 16px 16px; }
.location-card-body .detail-table { min-width: 760px; }
.table-summary { color: var(--muted); font-size: 9px; font-weight: 400; }
.collapse-icon { width: 14px; height: 14px; color: var(--subtle); transition: transform .15s ease; }
.collapse-icon.expanded { transform: rotate(180deg); }
.blocker-empty { margin-top: 12px; color: var(--subtle); font-size: 12px; text-align: center; }
.detail-list-head + .detail-table { margin-top: 2px; }
.year-distribution { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--divider-hue-2); }
.year-distribution > strong { color: var(--navy); font-size: 14px; }
.year-row { display: grid; grid-template-columns: 80px repeat(4, 1fr); gap: 8px; margin-top: 8px; }
.year-row > * { padding: 8px 10px; border: 1px solid var(--divider-hue-2); border-radius: 6px; background: #fff; font-size: 12px; color: var(--muted); }
.year-row > b { color: var(--blue-strong); text-align: left; }
.year-row span { display: grid; grid-template-columns: auto auto minmax(0, 1fr); align-items: center; column-gap: 8px; }
.year-row span em { font-style: normal; text-align: left; }
.year-row span i { color: var(--color-black-hue-5); font-style: normal; }
.year-row span b { color: inherit; font-weight: 400; text-align: center; }
.year-row .current { color: var(--blue-strong); background: var(--color-primary-hue-1); font-weight: 700; }
.year-row .current b { font-weight: 700; }
.year-row .current i { color: var(--color-primary-hue-4); }
.rank-tag,
.status-label { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border: 0; border-radius: 10px; color: var(--blue-strong); background: var(--color-primary-hue-1); font-size: 12px; white-space: nowrap; }
.status-label.completed { color: var(--green); background: var(--color-success-hue-1); }
.status-label.active { color: var(--blue-strong); background: var(--color-primary-hue-1); }
.status-label.planned { color: var(--subtle); background: var(--bg-card-hue-3); }
.note-block { min-height: 60px; line-height: 1.8; }
.mask { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; background: rgba(17,53,87,.28); }
.dialog { position: relative; width: min(420px, calc(100vw - 40px)); padding: 20px; border: 1px solid var(--line); border-radius: 6px; background: #fff; }
.dialog button { position: absolute; top: 10px; right: 10px; }
.dialog h2 { color: var(--navy); }
.dialog p { margin-top: 10px; color: var(--muted); }
.is-presenting .details { display: none; }
.is-presenting .weekly-report-shell { width: 100%; height: 100%; padding: 8px 10px; gap: 8px; }
.is-presenting .report-header { min-height: 42px; }
.is-presenting .report-header { min-height: 48px; }
.is-presenting .project-strip { min-height: 48px; }
.is-presenting .summary-item { padding-block: 8px 6px; }
.is-presenting .summary-item::before { top: 65px; }
.is-presenting .board-grid { min-height: 0; flex: 1; grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 8px; }
.is-presenting .panel { min-height: 0; }
.is-presenting .ai-card { min-height: 0; }
.is-presenting .panel th,
.is-presenting .panel td { padding: 5px 4px; }
@media (max-width: 1100px) {
  .weekly-report-shell { padding-inline: 10px; }
  .project-strip { grid-template-columns: minmax(0,1fr) auto; }
  .project-strip-field:last-child { grid-column: 1 / -1; justify-self: start; padding: 5px 0 0; }
  .project-strip-field:last-child::before { display: none; }
  .board-grid { grid-template-columns: repeat(2, minmax(0,1fr)); grid-template-rows: auto; }
}
@media (max-width: 720px) {
  .weekly-report-shell { padding: 8px; }
  .report-heading h1,
  .report-title-link { font-size: 16px; }
  .back-link,
  .back-link .ui-icon { width: 16px; height: 16px; }
  .project-meta-strip { gap: 10px; overflow-x: auto; }
  .project-strip { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px; }
  .project-goal-field { width: 100%; }
  .project-goal-field .project-target { white-space: normal; }
  .project-strip-field { padding: 5px 8px 0 0; }
  .project-strip-field::before { display: none; }
  .summary-strip { overflow-x: auto; grid-template-columns: repeat(12, 85px); }
  .board-grid { grid-template-columns: 1fr; grid-template-rows: auto; }
  .detail-columns,
  .progress-layout,
  .indicator-layout { grid-template-columns: 1fr; }
  .summary-cards { grid-template-columns: repeat(2,minmax(0,1fr)); grid-template-rows: none; }
  .indicator-cards { grid-template-columns: 1fr; }
  .flow-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .detail-timeline { grid-template-columns: repeat(12, 84px); }
  .detail-list-head { align-items: flex-start; flex-direction: column; }
}
</style>

<route>
{
  "path": "/center-weekly-report",
  "name": "CenterWeeklyReport",
  "meta": {
    "requiresAuth": true,
    "title": "中心周报"
  }
}
</route>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { IconChevronLeft, IconTime } from '@opentiny/vue-icon'
import ProjectEconomicValue from './ProjectEconomicValue.vue'
import ValueStatusTag from './ValueStatusTag.vue'
import { defaultContact } from './personnel-rules'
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
}>()
defineEmits<{ back: []; notify: [] }>()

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
const selectedOrganizationHasData = computed(() => organization.value === props.project.organization)
const prototypeExample = computed(() =>
  props.project.name === '智慧园区能耗管理平台'
  && props.project.period === '2026年Q3'
  && organization.value === 'B10'
  && props.project.status === '已通过',
)
const revenue = computed(() => selectedOrganizationHasData.value ? props.project.reportedRevenue : undefined)
const savings = computed(() => selectedOrganizationHasData.value ? props.project.reportedSavings : undefined)
const hasEconomicValue = computed(() => {
  if (prototypeExample.value) return true
  if (revenue.value === undefined && savings.value === undefined) return undefined
  return Boolean(revenue.value || savings.value)
})

onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>

<template>
  <article class="project-detail" aria-labelledby="project-detail-title">
    <div class="detail-navigation">
      <button class="detail-back" type="button" @click="$emit('back')">
        <BackIcon aria-hidden="true" /> {{ backLabel }}
      </button>
      <button class="notify-button" type="button" @click="$emit('notify')">知会</button>
    </div>

    <header>
      <div class="project-heading">
        <h1 id="project-detail-title" ref="heading" tabindex="-1">{{ project.name }}</h1>
        <span v-if="project.code" class="project-id">项目编号：{{ project.code }}</span>
      </div>
      <div class="project-meta">
        <span>填报人：<strong>{{ project.reporter || '—' }}</strong></span>
        <span>默认知会人：<strong>{{ notifier || '—' }}</strong></span>
        <span v-if="reportedTotal">填报价值：<strong>{{ reportedTotal }} 万元</strong></span>
        <ValueStatusTag :status="project.status" />
      </div>
      <div class="project-period">
        <span v-if="taskName">{{ taskName }}</span>
        <div class="period-tag">
          <TimeIcon aria-hidden="true" />
          <span>填报周期 {{ project.period }}</span>
          <span v-if="deadline" class="tag-deadline">截止 {{ deadline }}</span>
        </div>
      </div>
    </header>

    <div class="report-instructions">
      <strong>填报说明</strong>
      <span>{{ instructions || '请按本填报周期实际发生的价值逐项填写。金额统一为万元，数量统一为个。经济价值需先选择系统名称，再按维度填写。' }}</span>
    </div>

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

      <div class="organization-workspace">
        <section class="organizations" aria-label="落地组织">
          <header class="organizations-heading">
            <h2>落地组织</h2>
            <span class="organization-count">{{ organizations.length }} 个</span>
          </header>
          <ul v-if="organizations.length" class="organization-list">
            <li v-for="item in organizations" :key="item">{{ item }}</li>
          </ul>
          <p v-else class="empty-record">暂无落地组织信息</p>
        </section>

        <div v-if="organizations.length" class="organization-tabs" role="group" aria-label="选择落地组织">
          <button
            v-for="item in organizations"
            :key="item"
            type="button"
            :aria-pressed="organization === item"
            @click="organization = item"
          >{{ item }}</button>
        </div>

        <section class="category-panel" :aria-label="category">
          <header class="category-heading">
            <h2>{{ category }}</h2>
            <template v-if="category === '经济价值'">
              <span>本项目在填报周期是否产生经济价值</span>
              <div class="value-condition" aria-label="已填报的经济价值选项">
                <span :class="{ selected: hasEconomicValue === true }">是</span>
                <span :class="{ selected: hasEconomicValue === false }">否</span>
              </div>
            </template>
          </header>

          <ProjectEconomicValue
            v-if="category === '经济价值'"
            :key="organization"
            :period="project.period"
            :prototype-example="prototypeExample"
            :reported-revenue="revenue"
            :reported-savings="savings"
          />
          <template v-else-if="category === '审批记录'">
            <ol v-if="history.length" class="approval-list">
              <li v-for="(entry, index) in history" :key="index">
                <strong>{{ entry.action }}</strong>
                <span>{{ entry.actor }}</span>
                <p>{{ entry.detail }}</p>
              </li>
            </ol>
            <p v-else class="empty-record">暂无审批记录</p>
          </template>
          <p v-else class="empty-record">暂无{{ category }}填报记录</p>
        </section>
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
  --secondary: var(--text-hue-2, #606266);
  color: var(--text-hue-1, #303133);
}
.detail-navigation,
.project-heading,
.project-meta,
.project-period,
.category-heading,
.organizations-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.detail-navigation { justify-content: space-between; margin-bottom: 12px; }
.detail-back,
.notify-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  font: inherit;
  cursor: pointer;
}
.detail-back { padding: 0; border: 0; color: var(--primary); background: transparent; }
.detail-back :deep(svg), .period-tag :deep(svg) { width: 14px; height: 14px; fill: currentColor; }
.notify-button { padding: 0 16px; border: 1px solid var(--divider); border-radius: 4px; background: var(--surface); }
.project-heading h1 { margin: 0; font-size: 22px; font-weight: 700; line-height: 1.4; }
.project-heading h1:focus { outline: none; }
.project-id { border: 1px solid var(--divider); border-radius: 4px; padding: 3px 8px; color: var(--secondary); font-size: 13px; }
.project-meta { margin-top: 8px; color: var(--secondary); }
.project-meta strong { color: var(--text-hue-1, #303133); }
.project-period { margin-top: 12px; color: var(--secondary); }
.period-tag {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  border: 1px solid var(--color-warning-hue-3, #f5d8a6);
  border-radius: 4px;
  padding: 6px 10px;
  color: var(--color-warning-hue-8, #855600);
  background: var(--color-warning-hue-1, #fff8e9);
  font-weight: 600;
}
.tag-deadline { padding-left: 8px; border-left: 1px solid currentColor; }
.report-instructions {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 16px 0;
  padding: 12px 14px;
  border: 1px solid var(--color-primary-hue-2, #cce5ff);
  border-radius: 6px;
  background: var(--surface);
  line-height: 1.6;
  color: var(--secondary);
}
.report-instructions strong { flex: none; color: var(--primary); }
.project-workspace { display: grid; grid-template-columns: 174px minmax(0, 1fr); align-items: start; gap: 16px; }
.category-menu,
.organizations,
.category-panel { min-width: 0; padding: 14px; border: 1px solid var(--divider); border-radius: 6px; background: var(--surface); }
.category-menu { display: grid; gap: 6px; }
.menu-caption { color: var(--secondary); padding: 0 8px 4px; font-size: 13px; }
.category-menu button,
.organization-tabs button { font: inherit; cursor: pointer; white-space: nowrap; }
.category-menu button {
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid var(--divider);
  border-radius: 4px;
  background: var(--surface);
  text-align: left;
}
.category-menu button[aria-pressed="true"] { border-color: var(--color-primary-hue-3, #99ccff); background: var(--primary-light); color: var(--primary); font-weight: 600; }
.menu-divider { border-top: 1px solid var(--divider); margin: 2px 0; }
.organizations { border-color: var(--color-primary-hue-3, #99ccff); }
.organizations-heading h2,
.category-heading h2 { margin: 0; font-size: 16px; line-height: 1.5; font-weight: 600; }
.organization-count { padding: 2px 7px; border-radius: 4px; color: var(--primary); background: var(--primary-light); font-size: 12px; }
.organization-list { display: grid; gap: 6px; padding: 0; margin: 10px 0 0; list-style: none; }
.organization-list li { padding: 9px 12px; border: 1px solid var(--divider); border-radius: 4px; font-weight: 600; }
.organization-tabs { display: flex; gap: 8px; margin-top: 14px; overflow-x: auto; border-bottom: 1px solid var(--divider); }
.organization-tabs button { padding: 8px 16px; border: 0; border-radius: 6px 6px 0 0; color: var(--secondary); background: transparent; }
.organization-tabs button[aria-pressed="true"] { color: var(--primary); background: var(--surface); font-weight: 600; box-shadow: inset 0 -2px var(--primary); }
.category-panel { margin-top: 12px; padding: 16px; }
.category-heading { margin-bottom: 14px; }
.category-heading > span { font-size: 13px; color: var(--secondary); }
.value-condition { display: flex; border: 1px solid var(--divider); border-radius: 4px; overflow: hidden; }
.value-condition span { padding: 3px 10px; color: var(--secondary); }
.value-condition .selected { color: var(--primary); background: var(--primary-light); font-weight: 600; }
.empty-record { padding: 16px 0; margin: 0; color: var(--secondary); }
.approval-list { margin: 0; padding-left: 20px; }
.approval-list li { padding: 6px 0; }
.approval-list span { margin-left: 8px; color: var(--secondary); }
.approval-list p { margin: 4px 0; overflow-wrap: anywhere; }
@media (max-width: 760px) {
  .project-workspace { grid-template-columns: minmax(0, 1fr); }
  .category-menu { display: flex; flex-wrap: wrap; align-items: center; }
  .menu-divider { display: none; }
}
</style>

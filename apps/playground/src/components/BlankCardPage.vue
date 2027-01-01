<script setup lang="ts">
withDefaults(
  defineProps<{
    showGuide?: boolean
    filterLabel?: string
  }>(),
  {
    showGuide: false,
  }
)

const guideSteps = [
  { title: '年度目标', subtitle: '锚定方向 · 明确战略' },
  { title: '季度目标', subtitle: '分解推进 · 聚焦关键' },
  { title: '月度目标', subtitle: '细化任务 · 落实到人' },
  { title: '目标达成情况', subtitle: '跟踪进度 · 复盘分析' },
  { title: '知悉决策', subtitle: '洞察结果 · 支撑决策' },
]
</script>

<template>
  <div class="page-container card-module-details boe-content-surface-stack">
    <div
      :role="filterLabel ? 'region' : undefined"
      :aria-label="filterLabel"
      class="blank-action-bar boe-card boe-content-surface boe-content-surface--filter"
    >
      <slot name="actions" />
    </div>
    <div
      class="page-content boe-card boe-content-surface boe-content-surface--content blank-content-card"
    >
      <slot />
      <div v-if="showGuide" class="blank-content-layout">
        <nav class="step-guide" aria-label="目标规划步骤">
          <div
            v-for="(step, index) in guideSteps"
            :key="step.title"
            class="step-guide-item"
            :class="{ 'step-guide-item--last': index === guideSteps.length - 1 }"
          >
            <span class="step-number">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="step-divider" aria-hidden="true"></span>
            <span class="step-copy">
              <strong>{{ step.title }}</strong>
              <small>{{ step.subtitle }}</small>
            </span>
          </div>
        </nav>
        <div class="blank-module-content" aria-hidden="true"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.boe-content-surface-stack > .boe-card {
  width: 100%;
}
.boe-content-surface-stack {
  gap: 16px;
  min-width: 0;
}
.boe-content-surface-stack.list-view {
  overflow: auto;
  container-type: inline-size;
}
.list-view .blank-action-bar {
  padding: 0;
}
.list-view .blank-content-card {
  padding: 0;
  flex: 0 1 auto;
  min-width: 0;
  min-height: 322px;
}

@container (max-width:510px) {
  .list-view .blank-content-card {
    min-height: 440px;
  }
}

.blank-action-bar {
  flex: 0 0 auto;
  min-height: 60px;

  box-sizing: border-box;
}

.blank-content-card {
  display: flex;
  min-height: 0;
}

.blank-content-layout {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: 20px;
}

.step-guide {
  display: flex;
  width: 176px;
  height: 100%;
  min-height: 0;
  flex: 0 0 176px;
  flex-direction: column;
  gap: 16px;
}

.step-guide-item {
  position: relative;
  display: flex;
  min-height: 64px;
  flex: 1 1 0;
  align-items: center;
  gap: 12px;
  padding: 18px 16px;
  background: rgba(226, 232, 240, 0.82);
  color: #111827;
  text-align: left;
}

.step-guide-item::after {
  position: absolute;
  bottom: -12px;
  left: 50%;
  z-index: 2;
  width: 0;
  height: 0;
  border-top: 12px solid rgba(226, 232, 240, 0.82);
  border-right: 12px solid transparent;
  border-left: 12px solid transparent;
  content: '';
  transform: translateX(-50%);
}

.step-guide-item--last {
  flex: 0 0 132px;
  border-radius: 16px;
  background: #7895bb;
  color: #fff;
}

.step-guide-item--last::after {
  display: none;
}

.step-guide-item--last::before {
  position: absolute;
  top: -12px;
  left: 50%;
  width: 24px;
  height: 24px;
  border-radius: 0 0 12px 12px;
  background: #7895bb;
  content: '';
  transform: translateX(-50%);
}

.step-number {
  display: grid;
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  place-items: center;
  border-radius: 50%;
  background: rgba(191, 219, 254, 0.72);
  color: #2459a6;
  font-size: 24px;
  font-weight: 700;
  line-height: 1;
}

.step-divider {
  width: 1px;
  height: 42px;
  flex: 0 0 1px;
  background: rgba(37, 74, 125, 0.22);
}

.step-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 6px;
}

.step-copy strong {
  font-size: 21px;
  line-height: 1.25;
  white-space: nowrap;
}

.step-copy small {
  color: #5c7393;
  font-size: 13px;
  line-height: 1.3;
  white-space: nowrap;
}

.step-guide-item--last .step-number {
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}

.step-guide-item--last .step-divider {
  background: rgba(255, 255, 255, 0.35);
}

.step-guide-item--last .step-copy small {
  color: rgba(255, 255, 255, 0.72);
}

.blank-module-content {
  min-width: 0;
  flex: 1 1 auto;
}

@media (max-width: 720px) {
  .blank-content-layout {
    gap: 12px;
  }

  .step-guide {
    width: 116px;
    flex-basis: 116px;
  }

  .step-guide-item {
    gap: 8px;
    padding: 14px 10px;
  }

  .step-number {
    width: 36px;
    height: 36px;
    flex-basis: 36px;
    font-size: 18px;
  }

  .step-copy strong {
    font-size: 16px;
  }

  .step-copy small {
    font-size: 11px;
  }
}
</style>

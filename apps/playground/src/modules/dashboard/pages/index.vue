<script setup lang="ts">
import { computed } from 'vue'
import { useDashboardPresenter } from '../presenters/useDashboard'
import totalDemandPng from '../imgs/totalDemand.png'
import totalDemandPngDark from '../imgs/totalDemand_dark.png'
import deliverySatisfactionPng from '../imgs/deliverySatisfaction.png'
import deliverySatisfactionPngDark from '../imgs/deliverySatisfaction_dark.png'
import capacityUtilizationRatePng from '../imgs/capacityUtilizationRate.png'
import capacityUtilizationRatePngDark from '../imgs/capacityUtilizationRate_dark.png'
import averageEquipmentLoadPng from '../imgs/averageEquipmentLoad.png'
import averageEquipmentLoadPngDark from '../imgs/averageEquipmentLoad_dark.png'
import sputterSdDepPng from '../imgs/sputterSdDep.png'
import sputterSdDepPngDark from '../imgs/sputterSdDep_dark.png'
import cvdMultiPng from '../imgs/cvdMulti.png'
import cvdMultiPngDark from '../imgs/cvdMulti_dark.png'
import photoProcessPng from '../imgs/photoProcess.png'
import photoProcessPngDark from '../imgs/photoProcess_dark.png'

const {
  selectedPeriod,
  selectedMonth,
  kpiData,
  oeeData,
  processChartRef,
  wipGaugeChartRef,
  planGaugeChartRef,
  processShipData,
  planTarget,
  handleMonthChange,
  refreshData,
  isDark,
} = useDashboardPresenter()

const totalDemandBg = computed(() => (isDark.value ? totalDemandPngDark : totalDemandPng))
const deliverySatisfactionBg = computed(() =>
  isDark.value ? deliverySatisfactionPngDark : deliverySatisfactionPng
)
const capacityUtilizationRateBg = computed(() =>
  isDark.value ? capacityUtilizationRatePngDark : capacityUtilizationRatePng
)
const averageEquipmentLoadBg = computed(() =>
  isDark.value ? averageEquipmentLoadPngDark : averageEquipmentLoadPng
)
const sputterSdDepBg = computed(() => (isDark.value ? sputterSdDepPngDark : sputterSdDepPng))
const cvdMultiBg = computed(() => (isDark.value ? cvdMultiPngDark : cvdMultiPng))
const photoProcessBg = computed(() => (isDark.value ? photoProcessPngDark : photoProcessPng))
</script>

<template>
  <div class="dashboard-container">
    <div class="page-header">
      <div class="header-toolbar">
        <div class="header-left">
          <div class="flex">
            <button
              :class="[
                'tab-button tab-button-left',
                selectedPeriod === 'current' ? 'tab-button-active' : '',
              ]"
              @click="selectedPeriod = 'current'"
            >
              当月
            </button>
            <button
              :class="[
                'tab-button tab-button-right',
                selectedPeriod === 'last' ? 'tab-button-active' : '',
              ]"
              @click="selectedPeriod = 'last'"
            >
              上月
            </button>
          </div>
          <div class="filter-item">
            <span class="filter-label">月份：</span>
            <tiny-date-picker
              v-model="selectedMonth"
              type="month"
              value-format="yyyy-MM"
              format="yyyy/MM"
              placeholder="选择月份"
              class="month-picker"
              @change="handleMonthChange"
            />
          </div>
        </div>
        <div class="toolbar">
          <tiny-button class="btn-normal-custom" title="刷新数据" @click="refreshData">
            <a-icon-refresh />
            刷新
          </tiny-button>
        </div>
      </div>
    </div>

    <div class="page-content">
      <div class="card-container">
        <!-- KPI 卡片区域 -->
        <div class="kpi-section">
          <div class="kpi-row">
            <div class="kpi-card kpi-card-bg" :style="{ backgroundImage: `url(${totalDemandBg})` }">
              <div class="kpi-content">
                <div class="kpi-title"><span class="title-bar"></span>总需求量</div>
                <div class="kpi-value">
                  <div class="kpi-value-content">
                    <span class="kpi-number">{{ kpiData.totalDemand.value }}</span
                    ><span class="kpi-unit">{{ kpiData.totalDemand.unit }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div
              class="kpi-card kpi-card-bg"
              :style="{ backgroundImage: `url(${deliverySatisfactionBg})` }"
            >
              <div class="kpi-content">
                <div class="kpi-title"><span class="title-bar"></span>交付满足度</div>
                <div class="kpi-value">
                  <div class="kpi-value-content">
                    <span class="kpi-number">{{ kpiData.deliverySatisfaction }}</span
                    ><span class="kpi-unit">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div
              class="kpi-card kpi-card-bg"
              :style="{ backgroundImage: `url(${capacityUtilizationRateBg})` }"
            >
              <div class="kpi-content">
                <div class="kpi-title"><span class="title-bar"></span>产能力利用率</div>
                <div class="kpi-value">
                  <div class="kpi-value-content">
                    <span class="kpi-number">{{ kpiData.capacityUtilization }}</span
                    ><span class="kpi-unit">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div
              class="kpi-card kpi-card-bg"
              :style="{ backgroundImage: `url(${averageEquipmentLoadBg})` }"
            >
              <div class="kpi-content">
                <div class="kpi-title"><span class="title-bar"></span>设备平均负载</div>
                <div class="kpi-value">
                  <div class="kpi-value-content">
                    <span class="kpi-number">{{ kpiData.equipmentLoad }}</span
                    ><span class="kpi-unit">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 关键工序 OEE 区域 -->
        <div class="oee-section">
          <div class="section-header"><span class="section-title-text">关键工序 OEE</span></div>
          <div class="oee-row">
            <div
              class="oee-card oee-card-bg"
              :style="{ backgroundImage: `url(${sputterSdDepBg})` }"
            >
              <div class="oee-header"><span class="oee-process-name">Sputter</span></div>
              <div class="oee-content">
                <div class="oee-item">
                  <span class="oee-label">SD-Dep :</span>
                  <div>
                    <span class="oee-number">{{ oeeData.sputter.sdDep.value }}</span
                    ><span class="oee-unit">{{ oeeData.sputter.sdDep.unit }}</span>
                  </div>
                </div>
                <div class="oee-item">
                  <span class="oee-label">ITO-Dep :</span>
                  <div>
                    <span class="oee-number">{{ oeeData.sputter.itoDep.value }}</span
                    ><span class="oee-unit">{{ oeeData.sputter.itoDep.unit }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="oee-card oee-card-bg" :style="{ backgroundImage: `url(${cvdMultiBg})` }">
              <div class="oee-header"><span class="oee-process-name">CVD</span></div>
              <div class="oee-content">
                <div class="oee-item">
                  <span class="oee-label">Muliti :</span>
                  <div>
                    <span class="oee-number">{{ oeeData.cvd.multi.value }}</span
                    ><span class="oee-unit">{{ oeeData.cvd.multi.unit }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div
              class="oee-card oee-card-bg"
              :style="{ backgroundImage: `url(${photoProcessBg})` }"
            >
              <div class="oee-header"><span class="oee-process-name">Photo</span></div>
              <div class="oee-content">
                <div class="oee-item">
                  <span class="oee-label">Muliti :</span>
                  <div>
                    <span class="oee-number">{{ oeeData.photo.value }}</span
                    ><span class="oee-unit">{{ oeeData.photo.unit }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 图表区域 -->
        <div class="chart-section">
          <div class="chart-card process-ship-card">
            <div class="chart-header">
              <span class="chart-title"><span class="title-bar"></span>关键工序过货</span>
            </div>
            <div class="chart-body">
              <div class="chart-legend">
                <span class="legend-item"><span class="legend-color legend-bar"></span>图例</span>
                <span class="legend-item"><span class="legend-dot"></span>实际</span>
              </div>
              <div ref="processChartRef" class="chart-container"></div>
            </div>
          </div>

          <div class="chart-card gauge-section-card">
            <div class="gauge-row">
              <div class="gauge-item">
                <div class="chart-header-small">
                  <span class="chart-title-small"
                    ><span class="title-bar-small"></span>WIP 周转率</span
                  >
                </div>
                <div class="gauge-wrapper">
                  <div ref="wipGaugeChartRef" class="gauge-container"></div>
                </div>
              </div>
              <div class="gauge-divider"></div>
              <div class="gauge-item">
                <div class="chart-header-small">
                  <span class="chart-title-small"
                    ><span class="title-bar-small"></span>计划执行率</span
                  >
                </div>
                <div class="gauge-wrapper">
                  <div ref="planGaugeChartRef" class="gauge-container"></div>
                  <div class="plan-target">
                    <span class="target-label">计划</span>
                    <span class="target-value">{{ planTarget }}</span>
                    <span class="target-line"></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<route>
{
  "name": "Dashboard",
  "meta": {
    "requiresAuth": true,
    "title": "数据看板"
  }
}
</route>

<style scoped>
.dashboard-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  padding: 0 24px 20px;
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
}

.page-header {
  flex-shrink: 0;
  padding: 16px 0;
}

.header-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.page-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.card-container {
  background: rgba(255, 255, 255, 0.6);
  border-radius: 8px;
  border: 1px solid rgba(217, 217, 217, 0.3);
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  overflow-x: hidden;
}

[theme-mode='dark'] .card-container {
  background: linear-gradient(180deg, rgba(33, 41, 56, 0.65) 0%, rgba(33, 41, 56, 0.85) 100%);
  border-color: var(--color-black-15);
}

.tab-button {
  min-width: 80px;
  height: 32px;
  padding: 0 16px;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-size: 14px;
  color: #666;
}

[theme-mode='dark'] .filter-label {
  color: var(--color-text-regular);
}

.month-picker {
  width: 160px;
}

.month-picker :deep(.tiny-date-picker-editor) {
  width: 160px;
  height: 32px;
  padding: 0 10px;
  font-size: 14px;
  border-color: #d9d9d9;
  border-radius: 4px;
}

.month-picker :deep(.tiny-date-picker-editor:focus) {
  border-color: #165dff;
}

.btn-normal-custom {
  min-width: 80px;
  height: 32px;
  padding: 0 16px;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.btn-normal-custom :deep(.a-icon-refresh) {
  font-size: 14px;
}

.kpi-section {
  height: 210px;
  flex-shrink: 0;
  min-height: 210px;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  height: 100%;
}

.kpi-card {
  border-radius: 8px;
  padding: 16px;
  position: relative;
  transition: all 0.3s;
  height: 100%;
  border-radius: 8px;
  background: linear-gradient(
    180deg,
    rgba(184, 219, 255, 0.61) 0%,
    rgba(230, 242, 255, 0.5) 46.77%,
    rgba(230, 242, 255, 0.2) 100%
  );
  border: 1px solid transparent;
  box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.06);
}

.kpi-card::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  border-radius: 0 0 8px 8px;
  background: linear-gradient(
    90deg,
    rgba(46, 152, 255, 1) 0%,
    rgba(155, 112, 255, 1) 18.36%,
    rgba(99, 176, 255, 0.84) 33.53%,
    rgba(89, 204, 212, 1) 62.66%,
    rgba(155, 112, 255, 1) 85.83%,
    rgba(0, 129, 255, 1) 100%
  );
  opacity: 1;
  transition: opacity 0.3s;
  pointer-events: none;
}

.kpi-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 8px;
  padding: 2px;
  background: linear-gradient(
    225.8deg,
    rgba(46, 152, 255, 1) 0%,
    rgba(155, 112, 255, 1) 18.36%,
    rgba(99, 176, 255, 0.84) 33.53%,
    rgba(89, 204, 212, 1) 62.66%,
    rgba(155, 112, 255, 1) 85.83%,
    rgba(0, 129, 255, 1) 100%
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0;
  transition: opacity 0.3s;
  pointer-events: none;
}

.kpi-card:hover::before {
  opacity: 0;
}

.kpi-card:hover::after {
  opacity: 1;
}

.kpi-card-bg {
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.kpi-content {
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 1;
  height: 100%;
}

.kpi-title {
  flex-shrink: 0;
  font-family: MicrosoftYaHei-Bold;
  color: #303133;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.kpi-value {
  flex: 1;
  display: flex;
  align-items: center;
}

.kpi-title {
  font-family: MicrosoftYaHei-Bold;
  color: #303133;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

[theme-mode='dark'] .kpi-title {
  color: var(--color-text-primary);
}

.kpi-value {
  flex: 1;
  display: flex;
  align-items: center;
}

.title-bar {
  width: 3px;
  height: 12px;
  background: linear-gradient(180deg, #165dff 0%, #69b1ff 100%);
  border-radius: 2px;
}

.kpi-number {
  font-size: 36px;
  font-weight: 700;
  color: #333;
  line-height: 1;
  letter-spacing: -1px;
}

[theme-mode='dark'] .kpi-number {
  color: var(--color-text-primary);
}

.kpi-unit {
  font-size: 14px;
  color: #666;
  margin-left: 2px;
}

[theme-mode='dark'] .kpi-unit {
  color: var(--color-text-regular);
}

.oee-section {
  height: 320px;
  flex-shrink: 0;
  border-radius: 8px;
  background: linear-gradient(
    180deg,
    rgba(221, 238, 255, 0.61) 0%,
    rgba(230, 242, 255, 0.5) 46.77%,
    rgba(230, 242, 255, 0.2) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.06);
  padding: 16px;
}

[theme-mode='dark'] .oee-section {
  background: linear-gradient(180deg, rgba(33, 41, 56, 0.65) 0%, rgba(33, 41, 56, 0.85) 100%);
  border-color: var(--color-black-15);
}

.section-header {
  margin-bottom: 12px;
}

.section-title-text {
  font-family: MicrosoftYaHei-Bold;
  color: #303133;
  font-weight: 700;
  font-size: 14px;
}

[theme-mode='dark'] .section-title-text {
  color: var(--color-text-primary);
}

.oee-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.oee-card {
  border-radius: 8px;
  padding: 16px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
  min-height: 120px;
  height: 236px;
  display: flex;
  flex-direction: column;
  box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.06);
}

.oee-card-bg {
  /* background-size: cover; */
  background-position: center;
  background-repeat: no-repeat;
}

.oee-card:hover {
  /* box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); */
}

.oee-header {
  flex-shrink: 0;
  margin-bottom: 16px;
}

.oee-process-name {
  font-family: MicrosoftYaHei-Bold;
  color: #303133;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

[theme-mode='dark'] .oee-process-name {
  color: var(--color-text-primary);
}

.oee-process-name::before {
  content: '';
  width: 3px;
  height: 12px;
  background: linear-gradient(180deg, #165dff 0%, #69b1ff 100%);
  border-radius: 2px;
}

.oee-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
}

.oee-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.oee-item-single {
  display: flex;
  align-items: center;
}

.oee-label {
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

[theme-mode='dark'] .oee-label {
  color: var(--color-text-regular);
}

.oee-number {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  letter-spacing: -0.5px;
}

[theme-mode='dark'] .oee-number {
  color: #f5f7fa;
}

.oee-unit {
  font-size: 14px;
  color: #666;
  margin-left: 2px;
}

[theme-mode='dark'] .oee-unit {
  color: var(--color-text-regular);
}

.chart-section {
  height: 320px;
  flex-shrink: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  min-width: 800px;
}

.chart-card {
  background: rgba(255, 255, 255, 0.6);
  border-radius: 8px;
  border: 1px solid rgba(217, 217, 217, 0.3);
  padding: 16px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
}

[theme-mode='dark'] .chart-card {
  background: linear-gradient(180deg, rgba(33, 41, 56, 0.65) 0%, rgba(33, 41, 56, 0.85) 100%);
  border-color: var(--color-black-15);
}

.process-ship-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.gauge-section-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.chart-card:hover {
  /* box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); */
  /* border-color: rgba(22, 93, 255, 0.2); */
}

.chart-header {
  flex-shrink: 0;
  margin-bottom: 12px;
}

.chart-title {
  font-family: MicrosoftYaHei-Bold;
  color: #303133;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

[theme-mode='dark'] .chart-title {
  color: var(--color-text-primary);
}

.title-bar {
  width: 3px;
  height: 12px;
  background: linear-gradient(180deg, #165dff 0%, #69b1ff 100%);
  border-radius: 2px;
}

.chart-body {
  flex: 1;
  min-height: 200px;
  position: relative;
}

.chart-container {
  width: 100%;
  height: 100%;
}

.chart-legend {
  display: flex;
  gap: 16px;
  margin-bottom: 8px;
  font-size: 12px;
  color: #666;
  flex-shrink: 0;
  height: 20px;
}

.chart-legend + .chart-container {
  height: calc(100% - 28px);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: MicrosoftYaHei;
  color: #606266;
  font-weight: 400;
  font-size: 12px;
}

[theme-mode='dark'] .legend-item {
  color: var(--color-text-regular);
}

.legend-color {
  display: inline-block;
}

.legend-bar {
  width: 10px;
  height: 6px;
  background: linear-gradient(180deg, rgba(0, 129, 255, 1) 0%, rgba(46, 152, 255, 1) 100%);
  border-radius: 2px;
}

.legend-dot {
  width: 8px;
  height: 8px;
  background: #722ed1;
  border-radius: 50%;
}

.gauge-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 16px;
  align-items: stretch;
  height: 100%;
}

.gauge-divider {
  width: 1px;
  height: 100%;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(217, 217, 217, 0.5) 50%,
    transparent 100%
  );
}

[theme-mode='dark'] .gauge-divider {
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(255, 255, 255, 0.1) 50%,
    transparent 100%
  );
}

.gauge-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}

.chart-header-small {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: 8px;
}

.chart-title-small {
  font-family: MicrosoftYaHei-Bold;
  color: #303133;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

[theme-mode='dark'] .chart-title-small {
  color: var(--color-text-primary);
}

.title-bar-small {
  width: 3px;
  height: 10px;
  background: linear-gradient(180deg, #165dff 0%, #69b1ff 100%);
  border-radius: 2px;
}

.gauge-wrapper {
  position: relative;
  width: 100%;
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
}

.gauge-container {
  width: 100%;
  height: 180px;
}

.plan-target {
  position: absolute;
  /* 第一步：水平居中 */
  left: 50%;
  transform: translateX(-50%);
  /* 第二步：向右固定偏移 20px（你可以改成任意像素） */
  margin-left: 120px;

  /* 原有样式保留 */
  top: 35%;
  text-align: left;
  color: #909399;
  font-size: 12px;
  min-width: 40px;
}

[theme-mode='dark'] .plan-target {
  color: #909399;
}

.target-value {
  display: block;
  font-weight: 700;
}

.target-line {
  display: block;
  width: 150%;
  height: 1px;
  background: #909399;
  margin-top: 4px;
  transform: translateX(-50%);
}

[theme-mode='dark'] .target-line {
  background: #606266;
}

[theme-mode='dark'] .target-value {
  color: var(--color-text-regular);
}
</style>

/**
 * 数据看板业务逻辑
 */
import { ref, reactive, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'

const isDarkMode = () => {
  return document.documentElement.getAttribute('theme-mode') === 'dark'
}

const getChartColors = () => {
  const dark = isDarkMode()
  return {
    axisLine: dark ? '#3d4454' : '#e5e6eb',
    axisLabel: dark ? '#a3aab8' : '#999',
    splitLine: dark ? '#3d4454' : '#f0f0f0',
    detailColor: dark ? 'rgba(255, 255, 255, 0.85)' : '#333',
    titleColor: dark ? 'rgba(255, 255, 255, 0.85)' : '#999',
    progressBg: dark ? '#4b576e' : '#e8e8e8',
  }
}

const isDark = ref(isDarkMode())

export function useDashboardPresenter() {
  const selectedPeriod = ref<'current' | 'last'>('last')
  const selectedMonth = ref('2026-01')

  const kpiData = reactive({
    totalDemand: { value: '67', unit: 'K' },
    deliverySatisfaction: '85',
    capacityUtilization: '90',
    equipmentLoad: '90',
  })

  const oeeData = reactive({
    sputter: { sdDep: { value: 95, unit: '%' }, itoDep: { value: 90, unit: '%' } },
    cvd: { multi: { value: 95, unit: '%' } },
    photo: { value: 90, unit: '%' },
  })

  const processChartRef = ref<HTMLElement | null>(null)
  const wipGaugeChartRef = ref<HTMLElement | null>(null)
  const planGaugeChartRef = ref<HTMLElement | null>(null)

  let processChart: echarts.ECharts | null = null
  let wipGaugeChart: echarts.ECharts | null = null
  let planGaugeChart: echarts.ECharts | null = null

  const processShipData = reactive({
    categories: ['SD-Dep', 'ITO-Dep', 'Multi-Dep', 'Photo'],
    plan: [211, 150, 320, 180],
    actual: [211, 130, 160, 220],
  })

  const planTarget = ref('506 万')

  const handleMonthChange = (value: string) => {
    console.log('月份变化:', value)
  }

  const initCharts = () => {
    const colors = getChartColors()

    if (processChartRef.value) {
      processChart = echarts.init(processChartRef.value)
      processChart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        grid: { left: '40', right: '20', bottom: '30', top: '35', containLabel: true },
        xAxis: {
          type: 'category',
          data: processShipData.categories,
          axisLine: { lineStyle: { color: colors.axisLine } },
          axisLabel: { color: colors.axisLabel, fontSize: 12, margin: 8 },
          axisTick: { show: false },
        },
        yAxis: {
          type: 'value',
          name: '单位：K',
          nameTextStyle: { color: colors.axisLabel, fontSize: 12, padding: [0, 0, 5, 0] },
          nameLocation: 'end',
          nameGap: 10,
          splitLine: { lineStyle: { color: colors.splitLine, type: 'solid' } },
          axisLabel: {
            color: colors.axisLabel,
            fontSize: 12,
            formatter: (value: number) =>
              value >= 1000 ? (value / 1000).toFixed(0) + 'K' : value.toString(),
          },
          axisLine: { show: false },
          axisTick: { show: false },
        },
        series: [
          {
            name: '实际',
            type: 'line',
            smooth: false,
            symbol: 'circle',
            symbolSize: 8,
            itemStyle: { color: '#722ed1', borderColor: '#fff', borderWidth: 1 },
            lineStyle: { color: '#722ed1', width: 2 },
            data: processShipData.actual,
            label: {
              show: true,
              position: 'top',
              color: '#7A45F7',
              fontSize: 12,
              fontWeight: 600,
              formatter: '{c}',
              distance: 4,
            },
          },
          {
            name: '图例',
            type: 'bar',
            barWidth: '30',
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#69b1ff' },
                { offset: 1, color: '#40a9ff' },
              ]),
              borderRadius: [4, 4, 0, 0],
            },
            data: processShipData.plan,
            label: {
              show: false,
            },
          },
        ],
      })
    }

    if (wipGaugeChartRef.value) {
      wipGaugeChart = echarts.init(wipGaugeChartRef.value)
      wipGaugeChart.setOption({
        series: [
          {
            type: 'gauge',
            startAngle: 200,
            endAngle: -20,
            radius: '90%',
            center: ['50%', '50%'],
            progress: {
              show: true,
              width: 20,
              roundCap: true,
              itemStyle: { color: colors.progressBg },
            },
            pointer: { show: false },
            axisLine: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            detail: { show: false },
            title: { show: false },
            data: [{ value: 100 }],
          },
          {
            type: 'gauge',
            startAngle: 200,
            endAngle: -20,
            radius: '90%',
            center: ['50%', '50%'],
            progress: {
              show: true,
              width: 20,
              roundCap: true,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                  { offset: 0, color: '#69b1ff' },
                  { offset: 1, color: '#1677ff' },
                ]),
              },
            },
            pointer: { show: false },
            axisLine: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            detail: {
              show: true,
              fontSize: 24,
              fontWeight: 'bold',
              color: colors.detailColor,
              offsetCenter: [0, '-10%'],
              formatter: '{value}%',
            },
            title: {
              show: true,
              fontSize: 12,
              color: colors.titleColor,
              offsetCenter: [0, '20%'],
            },
            data: [{ value: 85, name: 'WIP 周转率' }],
          },
        ],
      })
    }

    if (planGaugeChartRef.value) {
      planGaugeChart = echarts.init(planGaugeChartRef.value)
      planGaugeChart.setOption({
        series: [
          {
            type: 'gauge',
            startAngle: 200,
            endAngle: -20,
            radius: '90%',
            center: ['50%', '50%'],
            progress: {
              show: true,
              width: 20,
              roundCap: true,
              itemStyle: { color: colors.progressBg },
            },
            pointer: { show: false },
            axisLine: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            detail: { show: false },
            title: { show: false },
            data: [{ value: 100 }],
          },
          {
            type: 'gauge',
            startAngle: 200,
            endAngle: -20,
            radius: '90%',
            center: ['50%', '50%'],
            progress: {
              show: true,
              width: 20,
              roundCap: true,
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                  { offset: 0, color: '#ff9c00' },
                  { offset: 1, color: '#ff7d00' },
                ]),
              },
            },
            pointer: { show: false },
            axisLine: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            detail: {
              show: true,
              fontSize: 24,
              fontWeight: 'bold',
              color: '#ff4d4f',
              offsetCenter: [0, '-10%'],
              formatter: '{value}%',
            },
            title: {
              show: true,
              fontSize: 12,
              color: colors.titleColor,
              offsetCenter: [0, '20%'],
            },
            data: [{ value: 45, name: '实际执行率' }],
          },
        ],
      })
    }
  }

  const refreshData = () => {
    console.log('刷新数据...')
  }

  const handleResize = () => {
    processChart?.resize()
    wipGaugeChart?.resize()
    planGaugeChart?.resize()
  }

  onMounted(() => {
    setTimeout(() => {
      initCharts()
      handleResize()
    }, 100)
    window.addEventListener('resize', handleResize)

    const observer = new MutationObserver(() => {
      isDark.value = isDarkMode()
      initCharts()
      handleResize()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['theme-mode'],
    })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    processChart?.dispose()
    wipGaugeChart?.dispose()
    planGaugeChart?.dispose()
  })

  return {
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
  }
}

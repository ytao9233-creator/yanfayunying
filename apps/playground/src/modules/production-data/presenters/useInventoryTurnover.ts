import { ref, computed, watch, onMounted, reactive } from 'vue'
import { getInventoryTurnover } from '../api'
import { getM0PublishedVrOptions } from '../api/substrate'
import type {
  InventoryTurnoverRow,
  InventoryTurnoverResponse,
  InventoryTurnoverPeriodData,
  KpiTarget,
} from '../types'

type TabName = 'SBU' | 'FACTORY'

/** 指标分组定义（动态年月子列） */
interface MetricGroup {
  key: keyof InventoryTurnoverPeriodData
  label: string
}

/** 不分月的静态指标（折算系数类，各自单列） */
const STATIC_METRICS: MetricGroup[] = [
  { key: 'salesConversionRatio', label: '销售折算系数' },
  { key: 'inventoryConversionRatio', label: '库存折算系数' },
]

/** 按年月动态展开的指标分组 */
const METRIC_GROUPS: MetricGroup[] = [
  { key: 'financeIncomeKsh', label: '财务业绩(Ksh)' },
  { key: 'financeInventoryKsh', label: '财务库存(Ksh)' },
  { key: 'turnoverDaysKsh', label: '库存周转天数(Ksh基准)' },
  { key: 'salesCostMillions', label: '销售成本(百万¥)' },
  { key: 'inventoryAmountMillions', label: '库存金额(百万¥)' },
  { key: 'turnoverDaysAmount', label: '库存周转天数(金额基准)' },
]

/** KPI目标子列定义（静态） */
const KPI_COLUMNS = [
  { key: 'fullYear' as keyof KpiTarget, label: '全年' },
  { key: 'halfYear' as keyof KpiTarget, label: '1H' },
  { key: 'q1' as keyof KpiTarget, label: 'Q1' },
  { key: 'q2' as keyof KpiTarget, label: 'Q2' },
  { key: 'q3' as keyof KpiTarget, label: 'Q3' },
  { key: 'q4' as keyof KpiTarget, label: 'Q4' },
]

/**
 * 库存周转天数 Presenter
 */
export function useInventoryTurnoverPresenter() {
  const loading = ref(false)
  const calculating = ref(false)
  const activeTab = ref<TabName>('SBU')

  const salesPlnVr = ref('')
  const salesPlnVrOptions = ref<string[]>([])

  const startDate = ref('')
  const endDate = ref('')
  const initialized = ref(false)

  const data = ref<InventoryTurnoverResponse | null>(null)

  const periods = computed<string[]>(() => {
    if (data.value?.periods?.length) return data.value.periods
    if (startDate.value && endDate.value) {
      return generatePeriods(startDate.value, endDate.value)
    }
    return []
  })

  const rows = computed<InventoryTurnoverRow[]>(() => data.value?.rows || [])

  const pagination = reactive({
    current: 1,
    pageSize: 20,
    total: 0,
  })

  /** 指标分组 */
  const metricGroups = METRIC_GROUPS
  /** 静态指标（折算系数，不分月） */
  const staticMetrics = STATIC_METRICS
  /** KPI目标子列 */
  const kpiColumns = KPI_COLUMNS

  /**
   * 生成年月列表
   */
  function generatePeriods(start: string, end: string): string[] {
    const result: string[] = []
    const startMatch = start.match(/^(\d{4})-(\d{2})/)
    const endMatch = end.match(/^(\d{4})-(\d{2})/)
    if (!startMatch || !endMatch) return result
    let year = parseInt(startMatch[1], 10)
    let month = parseInt(startMatch[2], 10)
    const endYear = parseInt(endMatch[1], 10)
    const endMonth = parseInt(endMatch[2], 10)
    while (year < endYear || (year === endYear && month <= endMonth)) {
      result.push(`${year}-${String(month).padStart(2, '0')}`)
      month++
      if (month > 12) {
        month = 1
        year++
      }
    }
    return result
  }

  /** 格式化年月显示："2026-07" → "26年7月" */
  const formatPeriod = (p: string): string => {
    const match = p.match(/^\d{2}(\d{2})-(\d{2})$/)
    if (match) return `${match[1]}年${parseInt(match[2], 10)}月`
    return p
  }

  /** 格式化数值 */
  const formatNumber = (val: number | null | undefined): string => {
    if (val === null || val === undefined || val === 0 || Number.isNaN(Number(val))) {
      return '-'
    }
    return Number(val).toLocaleString('zh-CN', { maximumFractionDigits: 3 })
  }

  /**
   * 获取版本下拉选项（与销售收入模块一致，倒序取最新10条）
   */
  const fetchSalesPlnVrOptions = async () => {
    try {
      const list = await getM0PublishedVrOptions()
      salesPlnVrOptions.value = [...(list || [])]
        .filter((v) => v)
        .sort()
        .reverse()
        .slice(0, 10)
      if (salesPlnVrOptions.value.length > 0 && !salesPlnVr.value) {
        salesPlnVr.value = salesPlnVrOptions.value[0]
      }
    } catch (error) {
      console.error('Failed to load sales plan version options:', error)
    }
  }

  /**
   * 查询数据
   */
  const fetchData = async () => {
    if (loading.value) return
    loading.value = true
    try {
      const res = await getInventoryTurnover({
        salesPlnVr: salesPlnVr.value,
        startDate: startDate.value,
        endDate: endDate.value,
        dimension: activeTab.value,
        pageNum: pagination.current,
        pageSize: pagination.pageSize,
      })
      data.value = res
      pagination.total = res.total || 0
    } catch (error) {
      console.error('查询库存周转天数数据失败:', error)
      data.value = null
      pagination.total = 0
    } finally {
      loading.value = false
    }
  }

  /**
   * AI一键核算
   */
  const onAiCalculate = async (): Promise<boolean> => {
    if (!salesPlnVr.value) {
      return false
    }
    calculating.value = true
    try {
      pagination.current = 1
      await fetchData()
      return true
    } catch (error) {
      console.error('查询库存周转天数失败:', error)
      return false
    } finally {
      calculating.value = false
    }
  }

  /**
   * 分页：页码变更
   */
  const handlePageChange = (current: number) => {
    pagination.current = current
    fetchData()
  }

  /**
   * 分页：每页条数变更
   */
  const handlePageSizeChange = (size: number) => {
    pagination.pageSize = size
    pagination.current = 1
    fetchData()
  }

  /**
   * 监听 Tab 切换：重置分页并重新加载
   */
  watch(activeTab, () => {
    if (!initialized.value) return
    pagination.current = 1
    fetchData()
  })

  /**
   * 监听筛选条件变更：重置分页并重新加载
   * 需求：修改顶部筛选条件（版本、时间），触发重新加载表格数据
   */
  watch([salesPlnVr, startDate, endDate], () => {
    if (!initialized.value) return
    pagination.current = 1
    fetchData()
  })

  onMounted(async () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    startDate.value = `${year}-${String(month).padStart(2, '0')}`
    let endMonth = month + 3
    if (month === 8) {
      endMonth = 12
    }
    let endYear = year
    if (endMonth > 12) {
      endYear = year + 1
      endMonth -= 12
    }
    endDate.value = `${endYear}-${String(endMonth).padStart(2, '0')}`
    await fetchSalesPlnVrOptions()
    await fetchData()
    initialized.value = true
  })

  return {
    loading,
    calculating,
    activeTab,
    salesPlnVr,
    salesPlnVrOptions,
    startDate,
    endDate,
    periods,
    rows,
    pagination,
    metricGroups,
    staticMetrics,
    kpiColumns,
    fetchData,
    onAiCalculate,
    handlePageChange,
    handlePageSizeChange,
    formatPeriod,
    formatNumber,
  }
}

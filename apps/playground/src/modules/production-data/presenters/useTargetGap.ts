import { ref, computed, onMounted } from 'vue'
import { getTargetGap } from '../api'
import { getM0PublishedVrOptions } from '../api/substrate'
import type { TargetGapResponse } from '../types'

/**
 * 目标GAP审视 Presenter
 */
export function useTargetGapPresenter() {
  const loading = ref(false)
  const data = ref<TargetGapResponse | null>(null)
  const searchForm = ref({
    year: new Date().getFullYear(),
    quarter: Math.ceil((new Date().getMonth() + 1) / 3),
  })
  const salesPlnVr = ref('')
  const salesPlnVrOptions = ref<string[]>([])

  const yearOptions = computed(() => {
    const currentYear = new Date().getFullYear()
    const years: { label: string; value: number }[] = []
    for (let y = currentYear - 2; y <= currentYear + 1; y++) {
      years.push({ label: `${y}年`, value: y })
    }
    return years
  })

  const quarterOptions = [
    { label: 'Q1', value: 1 },
    { label: 'Q2', value: 2 },
    { label: 'Q3', value: 3 },
    { label: 'Q4', value: 4 },
  ]

  /** 默认时间段（基于当前年/季度计算，数据加载前用于显示表头） */
  const defaultPeriods = computed<string[]>(() => {
    const year = searchForm.value.year
    const q = searchForm.value.quarter
    const startMonth = (q - 1) * 3 + 1
    return [`${year}Q${q}`, `${startMonth}月`, `${startMonth + 1}月`, `${startMonth + 2}月`]
  })

  /** periods：后端有数据用后端的，否则用默认 */
  const periods = computed<string[]>(() =>
    data.value?.periods?.length ? data.value.periods : defaultPeriods.value
  )

  const rows = computed(() => data.value?.rows || [])

  /** 收集所有时间段 */
  const allPeriods = computed(() => {
    if (!data.value) return []
    return data.value.periods
  })

  const fetchData = async () => {
    if (loading.value) return // 防止并发重复调用
    loading.value = true
    try {
      const res = await getTargetGap(searchForm.value.year, searchForm.value.quarter)
      data.value = res
    } catch (error) {
      console.error('查询目标GAP数据失败:', error)
      data.value = null
    } finally {
      loading.value = false
    }
  }

  /** 格式化数值 */
  const formatNumber = (val: number | null | undefined): string => {
    if (val === null || val === undefined || val === 0 || Number.isNaN(val)) return '-'
    return Number(val).toLocaleString('zh-CN', { maximumFractionDigits: 3 })
  }

  /** 格式化百分比 */
  const formatRate = (val: number | null | undefined): string => {
    if (val === null || val === undefined || Number.isNaN(val)) return '-'
    return Number(val).toFixed(2) + '%'
  }

  /**
   * 从版本号解析年月（如 "202601A1" → { year: 2026, month: 1 }）
   */
  const parseVersionMonth = (vr: string): { year: number; month: number } | null => {
    if (!vr || vr.length < 6) return null
    const year = parseInt(vr.slice(0, 4), 10)
    const month = parseInt(vr.slice(4, 6), 10)
    if (isNaN(year) || isNaN(month) || month < 1 || month > 12) return null
    return { year, month }
  }

  /**
   * 版本切换联动：根据版本号年月自动设置年份+季度
   */
  const onVersionChange = () => {
    const parsed = parseVersionMonth(salesPlnVr.value)
    if (parsed) {
      searchForm.value.year = parsed.year
      searchForm.value.quarter = Math.ceil(parsed.month / 3)
    }
  }

  /** 获取版本下拉选项（与销售收入模块一致，倒序取最新10条） */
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
        onVersionChange()
      }
    } catch (error) {
      console.error('Failed to load version options:', error)
    }
  }

  onMounted(async () => {
    await fetchSalesPlnVrOptions()
    fetchData()
  })

  return {
    loading,
    data,
    searchForm,
    salesPlnVr,
    salesPlnVrOptions,
    yearOptions,
    quarterOptions,
    periods,
    rows,
    allPeriods,
    fetchData,
    formatNumber,
    formatRate,
    fetchSalesPlnVrOptions,
    onVersionChange,
  }
}

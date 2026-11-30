import { ref, computed, onMounted } from 'vue'
import { getIncomeSubstrate } from '../api'
import {
  getSalesPlnVrOptions as _getSalesPlnVrOptions,
  getM0PublishedVrOptions,
} from '../api/substrate'
import type { IncomeSubstrateData, IncomeSubstrateRow } from '../types'

/**
 * 指标列定义
 */
export interface MetricColumn {
  key: string
  label: string
}

/**
 * 二级维度组定义
 */
export interface MetricGroup {
  /** 组标签，如 "S&OP计划" */
  label: string
  /** 组内叶子列 */
  columns: MetricColumn[]
}

/**
 * 期间列定义
 */
export interface PeriodColumn {
  /** 原始 key，如 "26Q3"、"2607" */
  key: string
  /** 展示标签，如 "Q3"、"7月" */
  label: string
  /** 该期间所有SBU是否仅SOP */
  isOnlySop: boolean
}

/** 完整三组指标（7列） */
const FULL_METRIC_GROUPS: MetricGroup[] = [
  {
    label: 'S&OP计划',
    columns: [
      { key: 'sopIncomeMillions', label: '收入(百万)' },
      { key: 'sopSubstrateKsh', label: '基板(Ksh)' },
    ],
  },
  {
    label: '财务预测',
    columns: [
      { key: 'financeIncomeMillions', label: '收入(百万)' },
      { key: 'financeSubstrateKshExcludeBidding', label: '基板(Ksh)-剔除竞价' },
      { key: 'financeRevenuePerSubstrateYuanPerSh', label: '单基板收入(￥/sh)' },
    ],
  },
  {
    label: 'bal',
    columns: [
      { key: 'balIncomeMillions', label: '收入(百万)' },
      { key: 'balSubstrateKsh', label: '基板(Ksh)' },
    ],
  },
]

/** SOP-only 一组（2列） */
const SOP_ONLY_GROUPS: MetricGroup[] = [
  {
    label: 'S&OP计划',
    columns: [
      { key: 'sopIncomeMillions', label: '收入(百万)' },
      { key: 'sopSubstrateKsh', label: '基板(Ksh)' },
    ],
  },
]

/** 求和辅助 */
function sumNum(a: string | null | undefined, b: string | null | undefined): number {
  return (Number(a) || 0) + (Number(b) || 0)
}

/** 模块级标志：防止组件多次挂载时重复请求API */
let _fetchInProgress = false
let _lastFetchedVersion = ''

/** 模块级共享状态：所有组件实例共享同一份数据，避免多实例挂载时数据丢失 */
const _loading = ref(false)
const _data = ref<IncomeSubstrateData | null>(null)
const _updateTime = ref('')
const _version = ref('')
const _versionOptions = ref<string[]>([])
const _expandedGroups = ref<Record<string, boolean>>({})

/**
 * 审视指标（销售收入）presenter
 */
export function useIncomeSubstratePresenter() {
  // 使用模块级共享状态
  const loading = _loading
  const data = _data
  const updateTime = _updateTime
  const version = _version
  const versionOptions = _versionOptions
  const expandedGroups = _expandedGroups

  const toggleGroupExpand = (group: string) => {
    expandedGroups.value = { ...expandedGroups.value, [group]: !expandedGroups.value[group] }
  }

  const isGroupExpanded = (group: string) => expandedGroups.value[group] ?? true

  /** SBU名称列表 */
  const sbuNames = computed<string[]>(() => {
    if (!data.value) return []
    return Object.keys(data.value)
  })

  /** 数据映射：sbu -> dt -> row */
  const dataMap = computed<Record<string, Record<string, IncomeSubstrateRow>>>(() => {
    const map: Record<string, Record<string, IncomeSubstrateRow>> = {}
    if (!data.value) return map
    for (const [sbu, rows] of Object.entries(data.value)) {
      map[sbu] = {}
      for (const row of rows) {
        map[sbu][row.dt] = row
      }
    }
    return map
  })

  /** 期间列表（当前月所在季度的季度+3个月度） */
  const periods = computed<PeriodColumn[]>(() => {
    if (!data.value || sbuNames.value.length === 0) return []
    const firstSbu = sbuNames.value[0]
    const rows = data.value[firstSbu] || []

    // 从版本号推断当前月所在季度（如 202607W3M0 → 月份07 → Q3 → 26Q3）
    const vr = version.value || ''
    const vrMonthMatch = vr.match(/^(\d{4})(\d{2})/)
    let currentQuarterKey: string | null = null
    let currentQuarterMonths: string[] = []
    if (vrMonthMatch) {
      const yy = vrMonthMatch[1].substring(2, 4)
      const month = parseInt(vrMonthMatch[2], 10)
      const q = Math.ceil(month / 3)
      currentQuarterKey = `${yy}Q${q}`
      const startMonth = (q - 1) * 3 + 1
      for (let m = startMonth; m < startMonth + 3; m++) {
        currentQuarterMonths.push(`${yy}${String(m).padStart(2, '0')}`)
      }
    }

    const parsed = rows
      .map((row) => {
        const dt = row.dt
        const quarterMatch = dt.match(/^(\d{2})Q(\d)$/)
        if (quarterMatch) {
          return {
            key: dt,
            label: `Q${quarterMatch[2]}`,
            sortPriority: 0,
            sortIndex: parseInt(quarterMatch[1] + quarterMatch[2], 10),
            isOnlySop: false,
          }
        }
        const monthMatch = dt.match(/^(\d{2})(\d{2})$/)
        if (monthMatch) {
          const monthNum = parseInt(monthMatch[2], 10)
          return {
            key: dt,
            label: `${monthNum}月`,
            sortPriority: 1,
            sortIndex: parseInt(monthMatch[1] + monthMatch[2], 10),
            isOnlySop: false,
          }
        }
        return null
      })
      .filter((p): p is NonNullable<typeof p> => p !== null)

    // 筛选：仅保留当前季度的季度行 + 该季度3个月度行
    let filtered = parsed
    if (currentQuarterKey) {
      const keepKeys = new Set([currentQuarterKey, ...currentQuarterMonths])
      filtered = parsed.filter((p) => keepKeys.has(p.key))
    }

    filtered.sort((a, b) => {
      if (a.sortPriority !== b.sortPriority) return a.sortPriority - b.sortPriority
      return a.sortIndex - b.sortIndex
    })

    for (const p of filtered) {
      let allOnlySop = true
      for (const sbu of sbuNames.value) {
        const row = dataMap.value[sbu]?.[p.key]
        if (!row || row.onlySop !== true) {
          allOnlySop = false
          break
        }
      }
      p.isOnlySop = allOnlySop
    }

    return filtered
  })

  /** 完整三组指标列 */
  const fullMetricGroups = FULL_METRIC_GROUPS
  /** SOP-only 一组指标列 */
  const sopOnlyGroups = SOP_ONLY_GROUPS

  /** 基板类指标 key 集合（需要 /1000 四舍五入） */
  const SUBSTRATE_METRIC_KEYS = new Set([
    'sopSubstrateKsh',
    'financeSubstrateKshExcludeBidding',
    'balSubstrateKsh',
  ])

  /** 收入类指标 key 集合（元 → 百万，/1000000 四舍五入） */
  const INCOME_METRIC_KEYS = new Set([
    'sopIncomeMillions',
    'financeIncomeMillions',
    'balIncomeMillions',
  ])

  /** 将基板值 /1000 四舍五入 */
  const convertSubstrateToKsh = (val: string | null): string | null => {
    if (val == null) return null
    const n = Number(val)
    if (Number.isNaN(n)) return val
    return Math.round(n / 1000).toString()
  }

  /** 将收入值 元→百万（/1000000 四舍五入） */
  const convertIncomeToMillions = (val: string | null): string | null => {
    if (val == null) return null
    const n = Number(val)
    if (Number.isNaN(n)) return val
    return Math.round(n / 1000000).toString()
  }

  /**
   * 获取某SBU某期间的某指标值
   */
  const getCellValue = (sbu: string, dt: string, metricKey: string): string | null => {
    const row = dataMap.value[sbu]?.[dt]
    if (!row) return null
    const raw = (row[metricKey as keyof IncomeSubstrateRow] as string | null) ?? null
    if (SUBSTRATE_METRIC_KEYS.has(metricKey)) return convertSubstrateToKsh(raw)
    if (INCOME_METRIC_KEYS.has(metricKey)) return convertIncomeToMillions(raw)
    return raw
  }

  /**
   * 汇总行：对多个叶子 SBU 的某指标求和
   * 派生指标（单基板收入、bal）重新计算
   */
  const getSumCellValue = (leafSbus: string[], dt: string, metricKey: string): string | null => {
    // 派生指标需要用原始值重新计算
    if (metricKey === 'financeRevenuePerSubstrateYuanPerSh') {
      const finIncome = getSumRawValue(leafSbus, dt, 'financeIncomeMillions')
      const finSubstrate = getSumRawValue(leafSbus, dt, 'financeSubstrateKshExcludeBidding')
      if (finIncome != null && finSubstrate != null && Number(finSubstrate) !== 0) {
        return (Number(finIncome) / Number(finSubstrate)).toFixed(2)
      }
      return null
    }
    if (metricKey === 'balSubstrateKsh') {
      const sopSubstrate = getSumRawValue(leafSbus, dt, 'sopSubstrateKsh')
      const finSubstrate = getSumRawValue(leafSbus, dt, 'financeSubstrateKshExcludeBidding')
      if (sopSubstrate != null && finSubstrate != null) {
        return convertSubstrateToKsh((Number(sopSubstrate) - Number(finSubstrate)).toFixed(2))
      }
      return null
    }
    if (metricKey === 'balIncomeMillions') {
      const balSubstrate = getSumRawValue(leafSbus, dt, 'balSubstrateKsh')
      const perSubstrate = getSumCellValue(leafSbus, dt, 'financeRevenuePerSubstrateYuanPerSh')
      if (balSubstrate != null && perSubstrate != null) {
        return convertIncomeToMillions((Number(balSubstrate) * Number(perSubstrate)).toFixed(2))
      }
      return null
    }

    // 非派生指标：原始值求和后转换
    const rawSum = getSumRawValue(leafSbus, dt, metricKey)
    if (rawSum == null) return null
    if (SUBSTRATE_METRIC_KEYS.has(metricKey)) return convertSubstrateToKsh(rawSum)
    if (INCOME_METRIC_KEYS.has(metricKey)) return convertIncomeToMillions(rawSum)
    return rawSum
  }

  /** 原始值求和（不转换，用于派生指标计算） */
  const getSumRawValue = (leafSbus: string[], dt: string, metricKey: string): string | null => {
    let sum = 0
    let hasData = false
    for (const sbu of leafSbus) {
      const row = dataMap.value[sbu]?.[dt]
      if (row && row[metricKey as keyof IncomeSubstrateRow] != null) {
        sum = sumNum(sum, row[metricKey as keyof IncomeSubstrateRow] as string)
        hasData = true
      }
    }
    if (!hasData) return null
    return sum.toFixed(2)
  }

  /**
   * 格式化数值：null/undefined 显示 "—"，其余原样显示
   */
  const formatValue = (v: string | null | undefined): string => {
    if (v === undefined || v === null || v === '') return '—'
    return v
  }

  /**
   * 获取数据
   */
  const fetchData = async () => {
    if (!version.value) return
    // 模块级守卫：防止组件多次挂载时重复请求
    if (_fetchInProgress) return
    if (_lastFetchedVersion === version.value && data.value) return
    _fetchInProgress = true
    loading.value = true
    try {
      const result = await getIncomeSubstrate({ vr: version.value })
      data.value = result
      _lastFetchedVersion = version.value
      updateTime.value = new Date()
        .toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
        .replace(/\//g, '.')
        .replace(/,/, '-')
    } catch (error) {
      console.error('Failed to load income substrate data:', error)
      data.value = null
    } finally {
      _fetchInProgress = false
      loading.value = false
    }
  }

  /**
   * 刷新（用户手动触发，强制重新请求）
   */
  const refresh = () => {
    _lastFetchedVersion = '' // 清除缓存标记，允许重新请求
    fetchData()
  }

  const fetchVersionOptions = async () => {
    try {
      const options = await getM0PublishedVrOptions()
      versionOptions.value = options || []
      if (versionOptions.value.length > 0 && !version.value) {
        version.value = versionOptions.value[0]
      }
    } catch (error) {
      console.error('Failed to load version options:', error)
    }
  }

  onMounted(async () => {
    await fetchVersionOptions()
    if (version.value) {
      fetchData()
    }
  })

  return {
    loading,
    data,
    updateTime,
    version,
    versionOptions,
    sbuNames,
    periods,
    fullMetricGroups,
    sopOnlyGroups,
    expandedGroups,
    toggleGroupExpand,
    isGroupExpanded,
    getCellValue,
    getSumCellValue,
    formatValue,
    fetchData,
    refresh,
    fetchVersionOptions,
  }
}

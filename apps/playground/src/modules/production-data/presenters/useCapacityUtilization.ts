import { ref, onMounted } from 'vue'
import { getCapacityUtilization, getCapacityVersions } from '../api'
import type { CapacityUtilRow, CapacityUtilGroup } from '../types'

/**
 * 月份列定义
 */
interface MonthColumn {
  /** 原始月份 key，如 "202601A1" */
  key: string
  /** 展示标题，如 "2026-01 A1" */
  label: string
}

/**
 * 分组数据（用于渲染分组行 + 子行）
 */
interface GroupBlock {
  groupName: string
  /** 汇总行（lineName === groupName 的行） */
  summaryRow: CapacityUtilRow | null
  /** 子产线行 */
  detailRows: CapacityUtilRow[]
  /** 可展开子行的父行（B1/B10），key=parentLineName, value=子行列表 */
  expandableParents: Map<string, CapacityUtilRow[]>
}

/**
 * 稼动率报表 presenter
 */
export function useCapacityUtilizationPresenter() {
  const loading = ref(false)
  const version = ref('')
  const versions = ref<string[]>([])
  const startMonth = ref('')
  const endMonth = ref('')
  const months = ref<MonthColumn[]>([])
  const groups = ref<CapacityUtilGroup[]>([])
  const rows = ref<CapacityUtilRow[]>([])
  const groupBlocks = ref<GroupBlock[]>([])
  const updateTime = ref('')

  /**
   * 父产线 → 子产线映射（B1-LCD/B1-EPD 收在 B1 下，B10-LCD/B10-EPD 收在 B10 下）
   */
  const PARENT_CHILD_MAP: Record<string, string[]> = {
    B1: ['B1-LCD', 'B1-EPD'],
    B10: ['B10-LCD', 'B10-EPD'],
  }

  /**
   * 将月份 key 格式化为展示标签
   * "202601A1" → "2026-01 A1"
   */
  const formatMonthLabel = (key: string): string => {
    if (!key || key.length < 6) return key
    const year = key.slice(0, 4)
    const month = key.slice(4, 6)
    const suffix = key.slice(6)
    return `${year}-${month}${suffix ? ' ' + suffix : ''}`
  }

  /**
   * 根据接口返回的 groups 和 rows，构建分组块
   * B1-LCD/B1-EPD 作为 B1 的子行，B10-LCD/B10-EPD 作为 B10 的子行
   */
  const buildGroupBlocks = (
    groupList: CapacityUtilGroup[],
    rowList: CapacityUtilRow[]
  ): GroupBlock[] => {
    const rowMap = new Map<string, CapacityUtilRow>()
    rowList.forEach((row) => {
      rowMap.set(row.lineName, row)
    })

    // 子行中需要跳过的（已作为可展开父行的子行）
    const childLineNames = new Set<string>()
    Object.values(PARENT_CHILD_MAP).forEach((children) => {
      children.forEach((child) => childLineNames.add(child))
    })

    return groupList.map((group) => {
      const summaryRow = rowMap.get(group.groupName) || null
      const detailRows = group.lines
        .filter((lineName) => lineName !== group.groupName && !childLineNames.has(lineName))
        .map((lineName) => rowMap.get(lineName))
        .filter((row): row is CapacityUtilRow => !!row)

      // 可展开父行 → 子行
      const expandableParents = new Map<string, CapacityUtilRow[]>()
      for (const [parent, children] of Object.entries(PARENT_CHILD_MAP)) {
        const parentRow = rowMap.get(parent)
        if (parentRow) {
          const childRows = children
            .map((child) => rowMap.get(child))
            .filter((row): row is CapacityUtilRow => !!row)
          if (childRows.length > 0) {
            expandableParents.set(parent, childRows)
          }
        }
      }

      return {
        groupName: group.groupName,
        summaryRow,
        detailRows,
        expandableParents,
      }
    })
  }

  /**
   * 从版本号解析月份（如 "202601A1" → { year: 2026, month: 1 }）
   */
  const parseVersionMonth = (vr: string): { year: number; month: number } | null => {
    if (!vr || vr.length < 6) return null
    const year = parseInt(vr.slice(0, 4), 10)
    const month = parseInt(vr.slice(4, 6), 10)
    if (isNaN(year) || isNaN(month) || month < 1 || month > 12) return null
    return { year, month }
  }

  /**
   * 格式化年月为 yyyy-MM
   */
  const formatYearMonth = (year: number, month: number): string => {
    return `${year}-${String(month).padStart(2, '0')}`
  }

  /**
   * 根据版本号计算开始/结束时间默认值
   * 开始 = 版本对应月份
   * 结束 = 版本月份所在季度的下个季度的末月
   *   如版本月=01(Q1) → 下季度Q2末=06
   *   版本月=04(Q2) → 下季度Q3末=09
   *   版本月=07(Q3) → 下季度Q4末=12
   *   版本月=10(Q4) → 下季度Q1末=03（跨年）
   */
  const computeDefaultMonths = (vr: string): { start: string; end: string } | null => {
    const parsed = parseVersionMonth(vr)
    if (!parsed) return null
    const { year, month } = parsed
    const start = formatYearMonth(year, month)

    const quarter = Math.ceil(month / 3)
    const nextQuarter = quarter === 4 ? 1 : quarter + 1
    const nextQuarterEndMonth = nextQuarter * 3
    const nextYear = quarter === 4 ? year + 1 : year
    const end = formatYearMonth(nextYear, nextQuarterEndMonth)

    return { start, end }
  }

  /**
   * 版本切换时更新开始/结束时间默认值
   */
  const onVersionChange = () => {
    const defaults = computeDefaultMonths(version.value)
    if (defaults) {
      startMonth.value = defaults.start
      endMonth.value = defaults.end
    }
  }

  /**
   * 获取版本列表（倒序取最新10条）
   */
  const fetchVersions = async () => {
    try {
      const list = await getCapacityVersions()
      const sorted = [...(list || [])]
        .filter((v) => v)
        .sort()
        .reverse()
        .slice(0, 10)
      versions.value = sorted
      if (sorted.length > 0 && !version.value) {
        version.value = sorted[0]
        onVersionChange()
      }
    } catch (error) {
      console.error('Failed to load versions:', error)
    }
  }

  /**
   * 获取数据
   */
  const fetchData = async () => {
    if (!version.value) return
    if (loading.value) return // 防止并发重复调用
    loading.value = true
    try {
      const params: CapacityUtilParams = {
        version: version.value,
      }
      if (startMonth.value) params.startMonth = startMonth.value
      if (endMonth.value) params.endMonth = endMonth.value
      const data = await getCapacityUtilization(params)
      if (!data) return

      months.value = (data.months || []).map((key) => ({
        key,
        label: formatMonthLabel(key),
      }))
      groups.value = data.groups || []
      rows.value = data.rows || []
      groupBlocks.value = buildGroupBlocks(groups.value, rows.value)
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
      console.error('Failed to load capacity utilization data:', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 刷新
   */
  const refresh = () => {
    fetchData()
  }

  onMounted(async () => {
    await fetchVersions()
    if (version.value) {
      fetchData()
    }
  })

  return {
    loading,
    version,
    versions,
    startMonth,
    endMonth,
    months,
    groups,
    rows,
    groupBlocks,
    updateTime,
    onVersionChange,
    fetchData,
    refresh,
  }
}

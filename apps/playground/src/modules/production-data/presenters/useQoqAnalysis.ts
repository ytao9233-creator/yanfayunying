import { ref, computed, watch, onMounted } from 'vue'
import { getQoqAnalysis } from '../api'
import { getM0PublishedVrOptions } from '../api/substrate'
import type { QoqAnalysisData, QoqDimensionData, QoqDimensionType } from '../types'

/**
 * 环比百分比样式分类
 */
export type QoqTrend = 'up' | 'down' | 'flat' | 'inf'

type TabName = 'SBU' | 'FACTORY' | 'CUSTOMER'

const TAB_DIMENSION_MAP: Record<TabName, QoqDimensionType> = {
  SBU: 'SBU',
  FACTORY: 'FACTORY',
  CUSTOMER: 'CUSTOMER',
}

/** 带层级标记的维度行 */
interface HierarchyDimensionData extends QoqDimensionData {
  __groupName?: string
  __isExpandable?: boolean
  __childNames?: string[]
}

/**
 * SBU 层级定义（与后端 SBUEnum.getChild 一致）
 */
const SBU_HIERARCHY: Array<{ group: string; children: string[] }> = [
  { group: '小尺寸', children: ['MSCP', 'C', 'F1', '低功耗', 'MDS'] },
  { group: 'IT', children: ['TPC', 'NB', 'MNT', '车载'] },
  { group: '中大', children: ['TV', 'IoT应用终端'] },
  { group: '其他', children: ['Sensor', '3D显示特战队', 'A1项目保障', 'VC战队'] },
]

const SBU_LEAF_ORDER: string[] = SBU_HIERARCHY.flatMap((g) => g.children)

/**
 * 工厂层级定义（与后端 FactorySortOrder 一致）
 */
const FACTORY_HIERARCHY: Array<{ group: string; children: string[] }> = [
  { group: 'G6及以下', children: ['B1', 'B1-LCD', 'B1-EPD', 'B2', 'B3', 'B6', 'B20'] },
  { group: 'G8.5&8.6', children: ['B4', 'B5', 'B8', 'B10', 'B10-LCD', 'B10-EPD', 'B18', 'B19'] },
  { group: 'G10.5', children: ['B9', 'B17'] },
  { group: '其他', children: ['BIOT'] },
]

const FACTORY_PARENT_CHILD_MAP: Record<string, string[]> = {
  B1: ['B1-LCD', 'B1-EPD'],
  B10: ['B10-LCD', 'B10-EPD'],
}

const FACTORY_LEAF_ORDER: string[] = FACTORY_HIERARCHY.flatMap((g) =>
  g.children.filter((c) => !FACTORY_PARENT_CHILD_MAP[c])
)

const FACTORY_CHILD_NAMES: Set<string> = new Set(Object.values(FACTORY_PARENT_CHILD_MAP).flat())

/**
 * 累加多行得到汇总行（通用，SBU/工厂层级共用）
 */
function sumDimensionRows(
  name: string,
  dimensionType: string,
  rows: QoqDimensionData[]
): HierarchyDimensionData {
  const currentMonths = rows[0]?.currentQuarterMonthData ?? []
  const previousMonths = rows[0]?.previousQuarterMonthData ?? []

  const currentQuarterMonthData = currentMonths.map((_, i) => ({
    month: currentMonths[i].month,
    monthDesc: currentMonths[i].monthDesc,
    value: String(rows.reduce((s, r) => s + Number(r.currentQuarterMonthData[i]?.value ?? 0), 0)),
  }))
  const previousQuarterMonthData = previousMonths.map((_, i) => ({
    month: previousMonths[i].month,
    monthDesc: previousMonths[i].monthDesc,
    value: String(rows.reduce((s, r) => s + Number(r.previousQuarterMonthData[i]?.value ?? 0), 0)),
  }))

  const currentQuarterTotal = String(
    currentQuarterMonthData.reduce((s, d) => s + Number(d.value), 0)
  )
  const previousQuarterTotal = String(
    previousQuarterMonthData.reduce((s, d) => s + Number(d.value), 0)
  )

  const cur = Number(currentQuarterTotal)
  const prev = Number(previousQuarterTotal)
  let quarterQoq = '-'
  if (prev !== 0) {
    quarterQoq = Math.round(((cur - prev) / prev) * 100) + '%'
  } else if (cur !== 0) {
    quarterQoq = '∞'
  }

  return {
    dimensionName: name,
    dimensionType,
    currentQuarterMonthData,
    previousQuarterMonthData,
    currentQuarterTotal,
    previousQuarterTotal,
    quarterQoq,
  } as HierarchyDimensionData
}

/**
 * 构建带层级的 SBU 展示行列表
 */
function buildSbuHierarchyRows(flatList: QoqDimensionData[]): HierarchyDimensionData[] {
  const sbuMap = new Map<string, QoqDimensionData>()
  for (const item of flatList) {
    if (item.dimensionName && item.dimensionName !== 'TTL') {
      sbuMap.set(item.dimensionName, item)
    }
  }

  const result: HierarchyDimensionData[] = []

  const allLeafRows: QoqDimensionData[] = []
  for (const leafName of SBU_LEAF_ORDER) {
    if (sbuMap.has(leafName)) {
      allLeafRows.push(sbuMap.get(leafName)!)
    }
  }

  if (allLeafRows.length > 0) {
    const lcdRow = sumDimensionRows('LCD(G8.5)', 'SBU', allLeafRows)
    lcdRow.isSummary = true
    lcdRow.__groupName = 'LCD(G8.5)'
    result.push(lcdRow)
  }

  for (const group of SBU_HIERARCHY) {
    const groupLeafRows: QoqDimensionData[] = []
    for (const childName of group.children) {
      if (sbuMap.has(childName)) {
        groupLeafRows.push(sbuMap.get(childName)!)
      }
    }
    if (groupLeafRows.length === 0) continue

    const groupRow = sumDimensionRows(group.group, 'SBU', groupLeafRows)
    groupRow.isSummary = true
    groupRow.__groupName = group.group
    result.push(groupRow)

    for (const leaf of groupLeafRows) {
      leaf.isSummary = false
      ;(leaf as HierarchyDimensionData).__groupName = group.group
      result.push(leaf as HierarchyDimensionData)
    }
  }

  return result
}

/**
 * 构建带层级的工厂展示行列表
 */
function buildFactoryHierarchyRows(flatList: QoqDimensionData[]): HierarchyDimensionData[] {
  const factoryMap = new Map<string, QoqDimensionData>()
  for (const item of flatList) {
    if (item.dimensionName && item.dimensionName !== 'TTL') {
      factoryMap.set(item.dimensionName, item)
    }
  }

  const result: HierarchyDimensionData[] = []

  const allFactoryRows: QoqDimensionData[] = []
  for (const leafName of FACTORY_LEAF_ORDER) {
    if (factoryMap.has(leafName)) {
      allFactoryRows.push(factoryMap.get(leafName)!)
    }
  }

  if (allFactoryRows.length > 0) {
    const ttlRow = sumDimensionRows('TTL', 'FACTORY', allFactoryRows)
    ttlRow.isSummary = true
    ttlRow.__groupName = 'TTL'
    result.push(ttlRow)
  }

  for (const group of FACTORY_HIERARCHY) {
    const groupFactoryRows: QoqDimensionData[] = []
    for (const childName of group.children) {
      if (FACTORY_CHILD_NAMES.has(childName)) continue
      if (factoryMap.has(childName)) {
        groupFactoryRows.push(factoryMap.get(childName)!)
      }
    }
    if (groupFactoryRows.length === 0) continue

    const groupRow = sumDimensionRows(group.group, 'FACTORY', groupFactoryRows)
    groupRow.isSummary = true
    groupRow.__groupName = group.group
    result.push(groupRow)

    for (const factory of groupFactoryRows) {
      const factoryName = factory.dimensionName
      const isExpandable = !!FACTORY_PARENT_CHILD_MAP[factoryName]
      factory.isSummary = false
      ;(factory as HierarchyDimensionData).__groupName = group.group
      ;(factory as HierarchyDimensionData).__isExpandable = isExpandable
      if (isExpandable) {
        ;(factory as HierarchyDimensionData).__childNames = FACTORY_PARENT_CHILD_MAP[factoryName]
      }
      result.push(factory as HierarchyDimensionData)
    }
  }

  return result
}

/**
 * 环比分析报表 presenter
 */
export function useQoqAnalysisPresenter() {
  const loading = ref(false)
  const updateTime = ref('')

  const activeTab = ref<TabName>('SBU')
  const year = ref<number>(new Date().getFullYear())
  const quarter = ref<1 | 2 | 3 | 4>((Math.floor(new Date().getMonth() / 3) + 1) as 1 | 2 | 3 | 4)
  const salesPlnVr = ref('')
  const salesPlnVrOptions = ref<string[]>([])

  /** 分组展开状态：key=分组名，value=是否展开（默认展开） */
  const expandedGroups = ref<Record<string, boolean>>({})

  /** 工厂父行展开状态：key=父工厂名(B1/B10)，value=是否展开（默认收起） */
  const expandedFactories = ref<Record<string, boolean>>({})

  const toggleGroupExpand = (group: string) => {
    expandedGroups.value = { ...expandedGroups.value, [group]: !expandedGroups.value[group] }
  }

  const isGroupExpanded = (group: string) => expandedGroups.value[group] ?? true

  const toggleFactoryExpand = (factory: string) => {
    expandedFactories.value = {
      ...expandedFactories.value,
      [factory]: !expandedFactories.value[factory],
    }
  }

  const isFactoryExpanded = (factory: string) => expandedFactories.value[factory] ?? false

  const tabData = ref<Record<TabName, QoqAnalysisData | null>>({
    SBU: null,
    FACTORY: null,
    CUSTOMER: null,
  })

  const data = computed(() => tabData.value[activeTab.value])

  const currentPeriod = computed(() => data.value?.currentPeriod ?? null)
  const previousPeriod = computed(() => data.value?.previousPeriod ?? null)

  const sortedDimensionList = computed<QoqDimensionData[]>(() => {
    const rawList = data.value?.dimensionDataList ?? []

    if (activeTab.value === 'SBU') {
      return buildSbuHierarchyRows(rawList)
    }

    if (activeTab.value === 'FACTORY') {
      return buildFactoryHierarchyRows(rawList)
    }

    // 客户维度：按后端 sortOrder 排序
    const list = [...rawList]
    list.sort((a, b) => {
      const sa = a.sortOrder ?? Number.MAX_SAFE_INTEGER
      const sb = b.sortOrder ?? Number.MAX_SAFE_INTEGER
      return sa - sb
    })
    return list
  })

  const formatValue = (v: string | null | undefined): string => {
    if (v === undefined || v === null || v === '') return '-'
    const n = Number(v)
    if (isNaN(n)) return v
    if (n === 0) return '0'
    return n.toLocaleString('zh-CN')
  }

  const isZero = (v: string | null | undefined): boolean => {
    if (v === undefined || v === null) return true
    return Number(v) === 0
  }

  const getQoqTrend = (str: string | null | undefined): QoqTrend => {
    if (!str || str === '-' || str === '--') return 'flat'
    if (str === '∞') return 'inf'
    const num = parseFloat(str)
    if (isNaN(num)) return 'flat'
    if (num > 0) return 'up'
    if (num < 0) return 'down'
    return 'flat'
  }

  const fetchDataByTab = async (tab: TabName) => {
    if (!salesPlnVr.value) return
    if (loading.value) return // 防止并发重复调用
    loading.value = true
    try {
      const dimensionType = TAB_DIMENSION_MAP[tab]
      const result = await getQoqAnalysis({
        dimensionType,
        year: year.value,
        quarter: quarter.value,
        includeTotal: false,
        salesPlnVr: salesPlnVr.value,
      })
      if (result && result.dimensionDataList && result.dimensionDataList.length > 0) {
        tabData.value[tab] = result
      } else {
        tabData.value[tab] = null
      }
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
      console.error('Failed to load qoq analysis data:', error)
      tabData.value[tab] = null
    } finally {
      loading.value = false
    }
  }

  const fetchData = async () => {
    tabData.value = { SBU: null, FACTORY: null, CUSTOMER: null }
    await fetchDataByTab(activeTab.value)
  }

  const refresh = () => {
    fetchDataByTab(activeTab.value)
  }

  const fetchSalesPlnVrOptions = async () => {
    try {
      const options = await getM0PublishedVrOptions()
      salesPlnVrOptions.value = options || []
      if (salesPlnVrOptions.value.length > 0 && !salesPlnVr.value) {
        salesPlnVr.value = salesPlnVrOptions.value[0]
      }
    } catch (error) {
      console.error('Failed to load sales plan version options:', error)
    }
  }

  watch(activeTab, (tab) => {
    if (!loading.value && salesPlnVr.value && tabData.value[tab] === null) {
      fetchDataByTab(tab)
    }
  })

  onMounted(async () => {
    await fetchSalesPlnVrOptions()
    if (salesPlnVr.value) {
      fetchDataByTab('SBU')
    }
  })

  return {
    loading,
    updateTime,
    activeTab,
    year,
    quarter,
    salesPlnVr,
    salesPlnVrOptions,
    currentPeriod,
    previousPeriod,
    sortedDimensionList,
    toggleGroupExpand,
    isGroupExpanded,
    toggleFactoryExpand,
    isFactoryExpanded,
    formatValue,
    isZero,
    getQoqTrend,
    fetchData,
    refresh,
    fetchSalesPlnVrOptions,
  }
}

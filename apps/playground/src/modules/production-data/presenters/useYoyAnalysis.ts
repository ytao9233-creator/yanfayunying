import { ref, computed, watch, onMounted } from 'vue'
import { getYoyAnalysis } from '../api'
import { getM0PublishedVrOptions } from '../api/substrate'
import type { YoyAnalysisData, YoyDimensionData, DimensionType } from '../types'

export type YoyTrend = 'up' | 'down' | 'flat' | 'inf'

/** 带层级标记的维度行（用于 SBU/工厂 层级展开/收起） */
interface HierarchyDimensionData extends YoyDimensionData {
  __groupName?: string
  __isExpandable?: boolean
  __childNames?: string[]
}

type TabName = 'SBU' | 'FACTORY' | 'CUSTOMER'

const TAB_DIMENSION_MAP: Record<TabName, DimensionType> = {
  SBU: 'SBU',
  FACTORY: 'FACTORY',
  CUSTOMER: 'CUSTOMER',
}

/**
 * SBU 层级定义（与后端 SBUEnum.getChild 一致）
 * LCD(G8.5) 为顶级汇总，下分4个分类，每个分类包含若干 SBU
 */
const SBU_HIERARCHY: Array<{ group: string; children: string[] }> = [
  { group: '小尺寸', children: ['MSCP', 'C', 'F1', '低功耗', 'MDS'] },
  { group: 'IT', children: ['TPC', 'NB', 'MNT', '车载'] },
  { group: '中大', children: ['TV', 'IoT应用终端'] },
  { group: '其他', children: ['Sensor', '3D显示特战队', 'A1项目保障', 'VC战队'] },
]

/** SBU 展示顺序：先叶子 SBU（按 hierarchy 顺序），LCD 汇总行不需要单独算 */
const SBU_LEAF_ORDER: string[] = SBU_HIERARCHY.flatMap((g) => g.children)

/**
 * 工厂层级定义（与后端 FactorySortOrder 一致）
 * 按时代线分组：G6及以下 → G8.5&8.6 → G10.5 → 其他
 * B1 和 B10 为可展开父行（下有 -LCD/-EPD 子产线）
 */
const FACTORY_HIERARCHY: Array<{ group: string; children: string[] }> = [
  { group: 'G6及以下', children: ['B1', 'B1-LCD', 'B1-EPD', 'B2', 'B3', 'B6', 'B20'] },
  { group: 'G8.5&8.6', children: ['B4', 'B5', 'B8', 'B10', 'B10-LCD', 'B10-EPD', 'B18', 'B19'] },
  { group: 'G10.5', children: ['B9', 'B17'] },
  { group: '其他', children: ['BIOT'] },
]

/** 可展开父工厂 → 子产线映射 */
const FACTORY_PARENT_CHILD_MAP: Record<string, string[]> = {
  B1: ['B1-LCD', 'B1-EPD'],
  B10: ['B10-LCD', 'B10-EPD'],
}

/** 工厂叶子顺序（排除子产线，它们只在展开时显示） */
const FACTORY_LEAF_ORDER: string[] = FACTORY_HIERARCHY.flatMap((g) =>
  g.children.filter((c) => !FACTORY_PARENT_CHILD_MAP[c])
)

/** 所有子产线名（需要从扁平列表中排除，只在父行展开时显示） */
const FACTORY_CHILD_NAMES: Set<string> = new Set(Object.values(FACTORY_PARENT_CHILD_MAP).flat())

/**
 * 累加多行得到汇总行（通用，SBU/工厂层级共用）
 */
function sumDimensionRows(
  name: string,
  dimensionType: string,
  rows: YoyDimensionData[]
): HierarchyDimensionData {
  const months = rows[0]?.monthYoyList ?? []
  const currentYearMonthData = months.map((_, i) => ({
    month: rows[0].currentYearMonthData[i].month,
    monthDesc: rows[0].currentYearMonthData[i].monthDesc,
    value: rows.reduce((s, r) => s + Number(r.currentYearMonthData[i]?.value ?? 0), 0),
  }))
  const yoyYearMonthData = months.map((_, i) => ({
    month: rows[0].yoyYearMonthData[i].month,
    monthDesc: rows[0].yoyYearMonthData[i].monthDesc,
    value: rows.reduce((s, r) => s + Number(r.yoyYearMonthData[i]?.value ?? 0), 0),
  }))
  const monthYoyList = months.map((_, i) => {
    const cur = currentYearMonthData[i].value
    const yoy = yoyYearMonthData[i].value
    let pct = '-'
    if (yoy !== 0) {
      pct = Math.round(((cur - yoy) / yoy) * 100) + '%'
    } else if (cur !== 0) {
      pct = '∞'
    }
    return {
      month: months[i].month,
      monthDesc: months[i].monthDesc,
      yoyPercentage: pct,
      yoyValue: null,
    }
  })
  const currentQuarterTotal = currentYearMonthData.reduce((s, d) => s + d.value, 0)
  const yoyQuarterTotal = yoyYearMonthData.reduce((s, d) => s + d.value, 0)
  let quarterYoy = '-'
  if (yoyQuarterTotal !== 0) {
    quarterYoy = Math.round(((currentQuarterTotal - yoyQuarterTotal) / yoyQuarterTotal) * 100) + '%'
  } else if (currentQuarterTotal !== 0) {
    quarterYoy = '∞'
  }
  return {
    dimensionName: name,
    dimensionType,
    isSummary: true,
    parentDimension: undefined,
    sortOrder: undefined,
    currentYearMonthData,
    yoyYearMonthData,
    currentQuarterTotal: String(currentQuarterTotal),
    yoyQuarterTotal: String(yoyQuarterTotal),
    monthYoyList,
    quarterYoy,
  } as HierarchyDimensionData
}

/**
 * 构建带层级的 SBU 展示行列表。
 * 后端返回扁平 SBU 行，这里重组成：
 *   LCD(G8.5) 汇总 → 小尺寸(汇总) → MSCP/C/F1/低功耗/MDS → IT(汇总) → TPC/NB/MNT/车载 → 中大(汇总) → TV/IoT → 其他(汇总) → Sensor/3D/A1/VC
 * LCD 汇总行 = 所有叶子 SBU 之和
 * 分组汇总行 = 该组下所有叶子 SBU 之和
 */
function buildSbuHierarchyRows(flatList: YoyDimensionData[]): HierarchyDimensionData[] {
  const sbuMap = new Map<string, YoyDimensionData>()
  for (const item of flatList) {
    if (item.dimensionName && item.dimensionName !== 'TTL') {
      sbuMap.set(item.dimensionName, item)
    }
  }

  const result: HierarchyDimensionData[] = []

  // 收集所有有数据的叶子 SBU
  const allLeafRows: YoyDimensionData[] = []
  for (const leafName of SBU_LEAF_ORDER) {
    if (sbuMap.has(leafName)) {
      allLeafRows.push(sbuMap.get(leafName)!)
    }
  }

  // LCD(G8.5) 汇总行 = 所有叶子之和
  if (allLeafRows.length > 0) {
    const lcdRow = sumDimensionRows('LCD(G8.5)', 'SBU', allLeafRows)
    lcdRow.isSummary = true
    lcdRow.__groupName = 'LCD(G8.5)'
    result.push(lcdRow)
  }

  // 每个分组：汇总行 + 叶子明细行
  for (const group of SBU_HIERARCHY) {
    const groupLeafRows: YoyDimensionData[] = []
    for (const childName of group.children) {
      if (sbuMap.has(childName)) {
        groupLeafRows.push(sbuMap.get(childName)!)
      }
    }
    if (groupLeafRows.length === 0) continue

    // 分组汇总行
    const groupRow = sumDimensionRows(group.group, 'SBU', groupLeafRows)
    groupRow.isSummary = true
    groupRow.__groupName = group.group
    result.push(groupRow)

    // 叶子明细行
    for (const leaf of groupLeafRows) {
      leaf.isSummary = false
      leaf.parentDimension = group.group
      ;(leaf as HierarchyDimensionData).__groupName = group.group
      result.push(leaf)
    }
  }

  return result
}

/**
 * 构建带层级的工厂展示行列表。
 * 后端返回扁平工厂行，这里重组成：
 *   TTL 汇总 → G6及以下(汇总) → B1(可展开) → B2/B3/B6/B20 → G8.5&8.6(汇总) → B4/B5/B8/B10(可展开)/B18/B19 → G10.5(汇总) → B9/B17 → 其他(汇总) → BIOT
 * TTL 汇总行 = 所有工厂之和
 * 分组汇总行 = 该组下所有工厂之和
 * B1/B10 为可展开父行，展开后显示 B1-LCD/B1-EPD / B10-LCD/B10-EPD
 */
function buildFactoryHierarchyRows(flatList: YoyDimensionData[]): HierarchyDimensionData[] {
  const factoryMap = new Map<string, YoyDimensionData>()
  for (const item of flatList) {
    if (item.dimensionName && item.dimensionName !== 'TTL') {
      factoryMap.set(item.dimensionName, item)
    }
  }

  const result: HierarchyDimensionData[] = []

  // 收集所有有数据的工厂行（含可展开父行，排除子产线）
  const allFactoryRows: YoyDimensionData[] = []
  for (const leafName of FACTORY_LEAF_ORDER) {
    if (factoryMap.has(leafName)) {
      allFactoryRows.push(factoryMap.get(leafName)!)
    }
  }

  // TTL 汇总行 = 所有工厂之和
  if (allFactoryRows.length > 0) {
    const ttlRow = sumDimensionRows('TTL', 'FACTORY', allFactoryRows)
    ttlRow.isSummary = true
    ttlRow.__groupName = 'TTL'
    result.push(ttlRow)
  }

  // 每个分组：汇总行 + 工厂明细行
  for (const group of FACTORY_HIERARCHY) {
    // 该分组下的工厂（排除子产线，子产线只在父行展开时显示）
    const groupFactoryRows: YoyDimensionData[] = []
    for (const childName of group.children) {
      if (FACTORY_CHILD_NAMES.has(childName)) continue
      if (factoryMap.has(childName)) {
        groupFactoryRows.push(factoryMap.get(childName)!)
      }
    }
    if (groupFactoryRows.length === 0) continue

    // 分组汇总行
    const groupRow = sumDimensionRows(group.group, 'FACTORY', groupFactoryRows)
    groupRow.isSummary = true
    groupRow.__groupName = group.group
    result.push(groupRow)

    // 工厂明细行
    for (const factory of groupFactoryRows) {
      const factoryName = factory.dimensionName
      const isExpandable = !!FACTORY_PARENT_CHILD_MAP[factoryName]
      factory.isSummary = false
      factory.parentDimension = group.group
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

export function useYoyAnalysisPresenter() {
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

  const tabData = ref<Record<TabName, YoyAnalysisData | null>>({
    SBU: null,
    FACTORY: null,
    CUSTOMER: null,
  })

  const data = computed(() => tabData.value[activeTab.value])

  const currentPeriod = computed(() => data.value?.currentPeriod ?? null)
  const yoyPeriod = computed(() => data.value?.yoyPeriod ?? null)

  /**
   * 排序后的维度行列表。
   * SBU 维度：构建层级结构（LCD→分类→叶子）
   * 工厂/客户维度：按后端 sortOrder 排序
   */
  const sortedDimensionList = computed<YoyDimensionData[]>(() => {
    const rawList = data.value?.dimensionDataList ?? []

    if (activeTab.value === 'SBU') {
      return buildSbuHierarchyRows(rawList)
    }

    if (activeTab.value === 'FACTORY') {
      return buildFactoryHierarchyRows(rawList)
    }

    // 客户维度：直接按后端 sortOrder 排序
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

  const getYoyTrend = (str: string | null | undefined): YoyTrend => {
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
      const result = await getYoyAnalysis({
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
      console.error('Failed to load yoy analysis data:', error)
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
    yoyPeriod,
    sortedDimensionList,
    expandedGroups,
    toggleGroupExpand,
    isGroupExpanded,
    toggleFactoryExpand,
    isFactoryExpanded,
    formatValue,
    isZero,
    getYoyTrend,
    fetchData,
    refresh,
    fetchSalesPlnVrOptions,
  }
}

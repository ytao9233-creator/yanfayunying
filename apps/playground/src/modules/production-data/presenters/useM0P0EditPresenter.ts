/**
 * M0_P0 数据底仓编辑表 Presenter
 * 管理草稿/正式版切换、筛选、发版逻辑
 * 列表展示分组汇总透视数据（16维度字段 + 动态月份列）
 */

import { ref, computed, reactive } from 'vue'
import {
  getDraftSummary,
  getPublishedSummary,
  saveDraft,
  initFromSop,
  publish,
  getVersions,
  getFilterOptions,
} from '../api'
import type {
  M0P0EditSummaryRow,
  M0P0FilterOptionsResponse,
  M0P0VersionVO,
  M0P0EditCellInput,
} from '../types'

/** 16个分组维度字段定义 */
const GROUP_FIELDS: { key: keyof M0P0EditSummaryRow; title: string }[] = [
  { key: 'pdGrpDesc', title: '产品组' },
  { key: 'pdGrpMkSign', title: 'SBU' },
  { key: 'saleGrpCd', title: '销售组编码' },
  { key: 'saleGrpDesc', title: '销售组描述' },
  { key: 'aplTp', title: '应用类型' },
  { key: 'fnshdPdCd', title: '物料' },
  { key: 'aircraftTypeDesc', title: '机型描述' },
  { key: 'companyDesc', title: '工厂' },
  { key: 'cstDesc', title: '客户' },
  { key: 'panelPdLine', title: 'panel产线' },
  { key: 'mktSeg', title: '细分市场' },
  { key: 'realSize', title: '尺寸' },
  { key: 'lcdOledTp', title: 'LCD/OLED' },
  { key: 'pdSt', title: '出货形态' },
  { key: 'glsCutsToss', title: '切数' },
  { key: 'bsnAcgYldLvl', title: '核产等级' },
]

export function useM0P0EditPresenter() {
  const loading = ref(false)
  const saving = ref(false)
  const initing = ref(false)
  const publishing = ref(false)

  const tableData = ref<Record<string, unknown>[]>([])
  const versions = ref<M0P0VersionVO[]>([])
  const currentVersion = ref<string>('draft')
  const isEditMode = ref(false)

  /** 分页状态 */
  const pagination = reactive({
    current: 1,
    pageSize: 20,
    total: 0,
  })

  /** 分页后的表格数据 */
  const pagedTableData = computed(() => {
    const start = (pagination.current - 1) * pagination.pageSize
    const end = start + pagination.pageSize
    return tableData.value.slice(start, end)
  })

  /** 透视后的月份列表（动态列） */
  const months = ref<string[]>([])

  /** 筛选状态 */
  const filterForm = ref({ sbu: '', companyDesc: '', cstDesc: '', editVrNo: '', salesPlnVr: '' })

  /** 已编辑的单元格缓存: key = groupKey||month */
  const editedCells = ref<Map<string, M0P0EditCellInput>>(new Map())

  /** 16个维度字段名（用于构建编辑单元格） */
  const EDIT_FIELD_MAP: { key: keyof M0P0EditSummaryRow; cellKey: keyof M0P0EditCellInput }[] = [
    { key: 'pdGrpDesc', cellKey: 'pdGrpDesc' },
    { key: 'pdGrpMkSign', cellKey: 'pdGrpMkSign' },
    { key: 'saleGrpCd', cellKey: 'saleGrpCd' },
    { key: 'saleGrpDesc', cellKey: 'saleGrpDesc' },
    { key: 'aplTp', cellKey: 'aplTp' },
    { key: 'fnshdPdCd', cellKey: 'fnshdPdCd' },
    { key: 'aircraftTypeDesc', cellKey: 'aircraftTypeDesc' },
    { key: 'companyDesc', cellKey: 'companyDesc' },
    { key: 'cstDesc', cellKey: 'cstDesc' },
    { key: 'panelPdLine', cellKey: 'panelPdLine' },
    { key: 'mktSeg', cellKey: 'mktSeg' },
    { key: 'realSize', cellKey: 'realSize' },
    { key: 'lcdOledTp', cellKey: 'lcdOledTp' },
    { key: 'pdSt', cellKey: 'pdSt' },
    { key: 'glsCutsToss', cellKey: 'glsCutsToss' },
    { key: 'bsnAcgYldLvl', cellKey: 'bsnAcgYldLvl' },
  ]

  /** 记录单元格编辑：从 row[month] 读取当前值 */
  const handleCellEdit = (row: Record<string, unknown>, month: string) => {
    const groupKey = EDIT_FIELD_MAP.map((f) => String(row[f.key] ?? '')).join('||')
    const cellKey = `${groupKey}||${month}`
    const cell: M0P0EditCellInput = {
      dnMonth: month,
      objQty: Number(row[month]) || 0,
    }
    for (const f of EDIT_FIELD_MAP) {
      ;(cell as Record<string, unknown>)[f.cellKey] = row[f.key] as string | null
    }
    editedCells.value.set(cellKey, cell)
  }

  /** 保存编辑 */
  const handleSave = async () => {
    if (editedCells.value.size === 0) return
    saving.value = true
    try {
      const cells = Array.from(editedCells.value.values())
      await saveDraft({ cells })
      editedCells.value.clear()
      isEditMode.value = false
      await fetchDraftSummary()
    } catch (error) {
      console.error('保存失败:', error)
    } finally {
      saving.value = false
    }
  }

  /** 取消编辑，丢弃未保存的修改 */
  const cancelEdit = () => {
    editedCells.value.clear()
    isEditMode.value = false
    fetchDraftSummary()
  }

  /** 进入编辑模式 */
  const enterEditMode = () => {
    editedCells.value.clear()
    isEditMode.value = true
  }

  /** 筛选下拉选项 */
  const filterOptions = ref<M0P0FilterOptionsResponse>({
    sbuOptions: [],
    companyOptions: [],
    cstOptions: [],
    editVrNoOptions: [],
    salesPlnVrOptions: [],
  })

  /** 当前是否查看草稿 */
  const isDraft = computed(() => currentVersion.value === 'draft')

  /** 格式化数值显示 */
  const formatNumber = (val: unknown): string => {
    if (val === null || val === undefined || val === '' || Number.isNaN(Number(val))) {
      return '-'
    }
    return Number(val).toLocaleString('zh-CN', { maximumFractionDigits: 3 })
  }

  /** 拉取筛选下拉选项 */
  const fetchFilterOptions = async () => {
    try {
      filterOptions.value = await getFilterOptions()
    } catch (error) {
      console.error('查询筛选选项失败:', error)
    }
  }

  /** 拉取正式版本列表 */
  const fetchVersions = async () => {
    try {
      versions.value = await getVersions()
    } catch (error) {
      console.error('查询版本列表失败:', error)
      versions.value = []
    }
  }

  /**
   * 将 flat 汇总数据透视为交叉表
   * 输入: [{pdGrpDesc, ..., dnMonth, objQtySum}, ...]
   * 输出: [{pdGrpDesc, ..., '202601': 100, '202602': 200, ...}, ...]
   */
  const pivotSummary = (
    flatRows: M0P0EditSummaryRow[]
  ): { rows: Record<string, unknown>[]; months: string[] } => {
    if (!flatRows || flatRows.length === 0) {
      return { rows: [], months: [] }
    }

    // 收集所有月份并排序
    const monthSet = new Set<string>()
    for (const r of flatRows) {
      if (r.dnMonth) monthSet.add(r.dnMonth)
    }
    const sortedMonths = Array.from(monthSet).sort()

    // 按16个维度字段分组
    const groupMap = new Map<string, Record<string, unknown>>()
    for (const r of flatRows) {
      const groupKey = GROUP_FIELDS.map((f) => String(r[f.key] ?? '')).join('||')
      if (!groupMap.has(groupKey)) {
        const row: Record<string, unknown> = {}
        for (const f of GROUP_FIELDS) {
          row[f.key] = r[f.key]
        }
        // 初始化月份列
        for (const m of sortedMonths) {
          row[m] = null
        }
        groupMap.set(groupKey, row)
      }
      const row = groupMap.get(groupKey)!
      if (r.dnMonth && r.objQtySum != null) {
        row[r.dnMonth] = r.objQtySum
      }
    }

    return { rows: Array.from(groupMap.values()), months: sortedMonths }
  }

  /** 拉取草稿汇总数据 */
  const fetchDraftSummary = async () => {
    loading.value = true
    try {
      const flat = await getDraftSummary(
        filterForm.value.sbu || undefined,
        filterForm.value.companyDesc || undefined,
        filterForm.value.cstDesc || undefined,
        filterForm.value.editVrNo || undefined,
        filterForm.value.salesPlnVr || undefined
      )
      const { rows, months: pivotMonths } = pivotSummary(flat)
      tableData.value = rows
      months.value = pivotMonths
      pagination.total = rows.length
      pagination.current = 1
    } catch (error) {
      console.error('查询草稿汇总数据失败:', error)
      tableData.value = []
      months.value = []
    } finally {
      loading.value = false
    }
  }

  /** 拉取正式版汇总数据 */
  const fetchPublishedSummary = async (vrNo: string) => {
    loading.value = true
    try {
      const flat = await getPublishedSummary(
        vrNo,
        filterForm.value.sbu || undefined,
        filterForm.value.companyDesc || undefined,
        filterForm.value.cstDesc || undefined,
        filterForm.value.editVrNo || undefined,
        filterForm.value.salesPlnVr || undefined
      )
      const { rows, months: pivotMonths } = pivotSummary(flat)
      tableData.value = rows
      months.value = pivotMonths
      pagination.total = rows.length
      pagination.current = 1
    } catch (error) {
      console.error('查询正式版汇总数据失败:', error)
      tableData.value = []
      months.value = []
    } finally {
      loading.value = false
    }
  }

  /** 加载数据：根据 currentVersion 切换 */
  const fetchData = async () => {
    await fetchVersions()
    if (isDraft.value) {
      await fetchDraftSummary()
    } else {
      await fetchPublishedSummary(currentVersion.value)
    }
  }

  /** 切换版本 */
  const selectVersion = async (vrNo: string) => {
    currentVersion.value = vrNo
    isEditMode.value = false
    loading.value = true
    try {
      if (isDraft.value) {
        await fetchDraftSummary()
      } else {
        await fetchPublishedSummary(vrNo)
      }
    } finally {
      loading.value = false
    }
  }

  /** 从 SOP 源表初始化草稿 */
  const handleInit = async (sourceVr?: string) => {
    initing.value = true
    try {
      await initFromSop(sourceVr)
      await fetchData()
    } catch (error) {
      console.error('初始化草稿失败:', error)
    } finally {
      initing.value = false
    }
  }

  /** 筛选查询 */
  const handleSearch = async () => {
    if (isDraft.value) {
      await fetchDraftSummary()
    } else {
      await fetchPublishedSummary(currentVersion.value)
    }
  }

  /** 重置筛选 */
  const handleResetFilter = async () => {
    filterForm.value = { sbu: '', companyDesc: '', cstDesc: '', editVrNo: '', salesPlnVr: '' }
    await handleSearch()
  }

  /** 分页：切换页码 */
  const handlePageChange = (page: number) => {
    pagination.current = page
  }

  /** 分页：切换每页条数 */
  const handlePageSizeChange = (size: number) => {
    pagination.pageSize = size
    pagination.current = 1
  }

  /** 发版 */
  const handlePublish = async (vrNo: string, vrLabel: string) => {
    publishing.value = true
    try {
      const request = { vrNo, vrLabel }
      await publish(request)
      await fetchData()
    } catch (error) {
      console.error('发版失败:', error)
    } finally {
      publishing.value = false
    }
  }

  return {
    loading,
    saving,
    initing,
    publishing,
    tableData,
    pagedTableData,
    pagination,
    versions,
    currentVersion,
    isEditMode,
    months,
    filterForm,
    filterOptions,
    isDraft,
    groupFields: GROUP_FIELDS,
    formatNumber,
    fetchData,
    fetchVersions,
    fetchFilterOptions,
    selectVersion,
    handleInit,
    handleSearch,
    handleResetFilter,
    handlePublish,
    handleCellEdit,
    handleSave,
    cancelEdit,
    enterEditMode,
    handlePageChange,
    handlePageSizeChange,
  }
}

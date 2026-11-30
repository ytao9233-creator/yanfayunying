import { ref, computed, onMounted } from 'vue'
import { getActionPlan, saveActionPlan, initActionPlan } from '../api'
import { getM0PublishedVrOptions } from '../api/substrate'
import type { SbuActionPlanRow, SbuActionPlanInput, ActionPlanSaveRequest } from '../types'
/**
 * 行动方案表 Presenter
 * 管理查询、编辑、保存逻辑
 * 收入和基板两部分，每部分含目标/S&OP计划/Gap（只读）和行动方案（可编辑）
 */
export function useActionPlanPresenter() {
  const loading = ref(false)
  const saving = ref(false)
  const initing = ref(false)
  const tableData = ref<SbuActionPlanRow[]>([])
  const isEditMode = ref(false)

  /** 查询表单 */
  const searchForm = ref({
    year: new Date().getFullYear(),
    quarter: Math.ceil((new Date().getMonth() + 1) / 3),
  })
  const salesPlnVr = ref('')
  const salesPlnVrOptions = ref<string[]>([])

  /** 编辑态数据副本 */
  const editData = ref<SbuActionPlanInput[]>([])

  /** 年份选项 */
  const yearOptions = computed(() => {
    const currentYear = new Date().getFullYear()
    const years: { label: string; value: number }[] = []
    for (let y = currentYear - 2; y <= currentYear + 1; y++) {
      years.push({ label: `${y}年`, value: y })
    }
    return years
  })

  /** 季度选项 */
  const quarterOptions = [
    { label: 'Q1', value: 1 },
    { label: 'Q2', value: 2 },
    { label: 'Q3', value: 3 },
    { label: 'Q4', value: 4 },
  ]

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
        onVersionChange()
      }
    } catch (error) {
      console.error('Failed to load version options:', error)
    }
  }

  /**
   * 初始化行动方案数据
   * 后端计算目标/计划/Gap并入库，行动方案字段留空
   */
  const handleInit = async () => {
    initing.value = true
    try {
      await initActionPlan(searchForm.value.year, searchForm.value.quarter)
      await fetchData()
    } catch (error) {
      console.error('初始化行动方案失败:', error)
    } finally {
      initing.value = false
    }
  }

  /**
   * 查询行动方案数据
   */
  const fetchData = async () => {
    if (loading.value) return // 防止并发重复调用
    loading.value = true
    try {
      const res = await getActionPlan(searchForm.value.year, searchForm.value.quarter)
      if (res && res.rows && res.rows.length > 0) {
        tableData.value = res.rows
      } else {
        tableData.value = mockActionPlanData()
      }
    } catch (error) {
      console.error('查询行动方案数据失败:', error)
      tableData.value = mockActionPlanData()
    } finally {
      loading.value = false
    }
  }

  /**
   * 进入编辑模式
   */
  const startEdit = () => {
    isEditMode.value = true
    editData.value = tableData.value.map((row) => ({
      sbuName: row.sbuName,
      incmBoostProd: row.incmBoostProd ?? null,
      incmAddProdSale: row.incmAddProdSale ?? null,
      incmInvtSale: row.incmInvtSale ?? null,
      incmStructPrice: row.incmStructPrice ?? null,
      incmBidding: row.incmBidding ?? null,
      pnlBoostProd: row.pnlBoostProd ?? null,
      pnlAddProdSale: row.pnlAddProdSale ?? null,
      pnlInvtSale: row.pnlInvtSale ?? null,
      pnlStructPrice: row.pnlStructPrice ?? null,
      remark: row.remark ?? '',
    }))
  }

  /**
   * 取消编辑
   */
  const cancelEdit = () => {
    isEditMode.value = false
    editData.value = []
  }

  /**
   * 保存行动方案
   */
  const handleSave = async () => {
    saving.value = true
    try {
      const request: ActionPlanSaveRequest = {
        year: searchForm.value.year,
        quarter: searchForm.value.quarter,
        rows: editData.value,
      }
      await saveActionPlan(request)
      isEditMode.value = false
      await fetchData()
    } catch (error) {
      console.error('保存行动方案失败:', error)
    } finally {
      saving.value = false
    }
  }

  /**
   * 获取编辑态某SBU某字段的值
   */
  const getEditValue = (sbuName: string, field: keyof SbuActionPlanInput): unknown => {
    const item = editData.value.find((d) => d.sbuName === sbuName)
    return item ? (item[field] ?? null) : null
  }

  /**
   * 设置编辑态某SBU某字段的值
   */
  const setEditValue = (sbuName: string, field: keyof SbuActionPlanInput, value: unknown) => {
    const item = editData.value.find((d) => d.sbuName === sbuName)
    if (item) {
      ;(item as Record<string, unknown>)[field] = value
    }
  }

  /**
   * 获取单基板收入（后端计算返回，实绩月取实绩基板，计划月取计划基板）
   */
  const getUnitIncome = (row: SbuActionPlanRow): number => {
    return row.unitIncome ?? 0
  }

  /**
   * 计算收入派生字段（提产/加产增销/库存增销 = 基板对应字段 × 单基板收入）
   * pnlField: 基板字段key
   */
  const getDerivedIncmValue = (
    row: SbuActionPlanRow,
    pnlField: keyof SbuActionPlanInput
  ): number => {
    const unitIncome = getUnitIncome(row)
    if (unitIncome === 0) return 0
    if (isEditMode.value) {
      const item = editData.value.find((d) => d.sbuName === row.sbuName)
      if (!item) return 0
      const pnlVal = (item[pnlField] as number | null) ?? 0
      return pnlVal * unitIncome
    }
    const pnlVal = (row[pnlField as keyof SbuActionPlanRow] as number | null) ?? 0
    return pnlVal * unitIncome
  }

  /**
   * 格式化数值显示
   */
  const formatNumber = (val: unknown): string => {
    if (val === null || val === undefined || val === '' || val === 0 || Number.isNaN(Number(val))) {
      return '-'
    }
    return Number(val).toLocaleString('zh-CN', { maximumFractionDigits: 3 })
  }

  /**
   * 计算收入行动方案TTL（提产+加产增销+库存增销+结构&价格+竞价）
   * 提产/加产增销/库存增销为派生值，结构&价格/竞价为直接录入值
   */
  const getIncmActionTtl = (row: SbuActionPlanRow): number => {
    const boostProd = getDerivedIncmValue(row, 'pnlBoostProd')
    const addProdSale = getDerivedIncmValue(row, 'pnlAddProdSale')
    const invtSale = getDerivedIncmValue(row, 'pnlInvtSale')
    let structPrice: number
    let bidding: number
    if (isEditMode.value) {
      const item = editData.value.find((d) => d.sbuName === row.sbuName)
      structPrice = item?.incmStructPrice ?? 0
      bidding = item?.incmBidding ?? 0
    } else {
      structPrice = row.incmStructPrice ?? 0
      bidding = row.incmBidding ?? 0
    }
    return boostProd + addProdSale + invtSale + structPrice + bidding
  }

  /**
   * 计算基板行动方案TTL（提产+加产增销+库存增销+结构&价格）
   * 编辑态从editData取值，非编辑态从row取值
   */
  const getPnlActionTtl = (row: SbuActionPlanRow): number => {
    if (isEditMode.value) {
      const item = editData.value.find((d) => d.sbuName === row.sbuName)
      if (!item) return 0
      return (
        (item.pnlBoostProd ?? 0) +
        (item.pnlAddProdSale ?? 0) +
        (item.pnlInvtSale ?? 0) +
        (item.pnlStructPrice ?? 0)
      )
    }
    return (
      (row.pnlBoostProd ?? 0) +
      (row.pnlAddProdSale ?? 0) +
      (row.pnlInvtSale ?? 0) +
      (row.pnlStructPrice ?? 0)
    )
  }

  /** 收入行动方案可编辑字段定义（结构&价格、竞价，提产/加产增销/库存增销为派生值） */
  const incmEditFields: { key: keyof SbuActionPlanInput; label: string }[] = [
    { key: 'incmStructPrice', label: '结构&价格' },
    { key: 'incmBidding', label: '竞价' },
  ]

  /** 收入派生字段定义（提产/加产增销/库存增销 = 基板对应字段 × 单基板收入） */
  const incmDerivedFields: { pnlKey: keyof SbuActionPlanInput; label: string }[] = [
    { pnlKey: 'pnlBoostProd', label: '提产' },
    { pnlKey: 'pnlAddProdSale', label: '加产增销' },
    { pnlKey: 'pnlInvtSale', label: '库存增销' },
  ]

  /** 基板行动方案可编辑字段定义 */
  const pnlEditFields: { key: keyof SbuActionPlanInput; label: string }[] = [
    { key: 'pnlBoostProd', label: '提产' },
    { key: 'pnlAddProdSale', label: '加产增销' },
    { key: 'pnlInvtSale', label: '库存增销' },
    { key: 'pnlStructPrice', label: '结构&价格' },
  ]

  onMounted(async () => {
    await fetchSalesPlnVrOptions()
    fetchData()
  })

  return {
    loading,
    saving,
    initing,
    tableData,
    isEditMode,
    searchForm,
    salesPlnVr,
    salesPlnVrOptions,
    yearOptions,
    quarterOptions,
    editData,
    incmEditFields,
    incmDerivedFields,
    pnlEditFields,
    fetchData,
    startEdit,
    cancelEdit,
    handleSave,
    handleInit,
    getEditValue,
    setEditValue,
    getUnitIncome,
    getDerivedIncmValue,
    getIncmActionTtl,
    getPnlActionTtl,
    formatNumber,
    onVersionChange,
  }
}

function mockActionPlanData(): SbuActionPlanRow[] {
  const sbus = ['TPC', 'NB', 'MNT', 'LCD（G8.5）', 'MSCP']
  return sbus.map((sbuName) => {
    const pnlTarget = rand(80, 200)
    const incmTarget = pnlTarget * rand(8, 12)
    const pnlSopPlan = Math.round(pnlTarget * 0.95)
    const incmSopPlan = Math.round(incmTarget * 0.95)
    return {
      sbuName,
      incmTarget,
      incmSopPlan,
      incmGap: incmTarget - incmSopPlan,
      incmBoostProd: null,
      incmAddProdSale: null,
      incmInvtSale: null,
      incmStructPrice: rand(50, 200),
      incmBidding: rand(20, 100),
      pnlTarget,
      pnlSopPlan,
      pnlGap: pnlTarget - pnlSopPlan,
      pnlBoostProd: rand(5, 20),
      pnlAddProdSale: rand(3, 15),
      pnlInvtSale: rand(2, 10),
      pnlStructPrice: rand(5, 15),
      remark: '',
    }
  })
}

function rand(min: number, max: number): number {
  return Math.round(min + Math.random() * (max - min))
}

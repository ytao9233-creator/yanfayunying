/**
 * 库存周转天数相关类型定义
 */

/** 审视状态 */
export type ReviewStatus = 'normal' | 'warning' | null

/** KPI目标数据 */
export interface KpiTarget {
  /** 全年 */
  fullYear?: number | null
  /** 1H（上半年） */
  halfYear?: number | null
  /** Q1 */
  q1?: number | null
  /** Q2 */
  q2?: number | null
  /** Q3 */
  q3?: number | null
  /** Q4 */
  q4?: number | null
}

/** 单个年月的指标数据 */
export interface InventoryTurnoverPeriodData {
  /** 销售折算系数 */
  salesConversionRatio?: number | null
  /** 库存折算系数 */
  inventoryConversionRatio?: number | null
  /** 财务业绩(Ksh) */
  financeIncomeKsh?: number | null
  /** 财务库存(Ksh) */
  financeInventoryKsh?: number | null
  /** 库存周转天数(Ksh基准) */
  turnoverDaysKsh?: number | null
  /** 销售成本(百万¥) */
  salesCostMillions?: number | null
  /** 库存金额(百万¥) */
  inventoryAmountMillions?: number | null
  /** 库存周转天数(金额基准) */
  turnoverDaysAmount?: number | null
}

/** 单行数据 */
export interface InventoryTurnoverRow {
  /** 维度名称（SBU名/工厂名） */
  dimensionName: string
  /** 审视状态 */
  reviewStatus: ReviewStatus
  /** 按年月分组的指标数据，key = "yyyy-MM" */
  periodData: Record<string, InventoryTurnoverPeriodData>
  /** KPI目标 */
  kpiTarget: KpiTarget
}

/** 查询响应 */
export interface InventoryTurnoverResponse {
  /** 年月列表，如 ["2026-07", "2026-08", ...] */
  periods: string[]
  /** 行数据 */
  rows: InventoryTurnoverRow[]
  /** 分页总数 */
  total: number
}

/** 查询参数 */
export interface InventoryTurnoverParams {
  /** S&OP计划版本 */
  salesPlnVr: string
  /** 开始时间 yyyy-MM */
  startDate: string
  /** 结束时间 yyyy-MM */
  endDate: string
  /** 维度类型 */
  dimension: 'SBU' | 'FACTORY'
  /** 页码 */
  pageNum: number
  /** 每页条数 */
  pageSize: number
}

/** 查询响应外层结构 */
export interface InventoryTurnoverQueryResponse {
  code: number
  message: string
  data: InventoryTurnoverResponse
}

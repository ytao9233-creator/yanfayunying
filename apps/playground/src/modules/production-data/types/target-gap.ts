/**
 * 目标GAP审视相关类型定义
 */

/** 单个时间段的指标数据 */
export interface PeriodData {
  targetSubstrate?: number | null
  targetRevenue?: number | null
  sopSubstrate?: number | null
  sopRevenue?: number | null
  substrateGap?: number | null
  revenueGap?: number | null
  substrateRate?: number | null
  revenueRate?: number | null
}

/** 单个SBU的行数据 */
export interface SbuRow {
  sbuName: string
  periodData: Record<string, PeriodData>
}

/** 查询响应 */
export interface TargetGapResponse {
  year: number
  quarter: number
  periods: string[]
  rows: SbuRow[]
}

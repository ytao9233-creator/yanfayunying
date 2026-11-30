/**
 * 行动方案表相关类型定义
 */

/**
 * 单个SBU的行动方案行数据
 */
export interface SbuActionPlanRow {
  /** SBU名称 */
  sbuName: string

  /** 收入-目标 */
  incmTarget?: number | null
  /** 收入-S&OP计划 */
  incmSopPlan?: number | null
  /** 收入-Gap */
  incmGap?: number | null
  /** 收入-提产 */
  incmBoostProd?: number | null
  /** 收入-加产增销 */
  incmAddProdSale?: number | null
  /** 收入-库存增销 */
  incmInvtSale?: number | null
  /** 收入-结构&价格 */
  incmStructPrice?: number | null
  /** 收入-竞价 */
  incmBidding?: number | null

  /** 单基板收入(￥/sh) — 后端通过 calculateSbuUnitRevenue 计算 */
  unitIncome?: number | null

  /** 基板-目标 */
  pnlTarget?: number | null
  /** 基板-S&OP计划 */
  pnlSopPlan?: number | null
  /** 基板-Gap */
  pnlGap?: number | null
  /** 基板-提产 */
  pnlBoostProd?: number | null
  /** 基板-加产增销 */
  pnlAddProdSale?: number | null
  /** 基板-库存增销 */
  pnlInvtSale?: number | null
  /** 基板-结构&价格 */
  pnlStructPrice?: number | null

  /** 备注 */
  remark?: string | null

  /** 动态属性索引 */
  [key: string]: unknown
}

/**
 * 行动方案表查询响应
 */
export interface ActionPlanResponse {
  /** 年+季度，如2026Q1 */
  yearQtr: string
  /** SBU行数据列表 */
  rows: SbuActionPlanRow[]
}

/**
 * 行动方案保存请求 - 单个SBU的录入数据
 */
export interface SbuActionPlanInput {
  /** SBU名称 */
  sbuName: string
  /** 收入-提产 */
  incmBoostProd?: number | null
  /** 收入-加产增销 */
  incmAddProdSale?: number | null
  /** 收入-库存增销 */
  incmInvtSale?: number | null
  /** 收入-结构&价格 */
  incmStructPrice?: number | null
  /** 收入-竞价 */
  incmBidding?: number | null
  /** 基板-提产 */
  pnlBoostProd?: number | null
  /** 基板-加产增销 */
  pnlAddProdSale?: number | null
  /** 基板-库存增销 */
  pnlInvtSale?: number | null
  /** 基板-结构&价格 */
  pnlStructPrice?: number | null
  /** 备注 */
  remark?: string | null
}

/**
 * 行动方案保存请求
 */
export interface ActionPlanSaveRequest {
  /** 年份 */
  year: number
  /** 季度：1-4 */
  quarter: number
  /** 销售收入上传版本号 */
  incomeVr?: string
  /** S&OP计划版本号 */
  sopPlnVr?: string
  /** 业绩备份版本 */
  bakVr?: string
  /** SBU行数据列表 */
  rows: SbuActionPlanInput[]
}

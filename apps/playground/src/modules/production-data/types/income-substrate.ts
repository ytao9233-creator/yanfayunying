/**
 * 审视指标（销售收入）模块类型定义
 */

/**
 * 单条期间数据
 */
export interface IncomeSubstrateRow {
  /** 期间标识，如 "26Q3"、"2607"、"2608"、"2609" */
  dt: string
  /** S&OP计划收入(百万) */
  sopIncomeMillions: string | null
  /** S&OP计划基板(Ksh) */
  sopSubstrateKsh: string | null
  /** 财务预测收入(百万) */
  financeIncomeMillions: string | null
  /** 财务预测基板(剔除竞价)(Ksh) */
  financeSubstrateKshExcludeBidding: string | null
  /** 单基板收入(￥/sh) */
  financeRevenuePerSubstrateYuanPerSh: string | null
  /** bal收入(百万) */
  balIncomeMillions: string | null
  /** bal基板(Ksh) */
  balSubstrateKsh: string | null
  /** 是否仅SOP（true=只有SOP数据，false/null=有完整数据） */
  onlySop: boolean | null
}

/**
 * 接口返回数据：按SBU分组的期间数据
 * key = SBU名称（如 MDL, Mobile, NB, PNL, SC, TPC）
 * value = 该SBU各期间的数据列表
 */
export type IncomeSubstrateData = Record<string, IncomeSubstrateRow[]>

/**
 * 查询参数
 */
export interface IncomeSubstrateParams {
  /** 版本号，如 "202607W2M0" */
  vr: string
}

/**
 * 接口完整返回结构
 */
export interface IncomeSubstrateResponse {
  code: string
  message: string
  data: IncomeSubstrateData
  timestamp: string
}

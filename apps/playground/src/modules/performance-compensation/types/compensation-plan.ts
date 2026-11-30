/**
 * 业绩补偿计划模块类型定义
 */

/**
 * 单月补偿数据
 */
export interface CompensationMonthData {
  /** 初始销量 */
  initialSales: string | null
  /** 补偿处理 */
  compensationValue: string | null
  /** 补偿空间 */
  compensationSpace: string | null
}

/**
 * 业绩补偿计划行数据
 */
export interface CompensationRow {
  /** 客户向 */
  customerDirection: string
  /** 客户代码 */
  customerCode: string
  /** 客户名称 */
  customerName: string
  /** FG-code */
  fgCode: string
  /** 产线 */
  productLine: string
  /** 动态年月数据，key 为年月标识（如 "202606"） */
  months: Record<string, CompensationMonthData>
}

/**
 * 表格数据响应
 */
export interface CompensationPlanData {
  /** 明细行列表 */
  list: CompensationRow[]
  /** 总记录数 */
  total: number
  /** 动态年月列表，如 ["202606", "202607"] */
  periods: string[]
}

/**
 * 查询参数
 */
export interface CompensationPlanParams {
  /** 版本号 */
  vr: string
  /** 当前页码 */
  pageNum: number
  /** 每页条数 */
  pageSize: number
}

/**
 * 接口完整返回结构
 */
export interface CompensationPlanResponse {
  code: number
  msg: string
  data: CompensationPlanData
}

/**
 * AI 补偿参数
 */
export interface AiCompensateParams {
  /** 版本号 */
  vr: string
}

/**
 * AI 补偿返回结构
 */
export interface AiCompensateResponse {
  code: number
  msg: string
  data: Record<string, unknown>
}

/**
 * 环比分析报表模块类型定义
 */

/**
 * 维度类型
 */
export type QoqDimensionType = 'SBU' | 'FACTORY' | 'CUSTOMER' | string

/**
 * 数据类别
 */
export type QoqDataCategory = 1 | 2 | 3 | number

/**
 * 查询参数
 */
export interface QoqParams {
  /** 维度类型，如 SBU、FACTORY、CUSTOMER */
  dimensionType: QoqDimensionType
  /** 年份，如 2026 */
  year: number
  /** 季度，1-4 */
  quarter: 1 | 2 | 3 | 4
  /** 数据类别（可选，默认由后端处理） */
  dataCategory?: QoqDataCategory
  /** 是否包含汇总行 */
  includeTotal: boolean
  /** S&OP 计划版本号，如 "202608W3M0" */
  salesPlnVr?: string
}

/**
 * 期间信息
 */
export interface QoqPeriod {
  year: string
  quarter: string
  quarterDesc: string
  months: string[]
  monthDescList: string[]
}

/**
 * 月度数据项
 */
export interface QoqMonthData {
  month: string
  monthDesc: string
  value: string
}

/**
 * 维度数据行
 */
export interface QoqDimensionData {
  dimensionName: string
  dimensionType: QoqDimensionType
  currentQuarterMonthData: QoqMonthData[]
  previousQuarterMonthData: QoqMonthData[]
  currentQuarterTotal: string
  previousQuarterTotal: string
  /** 季度环比，如 "6.08%"、"-5.26%"、"∞"、"0%" */
  quarterQoq: string
  /** 后端排序序号 */
  sortOrder?: number
  /** 是否汇总行 */
  isSummary?: boolean
  /** 父维度名 */
  parentDimension?: string
}

/**
 * 环比分析响应数据
 */
export interface QoqAnalysisData {
  currentPeriod: QoqPeriod
  previousPeriod: QoqPeriod
  dimensionDataList: QoqDimensionData[]
  totalRow: QoqDimensionData | null
}

/**
 * 接口完整返回结构
 */
export interface QoqResponse {
  code: string
  message: string
  data: QoqAnalysisData
  timestamp: string
}

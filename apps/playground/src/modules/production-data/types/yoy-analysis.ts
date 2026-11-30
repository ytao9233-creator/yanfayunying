/**
 * 同比分析报表模块类型定义
 */

/**
 * 维度类型
 */
export type DimensionType = 'SBU' | 'FACTORY' | 'CUSTOMER' | string

/**
 * 数据类别
 */
export type DataCategory = 1 | 2 | 3 | number

/**
 * 查询参数
 */
export interface YoyParams {
  /** 维度类型，如 SBU、FACTORY、CUSTOMER */
  dimensionType: DimensionType
  /** 年份，如 2026 */
  year: number
  /** 季度，1-4 */
  quarter: 1 | 2 | 3 | 4
  /** 数据类别（可选，默认由后端处理） */
  dataCategory?: DataCategory
  /** 是否包含汇总行 */
  includeTotal: boolean
  /** S&OP 计划版本号，如 "202608W3M0" */
  salesPlnVr?: string
}

/**
 * 期间信息
 */
export interface YoyPeriod {
  year: string
  quarter: string
  quarterDesc: string
  months: string[]
  monthDescList: string[]
}

/**
 * 月度数据项
 */
export interface YoyMonthData {
  month: string
  monthDesc: string
  value: string
}

/**
 * 月度同比数据项
 */
export interface YoyMonthRate {
  month: string
  monthDesc: string
  /** 同比百分比，如 "13%"、"-11%"、"∞"、"-" */
  yoyPercentage: string
  /** 同比值（比值），如 "1.1331"，可能为 null */
  yoyValue: string | null
}

/**
 * 维度数据行
 */
export interface YoyDimensionData {
  dimensionName: string
  dimensionType: DimensionType
  /** 父维度名称（SBU名称），仅客户维度的客户行有值 */
  parentDimension?: string
  /** 是否为汇总行（SBU行或TTL=true，客户明细行=false） */
  isSummary?: boolean
  /** 展示排序序号 */
  sortOrder?: number
  currentYearMonthData: YoyMonthData[]
  yoyYearMonthData: YoyMonthData[]
  currentQuarterTotal: string
  yoyQuarterTotal: string
  monthYoyList: YoyMonthRate[]
  /** 季度同比，如 "1%"、"∞" */
  quarterYoy: string
}

/**
 * 同比分析响应数据
 */
export interface YoyAnalysisData {
  currentPeriod: YoyPeriod
  yoyPeriod: YoyPeriod
  dimensionDataList: YoyDimensionData[]
  totalRow: YoyDimensionData | null
}

/**
 * 接口完整返回结构
 */
export interface YoyResponse {
  code: string
  message: string
  data: YoyAnalysisData
  timestamp: string
}

/**
 * 稼动率报表模块类型定义
 */

/**
 * 单月单元格数据
 */
export interface CapacityUtilCell {
  /** 稼动率（百分比字符串，如 "91%"） */
  capacityUtilRate: string
  /** 产能 AI */
  capaAI: string
  /** 预计 PM */
  enPm: string
  /** 实际 AI */
  ai: string
  /** 产出 */
  output: string
}

/**
 * 行数据：一条产线在多月的稼动率数据
 */
export interface CapacityUtilRow {
  /** 产线名称 */
  lineName: string
  /** 工厂分组 */
  factoryGroup: string
  /** 按月度 key 存储的单元格数据 */
  cells: Record<string, CapacityUtilCell>
}

/**
 * 分组定义
 */
export interface CapacityUtilGroup {
  /** 分组名称 */
  groupName: string
  /** 分组下的产线列表 */
  lines: string[]
}

/**
 * 稼动率接口响应
 */
export interface CapacityUtilResponse {
  /** 版本号 */
  version: string
  /** 月度列表（如 ["202601A1", "202602A1", "202603A1"]） */
  months: string[]
  /** 行数据 */
  rows: CapacityUtilRow[]
  /** 分组定义 */
  groups: CapacityUtilGroup[]
}

/**
 * 查询参数
 */
export interface CapacityUtilParams {
  /** 版本号 */
  version: string
  /** 开始年月（yyyy-MM，可选） */
  startMonth?: string
  /** 结束年月（yyyy-MM，可选） */
  endMonth?: string
}

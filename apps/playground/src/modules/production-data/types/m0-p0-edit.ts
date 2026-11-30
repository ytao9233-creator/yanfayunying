/**
 * M0_P0 数据底仓编辑表相关类型定义
 */

/**
 * M0_P0 编辑表行数据
 * 映射 dm_aiot.m0_p0 表的物量字段 + 版本管理字段
 */
export interface M0P0EditRow {
  /** 主键 */
  id?: number | string
  /** 销售计划版本号 */
  salesPlnVr?: string | null
  /** 年月 */
  dnMonth?: string | null
  /** 公司 */
  companyDesc?: string | null
  /** 产品组 */
  pdGrpDesc?: string | null
  /** 客户 */
  cstDesc?: string | null
  /** 物量（可编辑） */
  objQty?: number | null
  /** 编辑版本状态：0=草稿, 1=正式版 */
  editVrStatus?: number | null
  /** 正式版本号 */
  editVrNo?: string | null
  /** 版本描述 */
  editVrLabel?: string | null
  /** 创建时间 */
  editCreateDts?: string | null
  /** 更新时间 */
  editUpdDts?: string | null
  /** 创建人 */
  editCreateBy?: string | null
  /** 更新人 */
  editUpdBy?: string | null
  /** 动态属性索引 */
  [key: string]: unknown
}

/**
 * M0_P0 编辑表查询响应（含分页信息）
 */
export interface M0P0EditResponse {
  /** 行数据列表 */
  rows: M0P0EditRow[]
  /** 总记录数（分页） */
  total?: number | null
}

/**
 * 保存请求 - 单个编辑单元格
 * 16个维度字段 + dnMonth 定位行，objQty 为新值
 */
export interface M0P0EditCellInput {
  pdGrpDesc?: string | null
  pdGrpMkSign?: string | null
  saleGrpCd?: string | null
  saleGrpDesc?: string | null
  aplTp?: string | null
  fnshdPdCd?: string | null
  aircraftTypeDesc?: string | null
  companyDesc?: string | null
  cstDesc?: string | null
  panelPdLine?: string | null
  mktSeg?: string | null
  realSize?: string | null
  lcdOledTp?: string | null
  pdSt?: string | null
  glsCutsToss?: number | null
  bsnAcgYldLvl?: string | null
  dnMonth?: string | null
  objQty?: number | null
}

/**
 * 保存请求
 */
export interface M0P0SaveRequest {
  cells: M0P0EditCellInput[]
}

/**
 * 发版请求
 */
export interface M0P0PublishRequest {
  /** 正式版本号 */
  vrNo: string
  /** 版本描述 */
  vrLabel: string
}

/**
 * 版本列表项
 */
export interface M0P0VersionVO {
  /** 正式版本号 */
  editVrNo: string
  /** 版本描述 */
  editVrLabel: string
  /** 创建时间 */
  editCreateDts: string
}

/**
 * 筛选下拉选项响应
 */
export interface M0P0FilterOptionsResponse {
  /** SBU选项列表 */
  sbuOptions: string[]
  /** 工厂选项列表 */
  companyOptions: string[]
  /** 客户选项列表 */
  cstOptions: string[]
  /** 编辑版本号选项列表 */
  editVrNoOptions?: string[]
  /** 销售计划版本号选项列表 */
  salesPlnVrOptions?: string[]
}

/**
 * 分组汇总行（后端返回的 flat 聚合数据）
 */
export interface M0P0EditSummaryRow {
  pdGrpDesc?: string | null
  pdGrpMkSign?: string | null
  saleGrpCd?: string | null
  saleGrpDesc?: string | null
  aplTp?: string | null
  fnshdPdCd?: string | null
  aircraftTypeDesc?: string | null
  companyDesc?: string | null
  cstDesc?: string | null
  panelPdLine?: string | null
  mktSeg?: string | null
  realSize?: string | null
  lcdOledTp?: string | null
  pdSt?: string | null
  glsCutsToss?: number | null
  bsnAcgYldLvl?: string | null
  dnMonth?: string | null
  objQtySum?: number | null
  [key: string]: unknown
}

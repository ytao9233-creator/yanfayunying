/**
 * 通用类型定义
 */

/**
 * 通用分页参数
 */
export interface PageParams {
  /** 页码 */
  pageNum?: number
  /** 分页大小 */
  pageSize?: number
}

/**
 * 通用分页响应
 */
export interface PageResult<T> {
  /** 数据列表 */
  list: T[]
  /** 总数 */
  total: number
  /** 当前页码 */
  pageNum: number
  /** 分页大小 */
  pageSize: number
}

/**
 * 表格列配置
 */
export interface TableColumn {
  field: string
  title: string
  width?: number | string
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  formatter?: (row: any, column: any, cellValue: any) => any
}

/**
 * 表单项配置
 */
export interface FormItem {
  prop: string
  label: string
  type?: 'input' | 'select' | 'date' | 'daterange' | 'number' | 'textarea'
  required?: boolean
  placeholder?: string
  options?: Array<{ label: string; value: any }>
  rules?: any[]
}

/**
 * 搜索表单
 */
export interface SearchForm {
  [key: string]: any
}

/**
 * 分页配置
 */
export interface PaginationConfig {
  currentPage: number
  pageSize: number
  total: number
  pageSizes?: number[]
}

/**
 * 下拉选项
 */
export interface SelectOption {
  /** 显示文本 */
  label: string
  /** 选项值 */
  value: string | number
  /** 是否禁用 */
  disabled?: boolean
  /** 其他属性 */
  [key: string]: any
}

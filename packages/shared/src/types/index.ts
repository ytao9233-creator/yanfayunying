/**
 * 公共类型定义
 */

/**
 * 可能为空的类型
 */
export type Nullable<T> = T | null | undefined

/**
 * 记录类型
 */
export type Recordable<T = any> = Record<string, T>

/**
 * 只读记录类型
 */
export type ReadonlyRecordable<T = any> = Readonly<Record<string, T>>

/**
 * 深度部分类型
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

/**
 * 函数类型
 */
export type Fn<T = any, R = T> = (...arg: T[]) => R

/**
 * Promise或值类型
 */
export type PromiseOrValue<T> = T | Promise<T>

/**
 * 时间戳类型
 */
export type TimeoutHandle = ReturnType<typeof setTimeout>

/**
 * 间隔类型
 */
export type IntervalHandle = ReturnType<typeof setInterval>

/**
 * 组件尺寸
 */
export type ComponentSize = 'small' | 'medium' | 'large'

/**
 * 组件状态
 */
export type ComponentStatus = 'success' | 'warning' | 'error' | 'info'

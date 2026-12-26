import type { z } from 'zod'

/**
 * 配置定义
 */
export interface ConfigDefinition {
  /** 配置键名 */
  key: string
  /** 配置 schema */
  schema?: z.ZodSchema | ((zod: typeof z) => z.ZodSchema)
  /** 默认值 */
  default?: any
  /** 配置变更时的行为 */
  onChange?: 'restart' | 'regenerateTmpFiles'
}

/**
 * 用户配置
 */
export interface UserConfig {
  /** 插件配置 */
  plugins?: (string | [string, any])[]
  /** Preset 配置 */
  presets?: (string | [string, any])[]
  /** 其他配置项由插件定义 */
  [key: string]: any
}

/**
 * 配置加载选项
 */
export interface ConfigLoadOptions {
  /** 工作目录 */
  cwd: string
  /** 配置文件名 */
  configFile?: string
}

import type { z } from 'zod'
import type { ApplyPluginsType, EnableBy } from './enums'

export type PluginScope = 'build' | 'runtime' | 'both'

/**
 * 插件配置
 */
export interface PluginConfig {
  /** 插件唯一标识 */
  id: string
  /** 插件配置键名 */
  key: string
  /** 插件路径 */
  path: string
  /** 插件应用函数 */
  apply: PluginApplyFunction
  /** 是否为 preset */
  isPreset?: boolean
  /** 插件作用域 */
  scope?: PluginScope
  /** 是否提供浏览器运行时插件 */
  runtime?: boolean
  /** 配置 schema */
  config?: {
    schema?: z.ZodSchema | ((zod: typeof z) => z.ZodSchema)
    default?: any
    onChange?: 'restart' | 'regenerateTmpFiles'
  }
  /** 启用条件 */
  enableBy?: EnableBy
}

/**
 * Preset 配置
 */
export interface PresetConfig extends PluginConfig {
  isPreset: true
}

/**
 * 插件应用函数
 */
export type PluginApplyFunction = (
  api: any
) => void | Promise<void> | PresetReturn | Promise<PresetReturn>

/**
 * Preset 返回值
 */
export interface PresetReturn {
  /** 子 presets（深度优先加载） */
  presets?: (string | PluginConfig)[]
  /** 子 plugins（广度优先加载） */
  plugins?: (string | PluginConfig)[]
}

/**
 * Hook 配置
 */
export interface HookConfig {
  /** Hook 键名 */
  key: string
  /** Hook 函数 */
  fn: (...args: any[]) => any
  /** 所属插件 ID */
  pluginId?: string
  /** 执行阶段（数字越小越先执行） */
  stage?: number
  /** 在某个插件之前执行 */
  before?: string | string[]
  /** 在某个插件之后执行 */
  after?: string | string[]
}

/**
 * Register Hook 选项
 */
export interface RegisterHookOptions {
  /** Hook 键名 */
  key: string
  /** Hook 函数 */
  fn: (...args: any[]) => any
  /** 执行阶段 */
  stage?: number
  /** 在某个插件之前执行 */
  before?: string | string[]
  /** 在某个插件之后执行 */
  after?: string | string[]
}

/**
 * ApplyPlugins 选项
 */
export interface ApplyPluginsOptions {
  /** Hook 键名 */
  key: string
  /** Hook 类型 */
  type: ApplyPluginsType
  /** 初始值（用于 add 和 modify 类型） */
  initialValue?: any
  /** 传递给 hook 的参数 */
  args?: any
}

/**
 * 插件描述选项
 */
export interface DescribeOptions {
  /** 插件 ID（可选，默认使用注册时的 ID） */
  id?: string
  /** 插件配置键名（可选，默认使用注册时的 key） */
  key?: string
  /** 配置 schema */
  config?: {
    schema?: z.ZodSchema | ((zod: typeof z) => z.ZodSchema)
    default?: any
    onChange?: 'restart' | 'regenerateTmpFiles'
  }
  /** 启用条件 */
  enableBy?: EnableBy | (() => boolean)
  /** 插件作用域 */
  scope?: PluginScope
  /** 是否提供浏览器运行时插件 */
  runtime?: boolean
}

/**
 * RegisterMethod 选项
 */
export interface RegisterMethodOptions {
  /** 方法名 */
  name: string
  /** 自定义函数（可选） */
  fn?: (...args: any[]) => any
  /** 如果方法已存在是否报错 */
  exitsError?: boolean
}

/**
 * 插件方法配置
 */
export interface PluginMethodConfig {
  /** 方法名 */
  name: string
  /** 方法实现 */
  fn: (...args: any[]) => any
  /** 所属插件 ID */
  pluginId?: string
}

/**
 * Skip Plugins 选项
 */
export interface SkipPluginsOptions {
  /** 要跳过的插件 ID 列表 */
  plugins: string[]
}

/**
 * 插件注册选项
 */
export interface RegisterPluginsOptions {
  /** 插件列表 */
  plugins: (string | PluginConfig)[]
}

/**
 * Preset 注册选项
 */
export interface RegisterPresetsOptions {
  /** Preset 列表 */
  presets: (string | PluginConfig)[]
}

/**
 * Auto Import 配置
 */
export interface AutoImportConfig {
  /** 从哪个包导入 */
  from: string
  /** 导入的内容 */
  imports: string[] | Record<string, string>
}

/**
 * Auto Import 预设
 */
export type AutoImportPreset = 'vue' | 'vue-router' | 'pinia' | '@vueuse/core' | string

/**
 * Add Auto Imports 选项
 */
export type AddAutoImportsOptions = AutoImportConfig | { preset: AutoImportPreset }

import type { Service } from './Service'
import type {
  HookConfig,
  RegisterHookOptions,
  DescribeOptions,
  RegisterMethodOptions,
  SkipPluginsOptions,
  RegisterPluginsOptions,
  RegisterPresetsOptions,
} from '../types'
import { ApplyPluginsType } from '../types'
import { resolvePlugins, resolvePresets } from '../utils'

export interface PluginAPIOptions {
  id: string
  key: string
  service: Service
}

/**
 * 插件 API
 *
 * 为插件提供丰富的 API 来注册 hooks、声明元数据和扩展功能。
 * 通过 Proxy 代理，动态注册的方法（如 onGenerateFiles、modifyViteConfig 等）
 * 可直接作为 api.xxx(fn) 调用。
 */
export class PluginAPI {
  id: string
  key: string
  service: Service;

  /** 动态方法索引签名 — 由 registerMethod 注册的方法通过 Proxy 代理访问 */
  [method: string]: any

  constructor(opts: PluginAPIOptions) {
    this.id = opts.id
    this.key = opts.key
    this.service = opts.service
  }

  // ========== 便捷访问器 ==========

  /**
   * 获取工作目录
   */
  get cwd(): string {
    return this.service.cwd
  }

  /**
   * 获取配置
   */
  get config(): any {
    return this.service.config
  }

  /**
   * 获取路径配置
   */
  get paths(): Record<string, string> {
    return this.service.paths
  }

  /**
   * 获取环境变量
   */
  get env(): string {
    return this.service.env
  }

  /**
   * 获取 package.json
   */
  get pkg(): any {
    return this.service.pkg
  }

  /**
   * 写入临时文件
   */
  writeTmpFile(opts: { path: string; content: string }): void {
    this.service.writeTmpFile(opts)
  }

  /**
   * 描述插件元数据
   */
  describe(opts: DescribeOptions): void {
    const plugin = this.service.plugins[this.id]
    if (!plugin) {
      throw new Error(`Plugin ${this.id} not found`)
    }

    // 更新 ID 和 key
    if (opts.id && opts.id !== this.id) {
      delete this.service.plugins[this.id]
      this.id = opts.id
      plugin.id = opts.id
      this.service.plugins[opts.id] = plugin
    }

    if (opts.key) {
      this.key = opts.key
      plugin.key = opts.key
    }

    // 设置配置
    if (opts.config) {
      plugin.config = opts.config
    }

    // 设置启用条件
    if (opts.enableBy !== undefined) {
      plugin.enableBy =
        typeof opts.enableBy === 'function'
          ? opts.enableBy()
            ? this.service.EnableBy.register
            : undefined
          : opts.enableBy
    }

    if (opts.scope) {
      plugin.scope = opts.scope
    }

    if (opts.runtime !== undefined) {
      plugin.runtime = opts.runtime
    }
  }

  /**
   * 注册 hook（增强版）
   */
  register(hook: RegisterHookOptions): void {
    const hookConfig: HookConfig = {
      key: hook.key,
      fn: hook.fn,
      pluginId: this.id,
      stage: hook.stage,
      before: hook.before,
      after: hook.after,
    }

    // 添加到按插件分组的 hooks
    if (!this.service.hooksByPluginId[this.id]) {
      this.service.hooksByPluginId[this.id] = []
    }
    this.service.hooksByPluginId[this.id].push(hookConfig)

    // 添加到按 key 分组的 hooks
    if (!this.service.hooks[hook.key]) {
      this.service.hooks[hook.key] = []
    }
    this.service.hooks[hook.key].push(hookConfig)
  }

  /**
   * 注册新的 API 方法
   *
   * 允许插件动态创建新的 hook 方法供其他插件使用。
   * 不传 fn 时创建标准的 hook 注册快捷方法，
   * 支持 (fn) 和 ({ fn, stage, before, after }) 两种调用格式。
   */
  registerMethod(opts: RegisterMethodOptions): void {
    const { name, fn, exitsError = true } = opts

    if (this.service.pluginMethods[name]) {
      if (exitsError) {
        throw new Error(`Plugin method ${name} already exists`)
      }
      return
    }

    if (fn) {
      this.service.pluginMethods[name] = fn.bind(this)
      return
    }

    this.service.pluginMethods[name] = (
      fnOrOpts:
        | ((...args: any[]) => any)
        | {
            fn: (...args: any[]) => any
            stage?: number
            before?: string | string[]
            after?: string | string[]
          }
    ) => {
      if (typeof fnOrOpts === 'function') {
        this.register({ key: name, fn: fnOrOpts })
      } else {
        this.register({ key: name, ...fnOrOpts })
      }
    }
  }

  /**
   * 跳过指定插件
   */
  skipPlugins(opts: SkipPluginsOptions): void {
    opts.plugins.forEach((pluginId) => {
      this.service.skipPluginIds.add(pluginId)
    })
  }

  /**
   * 注册额外的 Presets
   */
  async registerPresets(opts: RegisterPresetsOptions): Promise<void> {
    // 只能在 initPlugins 阶段之前注册
    if (this.service.stage > this.service.ServiceStage.initPlugins) {
      throw new Error('registerPresets() can only be called before initPlugins stage')
    }

    const presetConfigs = await resolvePresets(opts.presets, { cwd: this.service.cwd })
    this.service._extraPresets.push(...presetConfigs)
  }

  /**
   * 注册额外的 Plugins
   */
  async registerPlugins(opts: RegisterPluginsOptions): Promise<void> {
    // 只能在 initPlugins 阶段之前注册
    if (this.service.stage > this.service.ServiceStage.initPlugins) {
      throw new Error('registerPlugins() can only be called before initPlugins stage')
    }

    const pluginConfigs = await resolvePlugins(opts.plugins, { cwd: this.service.cwd })
    this.service._extraPlugins.push(...pluginConfigs)
  }

  /**
   * 应用插件 hooks（便捷方法）
   */
  async applyPlugins(opts: {
    key: string
    type: ApplyPluginsType
    initialValue?: any
    args?: any
  }): Promise<any> {
    return this.service.applyPlugins(opts)
  }
}

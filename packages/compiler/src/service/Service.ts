import { EventEmitter } from 'events'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { AsyncSeriesWaterfallHook } from 'tapable'
import { ServiceStage, ApplyPluginsType, EnableBy, ConfigChangeType } from '../types/enums'
import type { PluginConfig, HookConfig, ApplyPluginsOptions } from '../types/plugin'
import {
  resolvePresets,
  resolvePlugins,
  discoverPluginsFromPackage,
  mergePlugins,
  sortHooks,
  filterSkippedHooks,
} from '../utils'
import { PluginAPI } from './PluginAPI'
import { Config } from '../config/Config'

export interface ServiceOptions {
  /** 工作目录 */
  cwd?: string
  /** package.json 内容 */
  pkg?: any
  /** 环境变量 */
  env?: string
  /** 初始 presets */
  presets?: string[]
  /** 初始 plugins */
  plugins?: string[]
  /** 配置文件名 */
  configFile?: string
  /** 临时文件目录（可选，如果不提供则使用默认值） */
  absTmpPath?: string
}

/**
 * BOE Compiler Service
 *
 * 参考 fes.js Service 实现，管理插件生命周期和配置
 */
export class Service extends EventEmitter {
  /** 工作目录 */
  cwd: string

  /** package.json 内容 */
  pkg: any

  /** 环境变量 */
  env: string

  /** 当前生命周期阶段 */
  stage: ServiceStage = ServiceStage.uninitialized

  /** 已注册的插件 */
  plugins: Record<string, PluginConfig> = {}

  /** 需要跳过的插件 ID */
  skipPluginIds: Set<string> = new Set()

  /** 已注册的命令 */
  commands: Record<string, any> = {}

  /** 插件方法（动态注册的 API 方法） */
  pluginMethods: Record<string, (...args: any[]) => any> = {}

  /** 初始 presets */
  initialPresets: PluginConfig[] = []

  /** 初始 plugins */
  initialPlugins: PluginConfig[] = []

  /** 额外的 presets（插件注册的） */
  _extraPresets: PluginConfig[] = []

  /** 额外的 plugins（插件注册的） */
  _extraPlugins: PluginConfig[] = []

  /** 按插件 ID 分组的 hooks */
  hooksByPluginId: Record<string, HookConfig[]> = {}

  /** 按 key 分组的 hooks */
  hooks: Record<string, HookConfig[]> = {}

  /** 用户配置 */
  userConfig: any = {}

  /** 最终配置 */
  config: any = null

  /** 路径配置 */
  paths: Record<string, string> = {}

  /** 配置管理器 */
  configInstance: Config

  /** Tapable Hook 实例缓存 */
  private _tapableHooks: Record<string, AsyncSeriesWaterfallHook<[any]>> = {}

  /** 暴露枚举给插件使用 */
  ApplyPluginsType = ApplyPluginsType
  EnableBy = EnableBy
  ConfigChangeType = ConfigChangeType
  ServiceStage = ServiceStage

  constructor(opts: ServiceOptions = {}) {
    super()

    this.cwd = opts.cwd || process.cwd()
    this.pkg = opts.pkg || this.resolvePackage()
    this.env = opts.env || process.env.NODE_ENV || 'development'

    // 如果提供了 absTmpPath，直接设置到 paths
    if (opts.absTmpPath) {
      this.paths.absTmpPath = opts.absTmpPath
    }

    // 创建配置管理器
    this.configInstance = new Config({
      cwd: this.cwd,
      configFile: opts.configFile,
    })

    // 自动发现插件
    const discovered = discoverPluginsFromPackage({ cwd: this.cwd })

    // 合并用户配置和自动发现的插件
    const merged = mergePlugins({
      userPresets: opts.presets,
      userPlugins: opts.plugins,
      discoveredPresets: discovered.presets,
      discoveredPlugins: discovered.plugins,
    })

    // 保存初始 presets 和 plugins（字符串形式，稍后解析）
    this._initialPresets = merged.presets
    this._initialPlugins = merged.plugins

    this.setStage(ServiceStage.constructor)
  }

  /** 初始 presets（字符串形式） */
  private _initialPresets: string[] = []

  /** 初始 plugins（字符串形式） */
  private _initialPlugins: string[] = []

  /**
   * 设置生命周期阶段
   */
  setStage(stage: ServiceStage): void {
    this.stage = stage
    this.emit('stageChange', stage)
  }

  /**
   * 解析 package.json
   */
  resolvePackage(): any {
    const pkgPath = join(this.cwd, 'package.json')
    if (!existsSync(pkgPath)) return {}

    try {
      return JSON.parse(readFileSync(pkgPath, 'utf-8'))
    } catch (e) {
      return {}
    }
  }

  /**
   * 初始化流程
   */
  async init(): Promise<void> {
    this.setStage(ServiceStage.init)

    // 解析初始 presets 和 plugins
    if (this._initialPresets.length > 0) {
      this.initialPresets = await this.resolvePresets(this._initialPresets)
    }
    if (this._initialPlugins.length > 0) {
      this.initialPlugins = await this.resolvePlugins(this._initialPlugins)
    }

    // 初始化插件和 preset
    await this.initPresetsAndPlugins()

    // 初始化 hooks
    this.setStage(ServiceStage.initHooks)
    this.registerBuiltInHooks()

    // 触发 pluginReady
    this.setStage(ServiceStage.pluginReady)
    await this.applyPlugins({
      key: 'onPluginReady',
      type: ApplyPluginsType.event,
    })

    // 获取配置
    this.setStage(ServiceStage.getConfig)
    await this.setConfig()

    // 获取路径
    this.setStage(ServiceStage.getPaths)
    await this.setPaths()
  }

  /**
   * 初始化 Presets 和 Plugins
   *
   * 顺序：presets → preset 贡献的 plugins → 用户/discovered plugins → 额外 plugins
   * 这确保 registerMethods 等基础插件在其他插件之前加载。
   */
  async initPresetsAndPlugins(): Promise<void> {
    this.setStage(ServiceStage.initPlugins)

    // 1. 初始化用户配置的 presets（深度优先处理额外 presets）
    while (this.initialPresets.length) {
      const preset = this.initialPresets.shift()!
      await this.initPreset(preset)
    }
    while (this._extraPresets.length) {
      const preset = this._extraPresets.shift()!
      await this.initPreset(preset)
    }

    // 2. 处理 preset 贡献的 plugins（如 registerMethods、core 插件等）
    // 这些必须在用户/discovered plugins 之前加载，因为它们注册 hook 方法
    while (this._extraPlugins.length) {
      const plugin = this._extraPlugins.shift()!
      await this.initPlugin(plugin)
    }

    // 3. 初始化用户/discovered plugins
    while (this.initialPlugins.length) {
      const plugin = this.initialPlugins.shift()!
      await this.initPlugin(plugin)
    }
  }

  /**
   * 初始化单个 Preset
   */
  async initPreset(preset: PluginConfig): Promise<void> {
    const { id, key, apply } = preset

    // 检查是否已注册
    if (this.plugins[id]) {
      return
    }

    // 检查是否应该跳过
    if (this.skipPluginIds.has(id)) {
      return
    }

    // 注册到插件列表
    this.plugins[id] = preset

    // 创建 PluginAPI
    const api = this.getPluginAPI({ id, key, service: this })

    // 执行 preset
    // Backward compatibility:
    // 1) default export is apply(api) function
    // 2) default export is factory that returns { apply(api), presets?, plugins? }
    // 3) old format: { setup(api) } — wrapped by resolvePlugin as () => rawApply
    let result: any = await apply(api)
    if (result && typeof result === 'object') {
      // Old setup() format
      if (typeof result.setup === 'function' && typeof result.apply !== 'function') {
        await result.setup(api)
      }
      // New apply() format (double-call pattern)
      if (typeof result.apply === 'function') {
        const descriptorResult = await result.apply(api)
        result =
          descriptorResult && typeof descriptorResult === 'object'
            ? { ...result, ...descriptorResult }
            : result
      }
    }

    // 如果返回了 presets 和 plugins，添加到队列
    if (result && typeof result === 'object') {
      if (result.presets && result.presets.length > 0) {
        const resolvedPaths = this.resolveRelativePaths(result.presets, preset.path)
        const presetConfigs = await resolvePresets(resolvedPaths, { cwd: this.cwd })
        // 深度优先：插入到队列开头
        this._extraPresets.unshift(...presetConfigs)
      }
      if (result.plugins && result.plugins.length > 0) {
        const resolvedPaths = this.resolveRelativePaths(result.plugins, preset.path)
        const pluginConfigs = await resolvePlugins(resolvedPaths, { cwd: this.cwd })
        // 广度优先：添加到队列末尾
        this._extraPlugins.push(...pluginConfigs)
      }
    }
  }

  /**
   * 初始化单个 Plugin
   */
  async initPlugin(plugin: PluginConfig): Promise<void> {
    const { id, key, apply, enableBy = EnableBy.register } = plugin

    // 检查是否已注册
    if (this.plugins[id]) {
      return
    }

    // 检查是否应该跳过
    if (this.skipPluginIds.has(id)) {
      return
    }

    // 注册到插件列表
    this.plugins[id] = plugin

    // 创建 PluginAPI
    const api = this.getPluginAPI({ id, key, service: this })

    // 执行 plugin
    // Backward compatibility:
    // 1) default export is apply(api) function
    // 2) default export is factory that returns { apply(api) }
    // 3) old format: { setup(api) } — wrapped by resolvePlugin as () => rawApply
    const result: any = await apply(api)
    if (result && typeof result === 'object') {
      // Old setup() format
      if (typeof result.setup === 'function' && typeof result.apply !== 'function') {
        await result.setup(api)
      }
      // New apply() format (double-call pattern)
      if (typeof result.apply === 'function') {
        await result.apply(api)
      }
    }
  }

  /**
   * 设置配置
   */
  async setConfig(): Promise<void> {
    // 1. 收集插件的配置定义
    this.collectConfigDefinitions()

    // 2. 获取默认配置
    let defaultConfig = this.configInstance.getDefaultConfig()

    // 3. 应用 modifyDefaultConfig hook
    defaultConfig = await this.applyPlugins({
      key: 'modifyDefaultConfig',
      type: ApplyPluginsType.modify,
      initialValue: defaultConfig,
    })

    // 4. 加载用户配置
    await this.configInstance.loadUserConfig()

    // 5. 合并配置
    let config = this.configInstance.mergeConfig({
      defaultConfig,
      userConfig: this.configInstance.userConfig,
    })

    // 6. 应用 modifyAppConfig hook（新名称）
    config = await this.applyPlugins({
      key: 'modifyAppConfig',
      type: ApplyPluginsType.modify,
      initialValue: config,
    })

    // 7. 验证配置
    const validation = await this.configInstance.validateConfig(config)
    if (!validation.valid && validation.errors) {
      const errorMessage = this.configInstance.formatValidationErrors(validation.errors)
      throw new Error(errorMessage)
    }

    // 8. 设置最终配置
    this.config = config
    this.configInstance.finalConfig = config
  }

  /**
   * 收集插件的配置定义
   */
  private collectConfigDefinitions(): void {
    Object.values(this.plugins).forEach((plugin) => {
      if (plugin.config) {
        this.configInstance.registerDefinition({
          key: plugin.key,
          schema: plugin.config.schema,
          default: plugin.config.default,
          onChange: plugin.config.onChange,
        })
      }
    })
  }

  /**
   * 设置路径
   */
  async setPaths(): Promise<void> {
    // 默认路径（如果构造函数中已设置 absTmpPath，则使用它）
    let paths = {
      cwd: this.cwd,
      absSrcPath: `${this.cwd}/src`,
      absPagesPath: `${this.cwd}/src/pages`,
      absTmpPath: this.paths.absTmpPath || `${this.cwd}/.boe`,
      absNodeModulesPath: `${this.cwd}/node_modules`,
      absOutputPath: `${this.cwd}/dist`,
    }

    // 应用 modifyPaths hook
    paths = await this.applyPlugins({
      key: 'modifyPaths',
      type: ApplyPluginsType.modify,
      initialValue: paths,
    })

    this.paths = paths
  }

  /**
   * 写入临时文件
   */
  writeTmpFile(opts: { path: string; content: string }): void {
    const { path: filePath, content } = opts

    // 确保路径是相对路径
    const relativePath = filePath.startsWith('/') ? filePath.slice(1) : filePath

    // 构建完整路径
    const fullPath = join(this.paths.absTmpPath || `${this.cwd}/.boe`, relativePath)

    // 确保目录存在
    const dir = dirname(fullPath)
    try {
      mkdirSync(dir, { recursive: true })
    } catch (error) {
      // 目录可能已存在，忽略错误
    }

    // 写入文件
    try {
      writeFileSync(fullPath, content, 'utf-8')
      if (process.env.DEBUG_TMP_FILES) {
        console.log(`[writeTmpFile] Written: ${fullPath}`)
      }
    } catch (error) {
      console.error(`[writeTmpFile] Failed to write ${fullPath}:`, error)
      throw error
    }
  }

  /**
   * 注册内置 Hooks
   */
  private registerBuiltInHooks(): void {
    // 这些 hooks 已经通过 PluginAPI 的方法注册
    // 这里只需要确保它们的类型正确

    // 可以在这里添加一些验证逻辑
    const requiredHooks = [
      'onPluginReady',
      'modifyDefaultConfig',
      'modifyAppConfig',
      'modifyViteConfig',
      'modifyPaths',
      'onGenerateFiles',
      'addEntryImports',
      'addEntryCode',
      'modifyRoutes',
      'onDevServerStart',
      'onBuildStart',
      'onBuildComplete',
    ]

    requiredHooks.forEach((key) => {
      if (!this.hooks[key]) {
        this.hooks[key] = []
      }
    })
  }

  /**
   * 解析 Presets
   */
  async resolvePresets(presets: (string | PluginConfig)[]): Promise<PluginConfig[]> {
    return resolvePresets(presets, { cwd: this.cwd })
  }

  /**
   * 解析 Plugins
   */
  async resolvePlugins(plugins: (string | PluginConfig)[]): Promise<PluginConfig[]> {
    return resolvePlugins(plugins, { cwd: this.cwd })
  }

  /**
   * 解析相对路径：将 preset 返回的 ./xxx 相对路径转为包子路径
   */
  private resolveRelativePaths(
    paths: (string | PluginConfig)[],
    presetPath: string
  ): (string | PluginConfig)[] {
    const pkgName = presetPath.replace(/\/plugin$/, '')
    return paths.map((p) => {
      if (typeof p !== 'string' || !p.startsWith('./')) return p
      // './plugins/registerMethods' → '@boe/preset-buildin/plugins/registerMethods'
      return `${pkgName}/${p.slice(2)}`
    })
  }

  /**
   * 获取 PluginAPI（带 Proxy）
   */
  getPluginAPI(opts: { id: string; key: string; service: Service }): any {
    const api = new PluginAPI(opts)

    // 使用 Proxy 代理动态注册的方法
    return new Proxy(api, {
      get: (target, prop: string) => {
        // 如果是 API 自身的属性或方法，直接返回
        if (prop in target) {
          return (target as any)[prop]
        }

        // 如果是动态注册的方法，返回它
        if (prop in this.pluginMethods) {
          return this.pluginMethods[prop]
        }

        // 如果是 Service 的公共属性，返回它
        if (
          prop === 'cwd' ||
          prop === 'pkg' ||
          prop === 'env' ||
          prop === 'config' ||
          prop === 'paths'
        ) {
          return this[prop as keyof Service]
        }

        // 如果是枚举类型，返回它
        if (
          prop === 'ApplyPluginsType' ||
          prop === 'EnableBy' ||
          prop === 'ServiceStage' ||
          prop === 'ConfigChangeType'
        ) {
          return this[prop as keyof Service]
        }

        return undefined
      },
    })
  }

  /**
   * 获取或创建 Tapable Hook 实例
   */
  private getTapableHook(key: string): AsyncSeriesWaterfallHook<[any]> {
    if (!this._tapableHooks[key]) {
      this._tapableHooks[key] = new AsyncSeriesWaterfallHook(['memo'])
    }
    return this._tapableHooks[key]
  }

  /**
   * 检查插件是否启用
   */
  private isPluginEnabled(pluginId?: string): boolean {
    if (!pluginId) return true
    if (this.skipPluginIds.has(pluginId)) return false

    const plugin = this.plugins[pluginId]
    if (!plugin) return true

    if (this.userConfig && this.userConfig[plugin.key] === false) return false

    if (plugin.enableBy === EnableBy.config) {
      return !!(this.config && plugin.key in this.config && this.config[plugin.key] !== false)
    }

    return true
  }

  /**
   * 应用插件 hooks（基于 Tapable）
   */
  async applyPlugins(opts: ApplyPluginsOptions): Promise<any> {
    const { key, type, initialValue, args } = opts

    let hooks = this.hooks[key] || []

    hooks = filterSkippedHooks(hooks, this.skipPluginIds)

    hooks = hooks.filter((h) => this.isPluginEnabled(h.pluginId))

    hooks = sortHooks(hooks)

    if (process.env.DEBUG_HOOKS) {
      console.log(`[Hook] Applying: ${key} (${type})`)
      console.log(
        `[Hook] Order:`,
        hooks.map((h) => h.pluginId)
      )
    }

    const tapableHook = this.getTapableHook(key)
    tapableHook.taps = []

    switch (type) {
      case ApplyPluginsType.add: {
        for (let i = 0; i < hooks.length; i++) {
          const hook = hooks[i]
          tapableHook.tapPromise(
            { name: hook.pluginId || `${key}-${i}`, stage: i },
            async (memo) => {
              const result = await hook.fn(args)
              if (Array.isArray(result)) memo.push(...result)
              else if (result !== undefined) memo.push(result)
              return memo
            }
          )
        }
        return tapableHook.promise(initialValue || [])
      }

      case ApplyPluginsType.modify: {
        for (let i = 0; i < hooks.length; i++) {
          const hook = hooks[i]
          tapableHook.tapPromise({ name: hook.pluginId || `${key}-${i}`, stage: i }, async (memo) =>
            hook.fn(memo, args)
          )
        }
        return tapableHook.promise(initialValue)
      }

      case ApplyPluginsType.event: {
        for (let i = 0; i < hooks.length; i++) {
          const hook = hooks[i]
          tapableHook.tapPromise({ name: hook.pluginId || `${key}-${i}`, stage: i }, async () => {
            await hook.fn(args)
          })
        }
        await tapableHook.promise(undefined)
        break
      }

      default:
        throw new Error(`Unknown ApplyPluginsType: ${type}`)
    }
  }
}

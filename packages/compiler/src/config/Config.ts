import { loadConfig } from 'c12'
import { EventEmitter } from 'events'
import { watch } from 'chokidar'
import type { z } from 'zod'
import type { ConfigDefinition, UserConfig, ConfigLoadOptions } from '../types/config'

/**
 * 配置管理类
 */
export class Config extends EventEmitter {
  /** 工作目录 */
  cwd: string

  /** 配置文件名 */
  configFile: string

  /** 配置定义（从插件收集） */
  definitions: Map<string, ConfigDefinition> = new Map()

  /** 用户配置 */
  userConfig: UserConfig = {}

  /** 默认配置 */
  defaultConfig: any = {}

  /** 最终配置 */
  finalConfig: any = {}

  /** 配置文件监听器 */
  private watcher?: any

  constructor(opts: ConfigLoadOptions) {
    super()
    this.cwd = opts.cwd
    this.configFile = opts.configFile || 'boe'
  }

  /**
   * 注册配置定义
   */
  registerDefinition(def: ConfigDefinition): void {
    this.definitions.set(def.key, def)
  }

  /**
   * 加载用户配置
   */
  async loadUserConfig(): Promise<UserConfig> {
    const { config } = await loadConfig({
      name: this.configFile,
      cwd: this.cwd,
      defaults: {},
    })

    this.userConfig = config || {}
    return this.userConfig
  }

  /**
   * 获取默认配置
   */
  getDefaultConfig(): any {
    const defaults: any = {}

    this.definitions.forEach((def, key) => {
      if (def.default !== undefined) {
        defaults[key] = def.default
      }
    })

    return defaults
  }

  /**
   * 合并配置
   */
  mergeConfig(opts: { defaultConfig: any; userConfig: any }): any {
    const { defaultConfig, userConfig } = opts

    // 深度合并
    return this.deepMerge(defaultConfig, userConfig)
  }

  /**
   * 深度合并对象
   */
  private deepMerge(target: any, source: any): any {
    if (!source) return target
    if (!target) return source

    const result = { ...target }

    Object.keys(source).forEach((key) => {
      const targetValue = target[key]
      const sourceValue = source[key]

      if (this.isPlainObject(targetValue) && this.isPlainObject(sourceValue)) {
        result[key] = this.deepMerge(targetValue, sourceValue)
      } else {
        result[key] = sourceValue
      }
    })

    return result
  }

  /**
   * 判断是否为普通对象
   */
  private isPlainObject(obj: any): boolean {
    return Object.prototype.toString.call(obj) === '[object Object]'
  }

  /**
   * 验证配置
   */
  async validateConfig(config: any): Promise<{
    valid: boolean
    errors?: Array<{ key: string; message: string }>
  }> {
    const errors: Array<{ key: string; message: string }> = []

    // 验证每个配置项
    for (const [key, def] of this.definitions.entries()) {
      if (!def.schema) continue

      const value = config[key]

      try {
        // 如果 schema 是函数，先执行获取实际 schema
        const zod = await import('zod')
        const schema = typeof def.schema === 'function' ? def.schema(zod) : def.schema

        schema.parse(value)
      } catch (error: any) {
        errors.push({
          key,
          message: error.message || 'Validation failed',
        })
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    }
  }

  /**
   * 格式化验证错误
   */
  formatValidationErrors(errors: Array<{ key: string; message: string }>): string {
    const lines = ['Configuration validation failed:', '']

    errors.forEach(({ key, message }) => {
      lines.push(`  ❌ ${key}: ${message}`)
    })

    return lines.join('\n')
  }

  /**
   * 监听配置文件变更
   */
  watchConfig(callback: (config: any) => void): void {
    const configPaths = [
      `${this.cwd}/${this.configFile}.ts`,
      `${this.cwd}/${this.configFile}.js`,
      `${this.cwd}/${this.configFile}.mjs`,
    ]

    this.watcher = watch(configPaths, {
      ignoreInitial: true,
    })

    this.watcher.on('change', async () => {
      console.log('[Config] Configuration file changed, reloading...')

      // 清除 require 缓存
      configPaths.forEach((path) => {
        try {
          delete require.cache[require.resolve(path)]
        } catch (e) {
          // 文件可能不存在
        }
      })

      // 重新加载配置
      await this.loadUserConfig()

      // 触发回调
      callback(this.userConfig)
    })
  }

  /**
   * 停止监听
   */
  unwatchConfig(): void {
    if (this.watcher) {
      this.watcher.close()
      this.watcher = undefined
    }
  }
}

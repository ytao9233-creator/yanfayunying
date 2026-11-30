import { Service, ServiceStage, ApplyPluginsType } from '@boe/compiler'
import { createServer, build, InlineConfig } from 'vite'
import path from 'path'
import { boeVitePlugin } from './vite-plugin'

export interface BoeServiceOptions {
  cwd?: string
  env?: string
}

/**
 * BOE Service
 *
 * 继承 @boe/compiler 的 Service，添加 BOE 特定功能
 */
export class BoeService extends Service {
  constructor(opts: BoeServiceOptions = {}) {
    const cwd = opts.cwd || process.cwd()
    const env = opts.env || process.env.NODE_ENV || 'development'

    super({
      cwd,
      env,
      // 配置默认 preset（使用 /plugin 子路径）
      presets: ['@boe/preset-buildin/plugin'],
      // 临时文件目录：项目根目录下的 .boe/（对齐 fes.js 的 .fes/ 模式）
      absTmpPath: `${cwd}/src/.boe`,
    })
  }

  /**
   * 运行开发服务器
   */
  async dev(options: any = {}): Promise<void> {
    await this.init()

    this.setStage(ServiceStage.run)

    // 生成临时文件
    await this.applyPlugins({
      key: 'onGenerateFiles',
      type: ApplyPluginsType.event,
    })

    // 启动 Vite 开发服务器
    await this.startDevServer(options)
  }

  /**
   * 构建生产版本
   */
  async build(options: any = {}): Promise<void> {
    await this.init()

    this.setStage(ServiceStage.run)

    // 生成临时文件
    await this.applyPlugins({
      key: 'onGenerateFiles',
      type: ApplyPluginsType.event,
    })

    // 执行 Vite 构建
    await this.buildProduction(options)
  }

  /**
   * 启动开发服务器
   */
  private async startDevServer(options: any): Promise<void> {
    let config: InlineConfig = {
      configFile: path.resolve(this.cwd, 'vite.config.ts'),
      root: this.cwd,
      server: options,
      plugins: [...boeVitePlugin()],
      resolve: {
        alias: {
          boe: path.join(this.paths.absTmpPath, 'index.ts'),
          '@@': this.paths.absTmpPath,
        },
      },
    }

    // 应用插件修改 Vite 配置
    config = await this.applyPlugins({
      key: 'modifyViteConfig',
      type: ApplyPluginsType.modify,
      initialValue: config,
    })

    const server = await createServer(config)
    await server.listen()
    server.printUrls()
  }

  /**
   * 构建生产版本
   */
  private async buildProduction(options: any): Promise<void> {
    const { mode, ...buildOptions } = options

    let config: InlineConfig = {
      configFile: path.resolve(this.cwd, 'vite.config.ts'),
      root: this.cwd,
      mode: mode || 'production',
      build: buildOptions,
      plugins: [...boeVitePlugin()],
      resolve: {
        alias: {
          boe: path.join(this.paths.absTmpPath, 'index.ts'),
          '@@': this.paths.absTmpPath,
        },
      },
    }

    // 应用插件修改 Vite 配置
    config = await this.applyPlugins({
      key: 'modifyViteConfig',
      type: ApplyPluginsType.modify,
      initialValue: config,
    })

    await build(config)
  }
}

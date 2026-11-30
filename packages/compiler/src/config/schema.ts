import { z } from 'zod'

/**
 * 内置配置 Schema
 */
export const builtInConfigSchema = {
  /**
   * 别名配置
   */
  alias: z.record(z.string(), z.string()).optional(),

  /**
   * 定义全局变量
   */
  define: z.record(z.string(), z.any()).optional(),

  /**
   * 标题
   */
  title: z.string().optional(),

  /**
   * 全局 CSS
   */
  globalCSS: z.array(z.string()).optional(),

  /**
   * 路由配置
   */
  routes: z.array(z.any()).optional(),

  /**
   * 插件列表
   */
  plugins: z.array(z.union([z.string(), z.tuple([z.string(), z.any()])])).optional(),

  /**
   * Preset 列表
   */
  presets: z.array(z.union([z.string(), z.tuple([z.string(), z.any()])])).optional(),
}

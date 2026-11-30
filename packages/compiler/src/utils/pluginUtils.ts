import { resolve } from 'path'
import type { PluginConfig } from '../types'

/**
 * 解析插件或 preset（异步版本，使用 dynamic import）
 */
export async function resolvePlugin(
  plugin: string | PluginConfig,
  opts: { cwd: string; isPreset?: boolean }
): Promise<PluginConfig> {
  const { cwd, isPreset = false } = opts

  // 如果已经是 PluginConfig，直接返回
  if (typeof plugin === 'object') {
    return {
      ...plugin,
      isPreset,
    }
  }

  // 使用动态 import 加载插件（支持 ESM 和 monorepo）
  let pluginModule: any
  try {
    pluginModule = await import(plugin)
  } catch (e: any) {
    throw new Error(
      `Cannot resolve ${isPreset ? 'preset' : 'plugin'}: ${plugin}\nReason: ${e.message}\nStack: ${e.stack}`
    )
  }

  const rawApply = pluginModule.default || pluginModule

  let apply: (api: any) => any

  if (typeof rawApply === 'function') {
    // New format: export default () => ({ apply(api) {...} })
    apply = rawApply
  } else if (typeof rawApply === 'object' && rawApply !== null) {
    // Backward compatibility: old format { setup(api) {...} } or { apply(api) {...} }
    // Wrap in a factory function so the compiler can handle it uniformly
    if (typeof rawApply.setup === 'function' || typeof rawApply.apply === 'function') {
      apply = () => rawApply
    } else {
      throw new Error(
        `${isPreset ? 'Preset' : 'Plugin'} must export a function or an object with setup/apply method: ${plugin}`
      )
    }
  } else {
    throw new Error(`${isPreset ? 'Preset' : 'Plugin'} must export a function: ${plugin}`)
  }

  // 生成插件 ID 和 key
  const id = plugin
  const key = plugin
    .replace(/^.+\//, '')
    .replace(/^@/, '')
    .replace(/^boe-/, '')
    .replace(/^preset-/, '')
    .replace(/^plugin-/, '')

  return {
    id,
    key,
    path: plugin, // 在 ESM 中，我们使用包名而不是文件路径
    apply,
    isPreset,
    scope: plugin.endsWith('/plugin') ? 'build' : isPreset ? 'build' : 'runtime',
  }
}

/**
 * 批量解析插件
 */
export async function resolvePlugins(
  plugins: (string | PluginConfig)[],
  opts: { cwd: string }
): Promise<PluginConfig[]> {
  return Promise.all(plugins.map((plugin) => resolvePlugin(plugin, { ...opts, isPreset: false })))
}

/**
 * 批量解析 Presets
 */
export async function resolvePresets(
  presets: (string | PluginConfig)[],
  opts: { cwd: string }
): Promise<PluginConfig[]> {
  return Promise.all(presets.map((preset) => resolvePlugin(preset, { ...opts, isPreset: true })))
}

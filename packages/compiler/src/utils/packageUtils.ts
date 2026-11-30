import { existsSync, readFileSync } from 'fs'
import { join } from 'path'

/**
 * 检查包是否导出了 ./plugin 子路径
 */
function hasPluginExport(packageName: string, cwd: string): boolean {
  const pkgJsonPath = join(cwd, 'node_modules', packageName, 'package.json')
  if (!existsSync(pkgJsonPath)) return false

  try {
    const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf-8'))
    if (pkg.exports && typeof pkg.exports === 'object') {
      return './plugin' in pkg.exports
    }
    return false
  } catch {
    return false
  }
}

/**
 * 从 package.json 约定式发现插件
 *
 * 约定：
 * - @boe/preset-* → 检查是否有 /plugin 导出，有则作为编译时 preset
 * - @boe/plugin-* → 检查是否有 /plugin 导出，有则作为编译时 plugin
 */
export function discoverPluginsFromPackage(opts: { cwd: string }): {
  presets: string[]
  plugins: string[]
} {
  const { cwd } = opts
  const pkgPath = join(cwd, 'package.json')

  if (!existsSync(pkgPath)) {
    return { presets: [], plugins: [] }
  }

  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))
    const deps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    }

    const presets: string[] = []
    const plugins: string[] = []

    for (const name of Object.keys(deps)) {
      if (name.startsWith('@boe/preset-')) {
        if (hasPluginExport(name, cwd)) {
          presets.push(`${name}/plugin`)
        }
      } else if (name.startsWith('@boe/plugin-')) {
        if (hasPluginExport(name, cwd)) {
          plugins.push(`${name}/plugin`)
        }
      }
    }

    return { presets, plugins }
  } catch {
    return { presets: [], plugins: [] }
  }
}

/**
 * 合并用户配置和自动发现的插件
 */
export function mergePlugins(opts: {
  userPresets?: string[]
  userPlugins?: string[]
  discoveredPresets?: string[]
  discoveredPlugins?: string[]
}): {
  presets: string[]
  plugins: string[]
} {
  const {
    userPresets = [],
    userPlugins = [],
    discoveredPresets = [],
    discoveredPlugins = [],
  } = opts

  const presets = Array.from(new Set([...userPresets, ...discoveredPresets]))
  const plugins = Array.from(new Set([...userPlugins, ...discoveredPlugins]))

  return { presets, plugins }
}

import { existsSync, readFileSync, readdirSync } from 'fs'
import { join } from 'path'

type BoePackageMeta = {
  scope?: 'build' | 'runtime' | 'both'
  runtime?: boolean
  runtimeImport?: string
  exports?: string[]
  exportSources?: Record<string, string>
}

function readJson(path: string) {
  if (!existsSync(path)) return null

  try {
    return JSON.parse(readFileSync(path, 'utf-8'))
  } catch {
    return null
  }
}

function readAppPackage(cwd: string) {
  return readJson(join(cwd, 'package.json')) || {}
}

function readDependencyPackage(cwd: string, packageName: string) {
  return readJson(join(cwd, 'node_modules', packageName, 'package.json'))
}

function getBoeMeta(pkg: any): BoePackageMeta {
  return pkg?.boe || {}
}

function isRuntimePluginPackage(name: string, pkg: any) {
  if (!name.startsWith('@boe/plugin-')) return false

  const meta = getBoeMeta(pkg)
  if (meta.runtime !== undefined) return meta.runtime
  if (meta.scope) return meta.scope === 'runtime' || meta.scope === 'both'

  return false
}

function serializeRuntimeConfig(config: any) {
  return JSON.stringify(config ?? {}, (_key, value) => {
    if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'undefined') {
      return undefined
    }
    return value
  })
}
/**
 * 约定式发现运行时插件
 *
 * 只扫描 package.json dependencies 中显式声明 runtime 的 @boe/plugin-* 依赖。
 * devDependencies 仍可参与编译时插件发现，但不应自动进入浏览器运行时。
 */
function discoverRuntimePlugins(cwd: string): Array<{ name: string; importPath: string }> {
  const pkg = readAppPackage(cwd)
  const deps = pkg.dependencies || {}
  const plugins: Array<{ name: string; importPath: string }> = []

  const seen = new Set<string>()
  const scan = (name: string) => {
    if (seen.has(name)) return
    seen.add(name)
    const depPkg = readDependencyPackage(cwd, name)
    if (depPkg && isRuntimePluginPackage(name, depPkg)) {
      const meta = getBoeMeta(depPkg)
      plugins.push({ name, importPath: meta.runtimeImport || name })
    }
  }

  for (const name of Object.keys(deps)) {
    scan(name)
  }
  const boeDir = join(cwd, 'node_modules', '@boe')
  if (existsSync(boeDir)) {
    for (const entry of readdirSync(boeDir, { withFileTypes: true })) {
      if ((entry.isDirectory() || entry.isSymbolicLink()) && entry.name.startsWith('plugin-')) {
        scan(`@boe/${entry.name}`)
      }
    }
  }

  return plugins
}

/**
 * 约定式发现插件导出
 *
 * 自动从包的 package.json 中读取 exports 信息，
 * 生成 boe 虚拟模块的 re-export 语句。
 */
function discoverPluginExports(cwd: string): Array<{ from: string; names: string[] }> {
  const pkg = readAppPackage(cwd)
  const deps = pkg.dependencies || {}
  const exports: Array<{ from: string; names: string[] }> = []

  // Core always exported
  exports.push({ from: '@boe/core', names: ['*'] })

  // Collect @boe/plugin-* from both direct deps and node_modules
  const pluginNames = new Set<string>()
  for (const name of Object.keys(deps)) {
    if (name.startsWith('@boe/plugin-')) pluginNames.add(name)
  }
  const boeDir = join(cwd, 'node_modules', '@boe')
  if (existsSync(boeDir)) {
    for (const entry of readdirSync(boeDir, { withFileTypes: true })) {
      if ((entry.isDirectory() || entry.isSymbolicLink()) && entry.name.startsWith('plugin-')) {
        pluginNames.add(`@boe/${entry.name}`)
      }
    }
  }

  for (const name of pluginNames) {
    const pluginPkg = readDependencyPackage(cwd, name)
    if (!pluginPkg) continue

    const meta = getBoeMeta(pluginPkg)
    const exportNames = (meta.exports || pluginPkg.boeExports) as string[] | undefined

    if (exportNames && exportNames.length > 0) {
      const groupedBySource = new Map<string, string[]>()
      for (const exportName of exportNames) {
        const source = meta.exportSources?.[exportName] || name
        groupedBySource.set(source, [...(groupedBySource.get(source) || []), exportName])
      }
      for (const [from, names] of groupedBySource) {
        exports.push({ from, names })
      }
    }
  }

  return exports
}

function scanVueRouteBlocks(
  modulesDir: string
): Map<string, { name?: string; path?: string; meta?: Record<string, any> }> {
  const result = new Map<string, any>()
  if (!existsSync(modulesDir)) return result

  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.name.endsWith('.vue')) {
        try {
          const src = readFileSync(full, 'utf-8')
          const m = src.match(/<route>\s*([\s\S]*?)\s*<\/route>/)
          if (m) {
            result.set(full.replace(/\\/g, '/'), JSON.parse(m[1].trim()))
          }
        } catch {}
      }
    }
  }

  walk(modulesDir)
  return result
}

/**
 * 核心文件生成插件
 *
 * 生成 entry.ts、routes.ts、index.ts 到 .boe-{env}/ 目录
 */
export default () => {
  return {
    async apply(api: any) {
      api.onGenerateFiles(async () => {
        const runtimePlugins = discoverRuntimePlugins(api.cwd)
        const pluginExports = discoverPluginExports(api.cwd)

        // Check for App.vue
        const appVuePath = join(api.cwd, 'src', 'App.vue')
        const hasAppVue = existsSync(appVuePath)

        // Check for layout directory
        const layoutIndexPath = join(api.cwd, 'src', 'layout', 'index.ts')
        const hasLayouts = existsSync(layoutIndexPath)

        // ---- Generate routes.ts ----
        const routesConfigPath = join(api.cwd, 'src', 'routes.config.ts')
        const hasRoutesConfig = existsSync(routesConfigPath)

        let userRoutes: any[] = []
        if (hasRoutesConfig) {
          try {
            const { default: createJiti } = await import('jiti')
            const jiti = createJiti(api.cwd)
            const importedRoutes = (await jiti.import(routesConfigPath, {
              default: false,
            } as any)) as Record<string, any>
            for (const [key, value] of Object.entries(importedRoutes)) {
              if (key !== 'default' && Array.isArray(value)) {
                userRoutes.push(...value)
              }
            }
          } catch (e) {
            console.warn('[@boe/preset-buildin] Failed to import routes.config.ts', e)
          }
        }

        const modulesDir = join(api.cwd, 'src', 'modules')
        const toImportPath = (p: string) => p.replace(/\\/g, '/')

        const flattenRoutes = (
          routes: any[],
          parentPath = '',
          parentMeta: Record<string, any> = {}
        ): any[] => {
          const result: any[] = []
          for (const route of routes) {
            const fullPath = route.path.startsWith('/')
              ? route.path
              : `${parentPath}/${route.path}`.replace(/\/+/g, '/')

            const mergedMeta = { ...parentMeta, ...(route.meta || {}) }

            if (route.children && route.children.length > 0) {
              result.push(...flattenRoutes(route.children, fullPath, mergedMeta))
            } else {
              const segments = fullPath.split('/').filter(Boolean)
              let componentPath = route.component

              if (!componentPath && segments.length >= 1) {
                const moduleDir = segments[0]
                const pageName = segments.length >= 2 ? segments.slice(1).join('/') : 'index'

                const toPascalCase = (str: string) =>
                  str
                    .split('-')
                    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                    .join('')
                const pascalName = toPascalCase(pageName)

                const candidates = [
                  join(modulesDir, moduleDir, 'pages', `${pageName}.vue`),
                  join(modulesDir, moduleDir, 'pages', `${pascalName}.vue`),
                  join(modulesDir, moduleDir, 'pages', pageName, 'index.vue'),
                  join(modulesDir, moduleDir, 'pages', pascalName, 'index.vue'),
                ]
                for (const candidate of candidates) {
                  if (existsSync(candidate)) {
                    componentPath = toImportPath(candidate)
                    break
                  }
                }
              }

              result.push({
                path: fullPath,
                component: componentPath,
                redirect: route.redirect,
                meta: mergedMeta,
                name: route.name,
              })
            }
          }
          return result
        }

        let allRoutes = flattenRoutes(userRoutes)

        const routeBlockMap = scanVueRouteBlocks(modulesDir)
        const srcDir = join(api.cwd, 'src').replace(/\\/g, '/')

        const toRelComponent = (absPath: string) =>
          absPath.startsWith(srcDir + '/') ? '#/' + absPath.slice(srcDir.length + 1) : absPath

        for (const route of allRoutes) {
          if (route.redirect) continue

          if (route.component) {
            let abs: string
            if (route.component.startsWith('#/') || route.component.startsWith('#\\')) {
              abs = (srcDir + '/' + route.component.slice(2)).replace(/\\/g, '/')
            } else {
              abs = route.component.replace(/\\/g, '/')
            }
            const block = routeBlockMap.get(abs)
            if (block) {
              if (!route.name && block.name) route.name = block.name
              if (block.meta) {
                route.meta = { ...block.meta, ...(route.meta || {}) }
              }
              routeBlockMap.delete(abs)
            }
            continue
          }

          if (route.path) {
            for (const [absPath, block] of routeBlockMap) {
              if (block.path === route.path) {
                route.component = toRelComponent(absPath)
                if (!route.name && block.name) route.name = block.name
                if (block.meta) {
                  route.meta = { ...block.meta, ...(route.meta || {}) }
                }
                routeBlockMap.delete(absPath)
                break
              }
            }
          }
        }

        const existingPaths = new Set(allRoutes.map((r: any) => r.path))

        for (const [absPath, block] of routeBlockMap) {
          if (!block.path || existingPaths.has(block.path)) continue
          allRoutes.push({
            path: block.path,
            component: toRelComponent(absPath),
            name: block.name,
            meta: { layout: 'MainLayout', ...(block.meta || {}) },
          })
        }

        allRoutes = await api.applyPlugins({
          key: 'modifyRoutes',
          type: api.service.ApplyPluginsType.modify,
          initialValue: allRoutes,
        })

        const routeEntries = allRoutes.map((route: any) => {
          const meta = JSON.stringify(route.meta || {})
          const name = route.name ? `name: '${route.name}',` : ''

          if (route.redirect) {
            return `  { path: '${route.path}', redirect: '${route.redirect}' }`
          }

          if (typeof route.component === 'string') {
            if (route.component.startsWith('@') || route.component.includes('::')) {
              const [pkg, exportName] = route.component.split('::')
              return `  { path: '${route.path}', component: () => import('${pkg}').then(m => m.${exportName}), meta: ${meta}, ${name} }`
            }
            return `  { path: '${route.path}', component: () => import('${route.component}'), meta: ${meta}, ${name} }`
          }

          return `  { path: '${route.path}', meta: ${meta}, ${name} }`
        })

        const routesContent = `export const routes = [\n${routeEntries.join(',\n')}\n];\n\nexport default routes;`
        api.writeTmpFile({ path: 'routes.ts', content: routesContent })

        // ---- Generate entry.ts ----
        const pluginImports = runtimePlugins
          .map(({ importPath }, i) => `import plugin${i} from '${importPath}';`)
          .join('\n')
        const pluginArray = runtimePlugins.map((_, i) => `plugin${i}`).join(', ')

        const themeCssImport = runtimePlugins.some(({ name }) => name === '@boe/plugin-theme')
          ? "import '@boe/plugin-theme/style.css';"
          : ''

        const entryContent = `
import { createApp } from '@boe/runtime';
${themeCssImport}
${pluginImports}
${hasAppVue ? "import App from '#/App.vue';" : ''}
import * as UserConfigModule from '#/main';
import routes from './routes';
${hasLayouts ? "import * as layouts from '#/layout';" : ''}

const plugins = [${pluginArray}] as unknown as import('@boe/runtime').PluginModule[];

const compileConfig = ${serializeRuntimeConfig(api.config)};

const defaultConfig = {
  routes,
};

const userConfig = {
  ...(UserConfigModule.default || {}),
  ...UserConfigModule
};
delete userConfig.default;

// 深合并配置层，保证嵌套对象（如 login）中编译期注入的字段（如 login.providerId）
// 不会被仅提供部分字段的用户配置（main.ts 的 login）整体覆盖。后者优先级更高，
// 仅同名标量与数组被替换，其余键递归合并。
function __isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function __deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
): Record<string, unknown> {
  for (const key of Object.keys(source)) {
    const sv = source[key];
    const tv = target[key];
    if (__isPlainObject(tv) && __isPlainObject(sv)) {
      target[key] = __deepMerge({ ...tv }, sv);
    } else {
      target[key] = sv;
    }
  }
  return target;
}

const finalConfig = [defaultConfig, compileConfig, userConfig].reduce(
  (acc, cfg) => __deepMerge(acc, cfg),
  {}
);

const app = createApp(${hasAppVue ? 'App' : '{}'}, plugins, finalConfig${hasLayouts ? ', layouts' : ''});

app.then(({ mount }) => {
  mount('#app');
});
`
        api.writeTmpFile({ path: 'entry.ts', content: entryContent.trim() })

        // ---- Generate index.ts (boe virtual module exports) ----
        const indexExports = pluginExports
          .map(({ from, names }) => {
            if (names.length === 1 && names[0] === '*') {
              return `export * from '${from}';`
            }
            return `export { ${names.join(', ')} } from '${from}';`
          })
          .join('\n')

        api.writeTmpFile({ path: 'index.ts', content: indexExports })
      })
    },
  }
}

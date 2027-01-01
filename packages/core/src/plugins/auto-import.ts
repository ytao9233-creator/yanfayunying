import { z } from 'zod'
import { PluginAPI } from '@boe/compiler'
import path from 'path'
import fs from 'fs'

interface AutoImportPluginOptions {
  components?: Record<string, any>
  autoImport?: Record<string, any>
}

const isObject = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const mergeAutoImportPluginOptions = (
  base: AutoImportPluginOptions,
  patch: unknown
): AutoImportPluginOptions => {
  if (!isObject(patch)) {
    return base
  }

  const next: AutoImportPluginOptions = {
    ...base,
  }

  if (isObject(patch.components)) {
    next.components = {
      ...(isObject(base.components) ? base.components : {}),
      ...patch.components,
    }
  }

  if (isObject(patch.autoImport)) {
    next.autoImport = {
      ...(isObject(base.autoImport) ? base.autoImport : {}),
      ...patch.autoImport,
    }
  }

  return next
}

const isObjectPlugin = (value: unknown): value is { name?: string } =>
  typeof value === 'object' && value !== null

const getPluginName = (plugin: unknown) =>
  isObjectPlugin(plugin) && typeof plugin.name === 'string' ? plugin.name : ''

const insertBeforeVuePlugins = (plugins: any[], plugin: any) => {
  if (!Array.isArray(plugins)) {
    return [plugin]
  }

  // unplugin-vue-components / unplugin-auto-import should run before vue SFC transform.
  const vuePluginIndex = plugins.findIndex((item) => getPluginName(item).startsWith('vite:vue'))
  if (vuePluginIndex >= 0) {
    plugins.splice(vuePluginIndex, 0, plugin)
    return plugins
  }

  plugins.push(plugin)
  return plugins
}

export default async (api: PluginAPI) => {
  api.describe({
    key: 'autoImport',
    config: {
      schema: z.object({}),
      default: {},
    },
  })

  // 1. Pre-load dependencies
  let Components: any
  let AutoImport: any

  try {
    const mod = await import('unplugin-vue-components/vite')
    Components = mod.default || mod
  } catch (e) {
    console.warn('[Core] Failed to load unplugin-vue-components/vite', e)
  }

  try {
    const mod = await import('unplugin-auto-import/vite')
    AutoImport = mod.default || mod
  } catch (e) {
    console.warn('[Core] Failed to load unplugin-auto-import/vite', e)
  }

  // 2. Modify Config synchronously (or returning object directly)
  api.modifyViteConfig(async (config: any) => {
    config.plugins = config.plugins || []
    const mode = api.env || 'development'
    const boeDir = path.join(api.cwd, '.boe')
    // EXPLICITLY assign back to config to ensure shared reference
    config.componentResolvers = config.componentResolvers || []
    const resolvers = config.componentResolvers

    // Create a dynamic resolver that delegates to all registered componentResolvers.
    // This ensures resolvers registered after this plugin (like @boe/plugin-tiny-ui)
    // are still used, because the resolver reads from the array at resolve-time.
    const dynamicResolver = (name: string) => {
      for (const resolver of resolvers) {
        const result = typeof resolver === 'function' ? resolver(name) : resolver.resolve?.(name)
        if (result) return result
      }
      return undefined
    }

    let boeImports: string[] = []
    const autoImportMetaPath = path.join(boeDir, 'auto-imports.json')
    if (fs.existsSync(autoImportMetaPath)) {
      try {
        boeImports = JSON.parse(fs.readFileSync(autoImportMetaPath, 'utf-8'))
      } catch (e) {
        console.warn('[Core] Failed to read auto-imports.json', e)
      }
    }

    const defaultOptions: AutoImportPluginOptions = {
      components: {
        resolvers: [dynamicResolver],
        dts: path.resolve(boeDir, 'components.d.ts'),
        include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
        transformer: 'vue3',
      },
      autoImport: {
        resolvers: [],
        dts: path.resolve(boeDir, 'auto-imports.d.ts'),
        imports: ['vue', 'vue-router', 'pinia', { boe: boeImports }],
        vueTemplate: true,
      },
    }

    // Support direct config-style override:
    // config.autoImportPlugin = { components: {...}, autoImport: {...} }
    let autoImportPluginOptions = mergeAutoImportPluginOptions(
      defaultOptions,
      config.autoImportPlugin
    )

    // Support plugin-level overrides via modifyAutoImportPluginOptions hook.
    autoImportPluginOptions = mergeAutoImportPluginOptions(
      autoImportPluginOptions,
      await api.applyPlugins({
        key: 'modifyAutoImportPluginOptions',
        type: api.service.ApplyPluginsType.modify,
        initialValue: autoImportPluginOptions,
        args: {
          mode,
          boeDir,
          componentResolvers: resolvers,
        },
      })
    )

    const componentOptions = {
      ...(isObject(autoImportPluginOptions.components) ? autoImportPluginOptions.components : {}),
    }
    const configuredResolvers = Array.isArray(componentOptions.resolvers)
      ? [...componentOptions.resolvers]
      : []
    if (!configuredResolvers.includes(dynamicResolver)) {
      configuredResolvers.push(dynamicResolver)
    }
    componentOptions.resolvers = configuredResolvers
    componentOptions.dts = componentOptions.dts ?? path.resolve(boeDir, 'components.d.ts')
    componentOptions.include =
      Array.isArray(componentOptions.include) && componentOptions.include.length > 0
        ? componentOptions.include
        : [/\.vue$/, /\.vue\?vue/, /\.md$/]
    componentOptions.transformer = componentOptions.transformer ?? 'vue3'

    const autoImportOptions = {
      ...(isObject(autoImportPluginOptions.autoImport) ? autoImportPluginOptions.autoImport : {}),
    }
    autoImportOptions.resolvers = Array.isArray(autoImportOptions.resolvers)
      ? autoImportOptions.resolvers
      : []
    autoImportOptions.dts = autoImportOptions.dts ?? path.resolve(boeDir, 'auto-imports.d.ts')
    autoImportOptions.imports =
      Array.isArray(autoImportOptions.imports) && autoImportOptions.imports.length > 0
        ? autoImportOptions.imports
        : ['vue', 'vue-router', 'pinia', { boe: boeImports }]
    autoImportOptions.vueTemplate = autoImportOptions.vueTemplate ?? true

    if (Components) {
      const componentsPlugin = Components(componentOptions)
      insertBeforeVuePlugins(config.plugins, componentsPlugin)
    }

    if (AutoImport) {
      const autoImportPluginInstance = AutoImport(autoImportOptions)
      insertBeforeVuePlugins(config.plugins, autoImportPluginInstance)
    }

    return config
  })
}

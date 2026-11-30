import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'
import { loadEnv } from 'vite'
import path, { dirname } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'

// ESM-compatible __dirname (fixes Docker/Linux build where CommonJS __dirname is undefined)
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const require = createRequire(import.meta.url)

export default () => ({
  async apply(api: PluginAPI) {
    api.describe({
      key: 'login',
      config: {
        schema: z.object({
          title: z.string().optional(),
          footerText: z.string().optional(),
          isTitlePrefix: z.boolean().default(true),
          titlePrefix: z.string().default('BOE'),
          bgSrc: z.string().optional(),
          formBgSrc: z.string().optional(),
          logoSrc: z.string().optional(),
          defaultUsername: z.string().optional(),
          defaultPassword: z.string().optional(),
          usernamePlaceholder: z.string().optional(),
          passwordPlaceholder: z.string().optional(),
          verifyCodePlaceholder: z.string().optional(),
          isHiddenPassword: z.boolean().default(false),
          isShowPasswordIcon: z.boolean().default(true),
          isVerifyCode: z.boolean().default(false),
          verifyWait: z.number().default(60),
          isManualCountdown: z.boolean().default(false),
          usernameIcon: z.string().default('icon-user'),
          passwordIcon: z.string().default('icon-lock'),
          verifyCodeIcon: z.string().default('icon-boe-anquan1'),
          isTabs: z.boolean().default(false),
          isClearTabs: z.boolean().default(false),
          tabs: z.array(z.any()).optional(),
          showFormLogo: z.boolean().default(true),
          debounce: z.number().default(300),
          autocomplete: z.union([z.boolean(), z.string()]).default('off'),
          hasProtocol: z.boolean().default(false),
          protocolText: z.string().optional(),
          enablePasswordEncryption: z.boolean().default(false),
          providerId: z.string().optional(),
          passwordEncryption: z
            .object({
              publicKeyApi: z.string().optional(),
              staticPublicKey: z.string().optional(),
              cacheKey: z.string().optional(),
            })
            .optional(),
        }),
        default: {
          title: '登 录',
          isTitlePrefix: true,
          titlePrefix: 'BOE',
          hasProtocol: false,
        },
      },
    })

    api.describe({
      key: 'maxTabs',
      config: {
        schema: z.number().int().positive().optional(),
        default: 10,
      },
    })

    api.describe({
      key: 'manualDownload',
      config: {
        schema: z
          .object({
            enabled: z.boolean().default(false),
            url: z.string().optional(),
          })
          .optional(),
        default: {
          enabled: false,
        },
      },
    })

    api.describe({
      key: 'menu',
      config: {
        schema: z
          .object({
            showCustom: z.boolean().default(false),
          })
          .optional(),
        default: {
          showCustom: false,
        },
      },
    })

    // Scan local components - Removed in favor of dynamic check in resolver
    const fs = await import('fs')

    const resolvePackageDir = (packageName: string) => {
      const packageJsonPath = `${packageName}/package.json`
      const searchPaths = [api.cwd, __dirname]

      for (const searchPath of searchPaths) {
        try {
          const resolvedPath = require.resolve(packageJsonPath, { paths: [searchPath] })
          return path.dirname(resolvedPath)
        } catch {
          // try next lookup path
        }
      }

      return undefined
    }

    const localComponentExports = new Set<string>()
    const tinyVueExports = new Set<string>()
    let tinyVueLoadError: Error | null = null
    const openTinyStyleCache = new Map<string, string | string[] | undefined>()
    const tinyVueDir = resolvePackageDir('@opentiny/vue')
    const openTinyThemeDir = resolvePackageDir('@opentiny/vue-theme')
    const boeThemeDir = resolvePackageDir('@boe/plugin-theme')

    const toKebabCase = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
    const openTinyStyleAliases: Record<string, string> = {
      Message: 'notify',
      TinyMessage: 'notify',
    }
    const toPascalCase = (value: string) =>
      value
        .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
        .replace(/^(.)/, (_, c) => c.toUpperCase())

    const addLocalExport = (name: string) => {
      if (/^A[A-Za-z0-9_]*$/.test(name)) {
        localComponentExports.add(name)
      }
    }

    const addTinyVueExport = (name: string) => {
      if (/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) {
        tinyVueExports.add(name)
      }
    }

    const collectExportsFromSource = (sourceCode: string) => {
      const directExportRE = /export\s+(?:const|function|class|let|var)\s+(A[A-Za-z0-9_]*)/g
      for (const match of sourceCode.matchAll(directExportRE)) {
        addLocalExport(match[1])
      }

      const namedExportRE = /export\s*\{([^}]+)\}/g
      for (const match of sourceCode.matchAll(namedExportRE)) {
        const entries = match[1]
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean)

        entries.forEach((entry) => {
          const aliasMatch = entry.match(/\bas\s+([A-Za-z0-9_]+)/)
          const candidateName = aliasMatch ? aliasMatch[1] : entry.split(/\s+/)[0]
          addLocalExport(candidateName)
        })
      }
    }

    const collectTinyVueExportsFromSource = (sourceCode: string) => {
      const importRE = /import\s+([A-Za-z0-9_]+)\s+from\s+['"][^'"]+['"]/g
      for (const match of sourceCode.matchAll(importRE)) {
        addTinyVueExport(match[1])
      }

      const exportDeclRE = /export\s+declare\s+(?:const|function|class)\s+([A-Za-z0-9_]+)/g
      for (const match of sourceCode.matchAll(exportDeclRE)) {
        addTinyVueExport(match[1])
      }

      const namedExportRE = /export\s*\{([^}]+)\}/g
      for (const match of sourceCode.matchAll(namedExportRE)) {
        const entries = match[1]
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean)

        entries.forEach((entry) => {
          // Handle "X as Y" format (e.g., "Grid as TinyGrid")
          const aliasMatch = entry.match(/^([A-Za-z0-9_]+)\s+as\s+([A-Za-z0-9_]+)$/)
          if (aliasMatch) {
            addTinyVueExport(aliasMatch[1])
            addTinyVueExport(aliasMatch[2])
            return
          }

          // Handle "Y: X" format (e.g., "TinyGrid: Grid" - common in re-exports)
          const colonAliasMatch = entry.match(/^([A-Za-z0-9_]+)\s*:\s*([A-Za-z0-9_]+)$/)
          if (colonAliasMatch) {
            addTinyVueExport(colonAliasMatch[1]) // alias (TinyGrid)
            addTinyVueExport(colonAliasMatch[2]) // original (Grid)
            return
          }

          const defaultAliasMatch = entry.match(/^default\s+as\s+([A-Za-z0-9_]+)$/)
          if (defaultAliasMatch) {
            addTinyVueExport(defaultAliasMatch[1])
            return
          }

          addTinyVueExport(entry)
        })
      }
    }

    const collectLocalComponentExports = () => {
      let componentsDir = path.join(__dirname, 'components')
      if (!fs.existsSync(componentsDir)) {
        componentsDir = path.join(__dirname, 'src/components')
      }

      if (!fs.existsSync(componentsDir)) {
        return
      }

      const resolvePublicComponentDirs = () => {
        const publicDirs = new Set<string>()
        const rootIndexCandidates = ['index.ts', 'index.tsx', 'index.js', 'index.mjs', 'index.cjs']
        const rootIndexFile = rootIndexCandidates.find((fileName) =>
          fs.existsSync(path.join(componentsDir, fileName))
        )

        if (!rootIndexFile) {
          return publicDirs
        }

        const rootSource = fs.readFileSync(path.join(componentsDir, rootIndexFile), 'utf-8')
        const exportDirRE = /export\s+\*\s+from\s+['"]\.\/([^'"/]+)['"]/g
        for (const match of rootSource.matchAll(exportDirRE)) {
          publicDirs.add(match[1])
        }

        return publicDirs
      }

      const publicComponentDirs = resolvePublicComponentDirs()
      const hasPublicDirFilter = publicComponentDirs.size > 0

      const componentEntries = fs.readdirSync(componentsDir, { withFileTypes: true })
      const indexCandidates = ['index.ts', 'index.tsx', 'index.js', 'index.mjs', 'index.cjs']

      for (const entry of componentEntries) {
        if (!entry.isDirectory() || entry.name.startsWith('__')) {
          continue
        }

        if (hasPublicDirFilter && !publicComponentDirs.has(entry.name)) {
          continue
        }

        const componentDir = path.join(componentsDir, entry.name)
        const indexFile = indexCandidates.find((fileName) =>
          fs.existsSync(path.join(componentDir, fileName))
        )

        if (!indexFile) {
          continue
        }

        try {
          const sourceCode = fs.readFileSync(path.join(componentDir, indexFile), 'utf-8')
          collectExportsFromSource(sourceCode)
        } catch (error) {
          console.warn(`[PluginTinyUI] Failed to scan exports in ${entry.name}`, error)
        }
      }
    }

    const collectTinyVueExports = () => {
      if (!tinyVueDir) {
        tinyVueLoadError = new Error(
          'Cannot resolve @opentiny/vue/package.json from current workspace'
        )
        return
      }

      const sourceCandidates = [
        'index.d.ts',
        'index.js',
        'pc.d.ts',
        'pc.js',
        'mobile-first.d.ts',
        'mobile-first.js',
      ]

      let hasScannedSource = false
      for (const sourceFile of sourceCandidates) {
        const sourcePath = path.join(tinyVueDir, sourceFile)
        if (!fs.existsSync(sourcePath)) {
          continue
        }

        hasScannedSource = true
        try {
          const sourceCode = fs.readFileSync(sourcePath, 'utf-8')
          collectTinyVueExportsFromSource(sourceCode)
        } catch (error) {
          console.warn(`[PluginTinyUI] Failed to scan tiny-vue exports from ${sourceFile}`, error)
        }
      }

      if (!hasScannedSource) {
        tinyVueLoadError = new Error(`Cannot find @opentiny/vue entry files under ${tinyVueDir}`)
      }
    }

    collectLocalComponentExports()
    collectTinyVueExports()

    const resolveOpenTinyStyle = (exportName: string) => {
      if (openTinyStyleCache.has(exportName)) {
        return openTinyStyleCache.get(exportName)
      }

      // Only inject sideEffects when theme package exists in consumer app.
      if (!openTinyThemeDir || !fs.existsSync(openTinyThemeDir)) {
        openTinyStyleCache.set(exportName, undefined)
        return undefined
      }

      const kebabName = openTinyStyleAliases[exportName] ?? toKebabCase(exportName)
      const componentStylePath = path.join(openTinyThemeDir, kebabName, 'index.css')

      let styleImport: string | string[] | undefined
      if (fs.existsSync(componentStylePath)) {
        const openTinyStyleImport = `@opentiny/vue-theme/${kebabName}/index.css`
        styleImport = boeThemeDir
          ? [openTinyStyleImport, '@boe/plugin-theme/tiny-overrides.css']
          : openTinyStyleImport
      }

      openTinyStyleCache.set(exportName, styleImport)
      return styleImport
    }

    const resolveLocalExportName = (name: string) => {
      if (name.startsWith('A') && localComponentExports.has(name)) {
        return name
      }

      return undefined
    }

    const resolveTinyVueExportName = (name: string) => {
      if (name.startsWith('A') && name.length > 1) {
        return toPascalCase(name.slice(1))
      }

      if (name.startsWith('Tiny') && name.length > 4) {
        return toPascalCase(name.slice(4))
      }

      return ''
    }

    const resolveFromTinyVue = (rawName: string, tinyExportName: string) => {
      const matchedExport = [tinyExportName, `Tiny${tinyExportName}`].find((name) =>
        tinyVueExports.has(name)
      )

      if (!matchedExport) {
        // Return undefined to let other resolvers or Vue's default resolution handle it.
        const tinyVueReason = tinyVueLoadError
          ? `@opentiny/vue load failed: ${tinyVueLoadError.message}`
          : `@opentiny/vue has no export "${tinyExportName}"`
        console.warn(
          `[BoeTinyVueResolver] Skipping "${rawName}": not in @boe/plugin-tiny-ui, ${tinyVueReason}.`
        )
        return undefined
      }

      return {
        name: matchedExport,
        from: '@opentiny/vue',
        sideEffects: resolveOpenTinyStyle(tinyExportName),
      }
    }

    // Custom Resolver
    const BoeTinyVueResolver = (name: string) => {
      // Skip short names and names starting with digits
      if (name.length < 2 || /^\d/.test(name)) {
        return
      }

      // Ignore AIcon* components; let @boe/plugin-icon handle them.
      if (name.startsWith('AIcon')) {
        return
      }

      const localExportName = resolveLocalExportName(name)
      if (localExportName) {
        return {
          name: localExportName,
          from: '@boe/plugin-tiny-ui',
          sideEffects: '@boe/plugin-tiny-ui/style.css',
        }
      }

      const tinyExportName = resolveTinyVueExportName(name)
      if (tinyExportName) {
        return resolveFromTinyVue(name, tinyExportName)
      }

      return
    }

    // Dynamically registered by registerMethods
    const modifyAutoImportPluginOptions = (api as any).modifyAutoImportPluginOptions
    const supportsAutoImportOptionHook = typeof modifyAutoImportPluginOptions === 'function'

    if (supportsAutoImportOptionHook) {
      modifyAutoImportPluginOptions((options: any) => {
        const safeOptions = options && typeof options === 'object' ? options : {}
        const componentOptions =
          safeOptions.components && typeof safeOptions.components === 'object'
            ? { ...safeOptions.components }
            : {}
        const resolvers = Array.isArray(componentOptions.resolvers)
          ? [...componentOptions.resolvers]
          : []

        if (!resolvers.includes(BoeTinyVueResolver)) {
          resolvers.unshift(BoeTinyVueResolver)
        }

        componentOptions.resolvers = resolvers

        return {
          ...safeOptions,
          components: componentOptions,
        }
      })
    }

    // 编译期从宿主 App 的 .env 读取 VITE_PROVIDER_ID 写入 login.providerId。
    // 组件发布为预构建产物，运行时看不到 App 的 Vite env，必须在构建期解析。
    // 仅在 boe.config.ts 未显式配置 providerId 时生效，不覆盖用户显式配置。
    api.modifyAppConfig((config: any) => {
      config.login = config.login || {}
      if (!config.login.providerId) {
        try {
          const env = loadEnv(api.env, api.cwd, 'VITE_')
          if (env.VITE_PROVIDER_ID) {
            config.login.providerId = env.VITE_PROVIDER_ID
          }
        } catch {
          // loadEnv 不可用时静默跳过，回退到 config.ts 中的运行时默认值
        }
      }
      return config
    })

    api.modifyViteConfig((config: any) => {
      // Fallback for older CLI versions that do not expose modifyAutoImportPluginOptions.
      if (!supportsAutoImportOptionHook) {
        config.componentResolvers = config.componentResolvers || []
        if (!config.componentResolvers.includes(BoeTinyVueResolver)) {
          config.componentResolvers.push(BoeTinyVueResolver)
        }
      }

      return config
    })

    api.modifyRoutes((routes: any[]) => {
      routes.push({
        path: '/login',
        component: '@boe/plugin-tiny-ui/components/a-login::ALogin',
        meta: {
          title: '登录',
          layout: false,
          requiresAuth: false,
        },
      })
      return routes
    })
  },
  exports: ['ALogin', 'APage', 'ADynamicForm', 'createForm', 'onFieldChange', 'onFieldReact'],
})

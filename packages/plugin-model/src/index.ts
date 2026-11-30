/**
 * @boe/plugin-model
 *
 * Model 管理插件 - 运行时入口
 *
 * 注意：编译时 plugin 通过 "@boe/plugin-model/plugin" 子路径导出，
 * 不要在此文件中重导出 ./plugin，否则浏览器端代码 import 运行时 API 时
 * 会把 fast-glob、fs、path 等 Node.js 模块拉入浏览器 bundle。
 */

import type { RuntimePlugin } from '@boe/runtime'
import { requestClient, authRequestClient } from '@boe/plugin-request'

// 仅导出运行时 API
export {
  registerModel,
  registerModels,
  getModel,
  getAllModels,
  useModel,
  useModel as useStore,
  setRuntimeConfig,
  getRuntimeConfig,
} from './runtime'

import { registerModels, getModel, setRuntimeConfig } from './runtime'

/**
 * 加载构建时生成的 models
 * 构建时 plugin.ts 扫描 src/models/ 并生成 @@/plugin-model/models.ts
 * @@ 别名由 vite 配置指向 .boe/ 临时目录
 */
async function loadGeneratedModels() {
  try {
    // @ts-ignore - @@ alias resolved by vite at build time
    const generated = await import('@@/plugin-model/models')
    if (generated?.models && typeof generated.models === 'object') {
      // 每个 model 是一个工厂函数，需要调用后注册
      const instantiated: Record<string, any> = {}
      for (const [key, factory] of Object.entries(generated.models)) {
        if (typeof factory === 'function') {
          instantiated[key] = (factory as Function)()
        } else {
          instantiated[key] = factory
        }
      }
      registerModels(instantiated)
    }
  } catch (e) {
    console.warn(
      '[plugin-model] No generated models found (@@/plugin-model/models not available)',
      e
    )
  }
}

let generatedModelsReady = false
let sessionBootstrapDone = false
let sessionBootstrapPromise: Promise<void> | null = null

async function ensureGeneratedModelsLoaded() {
  if (generatedModelsReady) {
    return
  }
  await loadGeneratedModels()
  generatedModelsReady = true
}

/**
 * 注入 token 拦截器到全局请求客户端
 */
const setupGlobalInterceptors = () => {
  const tokenInjector = {
    fulfilled: async (config: any) => {
      const userStore = getModel('user')
      const token = userStore?.state?.token
      if (token) {
        config.headers['Token'] = token
      }
      return config
    },
  }

  requestClient.addRequestInterceptor(tokenInjector)
  authRequestClient.addRequestInterceptor(tokenInjector)
}

async function bootstrapSessionModels() {
  if (sessionBootstrapDone) {
    return
  }

  if (sessionBootstrapPromise) {
    await sessionBootstrapPromise
    return
  }

  sessionBootstrapPromise = (async () => {
    const userStore: any = getModel('user')
    const menuStore: any = getModel('menu')

    // Auto-fetch if token exists
    if (userStore?.state?.token) {
      if (typeof userStore.fetchUserInfo === 'function') {
        await userStore.fetchUserInfo()
      }
      if (menuStore) {
        if (typeof menuStore.loadMenu === 'function') {
          await menuStore.loadMenu()
        }
      }
    } else {
      // 即使没有token也加载菜单（用于开发模式）
      if (menuStore && typeof menuStore.loadMenu === 'function') {
        await menuStore.loadMenu()
      }
    }

    sessionBootstrapDone = true
  })()
    .catch((e) => {
      console.warn('[plugin-model] Failed to bootstrap session models', e)
    })
    .finally(() => {
      sessionBootstrapPromise = null
    })

  await sessionBootstrapPromise
}

// --- Runtime Plugin ---
export default () =>
  ({
    patchRoutes({ config }: any) {
      if (config && typeof config === 'object') {
        registerModels(config)
      }
    },
    async onRouterCreated() {
      // Ensure models are available before initial router navigation guards run.
      await ensureGeneratedModelsLoaded()
    },
    async onAppCreated({ app, router, config }: any) {
      // Ensure generated models are loaded
      await ensureGeneratedModelsLoaded()

      setRuntimeConfig(config)

      // Register models from config
      if (config?.models) {
        registerModels(config.models)
      }

      // Inject token interceptor into global clients
      setupGlobalInterceptors()

      // Setup Router Guard for Tabs Sync
      if (router) {
        router.afterEach((to: any) => {
          const menuStore: any = getModel('menu')
          // Ignore redirects, login, root, and 404 paths
          const ignoredNames = ['Root', 'root', '404', 'NotFound', 'not-found']
          const ignoredPaths = ['/', '/login', '/404']

          // Detect 404 by catch-all param or title/name
          const is404 =
            ignoredNames.includes(to.name as string) ||
            to.meta?.title === '404' ||
            to.matched.some((r: any) => r.path.includes(':pathMatch'))

          if (menuStore && !ignoredPaths.includes(to.path) && !is404 && to.meta?.layout !== false) {
            // If the route has a title or name, use it as label
            const label = to.meta?.title || to.name || to.path
            menuStore.addTab({
              name: (to.name as string) || (label as string),
              label: label as string,
              path: to.path,
            })
          }
        })
      }

      // Apply maxTabs config
      const menuStore: any = getModel('menu')
      if (menuStore && config?.maxTabs !== undefined) {
        menuStore.setMaxTabs(config.maxTabs)
      }

      // Refresh-time bootstrap: restore user/menu data from existing token.
      await bootstrapSessionModels()
    },
    exports: [
      'useModel',
      'useStore',
      'registerModel',
      'registerModels',
      'getModel',
      'getAllModels',
    ],
  }) as RuntimePlugin

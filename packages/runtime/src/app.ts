import { createApp as createVueApp, h } from 'vue'
import { createRouter, createWebHashHistory, createWebHistory, RouterView } from 'vue-router'
import { RuntimeConfig, PluginModule } from './types'
import { runtime } from './plugin'

// Note: Plugin registration is now handled by the generated entry/startup code,
// which calls runtime.hook(). We don't need to manually iterate plugins here
// for hooks, but we still accept 'plugins' arg for compatibility if needed,
// or simply assume registration happened before createApp is called.

export async function createApp(
  RootComponent: any,
  _plugins: PluginModule[], // explicit registration preferred, but kept for signature
  config: RuntimeConfig,
  layouts: Record<string, any> = {} // Layouts passed from entry
) {
  // 0. Register Plugins
  const runtimePlugins = _plugins.map((p: any, index: number) => {
    let pluginDef = p
    if (typeof pluginDef === 'function') {
      pluginDef = pluginDef()
    }
    // Register hooks
    Object.keys(pluginDef).forEach((key) => {
      // @ts-ignore
      runtime.hook(key, pluginDef[key])
    })
    return pluginDef
  })

  // 1. Hooks: patchRoutes
  const routes = config.routes || []
  await runtime.callHook('patchRoutes', { routes })

  const resolveLayoutName = (route: any) => {
    let layoutName = route.meta?.layout

    // 1. 处理默认 Layout 逻辑
    if (layoutName === true || (!layoutName && layoutName !== false)) {
      if (layouts && layouts['DefaultLayout']) {
        layoutName = 'DefaultLayout'
      }
    }

    // 2. 如果不需要 Layout，直接返回原路由
    if (!layoutName) {
      return null
    }

    const Layout = layouts[layoutName]

    if (!Layout) {
      console.warn(`[BOE Runtime] Layout "${layoutName}" not found`)
      return null
    }

    return layoutName
  }

  const createHistory = () => {
    const routerConfig = (config as any)?.router || {}
    const base = typeof routerConfig.base === 'string' ? routerConfig.base : '/'

    return routerConfig.mode === 'hash' ? createWebHashHistory(base) : createWebHistory(base)
  }

  const layoutRoutes = new Map<string, any[]>()
  const routesWithoutLayouts: any[] = []

  // 2. Group routes by layout so one stable layout instance owns all pages under it.
  routes.forEach((route: any) => {
    const layoutName = resolveLayoutName(route)

    if (!layoutName) {
      routesWithoutLayouts.push(route)
      return
    }

    const children = layoutRoutes.get(layoutName) || []
    children.push({
      ...route,
    })
    layoutRoutes.set(layoutName, children)
  })

  const routesWithLayouts = [
    ...routesWithoutLayouts,
    ...Array.from(layoutRoutes.entries()).map(([layoutName, children]) => {
      const Layout = layouts[layoutName]

      return {
        path: '/',
        component: {
          name: `LayoutShell-${layoutName}`,
          setup() {
            return () =>
              h(Layout, null, {
                default: () => h(RouterView),
              })
          },
        },
        children,
      }
    }),
  ]

  // 3. Create Router
  const router = createRouter({
    history: createHistory(),
    routes: routesWithLayouts,
  })

  // 4. Hooks: onRouterCreated
  await runtime.callHook('onRouterCreated', { router })

  // 5. Create App
  const app = createVueApp(RootComponent)
  app.use(router)

  // 6. Hooks: onAppCreated
  await runtime.callHook('onAppCreated', { app, router, config })

  return {
    app,
    router,
    mount: (selector: string) => {
      router.isReady().then(() => {
        app.mount(selector)
      })
    },
  }
}

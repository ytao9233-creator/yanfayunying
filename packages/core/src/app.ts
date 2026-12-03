import { createApp as createVueApp } from 'vue'
import { createHooks } from 'hookable'
import { createRouter, createWebHistory } from 'vue-router'
import type { Plugin, PluginContext, BoeHooks } from './types'

export async function createBOEApp(rootComponent: any, plugins: Plugin[], appConfig: any = {}) {
  const hooks = createHooks<BoeHooks>()
  const context: any = {} // Shared context for plugins

  // 1. Setup Phase: Plugins can register hooks
  for (const plugin of plugins) {
    if (plugin.setup) {
      plugin.setup(hooks, context)
    }
  }

  // 2. Create Router (Internal)
  const router = createRouter({
    history: createWebHistory(),
    routes: appConfig.routes || [],
  })
  await hooks.callHook('router:created', router)

  // 3. Create Instance
  const vueApp = createVueApp(rootComponent)
  vueApp.use(router)

  // 4. App Created Phase
  const pluginCtx: PluginContext = {
    app: vueApp,
    router,
    config: appConfig,
    ...context,
  }
  await hooks.callHook('app:created', pluginCtx)

  // 5. Legacy Install Phase (if plugin uses app.use style)
  for (const plugin of plugins) {
    if (plugin.install) {
      await plugin.install(pluginCtx)
    }
  }

  return {
    app: vueApp,
    router,
    mount(el: string | Element) {
      vueApp.mount(el)
      hooks.callHook('app:mounted', pluginCtx)
    },
    unmount() {
      vueApp.unmount()
    },
  }
}

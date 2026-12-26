import { createHooks } from 'hookable'
import { App } from 'vue'
import { Router } from 'vue-router'
export * from 'vue-router'

export interface RuntimeHooks {
  patchRoutes: (opt: { routes: any[] }) => void
  onRouterCreated: (opt: { router: Router }) => void
  onAppCreated: (opt: { app: App; router: Router; config: any }) => void
}

export const runtime = createHooks<RuntimeHooks>()

import { App } from 'vue'
import { Router } from 'vue-router'

export interface RuntimeConfig {
  title?: string
  titleTemplate?: string
  routes?: any[]
  menu?: {
    useBackendMenu?: boolean
  }
  [key: string]: any
}

export interface RuntimePlugin {
  onAppCreated?: (opt: { app: App; router: Router; config: any }) => void
  patchRoutes?: (opt: { routes: any[] }) => void
  onRouterCreated?: (opt: { router: Router }) => void
  exports?: string[]
}

export interface PluginModule {
  default?: RuntimePlugin | (() => RuntimePlugin)
}

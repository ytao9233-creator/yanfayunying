import type { App, Component } from 'vue'
import type { Hookable } from 'hookable'
import type { Router } from 'vue-router'

export interface PluginContext {
  app: App
  router: Router
  config: any
  [key: string]: any
}

export type LogicHook = (ctx: any, next: () => Promise<void>) => Promise<void>

export interface BoeHooks {
  'app:created': (ctx: PluginContext) => void | Promise<void>
  'app:mounted': (ctx: PluginContext) => void | Promise<void>
  'router:created': (router: Router) => void | Promise<void>
}

export interface Plugin {
  name: string
  install?: (ctx: PluginContext) => void | Promise<void>
  logic?: Record<string, LogicHook>
  setup?: (hooks: Hookable<BoeHooks>, context: any) => void
}

export interface AppContext {
  registerUI(name: string, component: Component): void
  tapLogic(hookName: string, implementation: LogicHook): void
  runLogic(hookName: string, ctx: any): Promise<void>
}

export interface RuntimeConfig {
  routes?: any[]
  request?: Record<string, any>
  router?: Record<string, any>
  formily?: Record<string, any>
  [key: string]: any
}

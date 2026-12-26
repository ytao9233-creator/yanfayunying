import type { App } from 'vue'
import type { Router } from 'vue-router'

// Hook Types
export type AppLifecycleHook = (app: App<any>) => void | Promise<void>
export type RouterLifecycleHook = (router: Router) => void | Promise<void>

// Private Storage
const hooks = {
  onAppBeforeMount: [] as AppLifecycleHook[],
  onAppMounted: [] as AppLifecycleHook[],
  onRouterGenerated: [] as RouterLifecycleHook[],
}

// Public APIs
export function onAppBeforeMount(fn: AppLifecycleHook) {
  hooks.onAppBeforeMount.push(fn)
}

export function onAppMounted(fn: AppLifecycleHook) {
  hooks.onAppMounted.push(fn)
}

export function onRouterGenerated(fn: RouterLifecycleHook) {
  hooks.onRouterGenerated.push(fn)
}

// Internal Executors (used by framework)
export async function runBeforeMountHooks(app: App<any>) {
  for (const fn of hooks.onAppBeforeMount) {
    await fn(app)
  }
}

export async function runMountedHooks(app: App<any>) {
  for (const fn of hooks.onAppMounted) {
    await fn(app)
  }
}

export async function runRouterGeneratedHooks(router: Router) {
  for (const fn of hooks.onRouterGenerated) {
    await fn(router)
  }
}

import {
  createRouter as _createRouter,
  createWebHistory,
  useRouter as _useRouter,
  useRoute,
} from 'vue-router'
import type { RuntimePlugin } from '@boe/runtime'

let globalRouter: any = null

const getRouteTitle = (route: any): string => {
  const matched = [...(route?.matched || [])].reverse()
  const title = matched.find((item) => item?.meta?.title)?.meta?.title || route?.meta?.title
  return typeof title === 'string' ? title : ''
}

const formatDocumentTitle = (routeTitle: string, config: Record<string, any>): string => {
  const appTitle = config?.title || config?.login?.title || document.title
  const titleTemplate = config?.titleTemplate

  if (typeof titleTemplate === 'string' && titleTemplate.includes('%s')) {
    return titleTemplate.replace('%s', routeTitle || appTitle)
  }

  if (routeTitle && appTitle && routeTitle !== appTitle) {
    return `${routeTitle} - ${appTitle}`
  }

  return routeTitle || appTitle || ''
}

const updateDocumentTitle = (route: any, config: Record<string, any>): void => {
  if (typeof document === 'undefined') return

  const nextTitle = formatDocumentTitle(getRouteTitle(route), config)
  if (nextTitle && document.title !== nextTitle) {
    document.title = nextTitle
  }
}

export const createRouter = (options: any) => {
  const router = _createRouter(options)
  globalRouter = router
  return router
}

export const useRouter = () => {
  try {
    const router = _useRouter()
    if (router) return router
  } catch (e) {
    // Falls through
  }
  return globalRouter
}

export default () => {
  return {
    onAppCreated({ router, config }) {
      globalRouter = router
      updateDocumentTitle(router.currentRoute?.value, config)
      router.afterEach((to: any) => {
        updateDocumentTitle(to, config)
      })
    },
    exports: ['createRouter', 'createWebHistory', 'useRouter', 'useRoute'],
  } as RuntimePlugin
}

// Export standard Vue Router primitives
export { createWebHistory, useRoute }

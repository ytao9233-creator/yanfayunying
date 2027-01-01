/// <reference types="vite/client" />

declare module 'virtual:boe-icon/runtime' {
  const plugin: () => import('@boe/runtime').RuntimePlugin
  export default plugin
}

declare module 'virtual:boe-startup' {
  import type { Component } from 'vue'
  import type { RuntimeConfig } from '@boe/runtime'

  export function bootstrap(
    rootComponent: Component,
    config?: RuntimeConfig
  ): {
    mount: (selector: string) => void
  }
}

declare module 'virtual:boe-dynamic' {
  export * from '@boe/core'
  export const FpDynamicForm: import('vue').DefineComponent<{
    form: import('@formily/core').Form
    schema: import('@formily/json-schema').Schema
    actions?: Record<string, unknown>
  }>

  // Lifecycle
  export const onAppBeforeMount: (fn: (app: import('vue').App) => void) => void
  export const onAppMounted: (fn: (app: import('vue').App) => void) => void
  export const onRouterGenerated: (fn: (router: import('vue-router').Router) => void) => void

  // Use core type
  export { defineRuntimeConfig } from '@boe/core'

  // Formily Exports
  export { createForm, Form, Field, ArrayField, ObjectField, VoidField } from '@formily/core'
  export { useForm, useField, FormProvider, RecursionField, createSchemaField } from '@formily/vue'
  export { connect, mapProps } from '@formily/vue'
  export { Schema } from '@formily/json-schema'

  // Effects
  export {
    onFieldChange,
    onFieldInit,
    onFieldReact,
    onFormInit,
    onFormMount,
    onFormUnmount,
    onFormValuesChange,
    onFormSubmit,
  } from '@formily/core'

  // Router Exports
  export const useRouter: () => import('vue-router').Router
  export const useRoute: () => import('vue-router').RouteLocationNormalized
  export { createRouter, createWebHistory, Router, RouteRecordRaw } from 'vue-router'
}

declare module 'virtual:generated-pages' {
  import type { RouteRecordRaw } from 'vue-router'
  const routes: RouteRecordRaw[]
  export default routes
}

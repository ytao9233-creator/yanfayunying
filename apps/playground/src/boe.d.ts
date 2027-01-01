declare module 'boe' {
  export * from '@boe/core'
  export {
    requestClient as request,
    RequestClient,
    useQuery,
    useMutation,
    useQueryClient,
    VueQueryPlugin,
  } from '@boe/plugin-request'
  export { createRouter, createWebHistory, useRouter, useRoute } from '@boe/plugin-router'
  export { useStore } from '@boe/plugin-model'
  export { ALogin, APage, ADynamicForm, createForm, onFieldChange } from '@boe/plugin-tiny-ui'
}

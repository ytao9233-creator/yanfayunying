import { requestClient } from './request'
export * from './request'
export * from '@tanstack/vue-query'

import { VueQueryPlugin } from '@tanstack/vue-query'
import type { RuntimePlugin } from '@boe/runtime'

export default () => {
  return {
    onAppCreated({ app, config }: { app: any; config: any }) {
      // Install Vue Query Plugin
      app.use(VueQueryPlugin)

      if (config.request) {
        if (config.request.timeout) {
          requestClient.instance.defaults.timeout = config.request.timeout
        }
        if (config.request.baseURL) {
          requestClient.instance.defaults.baseURL = config.request.baseURL
        }
      }
    },
    exports: [
      'request',
      'RequestClient',
      'useQuery',
      'useMutation',
      'useQueryClient',
      'VueQueryPlugin',
      'authRequestClient',
    ],
  } as RuntimePlugin
}

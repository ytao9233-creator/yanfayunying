import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'

export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'request',
      config: {
        schema: z.object({
          timeout: z.number().optional(),
          baseURL: z.string().optional(),
        }),
        default: {
          timeout: 10000,
        },
      },
    })
  },
  exports: ['request', 'RequestClient', 'useQuery', 'useMutation', 'useQueryClient'],
})

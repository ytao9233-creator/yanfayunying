import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'

export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'router',
      config: {
        schema: z.object({
          mode: z.enum(['hash', 'history']).optional(),
          base: z.string().optional(),
        }),
        default: {
          mode: 'hash',
          base: '/',
        },
      },
    })
  },
  exports: ['createRouter', 'createWebHistory', 'useRouter', 'useRoute'],
})

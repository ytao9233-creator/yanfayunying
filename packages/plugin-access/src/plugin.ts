import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'

export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'access',
      config: {
        schema: z.object({
          roles: z.record(z.string(), z.array(z.string())).optional(),
        }),
        default: {
          roles: {},
        },
      },
    })
  },
  exports: ['access', 'useAccess'],
})

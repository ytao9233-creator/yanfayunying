import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'

export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'enums',
      config: {
        schema: z
          .object({
            status: z.array(z.tuple([z.string(), z.string()])).optional(), // Example: [['VALID', 'Effective']]
            // Support arbitrary keys for enums
            roles: z.array(z.tuple([z.string(), z.string()])).optional(),
          })
          .passthrough(),
        default: {},
      },
    })
  },
  exports: ['enums', 'useEnums'],
})

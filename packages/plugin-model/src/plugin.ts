import { z } from 'zod'
import type { PluginAPI } from '@boe/compiler'
import fg from 'fast-glob'
import { join, relative } from 'path'

export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'model',
      config: {
        schema: z.object({
          models: z.record(z.string(), z.any()).optional(),
        }),
        default: {},
      },
    })

    const modelTmpDir = 'plugin-model'

    api.onGenerateFiles(async () => {
      const files = await fg('src/models/**/*.{ts,js}', { cwd: api.cwd })
      const modelsMap: string[] = []
      const imports: string[] = []

      files.forEach((file, index) => {
        const namePart = relative('src/models', file)
        // "counter.ts" -> "counter"
        // "user/info.ts" -> "user/info"
        const namespace = namePart.replace(/\.(ts|js)$/, '').replace(/\\/g, '/')
        const importName = `model_${index}`

        const absPath = join(api.cwd, file).replace(/\\/g, '/')

        imports.push(`import ${importName} from "${absPath}";`)
        modelsMap.push(`  "${namespace}": ${importName},`)
      })

      const content = `
${imports.join('\n')}

export const models = {
${modelsMap.join('\n')}
};
`
      api.writeTmpFile({
        path: `${modelTmpDir}/models.ts`,
        content,
      })
    })
  },
  exports: ['useModel', 'useStore', 'registerModel', 'registerModels', 'getModel', 'getAllModels'],
})

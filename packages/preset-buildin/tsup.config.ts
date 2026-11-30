import { defineConfig } from 'tsup'
import { defineTsupExternal } from '@boe/build-utils'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/plugin.ts',
    'src/plugins/registerMethods.ts',
    'src/plugins/core/configDefaults.ts',
    'src/plugins/core/generateFiles.ts',
    'src/plugins/commands/define.ts',
    'src/plugins/commands/console.ts',
    'src/plugins/commands/globalcss.ts',
    'src/plugins/commands/title.ts',
    'src/plugins/features/coreAutoImport.ts',
  ],
  format: ['esm'],
  dts: true,
  clean: true,
  splitting: false,
  external: defineTsupExternal(),
})

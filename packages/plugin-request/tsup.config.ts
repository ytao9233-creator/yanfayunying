import { defineConfig } from 'tsup'
import { defineTsupExternal } from '@boe/build-utils'

export default defineConfig({
  entry: ['src/index.ts', 'src/plugin.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  external: defineTsupExternal(),
})

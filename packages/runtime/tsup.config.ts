import { defineTsupExternal } from '@boe/build-utils'
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  external: defineTsupExternal(),
})

import { defineConfig } from 'tsup'
import { defineTsupExternal } from '@boe/build-utils'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: defineTsupExternal(),
})

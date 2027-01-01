import { defineTsupExternal } from '@boe/build-utils'
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/cli.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  splitting: false,
  external: defineTsupExternal(),
})

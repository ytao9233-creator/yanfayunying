import { cpSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTsupExternal } from '@boe/build-utils'
import { defineConfig } from 'tsup'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  entry: ['src/index.ts', 'src/plugin.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  splitting: false,
  external: defineTsupExternal(),
  async onSuccess() {
    cpSync(join(__dirname, 'pages'), join(__dirname, 'dist', 'pages'), { recursive: true })
  },
})

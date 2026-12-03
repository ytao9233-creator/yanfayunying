import { defineConfig } from 'tsup'
// @ts-ignore
import vuePlugin from 'unplugin-vue/esbuild'
import { lessLoader as lessPlugin } from 'esbuild-plugin-less'
import { defineTsupExternal } from '@boe/build-utils'
import { readFileSync } from 'node:fs'

const inlineLayoutAssetsPlugin = () => ({
  name: 'inline-layout-assets',
  setup(build: any) {
    build.onLoad(
      { filter: /[\\/]layout[\\/]components[\\/](?:(?:logo|boe-manual)\.png|(?:menu-toggle|navbar-ai)\.svg|icons[\\/]business-value-(?:active|inactive)\.svg)$/ },
      (args: any) => {
        const contents = readFileSync(args.path).toString('base64')
        return {
          contents: `export default "data:${args.path.endsWith('.svg') ? 'image/svg+xml' : 'image/png'};base64,${contents}"`,
          loader: 'js',
        }
      }
    )
  },
})

// Plugin to fix Windows path issues with unplugin-vue
// Plugin to ignore virtual Vue styles to prevent ENOENT errors from tsup's postcss
export default defineConfig({
  entry: [
    'src/components/*/index.{ts,tsx}',
    'src/layout/index.ts',
    'src/plugin-core.ts',
    'src/index.ts',
    'src/plugin.ts',
  ],
  format: ['esm'],
  dts: false,
  clean: true,
  splitting: false, // No shared chunks
  bundle: true, // Bundle internal deps of each entry
  treeshake: true,
  external: defineTsupExternal({ additional: ['boe'] }),
  esbuildPlugins: [inlineLayoutAssetsPlugin(), vuePlugin(), lessPlugin()],
  loader: {
    '.png': 'file',
    '.svg': 'file',
  },
})

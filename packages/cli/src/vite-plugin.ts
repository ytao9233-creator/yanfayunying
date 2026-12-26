import type { Plugin as VitePlugin } from 'vite'
import path from 'path'
import jsx from '@vitejs/plugin-vue-jsx'
import vue from '@vitejs/plugin-vue'
import { cssLayerVitePlugin } from '@boe/build-utils'

import fs from 'fs-extra'

export function boeVitePlugin(): any {
  const boeDir = path.resolve(process.cwd(), 'src/.boe')
  const srcDir = path.resolve(process.cwd(), 'src')
  const autoImportMetaPath = path.join(boeDir, 'auto-imports.json')
  const appLayoutDir = path.resolve(process.cwd(), 'src', 'layout')
  let boeImports: string[] = []

  if (fs.existsSync(autoImportMetaPath)) {
    try {
      boeImports = fs.readJsonSync(autoImportMetaPath)
    } catch (e) {
      console.warn('[BOE] Failed to read auto-imports metadata', e)
    }
  }

  const boePlugin: VitePlugin = {
    name: 'vite-plugin-boe',
    enforce: 'pre',
    config() {
      return {
        resolve: {
          alias: {
            boe: path.join(boeDir, 'index.ts'),
            '@@': boeDir,
            '#': srcDir,
            '#/': srcDir,
          },
          extensions: ['.vue', '.ts', '.tsx', '.js', '.jsx', '.json'],
        },
      }
    },
  }

  const routeBlockPlugin: VitePlugin = {
    name: 'vite-plugin-route-block',
    transform(code, id) {
      if (/\.vue\?vue&type=route/.test(id)) {
        return {
          code: 'export default {};',
          map: null,
        }
      }
    },
  }

  // 把组件库样式收进低优先级级联层 @layer tiny，并在最先加载的 @boe/plugin-theme 样式表
  // 顶部声明层序（base(preflight) < tiny < utilities），使应用的 Tailwind 工具类无需
  // !important / 提权即可覆盖 TinyUI / @opentiny 组件样式。逻辑统一收在 @boe/build-utils。
  //  - @boe/plugin-tiny-ui 的组件样式由其自身构建期已包层（dist 即 @layer tiny）；
  //  - @boe/plugin-theme 覆盖样式源码已入 @layer tiny；
  //  这里补齐第三方 @opentiny/*（消费方构建时才拉入、框架不参与其构建）+ 层序锚点。
  const cssLayerPlugin = cssLayerVitePlugin() as VitePlugin

  return [
    cssLayerPlugin,
    routeBlockPlugin,
    boePlugin,
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === 'route',
        },
      },
    }),
    jsx(),
  ]
}

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { builtinModules } from 'module'
import { dirname, join, resolve } from 'path'

// 0. CSS 级联层 (Cascade Layer) 工具
// 把组件库产出的 CSS 整体包进一个低优先级的 @layer，使消费方的 Tailwind 工具类
// 无需 !important / 提权选择器即可覆盖组件样式（层序决定胜负，与源码顺序、特异度无关）。
export const CSS_LAYER_TINY = 'tiny'

// @charset 与裸 @import 必须位于样式表顶部、且不能嵌套进 @layer 块，遇到则跳过包裹。
const hasTopLevelImportOrCharset = (css: string) => /^\s*@(charset|import)\b/m.test(css)

export function wrapCssInLayer(css: string, layer: string = CSS_LAYER_TINY): string {
  if (css.trimStart().startsWith(`@layer ${layer}`)) return css // 幂等
  return `@layer ${layer} {\n${css}\n}\n`
}

export function wrapCssFileInLayer(file: string, layer: string = CSS_LAYER_TINY): boolean {
  if (!existsSync(file)) return false
  const css = readFileSync(file, 'utf-8')
  if (hasTopLevelImportOrCharset(css)) {
    console.warn(`[build-utils] 跳过 @layer 包裹（含 @import/@charset）：${file}`)
    return false
  }
  const next = wrapCssInLayer(css, layer)
  if (next === css) return false
  writeFileSync(file, next)
  return true
}

// 递归遍历 dist 目录，把所有 .css 文件包进指定 layer，返回被改写的文件列表。
export function wrapDistCssInLayer(distDir: string, layer: string = CSS_LAYER_TINY): string[] {
  const changed: string[] = []
  const walk = (dir: string) => {
    if (!existsSync(dir)) return
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.name.endsWith('.css') && wrapCssFileInLayer(full, layer)) {
        changed.push(full)
      }
    }
  }
  walk(distDir)
  return changed
}

// 消费方构建期用的 Vite 插件：把第三方组件库 CSS 包进 @layer tiny，并在「最先加载的
// 锚点样式表」顶部声明层序，使应用的 Tailwind 工具类无需 !important / 提权即可覆盖组件样式。
//   - thirdPartyTest 命中的 CSS（默认 @opentiny/*）整体包进 @layer <layer>；
//   - transformIndexHtml 在入口 HTML <head> 最前面内联层序声明（权威来源，dev/build 通用，不依赖 CSS chunk 加载顺序）；
//   - orderAnchorTest 命中的 CSS（默认 @boe/plugin-theme）顶部再声明一次层序，作 dev 兜底。
// 返回的是普通对象（结构上是 Vite Plugin），不引入 vite 运行时依赖。
export interface CssLayerVitePluginOptions {
  layer?: string
  thirdPartyTest?: RegExp
  orderAnchorTest?: RegExp
  layerOrder?: string
}

export function cssLayerVitePlugin(options: CssLayerVitePluginOptions = {}): any {
  const layer = options.layer ?? CSS_LAYER_TINY
  const thirdPartyTest = options.thirdPartyTest ?? /[\\/]@opentiny[\\/]/
  const orderAnchorTest = options.orderAnchorTest ?? /[\\/]@boe[\\/]plugin-theme[\\/]/
  const layerOrder = options.layerOrder ?? `@layer theme, base, ${layer}, components, utilities;`

  return {
    name: 'boe-css-layer',
    enforce: 'pre',
    transform(code: string, id: string) {
      if (!/\.css(\?|$)/.test(id)) return
      if (thirdPartyTest.test(id)) {
        if (code.trimStart().startsWith(`@layer ${layer}`)) return
        return { code: `@layer ${layer} {\n${code}\n}`, map: null }
      }
      if (orderAnchorTest.test(id)) {
        if (code.includes(layerOrder)) return
        return { code: `${layerOrder}\n${code}`, map: null }
      }
    },
    // 层序声明的权威来源：内联进入口 HTML <head> 最前面。级联层顺序由「首次声明」锁定——
    // 生产构建各 CSS chunk 的 <link> 顺序不保证 plugin-theme 最先加载（常被 Rollup 拆成懒加载
    // chunk），而 @opentiny 的 @layer tiny{...} 块会先到达、把 tiny 锁到最低优先级。内联 <style>
    // 不经 Vite 处理，物理上先于一切 <link>，首声明即生效（幂等，dev/build 通用）。
    transformIndexHtml(html: string) {
      if (html.includes(layerOrder)) return html
      return [
        {
          tag: 'style',
          attrs: { type: 'text/css' },
          children: layerOrder,
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

// 1. 强制单例依赖
export const SINGLETON_DEPS = [
  'vue',
  'vue-router',
  'pinia',
  '@opentiny/vue',
  '@opentiny/vue-icon',
  '@opentiny/vue-theme',
  '@formily/core',
  '@formily/vue',
  '@formily/reactive',
  '@formily/reactive-vue',
  '@formily/shared',
]

export const SINGLETON_EXTERNAL_PATTERNS = [/^@boe\//, /^@opentiny\//, /^@formily\//]

type ExternalItem = string | RegExp

export interface TsupExternalOptions {
  cwd?: string
  root?: string
  additional?: ExternalItem[]
  noExternal?: string[]
}

const readJson = (path: string) => {
  if (!existsSync(path)) return null

  try {
    return JSON.parse(readFileSync(path, 'utf-8'))
  } catch {
    return null
  }
}

const findWorkspaceRoot = (start: string) => {
  let current = resolve(start)

  while (current !== dirname(current)) {
    if (existsSync(join(current, 'pnpm-workspace.yaml'))) {
      return current
    }
    current = dirname(current)
  }

  return resolve(start)
}

const collectWorkspacePackageNames = (root: string) => {
  const names = new Set<string>()

  for (const dirName of ['packages', 'apps']) {
    const dir = join(root, dirName)
    if (!existsSync(dir)) continue

    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue

      const pkg = readJson(join(dir, entry.name, 'package.json'))
      if (pkg?.name) {
        names.add(pkg.name)
      }
    }
  }

  return names
}

const collectDependencyNames = (pkg: any) =>
  new Set<string>([
    ...Object.keys(pkg?.dependencies || {}),
    ...Object.keys(pkg?.peerDependencies || {}),
    ...Object.keys(pkg?.optionalDependencies || {}),
  ])

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const toPackageExternal = (name: string): ExternalItem[] => [
  name,
  new RegExp(`^${escapeRegExp(name)}/`),
]

export function defineTsupExternal(options: TsupExternalOptions = {}): ExternalItem[] {
  const cwd = resolve(options.cwd || process.cwd())
  const root = resolve(options.root || findWorkspaceRoot(cwd))
  const pkg = readJson(join(cwd, 'package.json')) || {}
  const workspacePackages = collectWorkspacePackageNames(root)
  const names = new Set<string>([
    ...SINGLETON_DEPS,
    ...collectDependencyNames(pkg),
    ...workspacePackages,
  ])

  for (const name of options.noExternal || []) {
    names.delete(name)
  }

  const externals: ExternalItem[] = []
  for (const name of names) {
    externals.push(...toPackageExternal(name))
  }

  externals.push(...builtinModules, ...builtinModules.map((name) => `node:${name}`))
  externals.push(...SINGLETON_EXTERNAL_PATTERNS)
  externals.push(...(options.additional || []))

  return externals
}

// 2. 构建策略工厂 (Fix Vite Monorepo Issues)
export function defineBoeBuildStrategy(root: string) {
  return {
    resolve: {
      dedupe: SINGLETON_DEPS,
      alias: {
        vue: resolve(root, 'node_modules/vue/dist/vue.runtime.esm-bundler.js'),
        '@boe/core': resolve(root, 'packages/core/src'),
        '@boe/runtime': resolve(root, 'packages/runtime/src'),
        '@boe/plugin-tiny-ui': resolve(root, 'packages/plugin-tiny-ui/src'),
      },
    },
    optimizeDeps: {
      // 排除本地源码包，保留 HMR 能力
      exclude: ['@boe/core', '@boe/runtime', '@boe/cli', '@boe/plugin-tiny-ui'],
      // 强制预构建底层库，防止重启
      include: SINGLETON_DEPS,
    },
  }
}

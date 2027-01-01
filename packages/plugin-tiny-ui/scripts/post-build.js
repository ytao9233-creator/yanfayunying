import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { wrapDistCssInLayer, CSS_LAYER_TINY } from '@boe/build-utils'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const distDir = path.resolve(__dirname, '../dist')
const outputFile = path.join(distDir, 'index.mjs')

// Handle potential nesting (dist/src/components or dist/components)
const distSrcDir = path.join(distDir, 'src')
let componentsDir = path.join(distDir, 'components')
let importPrefix = './components'
// tsup ESM output uses .js extension, not .mjs
let coreImport = './plugin-core.js'

const srcComponentsDir = path.join(distSrcDir, 'components')
const srcComponentsHasOutput =
  fs.existsSync(srcComponentsDir) &&
  fs
    .readdirSync(srcComponentsDir)
    .some(
      (d) =>
        fs.existsSync(path.join(srcComponentsDir, d, 'index.js')) ||
        fs.existsSync(path.join(srcComponentsDir, d, 'index.mjs'))
    )

if (srcComponentsHasOutput) {
  componentsDir = srcComponentsDir
  importPrefix = './src/components'
  if (fs.existsSync(path.join(distSrcDir, 'plugin-core.js'))) {
    coreImport = './src/plugin-core.js'
  }
}

if (!fs.existsSync(componentsDir)) {
  console.error(`Components directory not found in ${componentsDir}. Build might have failed.`)
  process.exit(1)
}

const styleImport = fs.existsSync(path.join(distDir, 'index.css'))
  ? './index.css'
  : fs.existsSync(path.join(distSrcDir, 'index.css'))
    ? './src/index.css'
    : undefined

let content = ''
if (styleImport) {
  content += `import '${styleImport}';\n`
}
content += `export { default } from '${coreImport}';\n`
const components = fs.readdirSync(componentsDir)

function prependImportIfMissing(file, importPath) {
  if (!fs.existsSync(file)) return

  const importStatement = `import '${importPath}';`
  const source = fs.readFileSync(file, 'utf-8')

  if (source.includes(importStatement)) return

  fs.writeFileSync(file, `${importStatement}\n${source}`)
}

function rewriteAssetStringsToImportMetaUrl(file) {
  if (!fs.existsSync(file)) return

  const source = fs.readFileSync(file, 'utf-8')
  const next = source.replace(
    /(["'`])(\.\.\/\.\.\/[^"'`]+\.(?:png|svg|jpg|jpeg|webp))\1/g,
    (_, _quote, assetPath) => `new URL('${assetPath}', import.meta.url).href`
  )

  if (next !== source) {
    fs.writeFileSync(file, next)
  }
}

components.forEach((comp) => {
  // tsup ESM output uses .js extension, not .mjs
  const compIndexJs = path.join(componentsDir, comp, 'index.js')
  const compIndexMjs = path.join(componentsDir, comp, 'index.mjs')
  const compIndexCss = path.join(componentsDir, comp, 'index.css')

  if (fs.existsSync(compIndexJs)) {
    if (fs.existsSync(compIndexCss)) {
      prependImportIfMissing(compIndexJs, './index.css')
    }
    rewriteAssetStringsToImportMetaUrl(compIndexJs)
    content += `export * from '${importPrefix}/${comp}/index.js';\n`
  } else if (fs.existsSync(compIndexMjs)) {
    if (fs.existsSync(compIndexCss)) {
      prependImportIfMissing(compIndexMjs, './index.css')
    }
    rewriteAssetStringsToImportMetaUrl(compIndexMjs)
    content += `export * from '${importPrefix}/${comp}/index.mjs';\n`
  }
})

// Include layout exports (DefaultLayout, LayoutNavBar, LayoutMenu, LayoutTabs)
const layoutPrefix =
  fs.existsSync(path.join(distSrcDir, 'layout', 'index.js')) ||
  fs.existsSync(path.join(distSrcDir, 'layout', 'index.mjs'))
    ? importPrefix.replace('components', 'layout')
    : './layout'
const layoutIndexJs = path.join(distDir, 'layout', 'index.js')
const layoutIndexMjs = path.join(distDir, 'layout', 'index.mjs')
if (fs.existsSync(layoutIndexJs)) {
  content += `export * from '${layoutPrefix}/index.js';\n`
} else if (fs.existsSync(layoutIndexMjs)) {
  content += `export * from '${layoutPrefix}/index.mjs';\n`
}

// Re-export formily core utilities
content += `export { createForm, onFieldChange, onFieldReact } from "@formily/core";\n`

fs.writeFileSync(outputFile, content)
console.log('Generated dist/index.mjs')

// 把全部组件 CSS 包进低优先级级联层 `tiny`，让消费方的 Tailwind 工具类无需 !important 即可覆盖。
const layered = wrapDistCssInLayer(distDir, CSS_LAYER_TINY)
console.log(`Wrapped ${layered.length} css file(s) in @layer ${CSS_LAYER_TINY}`)

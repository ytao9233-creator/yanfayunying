import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(appDir, 'dist')
const htmlPath = path.join(distDir, 'index.html')
let html = await fs.readFile(htmlPath, 'utf8')
html = html.replace(/<html[^>]*>/i, '<html lang="zh-CN" theme-mode="light">').replace('<head>', '<head><script>try { localStorage.setItem("theme-mode", "light") } catch {}</script>')
const previewRoute = process.env.PREVIEW_ROUTE
if (previewRoute) {
  const previewHash = `#${previewRoute.startsWith('/') ? previewRoute : `/${previewRoute}`}`
  html = html.replace('<head>', `<head><script>if (!location.hash) location.replace(${JSON.stringify(previewHash)});</script>`)
}

const readBuiltFile = async (assetUrl) => {
  const pathname = new URL(assetUrl, 'http://preview.local').pathname
  const assetPath = path.join(distDir, pathname.replace(/^\/+/, ''))
  return fs.readFile(assetPath, 'utf8')
}

html = html.replace(/<link\b(?=[^>]*rel=["'][^"']*icon)[^>]*>/gi, '')

const styleLinks = [...html.matchAll(/<link\b(?=[^>]*rel=["']stylesheet["'])[^>]*href=["']([^"']+)["'][^>]*>/gi)]
if (styleLinks.length !== 1) throw new Error(`Expected one stylesheet, found ${styleLinks.length}.`)
for (const match of styleLinks) {
  const css = await readBuiltFile(match[1])
  const inlineStyle = `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`
  html = html.replace(match[0], () => inlineStyle)
}

const scriptTags = [...html.matchAll(/<script\b([^>]*)src=["']([^"']+)["']([^>]*)><\/script>/gi)]
if (scriptTags.length !== 1) throw new Error(`Expected one JavaScript bundle, found ${scriptTags.length}.`)
for (const match of scriptTags) {
  const js = await readBuiltFile(match[2])
  const inlineScript = `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`
  html = html.replace(match[0], () => inlineScript)
}

const head = html.slice(0, html.indexOf('<body>'))
if (/<link\b[^>]*href=["'][^"']+["']/i.test(head)) {
  throw new Error('Found an external link in the document head; this build is not a single-file preview.')
}

await fs.writeFile(htmlPath, html)
console.log(`Created single-file preview: ${htmlPath}`)

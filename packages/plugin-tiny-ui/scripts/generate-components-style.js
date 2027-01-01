import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const componentsDir = path.resolve(__dirname, '../src/components')
const outputFile = path.join(componentsDir, 'style.ts')

const existingOrder = []
if (fs.existsSync(outputFile)) {
  const current = fs.readFileSync(outputFile, 'utf-8')
  for (const match of current.matchAll(/import\s+['"]\.\/([^/'"]+)\/style['"]/g)) {
    existingOrder.push(match[1])
  }
}

const allComponents = fs
  .readdirSync(componentsDir, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() &&
      !entry.name.startsWith('__') &&
      fs.existsSync(path.join(componentsDir, entry.name, 'style.ts'))
  )
  .map((entry) => entry.name)

const ordered = [
  ...existingOrder.filter((name) => allComponents.includes(name)),
  ...allComponents.filter((name) => !existingOrder.includes(name)).sort(),
]

const content = [
  '// auto generated code',
  ...ordered.map((name) => `import './${name}/style'`),
  '',
].join('\n')

fs.writeFileSync(outputFile, content)

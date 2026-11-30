#!/usr/bin/env node

/**
 * BOE Framework Upgrade Script
 *
 * 自动将 main 分支的框架变更同步到当前业务分支。
 *
 * 用法：
 *   node scripts/upgrade-framework.js              # 升级所有 app
 *   node scripts/upgrade-framework.js --app B7     # 指定 app
 *   node scripts/upgrade-framework.js --dry-run    # 只预览不修改
 *   node scripts/upgrade-framework.js --source plugin-sortable  # 指定源分支
 */

const fs = require('fs')
const path = require('path')
const { execSync, execFileSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const DEFAULT_SOURCE_BRANCH = 'main'
const FRAMEWORK_PATHS = ['packages/', 'pnpm-workspace.yaml', 'eslint.config.js', 'package.json']

const APP_FILES = [
  'src/boe-entry.ts',
  'tsconfig.json',
  'vite.config.ts',
  'tailwind.config.ts',
  'boe.config.ts',
  'src/main.ts',
  'src/layout/MainLayout.vue',
  'src/shims.d.ts',
  'package.json',
]

function run(cmd, opts = {}) {
  try {
    return execSync(cmd, {
      cwd: ROOT,
      encoding: 'utf-8',
      stdio: opts.silent ? 'pipe' : 'inherit',
      ...opts,
    }).trim()
  } catch (e) {
    if (opts.allowFail) return null
    throw e
  }
}

// Validate branch names to prevent command injection via process.argv.
// Git branch names only allow: alphanumerics, dots, dashes, underscores, slashes.
const BRANCH_NAME_PATTERN = /^[\w.\-\/]+$/

function validateBranchName(name, label) {
  if (!name || !BRANCH_NAME_PATTERN.test(name)) {
    error(`Invalid ${label}: "${name}". Only alphanumeric, dot, dash, underscore, slash allowed.`)
  }
  return name
}

// Safe git execution: uses execFileSync with arg array (no shell) to prevent
// command injection. The validated branch name is passed as a separate arg,
// never interpolated into a command string.
function runGit(args, opts = {}) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf-8',
      stdio: opts.silent ? 'pipe' : 'inherit',
      ...opts,
    }).trim()
  } catch (e) {
    if (opts.allowFail) return null
    throw e
  }
}

function runQuiet(cmd) {
  return run(cmd, { silent: true, allowFail: true })
}

function log(msg) {
  console.log(`[upgrade] ${msg}`)
}

function warn(msg) {
  console.warn(`[upgrade] WARN: ${msg}`)
}

function error(msg) {
  console.error(`[upgrade] ERROR: ${msg}`)
  process.exit(1)
}

function getCurrentBranch() {
  return run('git rev-parse --abbrev-ref HEAD', { silent: true }).trim()
}

function isDirty() {
  const status = runQuiet('git status --porcelain')
  if (!status) return false
  return status.split('\n').some((line) => line.trim() && !line.startsWith('?'))
}

function getApps() {
  const appsDir = path.join(ROOT, 'apps')
  if (!fs.existsSync(appsDir)) error('apps/ directory not found')
  return fs
    .readdirSync(appsDir)
    .filter((name) => fs.statSync(path.join(appsDir, name)).isDirectory())
}

function detectAppFiles(appName) {
  const appDir = path.join(ROOT, 'apps', appName)
  return APP_FILES.filter((f) => fs.existsSync(path.join(appDir, f)))
}

function hasSourceFile(appName, filePath, sourceBranch) {
  const result = runQuiet(`git cat-file -e "${sourceBranch}:apps/${appName}/${filePath}"`)
  return result !== null
}

function boeEntryContent(appName) {
  const appDir = path.join(ROOT, 'apps', appName)
  const isBiotFp = appName === 'biot-fp'
  const importPath = isBiotFp ? "'../.boe/entry.ts'" : "'./.boe/entry.ts'"
  return `import ${importPath}\n`
}

function tsconfigEdits(appName) {
  const filePath = path.join(ROOT, 'apps', appName, 'tsconfig.json')
  if (!fs.existsSync(filePath)) return null

  let content = fs.readFileSync(filePath, 'utf-8')
  let changed = false

  const replacements = [
    [/src\/\.boe-development\/index\.ts/g, '.boe/index.ts'],
    [/src\/\.boe-development\/\*\*\/\*\.d\.ts/g, '.boe/**/*.d.ts'],
  ]

  for (const [pattern, replacement] of replacements) {
    if (pattern.test(content)) {
      content = content.replace(pattern, replacement)
      changed = true
    }
  }

  return changed ? content : null
}

function viteConfigContent() {
  return `import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  server: {
    host: true,
    port: 3000,
    proxy: {
      '/dev-api/authAPI': {
        target: 'http://10.10.181.50:10000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\\/dev-api/, ''),
      },
      '/dev-api': {
        target: 'http://10.10.184.64:8082',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\\/dev-api/, ''),
      },
      '/api': {
        target: 'http://10.10.184.64:8082',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    exclude: ['@boe/plugin-theme'],
  },
}))
`
}

function ensureSlotInMainLayout(appName) {
  const filePath = path.join(ROOT, 'apps', appName, 'src/layout/MainLayout.vue')
  if (!fs.existsSync(filePath)) return false

  let content = fs.readFileSync(filePath, 'utf-8')
  if (content.includes('<slot />') || content.includes('<slot/>')) return false

  content = content.replace(/<DefaultLayout>/, '<DefaultLayout>\n    <slot />')

  fs.writeFileSync(filePath, content, 'utf-8')
  return true
}

function upgradeApp(appName, dryRun, sourceBranch) {
  const appDir = path.join(ROOT, 'apps', appName)
  const presentFiles = detectAppFiles(appName)
  const actions = []

  actions.push({
    desc: 'Update boe-entry.ts (unified .boe/ path)',
    file: 'src/boe-entry.ts',
    check: () => presentFiles.includes('src/boe-entry.ts'),
    apply: () => {
      const target = path.join(appDir, 'src/boe-entry.ts')
      fs.writeFileSync(target, boeEntryContent(appName), 'utf-8')
    },
  })

  actions.push({
    desc: 'Update tsconfig.json (.boe-development → .boe)',
    file: 'tsconfig.json',
    check: () => {
      const content = fs.readFileSync(path.join(appDir, 'tsconfig.json'), 'utf-8')
      return content.includes('.boe-development')
    },
    apply: () => {
      const newContent = tsconfigEdits(appName)
      if (newContent) {
        fs.writeFileSync(path.join(appDir, 'tsconfig.json'), newContent, 'utf-8')
      }
    },
  })

  actions.push({
    desc: 'Simplify vite.config.ts (remove boeVitePlugin)',
    file: 'vite.config.ts',
    check: () => {
      if (!presentFiles.includes('vite.config.ts')) return false
      const content = fs.readFileSync(path.join(appDir, 'vite.config.ts'), 'utf-8')
      return content.includes('boeVitePlugin')
    },
    apply: () => {
      const target = path.join(appDir, 'vite.config.ts')
      fs.writeFileSync(target, viteConfigContent(), 'utf-8')
    },
  })

  actions.push({
    desc: 'Ensure <slot /> in MainLayout.vue',
    file: 'src/layout/MainLayout.vue',
    check: () => {
      if (!presentFiles.includes('src/layout/MainLayout.vue')) return false
      const content = fs.readFileSync(path.join(appDir, 'src/layout/MainLayout.vue'), 'utf-8')
      return !content.includes('<slot />') && !content.includes('<slot/>')
    },
    apply: () => ensureSlotInMainLayout(appName),
  })

  actions.push({
    desc: 'Update shims.d.ts from source',
    file: 'src/shims.d.ts',
    check: () => hasSourceFile(appName, 'src/shims.d.ts', sourceBranch),
    apply: () => {
      run(`git checkout ${sourceBranch} -- apps/${appName}/src/shims.d.ts`, { silent: true })
    },
  })

  actions.push({
    desc: 'Update package.json (catalog: protocol)',
    file: 'package.json',
    check: () => hasSourceFile(appName, 'package.json', sourceBranch),
    apply: () => {
      run(`git checkout ${sourceBranch} -- apps/${appName}/package.json`, {
        silent: true,
      })
    },
  })

  const applicable = actions.filter((a) => a.check())

  if (applicable.length === 0) {
    log(`  [${appName}] Already up to date, no changes needed.`)
    return
  }

  log(`  [${appName}] ${applicable.length} file(s) to update:`)
  for (const action of applicable) {
    log(`    - ${action.desc} (${action.file})`)
  }

  if (!dryRun) {
    for (const action of applicable) {
      action.apply()
    }
    log(`  [${appName}] Files updated.`)
  }
}

function main() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const appArgIdx = args.indexOf('--app')
  const targetApp = appArgIdx !== -1 ? args[appArgIdx + 1] : null
  const sourceArgIdx = args.indexOf('--source')
  const SOURCE_BRANCH = sourceArgIdx !== -1 ? args[sourceArgIdx + 1] : DEFAULT_SOURCE_BRANCH

  // Validate branch name to prevent command injection
  validateBranchName(SOURCE_BRANCH, 'source branch')

  log('BOE Framework Upgrade Script')
  log(`Source branch: ${SOURCE_BRANCH}`)
  log(`Current branch: ${getCurrentBranch()}`)
  log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE'}`)
  log('')

  if (getCurrentBranch() === SOURCE_BRANCH) {
    error(`Already on ${SOURCE_BRANCH} branch. Switch to a business branch first.`)
  }

  if (isDirty()) {
    error(
      'Working tree has uncommitted changes. Please commit or stash first.\n' + 'Run: git stash'
    )
  }

  log('=== Step 1: Sync framework packages ===')
  log(`  Files: ${FRAMEWORK_PATHS.join(', ')}`)

  if (!dryRun) {
    for (const p of FRAMEWORK_PATHS) {
      runGit(['checkout', SOURCE_BRANCH, '--', p], { silent: true })
    }
    log('  Framework files synced.')
  } else {
    log(`  (dry-run: would checkout from ${SOURCE_BRANCH})`)
  }
  log('')

  log('=== Step 2: Update app-level files ===')
  const apps = targetApp ? [targetApp] : getApps()

  if (targetApp && !fs.existsSync(path.join(ROOT, 'apps', targetApp))) {
    error(`App "${targetApp}" not found in apps/ directory.`)
  }

  for (const app of apps) {
    upgradeApp(app, dryRun, SOURCE_BRANCH)
  }
  log('')

  log('=== Step 3: Post-upgrade tasks ===')
  log('  You need to do manually:')

  const anyAppHasMain = apps.some((app) =>
    fs.existsSync(path.join(ROOT, 'apps', app, 'src/main.ts'))
  )
  const anyAppHasBoeConfig = apps.some((app) =>
    fs.existsSync(path.join(ROOT, 'apps', app, 'boe.config.ts'))
  )

  if (anyAppHasMain && anyAppHasBoeConfig) {
    log('  1. Move runtime config from boe.config.ts to src/main.ts:')
    log('     - login, request, manualDownload, access → src/main.ts')
    log('     - title, maxTabs, enums → stay in boe.config.ts')
  }

  log('  2. Clean old generated directories:')
  log('     rm -rf apps/<app>/src/.boe-development')
  log('     rm -rf apps/<app>/src/.boe-production')

  log('  3. Reinstall dependencies: pnpm install')
  log('  4. Verify: pnpm dev')
  log('')

  if (!dryRun) {
    log('=== Done! Review changes with: git status && git diff ===')
    log("Commit with: git commit -m 'chore: upgrade BOE framework from " + SOURCE_BRANCH + "'")
  } else {
    log('=== Dry run complete. Run without --dry-run to apply. ===')
  }
}

main()

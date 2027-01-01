# New App Onboarding Checklist

> How to add a new business application as a git submodule to the monorepo.

## Prerequisites
- App code exists in a separate GitLab repo
- App uses Vue 3 + Vite + TypeScript
- Framework branch has been merged into the app

## Steps

### 1. Add Submodule
```bash
git submodule add -b main git@gitlabcto.boe.com.cn:path/to/repo.git apps/NewApp
```

### 2. Register in Workspace
Add to `pnpm-workspace.yaml`:
```yaml
packages:
  - apps/NewApp
  # ... existing entries
```

### 3. Install Dependencies
```bash
pnpm install --no-frozen-lockfile
```

### 4. Configure App Files

Ensure these files follow framework conventions:

|File|Convention|
|---|---|
|`package.json`|Use `catalog:` for shared deps, `workspace:*` for framework deps. NEVER hardcode versions.|
|`vite.config.ts`|Only `server.proxy` and `optimizeDeps.exclude`. NO `boeVitePlugin()`.|
|`tsconfig.json`|`boe` path → `.boe/index.ts`, `#` → `src/`, include `.boe/**/*.d.ts`|
|`tailwind.config.ts`|`important: true` required|
|`boe.config.ts`|Build-time only: `title`, `maxTabs`, `enums`|
|`src/main.ts`|Runtime config via `defineRuntimeConfig`: `login`, `request`, `access`, `logics`|
|`src/boe-entry.ts`|Single line: `import './.boe/entry.ts'`|
|`src/layout/index.ts`|Re-export MainLayout, LoginLayout, CustomLayout|
|`src/layout/MainLayout.vue`|Import `DefaultLayout` from `@boe/plugin-tiny-ui/layout` + `style.css`|
|`src/models/user.ts`|REQUIRED. Framework calls `useModel('user')` in login flow.|
|`src/models/menu.ts`|Menu model with `loadMenu`, tabs, etc.|
|`src/routes.config.ts`|`layoutRoutes` array. Use explicit `component: '#/modules/...'` if path≠filename.|
|`Dockerfile`|Per-app Dockerfile: `turbo run build --filter=NewApp`|
|`public/logo.png`|Real PNG file, NOT SVG placeholder|

### 5. Verify
```bash
cd apps/NewApp && pnpm build  # Must succeed
docker build -f apps/NewApp/Dockerfile .  # Optional
```

### 6. Commit
```bash
# In submodule
cd apps/NewApp
git add -A && git commit -m 'feat: adapt to new framework'
git push origin main

# In parent repo
cd ../..
git add apps/NewApp pnpm-workspace.yaml pnpm-lock.yaml
git commit -m 'feat: add NewApp submodule'
git push origin main
```

## Common Pitfalls

|Pitfall|Symptom|Fix|
|---|---|---|
|Hardcoded versions in package.json|Wrong pinia/vue version, build failures|Use `catalog:` refs|
|Manual `boeVitePlugin()` in vite.config.ts|Vue SFC files seen as empty by vite|Remove it, CLI handles plugins|
|Old `.boe-production/` path in boe-entry.ts|Module not found error|Change to `.boe/entry.ts`|
|Missing `src/models/user.ts`|Runtime: `Model 'user' not found`|Add user model|
|Missing `src/layout/`|Layout components not found|Copy from B20 template|
|Route path ≠ filename|`route.component is not a function`|Add explicit `component: '#/modules/...'`|
|SVG placeholder as `public/logo.png`|Broken logo image|Copy real PNG|
|Missing `important: true` in tailwind|Tailwind can't override OpenTiny defaults|Add `important: true`|

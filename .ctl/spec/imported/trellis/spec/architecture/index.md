# Project Architecture

## Repository Structure

Main repo: `all-in-boe`
- Remote: `git@gitlabcto.boe.com.cn:ai_op_app_center/ai_common/common_web/all-in-boe.git`
- Package manager: pnpm 10.19.0 (declared in each app `package.json#packageManager`)

### Framework Packages (`packages/`)

17 packages under `packages/*`:

| Package | npm name | Purpose |
|---------|----------|---------|
| boe | `@boe/boe` | Core framework package, re-exports `@boe/core` |
| cli | `@boe/cli` | `boe` CLI — plugin injection, `.boe/` generation, vite build |
| compiler | `@boe/compiler` | TypeScript compilation utilities |
| core | `@boe/core` | Core runtime APIs, plugin hooks, exports |
| runtime | `@boe/runtime` | Lightweight runtime entry for app shell |
| shared | `@boe/shared` | Shared utilities across packages |
| build-utils | `@boe/build-utils` | Build-time helpers for plugins |
| tsconfig | `@boe/tsconfig` | Shared TypeScript base configs (`base.json`) |
| preset-buildin | `@boe/preset-buildin` | Built-in preset: generateFiles plugin for `.boe/` |
| plugin-access | `@boe/plugin-access` | Access control / permission plugin |
| plugin-enums | `@boe/plugin-enums` | Enum registry plugin |
| plugin-icon | `@boe/plugin-icon` | Icon asset plugin (devDependencies) |
| plugin-model | `@boe/plugin-model` | Formily model integration plugin |
| plugin-request | `@boe/plugin-request` | HTTP request / axios plugin |
| plugin-router | `@boe/plugin-router` | Vue Router integration plugin |
| plugin-theme | `@boe/plugin-theme` | Theme / Tailwind integration plugin |
| plugin-tiny-ui | `@boe/plugin-tiny-ui` | OpenTiny UI component library plugin |

### Business Apps (`apps/`)

Apps are **git submodules** — independent repos with their own commit history:

| App | Submodule Path | Remote URL | Branch |
|-----|---------------|------------|--------|
| B7 | `apps/B7` | `git@gitlabcto.boe.com.cn:ai_op_app_center/ai_planning/b7/ai-fps-b7-mdl-web.git` | main |
| B8 | `apps/B8` | `git@gitlabcto.boe.com.cn:ai_op_app_center/ai_planning/ai-fps-b8-array/ai-fp-b8-array-web.git` | — |
| B20 | `apps/B20` | `git@gitlabcto.boe.com.cn:ai_op_app_center/ai_planning/ai-fps-b20-acc/ai-fps-b20-acc-web.git` | — |

The `pnpm-workspace.yaml` also declares `plugins/*` and `presets/*` globs for future expansion.

## Dependency Management

### Workspace Configuration

`pnpm-workspace.yaml` at monorepo root:

```yaml
packages:
  - apps/B7
  - apps/B20
  - apps/B8
  - packages/*
  - plugins/*
  - presets/*
```

### Catalog System

`catalog:` section in `pnpm-workspace.yaml` pins shared third-party versions in one place. All workspace members reference it instead of hardcoding versions.

### Version Reference Rules

- **Third-party deps**: use `"catalog:"` — version resolved from `pnpm-workspace.yaml#catalog`
- **Framework deps**: use `"workspace:*"` — resolved to local package link
- **NEVER** hardcode version numbers in app `package.json`

Correct example from `apps/B7/package.json`:

```json
{
  "dependencies": {
    "@boe/runtime": "workspace:*",
    "@boe/plugin-access": "workspace:*",
    "pinia": "catalog:",
    "vue": "catalog:",
    "echarts": "catalog:"
  },
  "devDependencies": {
    "@boe/cli": "workspace:*",
    "vite": "catalog:",
    "typescript": "catalog:"
  }
}
```

Wrong — hardcoded version:

```json
{
  "dependencies": {
    "vue": "^3.5.34"
  }
}
```

## Build System

### `boe` CLI

The `boe` CLI (`packages/cli`) orchestrates the full build pipeline:

1. **Plugin injection** — scans app `dependencies` for `@boe/plugin-*` packages with `boe.runtime: true` metadata
2. **`.boe/` generation** — generates `src/.boe/entry.ts`, `src/.boe/routes.ts`, `src/.boe/index.ts` via `@boe/preset-buildin`
3. **Vite build** — runs vite with the injected `boeVitePlugin()` (apps MUST NOT call it manually)

Commands:

```bash
boe dev          # Dev server with HMR
boe build        # Production build
boe build -- --mode development  # Dev-mode build (used by B7)
```

### Turbo Orchestration

`turbo.json` configures parallel builds:

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": { "cache": false, "persistent": true },
    "lint": {}
  }
}
```

Build a single app from root:

```bash
pnpm turbo run build --filter=B7
pnpm turbo run build --filter=B8
pnpm turbo run build --filter=B20
```

### Build Flow

```
boe build
  → generate .boe/ files (entry.ts, routes.ts, index.ts)
  → vite build (with boeVitePlugin auto-injected)
  → dist/
```

Apps configure via `boe.config.ts` (e.g. `apps/B8/boe.config.ts`):

```ts
export default {
  title: 'B8 FP 排产系统',
  maxTabs: 5,
  enums: {
    status: [['0', 'Disabled'], ['1', 'Enabled']],
  },
}
```

## Docker

### Per-App Dockerfiles

Each submodule contains its own `Dockerfile` at `apps/<APP>/Dockerfile`. All follow the same two-stage pattern:

```dockerfile
# Compile stage
FROM harbocto.boe.com.cn/public/node:20 AS compile
WORKDIR /app
COPY . .
RUN command -v pnpm >/dev/null 2>&1 || npm install -g pnpm@10.19.0 --registry https://registry.npmmirror.com
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=<APP>

# Serve stage
FROM harbocto.boe.com.cn/public/nginx:1.30.1
EXPOSE 80
COPY --from=compile /app/apps/<APP>/dist /usr/share/nginx/html
RUN chmod -R 755 /usr/share/nginx/html
```

### Build from Monorepo Root

Docker builds MUST run from the monorepo root — the full workspace is needed for dependency resolution:

```bash
docker build -f apps/B7/Dockerfile .
docker build -f apps/B8/Dockerfile .
docker build -f apps/B20/Dockerfile .
```

### Build Scripts

`docker/build.sh` (Linux/Mac) and `docker/build.cmd` (Windows) automate build + run:

```bash
./docker/build.sh B7 8081    # or: build.cmd B7 8081
./docker/build.sh B8 8083
./docker/build.sh B20 8082
```

### Port Mapping

| App | Container Port | Host Port |
|-----|---------------|-----------|
| B7 | 80 (nginx) | 8081 |
| B8 | 80 (nginx) | 8083 |
| B20 | 80 (nginx) | 8082 |

### Base Images

- **Build**: `harbocto.boe.com.cn/public/node:20`
- **Serve**: `harbocto.boe.com.cn/public/nginx:1.30.1`

## Git Workflow

### Submodule Lifecycle

Submodule repos are **independent** — they have their own git history, branches, and remotes.

#### Clone

```bash
git clone --recurse-submodules git@gitlabcto.boe.com.cn:ai_op_app_center/ai_common/common_web/all-in-boe.git
```

#### Working Inside a Submodule

```bash
cd apps/B8
git checkout main
# make changes, commit, push inside submodule
git add .
git commit -m "feat: ..."
git push
```

#### Update Parent Pointer

After committing inside a submodule, update the parent repo's pointer:

```bash
cd ../..                          # back to monorepo root
git add apps/B8                   # record new submodule commit SHA
git commit -m "chore: update B8 to <short-sha>"
git push
```

#### Branch Switch

After switching branches in the parent repo:

```bash
git checkout main
git submodule update --init --recursive
```

### Branch Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Framework + all app submodule pointers |
| `b8-develop` | B8 development branch |
| `b20-develop` | B20 development branch |
| `b7_dev` | B7 development branch |
| `before-merge-master` | Snapshot of main before framework merge |

Feature branches (e.g. `feature/my-fix-branch`, `plugin-sortable`) are ephemeral.

## Forbidden Patterns

| Rule | Reason |
|------|--------|
| NEVER hardcode dependency versions in app `package.json` | Use `catalog:` for third-party, `workspace:*` for framework — central version management |
| NEVER call `boeVitePlugin()` manually in `vite.config.ts` | CLI auto-injects it; manual call causes double-injection or missing plugin |
| NEVER use `.boe-production/` or `.boe-development/` paths | All modes generate to `.boe/`; mode-specific paths break plugin resolution |
| NEVER modify files in `src/modules/` from framework code | `src/modules/` is app-owned business code; framework only touches `.boe/` generated files and plugin APIs |
| NEVER commit `pnpm-lock.yaml` changes without running `pnpm install` first | Stale lockfile breaks CI installs; always regenerate from actual dependency changes |

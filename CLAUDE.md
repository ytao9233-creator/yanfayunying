# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
# Development
pnpm dev:b7              # Start B7 app dev server
pnpm dev                  # Start all apps in dev mode

# Build
pnpm build:b7            # Build B7 app (with topological dependency builds)
pnpm build                # Build all packages and apps

# Lint & Format
pnpm lint                 # ESLint with --fix (flat config, Vue + TS)
pnpm format               # Prettier

# Build a single package
pnpm --filter @boe/plugin-model run build   # tsup-based build

# Clean everything
pnpm clean                # Remove all node_modules, dist, .turbo
```

## Monorepo Structure

- **pnpm workspaces** with **Turbo** for orchestration, dependency catalog in `pnpm-workspace.yaml`
- `apps/` — Consumer applications (B7, B20, safetyPreWarning, AI-warehouse-review, ...)
- `packages/` — Framework core, plugins, presets, and shared utilities

### Core Framework Packages

| Package | Purpose |
|---------|---------|
| `@boe/core` | BOE app creation (`createBoeApp`) |
| `@boe/runtime` | Runtime framework — app lifecycle, plugin hooks |
| `@boe/compiler` | Compile-time service — plugin lifecycle, hook system (Tapable-based) |
| `@boe/cli` | CLI (`boe dev`/`boe build`), Vite integration via `BoeService` |
| `@boe/preset-buildin` | Main preset — aggregates all plugins into a single bundle |

### Plugin System (Two-Tier)

Plugins have **compile-time** and **runtime** halves:

- **Compile-time** (`PluginAPI` from `@boe/compiler`): runs during build, hooks include `onGenerateFiles`, `modifyAppConfig`, `modifyViteConfig`, `modifyRoutes`
- **Runtime** (`RuntimePlugin` from `@boe/runtime`): runs in browser, hooks include `onAppCreated`, `onRouterCreated`, `patchRoutes`

Most plugins export both: default export = runtime, `/plugin` sub-path = compile-time.

Key plugins: `plugin-router` (Vue Router), `plugin-request` (axios), `plugin-model` (Pinia state via runtime registry), `plugin-access` (auth/permissions), `plugin-tiny-ui` (@opentiny/vue + Formily), `plugin-enums`, `plugin-icon`, `plugin-theme`.

### Generated Code Convention

The framework generates temporary files at `src/.boe-{env}/` (e.g., `src/.boe-development/entry.ts`). These are environment-specific and should not be manually edited. The `@@` alias resolves to this directory.

Path aliases: `#` → `src/`, `@@` → generated temp dir, `boe` → entry point.

## Architecture Overview

### App Boot Sequence

1. `index.html` → `src/main.ts` → `src/boe-entry.ts` (conditional dev/prod import)
2. Generated `src/.boe-{env}/entry.ts` loads all runtime plugins and creates the Vue app
3. Plugins register via hooks (`onAppCreated`, `onRouterCreated`, etc.)

### Build Pipeline

`BoeService` (extends `Service`) manages 8-stage plugin lifecycle:
constructor → init → initHooks → pluginReady → getConfig → getPaths → run

During `run`, it generates temp files, applies `modifyViteConfig` hooks, then starts Vite dev server or production build.

### Model/State Management

Uses runtime registration pattern (not virtual modules):
- Compile-time: scans `src/models/**/*.{ts,js}`, generates registration code
- Runtime: `registerModel()` / `useModel(namespace)` from `@boe/plugin-model`
- Models auto-imported at app startup

### App Configuration

Each app has `boe.config.ts` for application config (title, request settings, access roles, enums, logics/hooks) and `routes.config.ts` for route definitions with layout metadata.

### Hook Naming

- `modifyAppConfig` — modify `boe.config.ts` application config
- `modifyViteConfig` — modify Vite `InlineConfig`
- `modifyConfig` is deprecated (alias for `modifyAppConfig`)

## Tech Stack

- **Vue 3** (Composition API) + **Vue Router 4** + **Pinia**
- **Vite 7** for dev/build, **tsup** for package builds
- **@opentiny/vue** (TinyVue) for UI components, **@formily/vue** for forms
- **Tailwind CSS 4** + Less + Stylus
- **TypeScript 5.9**, **zod** for schema validation
- **axios** for HTTP (wrapped by plugin-request)

## ESLint Rules

- Flat config (`eslint.config.js`), max line length 120
- `no-explicit-any`: warn, `no-unused-vars`: warn (with `_` prefix exception)
- Vue: self-closing tags enforced, multi-word component names not required

<!-- ctl:managed:start -->
## ctl workflow

This repository uses `ctl` as its canonical task and evidence control plane.

Before modifying files:

1. Read `AGENTS.md` when present and the relevant documents under `.ctl/spec/`.
2. Inspect the current ctl task and write scope.
3. If no suitable task exists:
   - use brainstorm for ambiguous or multi-option work;
   - create a scoped ctl task;
   - move it through ready/start before writing.
4. Only modify paths allowed by the active task.
5. Protected-path changes must use ctl apply/approval.
6. Do not manually edit canonical ctl event ledgers or bypass enforcement hooks.

During work:

- Use OMP todos for temporary implementation steps.
- Use ctl tasks for durable scope, gates and lifecycle.
- Record brainstorm, research, uncertainty and evidence provenance when applicable.
- Treat model and critic claims as advisory unless supported by an appropriate oracle.

Before completion:

1. Commit the final changes.
2. Run all required gates against the committed tree.
3. Submit for review.
4. Record a fresh completion audit.
5. Run `ctl task finish`.
6. Do not modify the repository after finish without opening or revising a task.

Canonical control state lives under `.ctl/`.
Legacy workflow directories such as `.trellis/` are not canonical ctl state.
<!-- ctl:managed:end -->

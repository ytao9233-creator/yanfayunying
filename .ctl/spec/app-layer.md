# Application Layer (`apps/*`)

**Purpose**: Consumer Vue 3 SPAs built on BOE. Each app declares config, routes, layouts, models, and feature modules; the framework generates the boot entry.
**Directory**: `apps/<name>/` (workspace apps: `B7`, `safetyPreWarning`, `AI-warehouse-review`, `AI-warehouse-review-B3`; plus `B20`, `biot-fp`, `playground` on disk).

## Allowed imports
- `boe` alias (generated entry + plugin `exports`), `#/` (app `src/`), `@@/`|`.boe/` (generated temp).
- `@boe/plugin-*` runtime exports, `@opentiny/vue`, `@formily/vue`, `pinia`, `vue`, `vue-router`.

## Forbidden imports
- `@boe/compiler`, `@boe/cli` internals — apps consume the framework only through generated entry + plugin exports.
- Hand-editing anything under `src/.boe-{env}/` — regenerated on every `boe dev`/`build`.

## File contract (canonical: `apps/B7`)
| File | Responsibility |
|------|----------------|
| `boe.config.ts` | static config: `title`, `enums`, `maxTabs`, ... (merged as `compileConfig`) |
| `src/main.ts` | `defineRuntimeConfig({ login, request, access, logics })` (merged as `userConfig`) |
| `routes.config.ts` | route table with `meta.layout` / `meta.title` |
| `src/layout/{index.ts,*.vue}` | layout components; `index.ts` re-exports them |
| `src/models/*.ts` | Pinia models auto-registered at startup |
| `src/modules/<feature>/` | feature folders (views, components, apis) |
| `vite.config.ts` | dev proxies, `optimizeDeps.exclude` (e.g. `@boe/plugin-theme`) |
| `src/.boe-{env}/entry.ts` | GENERATED: imports plugins, merges configs, calls `createApp` |

## Config merge order (`apps/B7/src/.boe/entry.ts`)
`finalConfig = { ...defaultConfig(routes), ...compileConfig(boe.config.ts), ...userConfig(main.ts) }` — later wins. `userConfig.default` is stripped before merge.

## Anti-patterns
- **Putting runtime values in `boe.config.ts`** — `request`/`access`/`logics` belong in `main.ts` `defineRuntimeConfig` (they reach the browser; static config is build-time).
- **Adding a route layout without the layout component + `layout/index.ts` export** — yields a blank page (see cross-layer guide section 4).
- **Declaring `B8`** — `CLAUDE.md` and the legacy Trellis config reference `apps/B8`, but no such app exists. The default app is `B7`. (Declared/observed conflict — see migration report.)

## Testing
`@vue/test-utils` for components; Playwright for e2e (`e2e/b20-login.spec.ts`). Boot smoke test: `pnpm dev:b7` then assert the login screen renders.

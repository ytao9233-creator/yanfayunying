# Directory Structure

Annotated tree of the BOE monorepo. Depths trimmed; build outputs (`dist/`, `node_modules/`, `.turbo/`, `.boe/` generated dirs) omitted.

## Tree

```
all-in-boe/
├── apps/                           # Consumer Vue applications (Vite 8 SPAs)
│   ├── B7/                         # B7 MDL intelligent scheduling (default app in legacy config)
│   │   ├── boe.config.ts           # static app config (title, enums, maxTabs)
│   │   ├── vite.config.ts          # dev proxies (/dev-api, /api), optimizeDeps excludes
│   │   ├── routes.config.ts        # route table + layout metadata
│   │   └── src/
│   │       ├── main.ts             # defineRuntimeConfig (login, request, access, logics)
│   │       ├── App.vue
│   │       ├── boe-entry.ts        # conditional dev/prod generated-entry import
│   │       ├── layout/             # CustomLayout / LoginLayout / MainLayout + index.ts
│   │       ├── models/             # Pinia models (user.ts, menu.ts) auto-registered
│   │       ├── modules/            # feature folders (homePage, demand, material, ...)
│   │       ├── mock/               # dev mock data (menuData, line-plan)
│   │       └── .boe/               # GENERATED entry.ts / routes.ts (do not edit)
│   ├── B20/                        # another consumer app
│   ├── safetyPreWarning/
│   ├── AI-warehouse-review/        # + B3 variant
│   ├── biot-fp/  playground/        # lightweight / demo apps
├── packages/                       # Framework core + plugins (all published as @boe/*)
│   ├── cli/                        # @boe/cli — cac CLI + BoeService -> Vite
│   │   └── src/{cli.ts, service.ts, vite-plugin.ts, index.ts}
│   ├── compiler/                   # @boe/compiler — compile-time engine
│   │   └── src/
│   │       ├── service/{Service.ts, PluginAPI.ts}
│   │       ├── config/{Config.ts, schema.ts}     # c12 loader + zod
│   │       ├── types/{plugin.ts, enums.ts, config.ts}
│   │       ├── utils/{pluginUtils, packageUtils, hookUtils}.ts
│   │       └── __tests__/
│   ├── runtime/                    # @boe/runtime — browser app factory (ACTIVE boot path)
│   │   └── src/{app.ts, plugin.ts, types.ts, plugins/auto-import.ts}
│   ├── core/                       # @boe/core — createBOEApp (hookable; DORMANT — see index)
│   │   └── src/{app.ts, plugin.ts, types.ts}
│   ├── preset-buildin/             # @boe/preset-buildin — aggregates every plugin
│   ├── shared/                     # @boe/shared — cross-package helpers
│   ├── tsconfig/                   # shared tsconfig presets
│   ├── plugin-access/              # auth + role/permission gating
│   ├── plugin-enums/               # enum dictionary registration
│   ├── plugin-icon/                # SVG icon registry -> virtual:boe-icon
│   ├── plugin-model/               # Pinia store registry (registerModel/useModel)
│   ├── plugin-request/             # axios instance + interceptors
│   ├── plugin-router/              # Vue Router + document title
│   ├── plugin-theme/               # @opentiny/vue theme + layout CSS
│   ├── plugin-tiny-ui/             # @opentiny/vue components + @formily/vue
│   └── plugin-track/               # track-report-sdk integration
├── e2e/                            # Playwright specs (b20-login.spec.ts)
├── docker/                         # build.sh / build.cmd / nginx.conf
├── docs/                           # MIGRATION_GUIDE.md, REFACTORING_SUMMARY.md
├── scripts/                        # upgrade-framework.js
├── eslint.config.js                # flat config (JS + TS + Vue + Prettier)
├── turbo.json                      # build(^build,dist/**) / dev(persistent) / lint
├── pnpm-workspace.yaml             # workspaces + dependency catalog
└── package.json                    # root scripts (build/dev/lint/format/clean/release)
```

## Layer Color Legend

| Color | Role | Locations |
|-------|------|-----------|
| blue | Framework core (compile + runtime) | `packages/compiler`, `packages/runtime` |
| orange | Entry / driver | `packages/cli`, `apps/*/src/.boe/entry.ts` |
| green | Plugins | `packages/plugin-*` |
| purple | Aggregator | `packages/preset-buildin` |
| grey | Shared / config | `packages/shared`, `packages/tsconfig` |
| red | At-risk / dormant | `packages/core` (duplicate runtime) |

## Key Files

| Path | Role | Description |
|------|------|-------------|
| `packages/compiler/src/service/Service.ts` | Compile core | `Service extends EventEmitter`; 8-stage lifecycle; Tapable `AsyncSeriesWaterfallHook` cache |
| `packages/compiler/src/service/PluginAPI.ts` | Compile core | Proxy-based `api.xxx(fn)` registration of dynamic hook methods |
| `packages/compiler/src/config/Config.ts` | Compile core | c12 config loader; merges `boe.config.ts` + plugin defaults |
| `packages/runtime/src/app.ts` | Runtime core | `createApp(Root, plugins, config, layouts)` — the real boot factory |
| `packages/runtime/src/plugin.ts` | Runtime core | `runtime = createHooks<RuntimeHooks>()` singleton |
| `packages/cli/src/service.ts` | Driver | `BoeService extends Service`; `dev()`/`build()` bridge to Vite |
| `packages/cli/src/cli.ts` | Driver | `cac('boe')` dispatch: `boe dev` / `boe build` |
| `packages/plugin-router/src/index.ts` | Plugin (runtime) | `() => RuntimePlugin` default export; `onAppCreated` sets doc title |
| `packages/plugin-router/src/plugin.ts` | Plugin (compile) | `apply(api)` + `api.describe({ key:'router', config:{ schema: z.object(...) } })` |
| `apps/B7/src/main.ts` | App | `defineRuntimeConfig({ login, request, access, logics })` |
| `apps/B7/src/.boe/entry.ts` | App (generated) | imports plugins, merges configs, calls `createApp` |
| `apps/B7/vite.config.ts` | App | dev proxies + `optimizeDeps.exclude: ['@boe/plugin-theme']` |

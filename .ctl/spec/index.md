# all-in-boe Development Guidelines

> **BOE** — a Vite-powered Vue 3 framework (pnpm monorepo) for building ERP-style applications. Compiler + runtime plugin system, a built-in preset, and multiple consumer apps.
> Language: TypeScript / Vue 3 (frontend + Node library)
> Build: pnpm + Turbo (apps: Vite 8; packages: tsup)
> Package manager: pnpm@10.19.0 (catalog in `pnpm-workspace.yaml`)

---

## Architecture Overview

BOE is split into a **compile-time** engine (`@boe/compiler`), a **runtime** engine (`@boe/runtime`), a **CLI** that drives Vite (`@boe/cli`), a set of **two-tier plugins** (`@boe/plugin-*`), one **preset** that aggregates the plugins (`@boe/preset-buildin`), and **consumer apps** under `apps/`.

### Layer Diagram

```mermaid
graph TD
    APP["apps/* — Consumer Vue applications"]
    PRESET["preset-buildin — aggregates plugins"]
    PLUGINS["plugin-* — two-tier plugins"]
    RUNTIME["runtime — createApp + hookable runtime"]
    COMPILER["compiler — Service + PluginAPI + Tapable"]
    CLI["cli — boe dev/build -> Vite"]
    CORE["core — createBOEApp (alternate, unused in boot)"]
    SHARED["shared / tsconfig"]

    APP --> PRESET
    PRESET --> PLUGINS
    APP --> RUNTIME
    PLUGINS --> RUNTIME
    PLUGINS --> COMPILER
    CLI --> COMPILER
    CLI -.->|BoeService extends Service| COMPILER
    RUNTIME --> SHARED
    COMPILER --> SHARED
    CORE -.->|parallel impl, not in boot chain| RUNTIME

    style RUNTIME fill:#e1f5fe
    style COMPILER fill:#e1f5fe
    style APP fill:#fff3e0
    style CLI fill:#fff3e0
    style PLUGINS fill:#e8f5e9
    style CORE fill:#fce4ec
```

Legend — blue = framework core, orange = entry/drive, green = plugins, red = at-risk/dual implementation.

### Compile-Time Data Flow (build / `boe dev`)

```mermaid
flowchart LR
    CMD["boe dev / boe build"] --> BS["BoeService @boe/cli"]
    BS --> SVC["Service.init @boe/compiler"]
    SVC --> DISC["discoverPluginsFromPackage"]
    DISC --> INIT["initPresetsAndPlugins"]
    INIT --> HOOKS["registerBuiltInHooks (Tapable)"]
    HOOKS --> READY["onPluginReady"]
    READY --> CFG["setConfig (c12 + zod)"]
    CFG --> PATHS["setPaths"]
    PATHS --> RUN["applyPlugins: onGenerateFiles / modifyViteConfig / modifyAppConfig / modifyRoutes"]
    RUN --> GEN["write src/.boe-{env}/entry.ts, routes.ts"]
    GEN --> VITE[("Vite dev server / build")]
```

### Runtime Boot Flow (browser)

```mermaid
sequenceDiagram
    participant HTML as index.html
    participant ME as src/main.ts
    participant GE as src/.boe-{env}/entry.ts
    participant RT as @boe/runtime createApp
    participant P as plugins[]
    HTML->>ME: load
    ME->>GE: defineRuntimeConfig + App.vue
    GE->>RT: createApp(App, plugins, finalConfig, layouts)
    RT->>P: register runtime plugins
    RT->>P: callHook patchRoutes
    RT->>RT: group routes by layout
    RT->>RT: createRouter (hash/history)
    RT->>P: callHook onRouterCreated
    RT->>RT: createVueApp + app.use(router)
    RT->>P: callHook onAppCreated
    RT->>HTML: mount(#app)
```

### Dependency Direction

`apps/*` → `@boe/preset-buildin` → `@boe/plugin-*` → { `@boe/runtime` (runtime half), `@boe/compiler` (compile half) }
`@boe/cli` (`BoeService extends Service`) → `@boe/compiler` → Vite
`@boe/runtime` → vue / vue-router / hookable / pinia
`@boe/compiler` → tapable / c12 / zod / fast-glob

**Violations / risks**:
- `@boe/core` exposes a second runtime entry (`createBOEApp`, hookable `setup/install`, hooks `app:created`/`app:mounted`/`router:created`) that is **not** wired into the generated `src/.boe-{env}/entry.ts`. Apps boot through `@boe/runtime`. See `packages/core/src/app.ts` vs `packages/runtime/src/app.ts`. Treat `core` as dormant until reconciled — R6 domain distortion / R3 knowledge duplication.

---

## Directory Structure

See `directory-structure.md` for the full annotated tree and the key-files table.

---

## Pre-Development Checklist

Before writing code:
- [ ] Identify the layer: app (`apps/*`), plugin (`packages/plugin-*`), compiler (`packages/compiler`), runtime (`packages/runtime`), or cli (`packages/cli`).
- [ ] Read the matching `*-layer.md` spec for allowed/forbidden imports.
- [ ] Confirm the change follows dependency direction (apps → preset → plugins → runtime/compiler). No plugin may import from an app.
- [ ] Never hand-edit generated files under `src/.boe-{env}/` (the `@@` alias) — they are produced by compile-time hooks.
- [ ] Type-check the touched package: `pnpm --filter @boe/<pkg> run build` (tsup).

## Quality Check

After implementation:
- [ ] `pnpm lint` passes (ESLint flat config: JS + TS + Vue + Prettier, max-len 120).
- [ ] `pnpm build` passes for the affected workspace (`turbo run build`, `^build` topological).
- [ ] No new `any` without justification (`@typescript-eslint/no-explicit-any` = warn).
- [ ] Plugin changes: both halves updated — runtime `index.ts` and compile-time `plugin.ts`.
- [ ] Config-shape changes: zod schema in `plugin.ts` `api.describe({ config: { schema } })` updated.
- [ ] App boots: `pnpm dev:b7` (or target app) renders without console errors.

## Guidelines Index

| Guide | Description | Layer | Status |
|-------|-------------|-------|--------|
| `directory-structure.md` | Annotated monorepo tree + key files | All | Generated |
| `compiler-layer.md` | Compile-time Service / PluginAPI / Tapable | compiler | Generated |
| `runtime-layer.md` | Runtime createApp + hookable | runtime | Generated |
| `cli-layer.md` | boe dev/build -> Vite bridge | cli | Generated |
| `plugin-layer.md` | Two-tier plugin contract | plugin-* | Generated |
| `app-layer.md` | App config, routes, layouts, models | apps/* | Generated |
| `error-handling.md` | Error + response-error conventions | All | Generated |
| `quality-guidelines.md` | Required / forbidden patterns | All | Generated |
| `frontend/component-patterns.md` | Vue SFC + @opentiny/vue conventions | apps/* | Generated |
| `frontend/state-management.md` | Pinia model registration | apps/* | Generated |
| `frontend/api-integration.md` | plugin-request / logics conventions | apps/* | Generated |
| `guides/cross-layer-thinking-guide.md` | Multi-layer change checklist | All | Generated |
| `imported/trellis/` | Legacy Trellis specs (content_l0, reference only) | All | Imported |

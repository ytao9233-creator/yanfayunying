# Plugin Layer (`@boe/plugin-*`)

**Purpose**: Vertical capabilities (router, request, model, access, theme, UI, icons, enums, track). Each plugin is **two-tier**: a compile-time half consumed by `@boe/compiler` and a runtime half consumed by `@boe/runtime`.
**Directory**: `packages/plugin-*/src/`

## Structure (canonical — see `plugin-router`)
```
packages/plugin-<name>/src/
  index.ts    # runtime: default export () => RuntimePlugin; optional named exports
  plugin.ts   # compile: default export () => ({ apply(api) { api.describe(...) } })
```
Most packages export the runtime half as `default` and the compile half via the `/plugin` subpath (configured in each `package.json` `exports`).

## Allowed imports
- Runtime half (`index.ts`): `@boe/runtime` types (`RuntimePlugin`), `vue`, `vue-router`, its own domain libs.
- Compile half (`plugin.ts`): `@boe/compiler` `PluginAPI` type, `zod`.

## Forbidden imports
- A plugin **must not import another plugin's internals** — coordinate through hooks/config, not direct imports.
- A plugin **must not import from any `apps/*`** — plugins are downstream of apps.
- Runtime half must not import compiler internals; compile half must not import `vue`/browser code.

## Patterns
### Compile half — describe config with zod (`plugin-router/src/plugin.ts`)
```
export default () => ({
  apply(api: PluginAPI) {
    api.describe({
      key: 'router',
      config: { schema: z.object({ mode: z.enum(['hash','history']).optional(), base: z.string().optional() }),
                default: { mode: 'hash', base: '/' } },
    })
  },
  exports: ['createRouter', 'createWebHistory', 'useRouter', 'useRoute'],
})
```
`exports` makes those symbols available to apps through the `boe` alias.

### Runtime half — implement RuntimePlugin hooks (`plugin-router/src/index.ts:57`)
```
export default () => ({
  onAppCreated({ router, config }) { /* set globalRouter + document.title */ },
  exports: [...],
} as RuntimePlugin)
```

## Anti-patterns
- **Editing one half without the other** — a new config key needs both the zod schema (compile) and a consumer (runtime/app).
- **Side effects at module top level** — runtime factories must be pure; do work inside the hook callbacks.
- **Omitting `exports`** — app code importing the symbol through `boe` will fail to resolve.

## Testing
Compile half: assert `apply(api)` calls `api.describe` with the expected schema (vitest, stub `api`). Runtime half: mount via `@boe/runtime` `createApp` with the plugin and assert the hook fired.

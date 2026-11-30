# Runtime Layer (`@boe/runtime`)

**Purpose**: The browser-side app factory. Creates the Vue app, registers runtime plugins, groups routes by layout, creates the router, and fires the runtime hooks. This is the path generated entries actually boot.
**Directory**: `packages/runtime/src/`

## Allowed imports
- `vue`, `vue-router`, `hookable`, `pinia`.
- Runtime halves of plugins (`@boe/plugin-*/index.ts`) — passed in as the `plugins` array by the generated entry.

## Forbidden imports
- `@boe/compiler`, `tapable`, `c12`, Node `fs`/`path` — this layer runs in the browser.
- Vite/Vite plugins.

## Patterns
### createApp sequence — `app.ts:11`
`createApp(RootComponent, _plugins, config, layouts)`:
1. map plugins to Vue `install` plugins,
2. `runtime.callHook('patchRoutes', { routes })`,
3. group routes by resolved layout name into one stable layout instance per group (`app.ts:70`),
4. `createRouter({ history, routes })` (hash or history per config),
5. `runtime.callHook('onRouterCreated', { router })`,
6. `createVueApp(Root)` + `app.use(router)`,
7. `runtime.callHook('onAppCreated', { app, router, config })`,
8. return `{ app, router, mount, unmount }`.

### Hooks singleton — `plugin.ts:12`
```
export const runtime = createHooks<RuntimeHooks>()
```
`RuntimeHooks` = `patchRoutes | onRouterCreated | onAppCreated` (`types.ts:6`). Plugins register via `runtime.hook('onAppCreated', fn)` — registration happens in each plugin's runtime factory, invoked from the generated entry.

### RuntimePlugin contract — `types.ts:14`
A plugin runtime factory returns `{ onAppCreated?, patchRoutes?, onRouterCreated?, exports? }`. `exports` lists symbols re-exported to app code through the `boe` alias (see `plugin-router/src/index.ts:66`).

## Anti-patterns
- **Registering hooks after `createApp` ran** — `patchRoutes`/`onRouterCreated`/`onAppCreated` are awaited in order inside `createApp`; late registration is silently lost.
- **Assuming `@boe/core` parity** — `core` exposes `app:created`/`app:mounted`/`router:created` (different names, different factory). See `packages/core/src/app.ts`. Do not mix.
- **Creating a second router** — `plugin-router` owns `globalRouter`; reuse `useRouter()` (`plugin-router/src/index.ts:47`).

## Testing
Mount a real app with `@vue/test-utils` + `jsdom`; pass fixture plugins and assert hook call order and layout grouping. There is no `__tests__` dir here yet — prefer integration tests through an app (`apps/B7`) over mocking `createHooks`.

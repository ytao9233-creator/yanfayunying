# Compiler Layer (`@boe/compiler`)

**Purpose**: The compile-time engine. Resolves presets/plugins, runs the build lifecycle, wires Tapable hooks, validates/merges config, and generates the runtime entry files.
**Directory**: `packages/compiler/src/`

## Allowed imports
- Node builtins (`fs`, `path`, `events`), `tapable`, `c12`, `zod`, `fast-glob`.
- Sibling util/type modules within `packages/compiler/src/`.
- MAY be imported by `@boe/cli` (`BoeService extends Service`) and by plugin compile halves via `PluginAPI`.

## Forbidden imports
- `vue`, `vue-router`, `pinia`, the browser DOM — this layer runs in Node at build time.
- Any `@boe/plugin-*` runtime half (`/index.ts`) — compile-time must not execute browser code.
- Any `apps/*` code — apps depend on the compiler, never the reverse.

## Patterns
### Lifecycle (8 stages) — `service/Service.ts`
`constructor -> init -> initHooks -> pluginReady -> getConfig -> getPaths -> run`, tracked via `setStage(ServiceStage.x)` which emits `'stageChange'`. `init()` (`Service.ts:171`) resolves presets then plugins, calls `initPresetsAndPlugins()` (order: presets -> preset-contributed plugins -> user/discovered plugins -> extra plugins), registers built-in hooks, fires `onPluginReady`, then `setConfig` + `setPaths`.

### Hooks are Tapable waterfall hooks — `service/Service.ts:96`
```
private _tapableHooks: Record<string, AsyncSeriesWaterfallHook<[any]>> = {}
```
Hook execution order is resolved by `sortHooks` (`utils/hookUtils.ts:12`): stage asc, then `before`/`after` plugin constraints, then registration order. Use `api.before(...)` / `api.after(...)` to sequence — do not rely on registration order alone.

### PluginAPI proxy — `service/PluginAPI.ts`
Dynamic hook methods (`onGenerateFiles`, `modifyViteConfig`, `modifyAppConfig`, `modifyRoutes`, ...) are exposed through a Proxy so a plugin writes `api.onGenerateFiles(fn)` directly. Register config contracts with `api.describe({ key, config: { schema: z.object(...), default } })`.

### Plugin discovery — `utils/packageUtils.ts` `discoverPluginsFromPackage`
Plugins/presets are auto-discovered from the consumer app's `package.json` dependencies (names matching the `@boe/plugin-*` / preset convention). The constructor calls it (`Service.ts:123`) and merges with explicit `presets`/`plugins` options.

## Anti-patterns
- **Calling `applyPlugins` before `init()`** — hooks are not registered until `initHooks`. The CLI always awaits `init()` first (`packages/cli/src/service.ts:35`).
- **Mutating `service.config` directly** — go through `Config.ts` (c12) so zod validation + plugin defaults apply.
- **Adding a hook key without a schema** — consumers cannot configure it; add a `z.object` in the owning plugin's `api.describe`.

## Testing
Unit tests live in `packages/compiler/src/__tests__/` (vitest). Test config merge behaviour with `service-config.test.ts` as the template — drive a `Service` with fixture plugins and assert resolved `config`/`paths`.

# Plugin Build Contracts

## Scope / Trigger

Use this contract when changing BOE compiler plugin resolution, generated app entry files, plugin package manifests, or plugin build configs.

## Signatures

- Package namespace: first-party framework packages use `@boe/*`. Do not introduce `@erp/*` package names, aliases, helper names, or generated imports.
- Compiler plugin metadata supports `scope?: 'build' | 'runtime' | 'both'` and `runtime?: boolean`.
- Runtime plugin package metadata lives under `package.json#boe`:

```json
{
  "boe": {
    "scope": "both",
    "runtime": true,
    "exports": ["useRouter"]
  }
}
```

- Shared tsup externalization is provided by `defineTsupExternal()` from `@boe/build-utils`.

## Contracts

- `/plugin` entries are build-time by default.
- Package-root `@boe/plugin-*` imports are runtime only when `boe.runtime === true` or `boe.scope` is `runtime` / `both`.
- Presets are build-time unless a package explicitly defines a separate runtime package. Generated runtime entry files must not import `@boe/preset-*`.
- Generated virtual `boe` exports read `boe.exports`; legacy `boeExports` is only a compatibility fallback.
- Plugin packages that import compiler types or APIs must declare `@boe/compiler` directly.
- Framework singletons must stay external for library/plugin builds: `vue`, `vue-router`, `pinia`, `@opentiny/*`, `@formily/*`, and workspace `@boe/*`.
- Vue components in plugin packages must not compile JSX/TSX into React runtime calls. If a plugin uses TSX, configure the build for Vue JSX or use Vue `h()` render functions so the dist output never references `React.createElement`.

## Validation & Error Matrix

| Condition | Expected result |
|-----------|-----------------|
| Runtime plugin lacks `boe.runtime` and `boe.scope` | It is skipped by generated runtime plugin discovery |
| App declares a build-only plugin in `devDependencies` | It can participate in compiler resolution but is not auto-registered in browser runtime |
| Plugin build config omits shared external helper | Treat as dependency-governance drift and add `defineTsupExternal()` |
| `@erp/*` package or alias appears | Rename to `@boe/*` before merging |
| Plugin dist contains `React.createElement` | Treat as a production runtime bug; fix Vue JSX handling before app build |

## Good / Base / Bad Cases

- Good: `apps/B8/src/.boe/entry.ts` imports runtime plugins such as `@boe/plugin-router` and does not import `@boe/preset-buildin`.
- Base: a plugin that contributes both compiler hooks and browser hooks declares `"boe": { "scope": "both", "runtime": true }`.
- Bad: a plugin bundles `vue-router` into its dist output or relies on dev-only dependencies to appear in the app runtime.
- Bad: a Vue plugin component is authored in TSX and tsup/esbuild emits `React.createElement`, causing browser runtime `ReferenceError: React is not defined`.

## Tests Required

- `pnpm install --frozen-lockfile`
- Build changed framework/plugin packages with `pnpm --filter <package> build`.
- `pnpm build:b8`
- `rg "React\\.createElement" -n packages/*/dist apps/B8/dist` must return no matches.
- Inspect `apps/B8/src/.boe/entry.ts` and `routes.ts` after build for runtime plugin imports and route generation.

## Wrong vs Correct

### Wrong

```ts
// Generated runtime entry imports every dependency-shaped plugin and preset.
import preset0 from '@boe/preset-buildin'
```

### Correct

```ts
// Generated runtime entry imports only packages with runtime metadata.
import plugin0 from '@boe/plugin-router'
```

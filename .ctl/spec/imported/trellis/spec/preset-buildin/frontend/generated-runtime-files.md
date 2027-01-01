# Generated Runtime Files

## Scope / Trigger

Use this contract when editing `packages/preset-buildin/src/plugins/core/generateFiles.ts` or changing app package metadata used by generated `.boe` files.

## Signatures

- Runtime plugin discovery input: app `package.json` `dependencies` only.
- Runtime plugin metadata: dependency package `package.json#boe`.
- Runtime plugin import override: `package.json#boe.runtimeImport`.
- Virtual export source override: `package.json#boe.exportSources`.
- Generated files:
  - `src/.boe/entry.ts`
  - `src/.boe/routes.ts`
  - `src/.boe/index.ts`

## Contracts

- `entry.ts` registers only runtime-scoped `@boe/plugin-*` package roots.
- If a runtime plugin declares `boe.runtimeImport`, `entry.ts` must import that path instead of the package root.
- `entry.ts` must not auto-register `@boe/preset-*` packages.
- `routes.ts` keeps user routes, plugin-modified routes, dynamic page imports, and plugin-contributed route components such as `@boe/plugin-tiny-ui::ALogin`.
- `index.ts` exports `@boe/core` and plugin APIs from `boe.exports`, with `boeExports` as a migration fallback only. If `boe.exportSources[name]` exists, that export must come from the mapped source.
- App runtime dependencies used by generated imports must be in app `dependencies`, not only `devDependencies`.

## Validation & Error Matrix

| Condition | Expected result |
|-----------|-----------------|
| Plugin package has `boe.runtime: true` | Imported in `entry.ts` when listed in app dependencies |
| Plugin package has `boe.runtimeImport` | Imported from the override path, for example `@boe/plugin-tiny-ui/runtime` |
| Plugin package has no runtime metadata | Skipped from `entry.ts` |
| Package is `@boe/preset-*` | Skipped from runtime plugin imports |
| Plugin has `boe.exports` | Re-exported from generated `index.ts` |
| Plugin has `boe.exportSources` | Matching virtual exports are grouped by their configured source path |

## Good / Base / Bad Cases

- Good: B8 generated `entry.ts` imports `@boe/plugin-access`, `@boe/plugin-router`, and `@boe/plugin-tiny-ui`, but not `@boe/preset-buildin`.
- Good: large runtime/component packages can expose a lightweight runtime entry through `boe.runtimeImport`, for example `@boe/plugin-tiny-ui/runtime`.
- Base: `/login` route is contributed by a runtime plugin and dynamically imports `@boe/plugin-tiny-ui`.
- Bad: runtime entry scans `devDependencies` and imports a build-only plugin, creating duplicate singleton dependencies or broken production routes.
- Bad: runtime entry imports a package root that re-exports layouts, components, styles, or image assets when only plugin hooks are needed.

## Tests Required

- `pnpm build:b8`
- Verify generated `entry.ts` plugin list.
- Verify generated `routes.ts` contains expected B8 page routes and `/login`.
- Verify `entry.ts` uses any declared `boe.runtimeImport` path and `index.ts` uses `boe.exportSources`.

## Wrong vs Correct

### Wrong

```ts
const deps = { ...pkg.dependencies, ...pkg.devDependencies }
```

### Correct

```ts
const deps = pkg.dependencies || {}
```

### Wrong

```json
{
  "boe": {
    "runtime": true
  }
}
```

when the package root also exports heavy layouts, form components, or assets.

### Correct

```json
{
  "boe": {
    "runtime": true,
    "runtimeImport": "@boe/plugin-tiny-ui/runtime",
    "exports": ["DefaultLayout"],
    "exportSources": {
      "DefaultLayout": "@boe/plugin-tiny-ui/layout"
    }
  }
}
```

## Route Generation Constraints

### flattenRoutes Path Resolution

`flattenRoutes` maps `path` segments to filesystem paths: `src/modules/{segment[0]}/pages/{segment[1..]}.vue`.

If the filename does not match the last path segment, the route gets `component: undefined` → runtime error `route.component is not a function`.

**Workaround:** specify `component` explicitly in `routes.config.ts` using the `#` alias:

```ts
// routes.config.ts
{
  path: 'sales',
  component: '#/modules/demand/pages/sale-demand.vue', // explicit because sales.vue doesn't exist
  meta: { title: '销售需求', layout: 'MainLayout' },
}
```

### redirect Field Preservation

`flattenRoutes` preserves the `redirect` field from user routes. Apps can define redirects in `routes.config.ts`:

```ts
{ path: '/', redirect: '/dashboard' }
```

### `<route>` Custom Block Merging

`scanVueRouteBlocks` scans all `.vue` files under `src/modules/`, extracts `<route>` JSON blocks, and merges them into routes generated from `routes.config.ts`:

1. **Name supplement**: if `routes.config.ts` route has no `name`, the `<route>` block's `name` is used
2. **Meta merge**: `<route>` block meta provides defaults, `routes.config.ts` meta overrides
3. **Auto-discovery**: pages with `<route>` blocks not in `routes.config.ts` are auto-generated with `layout: 'MainLayout'` default
4. **Dedup**: if a `<route>` block's `path` already exists in routes from `routes.config.ts`, it is skipped

**Migration SOP**: see `.trellis/spec/guides/route-migration-sop.md`

### Nested Route Flattening

Routes with `children` are recursively flattened. The parent route's `meta` is merged into children. The parent route itself is NOT included in the output — only leaf routes survive.

### Required Models

The framework login flow (`@boe/plugin-tiny-ui`) calls `useModel('user')`. Every app MUST have `src/models/user.ts` exporting a function with login/token/roles state.

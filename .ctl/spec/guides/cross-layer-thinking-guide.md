# Cross-Layer Thinking Guide

Use this when a change spans more than one layer. BOE's compile/runtime split means a single feature often touches a plugin's compile half, its runtime half, and an app.

## 1. Plugin feature = two edits, every time
A plugin lives in two worlds. If you add a capability you must update **both**:
- `packages/plugin-<x>/src/plugin.ts` — compile-time `apply(api)`: declare config keys with a **zod schema** via `api.describe({ key, config: { schema, default } })`. The schema drives validation in `Config.ts`.
- `packages/plugin-<x>/src/index.ts` — runtime factory `() => RuntimePlugin`: implement `onAppCreated` / `patchRoutes` / `onRouterCreated` (see `packages/runtime/src/types.ts`).

Check: does the generated `src/.boe-{env}/entry.ts` import your runtime factory? It is assembled by the compile-time `onGenerateFiles` hook — confirm the plugin is listed in the app's resolved preset (`@boe/preset-buildin`).

## 2. Config flows three ways — keep them consistent
The same config key is read at three points; drift causes silent bugs:
1. **Schema/default** — `plugin.ts` `api.describe` (zod).
2. **Static value** — app `boe.config.ts` (e.g. `apps/B7/boe.config.ts` `title`, `enums`).
3. **Runtime value** — app `src/main.ts` `defineRuntimeConfig` (e.g. `request`, `access`, `logics`).

The generated entry merges them: `{ defaultConfig, compileConfig, userConfig }` (see `apps/B7/src/.boe/entry.ts`). If you rename a key, update all three sites or the merge silently drops it.

## 3. Compile-time writes files the runtime reads
Compile hooks (`onGenerateFiles`, `modifyRoutes`) emit `src/.boe-{env}/{entry,routes}.ts`. The runtime imports these via the `@@` / `.boe` alias. Never hand-edit generated files — re-run `boe dev`/`boe build` to regenerate. If a generated import 404s, the compile hook (not the runtime) is the source of truth.

## 4. Router + layout coupling
`@boe/runtime` `createApp` groups routes by `meta.layout` into one stable layout instance per group (`packages/runtime/src/app.ts`). Adding a layout means: a component in `src/layout/`, an export in `src/layout/index.ts`, and a `layout:` field on routes in `routes.config.ts`. Missing any of the three yields a blank page with no error.

## 5. Two runtime implementations exist
`@boe/core` (`createBOEApp`, hooks `app:created`/`app:mounted`/`router:created`) and `@boe/runtime` (`createApp`, hooks `patchRoutes`/`onRouterCreated`/`onAppCreated`) are **different APIs**. Apps boot through `@boe/runtime`. Before extending either, confirm which one the target consumes — do not assume parity.

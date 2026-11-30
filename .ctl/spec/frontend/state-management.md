# State Management

Two complementary stores, both provided by `@boe/runtime` plugins:

## Client state — Pinia via `@boe/plugin-model`
API (`packages/plugin-model/src/index.ts:15`): `registerModel`, `registerModels`, `getModel`, `getAllModels`, `useModel` (alias `useStore`), `setRuntimeConfig`, `getRuntimeConfig`.

- Define models in `src/models/*.ts`. The compile half scans that dir and generates `@@/plugin-model/models.ts`; the runtime loads + auto-registers them at startup (`plugin-model/src/index.ts:33` `loadGeneratedModels`).
- Consume with `useModel(namespace)` (or `useStore`).
- `setRuntimeConfig` injects runtime context (e.g. the axios client) so models can call APIs without a direct import.
- Example models: `apps/B7/src/models/user.ts`, `apps/B7/src/models/menu.ts`.

## Server state — TanStack Vue Query via `@boe/plugin-request`
`@boe/plugin-request` re-exports `@tanstack/vue-query`: `useQuery`, `useMutation`, `useQueryClient`, `VueQueryPlugin` (`packages/plugin-request/src/index.ts:3`). `VueQueryPlugin` is installed in `onAppCreated` (`index.ts:11`). Use Vue Query for remote data (cache, retries, invalidation); use Pinia models for session/UI state (current user, menu).

## Anti-patterns
- Duplicating server data into Pinia and syncing by hand — let Vue Query own server cache.
- Calling APIs directly inside a model without going through `setRuntimeConfig`/`requestClient` — bypasses interceptors (auth token, error handling).

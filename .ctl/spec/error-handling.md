# Error Handling

## HTTP errors — the `logics` interceptors (canonical pattern)
Apps centralise HTTP success/error handling in `src/main.ts` `defineRuntimeConfig({ logics })`, consumed by `@boe/plugin-request`. Reference implementation: `apps/B7/src/main.ts:25`.

- `logics.onHttpResponse(ctx)` — unwrap the response payload: re-assign `ctx.response = response.data` so callers receive business data, not the axios envelope.
- `logics.onHttpResponseError(ctx)` — map status to user feedback:
  - `401` -> `Modal.message({ message: '登录过期，请重新登录', status: 'error' })` (session expired).
  - otherwise -> surface `error.response?.data?.message || error.message || '请求失败'`.
  - **re-throw** `error` after notifying so downstream callers/TanStack Query still see the rejection. Do not swallow.

`Modal` comes from `@opentiny/vue` (`import { Modal } from '@opentiny/vue'`).

## Build-time parsing — fail soft, never crash the compiler
`@boe/compiler` reads external files defensively and returns a safe default on failure: `Service.resolvePackage()` (`packages/compiler/src/service/Service.ts:157`) returns `{}` if `package.json` is missing or unparseable. Follow the same shape (try/parse/`catch { return <safe default>`) when reading optional config in compile-time code.

## TypeScript discipline
- `@typescript-eslint/no-explicit-any` = **warn**. Prefer `unknown` + narrowing for external/HTTP payloads (as `apps/B7/src/main.ts:34` narrows the error shape inline). Reserve `any` for genuine framework boundaries (e.g. `createApp`'s `RootComponent: any`).
- Never `throw new Error(...)` from a runtime plugin hook to signal business state — surface it through the UI (Modal/toast) and let the promise reject for the caller.

## Forbidden
- `try/catch` that swallows errors silently (empty catch). At minimum log or re-throw.
- Crashing the dev server on a missing optional file — guard with `existsSync` / safe defaults.

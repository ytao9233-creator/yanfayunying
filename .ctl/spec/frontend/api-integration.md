# API Integration

HTTP is centralised in `@boe/plugin-request`: an axios-based `requestClient` (+ `authRequestClient`) with TanStack Vue Query layered on top.

## Clients
- `requestClient`, `authRequestClient`, `RequestClient` exported from `packages/plugin-request/src/index.ts:23`. The axios instance is `requestClient.instance`; `onAppCreated` applies `config.request.timeout` / `config.request.baseURL` (`index.ts:14`).
- Auth token interceptor is injected globally by `@boe/plugin-model` `setupGlobalInterceptors` (`plugin-model/src/index.ts:72`) — models/auth flow attach the token here, not at individual call sites.

## App config (canonical: `apps/B7/src/main.ts`)
- `defineRuntimeConfig({ request: { timeout: 150000 } })` — runtime request defaults (reach the browser).
- `defineRuntimeConfig({ logics: { onHttpResponse, onHttpResponseError } })` — response unwrapping + error UX (see `error-handling.md`).

## Dev networking (`apps/B7/vite.config.ts`)
Vite dev proxies bridge the browser to backends: `/dev-api/authAPI`, `/dev-api`, `/api` each with `changeOrigin` + path rewrite. Add new backends as additional `server.proxy` entries, not as hardcoded URLs in app code.

## Calling an API
- Reads: `useQuery` (TanStack) keyed by a query key, invoking `requestClient.get(...)`.
- Writes: `useMutation` + `useQueryClient` for invalidation.
- The `logics` interceptors unwrap `response.data`, so query functions return business data directly.

## Forbidden
- Constructing a second axios instance in app code — it bypasses the global token interceptor + timeout/baseURL config.
- Hardcoding backend hosts in components — use the dev proxy paths (`/dev-api`, `/api`).

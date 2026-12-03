# CLI Layer (`@boe/cli`)

**Purpose**: The `boe` command. Parses args with `cac`, instantiates `BoeService`, and bridges the compiler lifecycle into Vite dev/build.
**Directory**: `packages/cli/src/`

## Allowed imports
- `@boe/compiler` (`Service`, `ServiceStage`, `ApplyPluginsType`), `vite` (`createServer`, `build`, `InlineConfig`), `cac`, `path`.

## Forbidden imports
- `vue`, runtime plugin code — the CLI never imports browser modules.
- Direct `apps/*` config — it discovers everything through `Service` + `Config.ts`.

## Patterns
### Command dispatch — `cli.ts`
`cac('boe')` with two commands: `boe dev [--port] [--force]` and `boe build [--mode]`. Each constructs `new BoeService({ cwd, env })` and awaits `service.dev()` / `service.build()`. `build` sets `process.env.NODE_ENV` from `--mode` (default `production`).

### BoeService — `service.ts:16`
`class BoeService extends Service`. `dev()` (`service.ts:34`): `await this.init()` -> `setStage(run)` -> `applyPlugins({ key: 'onGenerateFiles', ... })` -> `startDevServer()`. `build()`: same prefix then `buildProduction()`. Vite config is shaped by the `modifyViteConfig` compile hook plus `boeVitePlugin` (`vite-plugin.ts`).

## Anti-patterns
- **Bypassing `init()`** — `dev()`/`build()` rely on resolved plugins + hooks; skipping `init()` leaves `_tapableHooks` empty.
- **Hard-coding app config in the CLI** — all app specifics come from the app's `boe.config.ts` + `vite.config.ts` resolved by `Service`.

## Testing
Smoke-test via a real app: `pnpm dev:b7` / `pnpm build:b7` (root scripts). The CLI is thin; assert through Vite output, not by mocking `cac`.

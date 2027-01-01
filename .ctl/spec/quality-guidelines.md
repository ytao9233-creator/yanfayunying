# Quality Guidelines

Source: `eslint.config.js` (flat config: `@eslint/js` recommended + `@typescript-eslint` + `eslint-plugin-vue` `flat/recommended` + Prettier), `turbo.json`, package conventions.

## Required
- **Type-check before publish** — packages build with tsup (`pnpm --filter @boe/<pkg> run build`); apps build with Vite (`turbo run build`). A package must type-check before dependents consume it (`turbo` `^build`).
- **Flat ESLint config only** — `eslint.config.js`; no `.eslintrc`. Run `pnpm lint` (auto-fixes).
- **Max line length 120**; Prettier formatting (`pnpm format`), `prettier/prettier` = warn.
- **Vue SFCs**: self-closing tags enforced; `<script setup lang="ts">` with Composition API.
- **Two-tier plugin changes** must update both `index.ts` (runtime) and `plugin.ts` (compile) + the zod schema.
- **Generated dirs are immutable** — never commit edits to `src/.boe-{env}/`; they are produced by `onGenerateFiles`.

## Forbidden
- Importing `./plugin` (compile half) from a plugin's runtime `index.ts` — it drags Node modules (`fast-glob`, `fs`, `path`) into the browser bundle. Documented at `packages/plugin-model/src/index.ts:6`.
- Importing `@boe/compiler` / `@boe/cli` from runtime or app code.
- An app importing another app's source.
- A plugin importing another plugin's internals (coordinate via hooks/config).
- Hand-editing `src/.boe-{env}/` generated files.
- Relying on hook registration order — sequence with `api.before`/`api.after` (`sortHooks`, `packages/compiler/src/utils/hookUtils.ts:12`).

## Naming
- Packages: `@boe/<kebab-name>`; plugin packages `@boe/plugin-<name>`.
- Files: `kebab-case` for module files (`preset-interceptors.ts`), `PascalCase` for classes/services (`Service.ts`, `PluginAPI.ts`, `Config.ts`), `PascalCase` for Vue components (`MainLayout.vue`).
- Runtime hook methods: `onXxx` (`onAppCreated`, `onRouterCreated`, `onPluginReady`) / `modifyXxx` (`modifyViteConfig`, `modifyAppConfig`, `modifyRoutes`) / `patchXxx` (`patchRoutes`).

## Testing
- `vitest` for package unit tests (`packages/compiler/src/__tests__/`).
- `@vue/test-utils` + `jsdom` for components.
- Playwright for e2e (`e2e/`, `playwright.config.ts`).
- Assert behaviour through real framework wiring, not by mocking `createHooks`/Tapable.

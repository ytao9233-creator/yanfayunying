# Frontend Component Patterns

Framework: Vue 3 (Composition API) + `@opentiny/vue` (TinyVue) UI + `@formily/vue` forms. Rendering: CSR SPA. Build: Vite 8.

## SFC structure
- `<script setup lang="ts">` blocks; Composition API only (`apps/B7/src/App.vue`, layout components in `apps/B7/src/layout/`).
- Styles: Tailwind CSS 4 + Less + Stylus available; `@boe/plugin-theme` ships layout CSS imported in the generated entry (`apps/B7/src/.boe/entry.ts:2`).
- App composition root: `App.vue` + layout components (`MainLayout`/`LoginLayout`/`CustomLayout`) selected per-route via `meta.layout`.

## UI components
- Use `@opentiny/vue` components directly. Imperative feedback via `Modal` (`import { Modal } from '@opentiny/vue'`) — see `apps/B7/src/main.ts:39`.
- Forms via `@formily/vue` (+ `@formily/json-schema`, `@formily/reactive-vue`) driven by JSON schemas.

## Auto-import
- `unplugin-auto-import` is wired at runtime (`packages/runtime/src/plugins/auto-import.ts`); Vue/Vue Router/Pinia APIs and `@vueuse/core` are auto-imported. Generated `apps/B7/src/auto-imports.d.ts` carries the types — do not hand-write imports for auto-imported APIs.

## Organisation
- Feature folders under `src/modules/<feature>/` (views, components, apis). Shared layouts in `src/layout/`, shared styles in `src/styles/`.

## Forbidden
- Manually importing `vue` ref/reactive APIs that are already auto-imported (duplicate imports).
- Re-exporting compile halves from runtime entry (Node modules into browser bundle — see `plugin-model/src/index.ts:6`).

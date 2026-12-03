# State Management

> How state is managed in this project.

---

## Overview

<!--
Document your project's state management conventions here.

Questions to answer:
- What state management solution do you use?
- How is local vs global state decided?
- How do you handle server state?
- What are the patterns for derived state?
-->

(To be filled by the team)

---

## State Categories

- Local component state stays inside Vue `ref` / `reactive` values in the component or presenter.
- Runtime plugin configuration is global state. `pluginConfig` is shared by runtime plugin hooks, layout components, and form/login components.
- Cross-entry runtime configuration must be stored as a global singleton, not as a plain module-level reactive export.

---

## When to Use Global State

Use global state when the value is written by a runtime plugin hook and read by components exported from separate package entries.

`@boe/plugin-tiny-ui` builds multiple entries such as `plugin-core`, `layout`, and individual components. With bundled multi-entry output, each entry can contain its own copy of an internal module. A plain module-level `reactive(...)` in `config.ts` can therefore be duplicated: `plugin-core` updates one copy while `a-login` reads another.

Runtime config must follow this pattern:

```ts
const pluginConfigKey = '__BOE_TINY_UI_PLUGIN_CONFIG__'
const globalScope = globalThis as typeof globalThis & {
  [pluginConfigKey]?: IPluginConfig
}

if (!globalScope[pluginConfigKey]) {
  globalScope[pluginConfigKey] = reactive(defaultPluginConfig)
}

export const pluginConfig = globalScope[pluginConfigKey]!
```

---

## Server State

<!-- How server data is cached and synchronized -->

(To be filled by the team)

---

## Common Mistakes

- Do not store runtime plugin configuration only in a module-level variable when the package has multiple bundled entry points.
- Symptom: `defineRuntimeConfig({ login: ... })` is present in the app, but login/layout components still display Tiny UI defaults such as `AI Agent平台`.
- Fix: make the shared runtime config a `globalThis` singleton so every bundled entry reads and writes the same object.

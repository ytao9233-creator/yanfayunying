# Quality Guidelines

> Code quality standards for frontend development.

---

## Overview

<!--
Document your project's quality standards here.

Questions to answer:
- What patterns are forbidden?
- What linting rules do you enforce?
- What are your testing requirements?
- What code review standards apply?
-->

(To be filled by the team)

---

## Forbidden Patterns

- Do not import helpers from `../__builtins__` or `../__builtins__/shared` barrel files inside component entry points.
- Do not put large image imports in shared runtime config or plugin-core modules.
- Do not rely on JavaScript asset inlining for login/layout backgrounds.

Barrel imports from `__builtins__` pull every shared helper export into each component build entry. With externalized Vue/Formily/TinyVue dependencies, this creates noisy "imported from external module but never used" warnings and can hide real dependency regressions.

Runtime plugin entries are loaded on every app boot. Keeping large assets in `config.ts` or plugin-core makes the main chunk absorb login/layout-only resources.

---

## Required Patterns

- Component entry points must import only the exact helper module they need:

```ts
import { stylePrefix } from '../__builtins__/configs'
import { transformComponent } from '../__builtins__/shared/transform-component'
import { resolveComponent } from '../__builtins__/shared/resolve-component'
import { composeExport } from '../__builtins__/shared/utils'
import type { SlotTypes } from '../__builtins__/shared/types'
```

- Runtime plugin code must stay lightweight. Put component-only assets next to the component that renders them.
- `tsup.config.ts` must use file loaders for image assets that should remain separate files:

```ts
loader: {
  '.png': 'file',
  '.svg': 'file',
}
```

This keeps `plugin-core.js` small and lets routes such as `/login` lazy-load their component assets.

---

## Testing Requirements

- `pnpm --filter @boe/plugin-tiny-ui build`
- `pnpm build:b8 -- --force`
- Browser smoke for `/login?redirect=/dashboard` with assertions for no page errors, visible login UI, and no backend menu request when mock menu mode is configured.

---

## Code Review Checklist

- Component entries use direct helper imports, not `__builtins__` barrels.
- `plugin-core.js` does not include large image assets or layout/component exports.
- App build output has no lightningcss `:deep`, chunk size, `PLUGIN_TIMINGS`, or unused external import warnings.

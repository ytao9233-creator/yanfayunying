# Icon Runtime Registry

## 1. Scope / Trigger

Use this contract when editing `@boe/plugin-icon` runtime registration, virtual icon modules, package `boe.runtimeImport`, or consumers that render `AIcon`/`<a-icon>` from dependency-provided components such as layout menus.

## 2. Signatures

- Runtime plugin import: `package.json#boe.runtimeImport`
- Current value: `virtual:boe-icon/runtime`
- Registry module: `virtual:boe-icon/all`
- Runtime component: `AIcon`
- Registry setter: `setIconRegistry(registry)`

## 3. Contracts

- The generated app entry must import the icon runtime plugin from `boe.runtimeImport`, not from the package root, when `@boe/plugin-icon` is a runtime dependency.
- `virtual:boe-icon/runtime` must import `virtual:boe-icon/all`, call `setIconRegistry(registry)`, and register `AIcon` on `onAppCreated`.
- `virtual:boe-icon/all` must include project SVG icons, framework SVG icons, and TinyVue icons before any layout or page component renders `<a-icon>`.
- Package-root `@boe/plugin-icon` can export `AIcon`, but importing that component alone is not enough to make named icons render because the registry starts empty.

## 4. Validation & Error Matrix

| Condition | Expected behavior |
| --- | --- |
| `virtual:boe-icon/runtime` cannot resolve | B8 build must fail; do not silently fall back to root runtime. |
| Registry is not set before render | `<a-icon>` renders nothing and may log `[AIcon] Icon "<name>" not found in registry.` |
| A named SVG exists in project or framework icon dir | `<a-icon name="<icon>">` renders an inline SVG component. |
| A named icon is missing | Development logs the missing icon warning; production renders no icon. |

## 5. Good / Base / Bad Cases

- Good: generated `src/.boe/entry.ts` imports `pluginX from 'virtual:boe-icon/runtime'`.
- Base: a page uses auto-resolved `<a-icon-boe-upload />`; resolver may still import `virtual:boe-icon/AIcon` or a direct SVG module.
- Bad: a layout dependency renders `<a-icon name="demand" />` while the app only registered root `@boe/plugin-icon`; the component exists but has no registry.
- Bad: relying on unplugin component resolution inside built dependency templates to initialize the icon registry.

## 6. Tests Required

- `pnpm --filter @boe/plugin-icon build`
- `pnpm build:b8`
- Inspect generated `apps/B8/src/.boe/entry.ts`; it must import `virtual:boe-icon/runtime` for the icon plugin.
- Browser smoke: visit a layout route such as `/dashboard`, assert `.menu-container .boe-icon-svg svg` has visible elements and there are no `[AIcon] Icon not found` console warnings.

## 7. Wrong vs Correct

### Wrong

```ts
// Registers AIcon, but registry remains empty unless another import sets it.
import pluginIcon from '@boe/plugin-icon'
```

### Correct

```ts
// Vite virtual runtime sets the registry, then registers AIcon.
import pluginIcon from 'virtual:boe-icon/runtime'
```

# Layout Style Exports

## Scope / Trigger

Use this contract when editing `packages/plugin-tiny-ui/src/layout/**`, package exports for `@boe/plugin-tiny-ui/layout`, or app layouts that render `DefaultLayout`.

## Signatures

- Layout component import: `@boe/plugin-tiny-ui/layout`
- Layout style import: `@boe/plugin-tiny-ui/layout/style.css`
- Development style source: `packages/plugin-tiny-ui/src/layout/style.css`
- Built style source: `packages/plugin-tiny-ui/dist/layout/index.css`

## Contracts

- Apps that render plugin-tiny-ui layouts must import `@boe/plugin-tiny-ui/layout/style.css` from the app layout or another entry-loaded module.
- `src/layout/style.css` must aggregate all CSS needed for `DefaultLayout`, `LayoutMenu`, `LayoutNavBar`, `LayoutTabs`, and `UserHeader`.
- Layout styles must not depend on a page route chunk importing another plugin-tiny-ui component first.
- `package.json#exports["./layout/style.css"]` must support development source CSS and built `dist/layout/index.css`.

## Good / Base / Bad Cases

- Good: `MainLayout.vue` imports `@boe/plugin-tiny-ui/layout/style.css` next to `DefaultLayout`.
- Base: page-specific CSS remains lazy, but menu, navbar, tabs, and layout background CSS are present in the initial app CSS.
- Bad: `/dashboard` loads without `.menu-container` or `.tabs-container` CSS until a different route is visited.
- Bad: relying on `@boe/plugin-tiny-ui` root style imports when only layout styles are needed.

## Component Resolution Contract

- Layout SFCs that use OpenTiny components in templates must import those components in `<script setup>` with the `Tiny*` aliases Vue resolves from kebab-case tags.
- Do not rely on another app/plugin installing OpenTiny components globally; packaged layout chunks must be self-contained.
- Example: `<tiny-dropdown>`, `<tiny-dropdown-menu>`, and `<tiny-dropdown-item>` require `Dropdown as TinyDropdown`, `DropdownMenu as TinyDropdownMenu`, and `DropdownItem as TinyDropdownItem` from `@opentiny/vue`.

## Tests Required

- `pnpm build:b8`
- Inspect `apps/B8/dist/index.html` and the linked entry CSS; it must contain `.menu-container`, `.tabs-container`, and `.app-wrapper`.
- Verify `/dashboard` does not need another route visit before layout styles apply.

## Wrong vs Correct

### Wrong

```ts
import { DefaultLayout } from '@boe/plugin-tiny-ui/layout'
```

when no entry-loaded module imports the layout stylesheet.

### Correct

```ts
import '@boe/plugin-tiny-ui/layout/style.css'
import { DefaultLayout } from '@boe/plugin-tiny-ui/layout'
```

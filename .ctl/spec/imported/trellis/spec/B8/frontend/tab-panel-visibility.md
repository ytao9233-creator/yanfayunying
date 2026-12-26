# Tab Panel Visibility

## Scope / Trigger

Use this contract when implementing tabbed page sections in B8, especially panels that use Tailwind display utilities such as `flex`, `grid`, `block`, or component wrappers from `common.css`.

## Signatures

- Tailwind config: `apps/B8/tailwind.config.ts`
- Global important mode: must remain disabled
- Vue visibility directive to review carefully: `v-show`
- Recommended tab panel directives: `v-if`, `v-else-if`, `v-else`

## Contracts

- Do not enable global Tailwind `important: true` for B8. It makes display utilities override Vue inline visibility and component library state styles.
- Do not use `v-show` on a tab panel root that also has Tailwind display utility classes (`flex`, `grid`, `block`, etc.) unless the behavior is explicitly browser-tested.
- Tab panels that contain grids, forms, date pickers, or poppers should be mounted only for the active tab unless there is a specific need to preserve DOM state.
- Keep tab state in the presenter/composable so switching tabs with `v-if` does not lose filter values or loaded data.

## Good / Base / Bad Cases

- Good: `v-if="activeTab === 'dateLayer'" class="flex flex-col h-full"` for mutually exclusive tab panels.
- Base: `v-show` is acceptable only on simple elements that do not need third-party layout recalculation and have been visually verified.
- Bad: reintroducing `important: true` in Tailwind to force business styles over TinyVue styles.
- Bad: `v-show="activeTab === 'layer'" class="flex flex-col h-full"` under global important mode; inactive panels can remain visible and appear mixed with the active tab.
- Bad: relying on CSS order to make `.hidden` beat `.flex`; use conditional rendering for tab panel roots.

## Tests Required

- Browser smoke test a tab switch with distinct mock data per tab.
- Assert only one tab panel root exists or is visible after switching.
- Assert inactive tab-only text/columns are absent from `document.body.innerText`.
- Run `pnpm build:b8`.

## Wrong vs Correct

### Wrong

```vue
<div v-show="activeTab === 'layer'" class="flex flex-col h-full">
  ...
</div>
```

### Correct

```vue
<div v-if="activeTab === 'layer'" class="flex flex-col h-full">
  ...
</div>
<div v-else-if="activeTab === 'dateLayer'" class="flex flex-col h-full">
  ...
</div>
```

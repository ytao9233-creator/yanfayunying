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

<!-- Local state, global state, server state, URL state -->

(To be filled by the team)

---

## When to Use Global State

<!-- Criteria for promoting state to global -->

(To be filled by the team)

---

## Server State

<!-- How server data is cached and synchronized -->

(To be filled by the team)

---

## Common Mistakes

<!-- State management mistakes your team has made -->

(To be filled by the team)

---

## Runtime Document Title

### Contract

- `@boe/plugin-router` owns browser `document.title` updates at runtime.
- It updates once during `onAppCreated` and after every `router.afterEach` navigation.
- The route title comes from the deepest matched route record with `meta.title`; direct `to.meta.title` is the fallback.
- The app title comes from `RuntimeConfig.title`, then `RuntimeConfig.login.title`, then the current `document.title`.
- Default format is `<route title> - <app title>` when both values exist and differ.
- `RuntimeConfig.titleTemplate` may override the format. It must be a string containing `%s`; `%s` is replaced by the route title or the app title when the route title is empty.

### Example

```ts
defineRuntimeConfig({
  title: 'B20 FP智能排产系统',
  titleTemplate: '%s - B20 FP智能排产系统',
})
```

```ts
{
  path: '/dashboard',
  meta: { title: '数据看板' },
}
```

Expected browser title after navigating to `/dashboard`:

```text
数据看板 - B20 FP智能排产系统
```

### Tests Required

- Build and preview the app.
- Open a public route such as `/login` and assert `document.title`.
- Open at least one authenticated route with mocked auth/profile state and assert the title changes after navigation.
- Assert no route title update depends on a backend menu response.
